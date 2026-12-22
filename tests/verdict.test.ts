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
function build(ads: Record<string, [number, number, number]>) {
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
  saveAccount(db, { account: { account_id: '1', name: 'TK', currency: 'VND', timezone_name: 'Asia/Ho_Chi_Minh' }, ads: infos, daily, since: '2026-12-01', until: '2026-12-10' } satisfies AccountData, at);
  return db;
}
const flags = (db: ReturnType<typeof openDb>, thresholds = DEFAULT_THRESHOLDS, extra = {}) =>
  Object.fromEntries(buildReport(db, { ...query, thresholds, ...extra }).rows.map((r) => [r.id, r.flag]));

// Đơn trung bình của tài khoản ~ 1.000.000 (tổng doanh thu / tổng đơn), nên mốc chi tiêu tối thiểu là 2.000.000 với bội số 2.
const ADS = { tot: [400_000, 1_000_000, 5], xau: [900_000, 1_000_000, 5], tam: [450_000, 1_000_000, 5], moi: [600_000, 1_000_000, 4], ruot: [700_000, 1_000_000, 2] } as Record<string, [number, number, number]>;

test('ngưỡng mặc định: %CPQC 50%, 3 ngày, 2 lần đơn trung bình', () => {
  const f = flags(build(ADS));
  assert.equal(f.tot, 'Đạt'); // 40%
  assert.equal(f.xau, 'Cần tắt'); // 90%, 5 ngày, tiêu 4,5 triệu
  assert.equal(f.tam, 'Đạt'); // 45%
  assert.equal(f.moi, 'Cần tắt'); // 60%, 4 ngày, tiêu 2,4 triệu
  assert.equal(f.ruot, 'Đang test'); // 70% nhưng mới chạy 2 ngày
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

test('chưa có doanh thu: có đơn mà không doanh thu thì thiếu dữ liệu, không có đơn thì theo mốc đủ dữ liệu', () => {
  const db = build({ ...ADS, khong: [900_000, 0, 5], it: [100_000, 0, 1] });
  const f = flags(db);
  assert.equal(f.khong, 'Cần tắt');
  assert.equal(f.it, 'Đang test');
});

test('số từ lúc chạy đi kèm nhãn, không đổi theo khoảng ngày đang xem', () => {
  const db = build(ADS);
  const narrow = buildReport(db, { ...query, since: '2026-12-05', until: '2026-12-05' }).rows.find((r) => r.id === 'xau')!;
  assert.deepEqual(narrow.life, { spend: 4_500_000, revenue: 5_000_000, cpqc: 90, days: 5 });
  assert.equal(narrow.spend, 900_000, 'cột theo khoảng ngày vẫn là số của ngày đang xem');
});
