import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AdInfo } from '../src/connectors/facebook.ts';
import { openDb, saveAccount, type AccountData, type DayRow } from '../src/db.ts';
import { emptyMetrics } from '../src/metrics.ts';
import { buildReport } from '../src/report.ts';
import { DEFAULT_THRESHOLDS } from '../src/rules.ts';

const at = '2026-12-10T05:00:00Z';
const query = { since: '2026-12-01', until: '2026-12-10', level: 'ad' as const };

/** Một tài khoản; mỗi quảng cáo là [chi mỗi ngày, doanh thu mỗi ngày, số ngày chạy]; mỗi ngày 1 đơn nếu có doanh thu. */
function build(ads: Record<string, [number, number, number]>, currency = 'VND') {
  const infos: AdInfo[] = [];
  const daily: DayRow[] = [];
  for (const [id, [spend, revenue, days]] of Object.entries(ads)) {
    infos.push({
      id, name: id, effective_status: 'ACTIVE', created_time: '2026-12-01T00:00:00+0700',
      campaign: { id: 'c', name: 'camp', effective_status: 'ACTIVE' }, adset: { id: 's', name: 'set', effective_status: 'ACTIVE' },
    });
    for (let d = 1; d <= days; d++) daily.push({ ...emptyMetrics(), spend, orders: revenue ? 1 : 0, revenue: revenue || null, adId: id, date: `2026-12-0${d}` });
  }
  const db = openDb(':memory:');
  saveAccount(db, { account: { account_id: '1', name: 'TK', currency, timezone_name: 'Asia/Ho_Chi_Minh' }, ads: infos, daily, since: '2026-12-01', until: '2026-12-10' } satisfies AccountData, at);
  return db;
}
const flags = (db: ReturnType<typeof openDb>, thresholds = DEFAULT_THRESHOLDS, extra = {}) =>
  Object.fromEntries(buildReport(db, { ...query, thresholds, ...extra }).rows.map((r) => [r.id, r.flag]));

// Ngưỡng mặc định: %CPQC 50%, 3 ngày, chi tiêu 1.000.000 VND.
const ADS = { tot: [400_000, 1_000_000, 5], xau: [900_000, 1_000_000, 5], tam: [450_000, 1_000_000, 5], moi: [600_000, 1_000_000, 4], ruot: [700_000, 1_000_000, 2], re: [100_000, 0, 5] } as Record<string, [number, number, number]>;

test('ngưỡng mặc định: %CPQC 50%, 3 ngày, chi tiêu 1.000.000 VND', () => {
  const f = flags(build(ADS));
  assert.equal(f.tot, 'Đạt'); // 40%
  assert.equal(f.xau, 'Cần tắt'); // 90%, 5 ngày, tiêu 4,5 triệu
  assert.equal(f.tam, 'Đạt'); // 45%
  assert.equal(f.moi, 'Cần tắt'); // 60%, 4 ngày, tiêu 2,4 triệu
  assert.equal(f.ruot, 'Đang test'); // 70% nhưng mới chạy 2 ngày
  assert.equal(f.re, 'Đang test'); // chưa có doanh thu, đủ ngày nhưng mới tiêu 500.000
});

test('ngưỡng chi tiêu quyết định hết giai đoạn test: nâng lên 3 triệu thì quảng cáo đã tiêu 2,4 triệu vẫn "Đang test"', () => {
  const db = build(ADS);
  assert.equal(flags(db).moi, 'Cần tắt');
  const f = flags(db, { ...DEFAULT_THRESHOLDS, minSpend: 3_000_000 });
  assert.equal(f.moi, 'Đang test');
  assert.equal(f.xau, 'Cần tắt', 'đã tiêu 4,5 triệu nên vẫn quá ngưỡng');
  assert.equal(flags(db, { ...DEFAULT_THRESHOLDS, minSpend: 400_000 }).re, 'Cần tắt', 'hạ xuống 400.000 thì quảng cáo tiêu 500.000, chưa doanh thu, hết giai đoạn test');
});

test('quảng cáo tiền khác VND: chi tiêu quy đổi VND để so với ngưỡng; thiếu tỷ giá thì "Thiếu dữ liệu", không đoán', () => {
  const db = build({ usd: [50, 60, 4] }, 'USD'); // 200 USD, %CPQC 83%
  assert.equal(flags(db).usd, 'Thiếu dữ liệu');
  const fx = { fx: { USD: [{ validFrom: '2026-01-01', rate: 25_000 }] } };
  assert.equal(flags(db, DEFAULT_THRESHOLDS, fx).usd, 'Cần tắt'); // 5.000.000 VND
  assert.equal(flags(db, { ...DEFAULT_THRESHOLDS, minSpend: 6_000_000 }, fx).usd, 'Đang test');
});

test('US-05a: đổi ngưỡng %CPQC từ 50% xuống 40% thì quảng cáo 45% thành "Cần tắt"', () => {
  const db = build(ADS);
  assert.equal(flags(db).tam, 'Đạt');
  assert.equal(flags(db, { ...DEFAULT_THRESHOLDS, cpqcPercent: 40 }).tam, 'Cần tắt');
});

test('US-05a: đổi mốc đủ dữ liệu từ 3 lên 5 ngày thì quảng cáo chạy 4 ngày vẫn "Đang test"', () => {
  const db = build(ADS);
  assert.equal(flags(db).moi, 'Cần tắt');
  assert.equal(flags(db, { ...DEFAULT_THRESHOLDS, minDays: 5 }).moi, 'Đang test');
});

test('nhãn xét trên toàn bộ số đã lấy, không đổi theo khoảng ngày đang xem; có lý do', () => {
  const db = build(ADS);
  const wide = buildReport(db, query);
  const narrow = buildReport(db, { ...query, since: '2026-12-05', until: '2026-12-05' });
  assert.equal(narrow.rows.find((r) => r.id === 'xau')?.flag, 'Cần tắt');
  assert.match(wide.rows.find((r) => r.id === 'xau')?.reason ?? '', /%CPQC 90%/);
});

test('"Cần tắt" nằm đầu bảng ở cấp quảng cáo; cấp khác không có nhãn', () => {
  const db = build(ADS);
  const rows = buildReport(db, query).rows;
  assert.equal(rows[0].flag, 'Cần tắt');
  assert.equal(rows.findIndex((r) => r.flag === 'Đạt') > rows.findLastIndex((r) => r.flag === 'Cần tắt'), true);
  assert.equal(buildReport(db, { ...query, level: 'campaign' }).rows[0].flag, undefined);
});

test('có đơn mà Facebook không ghi doanh thu: "Thiếu dữ liệu"', () => {
  const db = build({ x: [900_000, 1_000_000, 5] });
  db.prepare('UPDATE daily SET revenue = NULL').run();
  assert.equal(flags(db).x, 'Thiếu dữ liệu');
});

// US-22: tắt lúc tiêu 2 triệu, doanh thu 3 triệu (67%); doanh thu muộn lên 5 triệu (40%) thì "Nên bật lại".
function pausedAd(revenueAtOff: number) {
  const ad = (status: string): AdInfo => ({
    id: 'p', name: 'p', effective_status: status, created_time: '2026-12-01T00:00:00+0700',
    campaign: { id: 'c', name: 'camp', effective_status: 'ACTIVE' }, adset: { id: 's', name: 'set', effective_status: 'ACTIVE' },
  });
  const days = (revenue: number): DayRow[] => [1, 2, 3, 4].map((d) => ({ ...emptyMetrics(), spend: 500_000, orders: 1, revenue: revenue / 4, adId: 'p', date: `2026-12-0${d}` }));
  const save = (db: ReturnType<typeof openDb>, status: string, revenue: number, when: string) =>
    saveAccount(db, { account: { account_id: '1', name: 'TK', currency: 'VND', timezone_name: 'Asia/Ho_Chi_Minh' }, ads: [ad(status)], daily: days(revenue), since: '2026-12-01', until: '2026-12-10' }, when);
  const db = openDb(':memory:');
  save(db, 'ACTIVE', revenueAtOff, '2026-12-05T05:00:00Z');
  save(db, 'PAUSED', revenueAtOff, '2026-12-06T05:00:00Z'); // thấy tắt lần đầu
  return { db, save };
}
const verdict = (db: ReturnType<typeof openDb>, now: string) => buildReport(db, { ...query, now: new Date(now) }).rows[0];

test('US-22: quảng cáo đã tắt, doanh thu đến muộn làm %CPQC từ 67% xuống 40% thì "Nên bật lại"', () => {
  const { db, save } = pausedAd(3_000_000);
  assert.notEqual(verdict(db, '2026-12-07T05:00:00Z').flag, 'Nên bật lại', 'doanh thu không đổi thì không báo');
  save(db, 'PAUSED', 5_000_000, '2026-12-07T05:00:00Z');
  const row = verdict(db, '2026-12-07T06:00:00Z');
  assert.equal(row.flag, 'Nên bật lại');
  assert.match(row.reason ?? '', /Lúc tắt: 67%; hiện tại: 40%/);
});

test('US-22: quảng cáo đang chạy không bao giờ "Nên bật lại"; quá 7 ngày kể từ lúc tắt thì thôi báo', () => {
  const { db, save } = pausedAd(3_000_000);
  save(db, 'PAUSED', 5_000_000, '2026-12-07T05:00:00Z');
  assert.equal(verdict(db, '2026-12-13T05:00:00Z').flag, 'Nên bật lại', 'đúng 7 ngày vẫn báo');
  assert.notEqual(verdict(db, '2026-12-14T05:00:00Z').flag, 'Nên bật lại', 'quá 7 ngày');
  save(db, 'ACTIVE', 5_000_000, '2026-12-08T05:00:00Z'); // đã bật lại
  assert.notEqual(verdict(db, '2026-12-09T05:00:00Z').flag, 'Nên bật lại');
});

test('US-22: tắt lúc đã đạt ngưỡng thì không báo', () => {
  const { db, save } = pausedAd(5_000_000);
  save(db, 'PAUSED', 6_000_000, '2026-12-07T05:00:00Z');
  assert.notEqual(verdict(db, '2026-12-07T06:00:00Z').flag, 'Nên bật lại');
});
