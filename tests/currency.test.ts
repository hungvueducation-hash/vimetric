import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AdInfo } from '../src/connectors/facebook.ts';
import { openDb, saveAccount, type AccountData, type DayRow } from '../src/db.ts';
import { emptyMetrics, ratios } from '../src/metrics.ts';
import type { FxHistory } from '../src/fx.ts';
import { buildReport, missingCurrencies, totalsByCurrency, toVnd, totalsConverted, vndTotal } from '../src/report.ts';

const at = '2026-12-10T05:00:00Z';
const query = { since: '2026-12-01', until: '2026-12-10' } as const;

/** Một tài khoản, một chiến dịch, một quảng cáo; chi `spend`, doanh thu `revenue`, theo loại tiền `currency`. */
function account(id: string, currency: string, spend: number, revenue: number): AccountData {
  const ad: AdInfo = {
    id: `ad${id}`, name: `ad ${id}`, effective_status: 'ACTIVE', created_time: '2026-12-01T00:00:00+0700',
    campaign: { id: `c${id}`, name: `camp ${id}`, effective_status: 'ACTIVE' },
    adset: { id: `s${id}`, name: `set ${id}`, effective_status: 'ACTIVE' },
  };
  const day: DayRow = { ...emptyMetrics(), spend, orders: 1, revenue, adId: ad.id, date: '2026-12-05' };
  return { account: { account_id: id, name: `TK ${id}`, currency, timezone_name: 'Asia/Ho_Chi_Minh' }, ads: [ad], daily: [day], since: '2026-12-01', until: '2026-12-10' };
}

function setup() {
  const db = openDb(':memory:');
  saveAccount(db, account('1', 'VND', 2_000_000, 5_000_000), at);
  saveAccount(db, account('2', 'USD', 100, 250), at);
  saveAccount(db, account('3', 'VND', 1_000_000, 1_500_000), at);
  return db;
}

test('có hai loại tiền: mỗi loại một dòng tổng, không cộng chéo', () => {
  const { rows, totals } = buildReport(setup(), { ...query, level: 'campaign' });
  assert.equal(rows.length, 3);
  assert.deepEqual(totals.map((t) => t.currency), ['USD', 'VND'], 'theo thứ tự chữ cái');
  const [usd, vnd] = totals;
  assert.deepEqual([usd.spend, usd.revenue, usd.adCount], [100, 250, 1]);
  assert.deepEqual([vnd.spend, vnd.revenue, vnd.adCount], [3_000_000, 6_500_000, 2], 'chỉ cộng các dòng VND');
  assert.equal(Math.round(vnd.cpqc!), 46, '3,0 triệu ÷ 6,5 triệu');
  assert.equal(usd.cpqc, 40, '100 ÷ 250');
});

test('mỗi dòng ở mọi cấp đều có loại tiền của tài khoản mình', () => {
  const db = setup();
  for (const level of ['account', 'campaign', 'adset', 'ad'] as const) {
    const { rows } = buildReport(db, { ...query, level });
    assert.deepEqual(rows.map((r) => [r.accountId, r.currency]).sort(), [['1', 'VND'], ['2', 'USD'], ['3', 'VND']], level);
  }
});

test('xem một tài khoản thì chỉ có một dòng tổng; không có số thì không có tổng', () => {
  const db = setup();
  assert.equal(buildReport(db, { ...query, level: 'ad', accountIds: ['2'] }).totals.length, 1);
  assert.deepEqual(buildReport(db, { since: '2025-01-01', until: '2025-01-31', level: 'ad' }).totals, []);
  assert.deepEqual(totalsByCurrency([]), []);
});

test('giá một đơn và trung bình đơn tính từ chi phí, doanh thu, số đơn', () => {
  const r = ratios({ ...emptyMetrics(), spend: 3_000_000, orders: 6, revenue: 6_000_000 });
  assert.deepEqual([r.cost_per_order, r.aov], [500_000, 1_000_000]);
  assert.deepEqual([ratios(emptyMetrics()).cost_per_order, ratios(emptyMetrics()).aov], [null, null], 'không có đơn thì để trống');
});

test('chọn nhiều tài khoản (US-02): chỉ thấy các tài khoản đã chọn, mỗi loại tiền một tổng', () => {
  const db = setup();
  const both = buildReport(db, { ...query, level: 'account', accountIds: ['1', '2'] });
  assert.deepEqual(both.rows.map((r) => r.accountId).sort(), ['1', '2']);
  assert.deepEqual(both.totals.map((t) => t.currency), ['USD', 'VND']);
  assert.equal(buildReport(db, { ...query, level: 'account', accountIds: [] }).rows.length, 3, 'rỗng là tất cả');
});

test('tổng tính lại được từ các dòng đang lọc (không cộng chéo kể cả khi chỉ còn một nửa số dòng)', () => {
  const { rows } = buildReport(setup(), { ...query, level: 'campaign' });
  const onlyVnd = totalsByCurrency(rows.filter((r) => r.currency === 'VND'));
  assert.equal(onlyVnd.length, 1);
  assert.equal(onlyVnd[0].spend, 3_000_000);
});

// ---- US-26 phần 2: quy đổi về VND theo tỷ giá có ngày hiệu lực ----
const FX: FxHistory = { USD: [{ validFrom: '2026-01-01', rate: 25_000 }] };

test('đủ tỷ giá: thêm dòng tổng quy đổi VND ở đầu, kèm tổng gốc từng loại; %CPQC tính trên số đã quy đổi', () => {
  const { totals } = buildReport(setup(), { ...query, level: 'campaign', fx: FX });
  assert.deepEqual(totals.map((t) => [t.currency, !!t.converted]), [['VND', true], ['USD', false], ['VND', false]]);
  const [conv, usd, vnd] = totals;
  assert.equal(conv.spend, 3_000_000 + 100 * 25_000, '3,0 triệu VND + 100 USD × 25.000');
  assert.equal(conv.revenue, 6_500_000 + 250 * 25_000);
  assert.equal(conv.adCount, 3);
  assert.equal(Math.round(conv.cpqc!), 43, '5,5 triệu ÷ 12,75 triệu');
  assert.deepEqual([usd.spend, vnd.spend], [100, 3_000_000], 'số gốc từng loại vẫn nguyên, không bị nhân tỷ giá');
});

test('thiếu tỷ giá của một loại tiền: không quy đổi, không đoán; báo loại tiền còn thiếu', () => {
  const { rows, totals } = buildReport(setup(), { ...query, level: 'campaign' });
  assert.deepEqual(totals.map((t) => t.converted), [undefined, undefined]);
  assert.equal(rows.find((r) => r.accountId === '2')!.spendVnd, null);
  assert.equal(rows.find((r) => r.accountId === '1')!.spendVnd, 2_000_000, 'VND không cần tỷ giá');
  assert.deepEqual(totalsConverted(rows).missing, ['USD']);
  assert.deepEqual(totalsConverted(buildReport(setup(), { ...query, level: 'campaign', fx: FX }).rows).missing, []);
});

test('một loại tiền duy nhất thì không cần quy đổi, kể cả khi đã nhập tỷ giá', () => {
  const db = setup();
  const usdOnly = buildReport(db, { ...query, level: 'campaign', accountIds: ['2'], fx: FX });
  assert.deepEqual(usdOnly.totals.map((t) => [t.currency, !!t.converted]), [['USD', false]]);
  const vndOnly = buildReport(db, { ...query, level: 'campaign', accountIds: ['1', '3'], fx: FX });
  assert.deepEqual(vndOnly.totals.map((t) => [t.currency, !!t.converted]), [['VND', false]]);
});

test('xếp hạng theo chi phí quy đổi: 100 USD (2,5 triệu VND) đứng trên 2 triệu VND; chưa có tỷ giá thì xếp theo số gốc', () => {
  const db = setup();
  const ranked = buildReport(db, { ...query, level: 'campaign', fx: FX }).rows;
  assert.deepEqual(ranked.map((r) => r.accountId), ['2', '1', '3']);
  assert.equal(ranked[0].spendVnd, 2_500_000);
  const raw = buildReport(db, { ...query, level: 'campaign' }).rows;
  assert.deepEqual(raw.map((r) => r.accountId), ['1', '3', '2'], 'không tỷ giá: 100 USD chỉ là số 100 nên xuống cuối');
});

test('tổng quy đổi tính lại được từ các dòng đang lọc, và %CPQC của từng dòng không bị tỷ giá làm đổi', () => {
  const { rows } = buildReport(setup(), { ...query, level: 'campaign', fx: FX });
  assert.equal(rows.find((r) => r.accountId === '2')!.cpqc, 40, '100 ÷ 250 trong cùng một loại tiền');
  const { totals } = totalsConverted(rows.filter((r) => r.accountId !== '3'));
  assert.equal(totals[0].spend, 2_000_000 + 2_500_000);
  assert.equal(totals[0].adCount, 2);
});

/** Một tài khoản USD có số của hai ngày, để thử tỷ giá đổi theo tháng. */
function twoDays() {
  const db = openDb(':memory:');
  const data = account('9', 'USD', 0, 0);
  data.daily = [
    { ...emptyMetrics(), spend: 100, orders: 1, revenue: 300, adId: 'ad9', date: '2026-11-30' },
    { ...emptyMetrics(), spend: 100, orders: 1, revenue: 300, adId: 'ad9', date: '2026-12-05' },
  ];
  saveAccount(db, data, at);
  saveAccount(db, account('1', 'VND', 1_000_000, 2_000_000), at);
  return db;
}
const WHOLE = { since: '2026-11-01', until: '2026-12-31', level: 'account' } as const;
const HISTORY: FxHistory = { USD: [{ validFrom: '2026-11-01', rate: 24_000 }, { validFrom: '2026-12-01', rate: 25_000 }] };

test('tỷ giá đổi theo tháng: mỗi ngày quy đổi theo tỷ giá có hiệu lực vào ngày đó', () => {
  const usd = (db: ReturnType<typeof twoDays>, q: { since: string; until: string }) =>
    buildReport(db, { ...q, level: 'account', fx: HISTORY }).rows.find((r) => r.accountId === '9')!;
  const whole = usd(twoDays(), WHOLE);
  assert.equal(whole.spendVnd, 100 * 24_000 + 100 * 25_000, '30/11 theo tỷ giá tháng 11, 05/12 theo tỷ giá tháng 12');
  assert.equal(whole.revenueVnd, 300 * 24_000 + 300 * 25_000);
  assert.equal(usd(twoDays(), { since: '2026-12-01', until: '2026-12-31' }).spendVnd, 100 * 25_000, 'chỉ xem tháng 12');
  assert.equal(usd(twoDays(), { since: '2026-11-01', until: '2026-11-30' }).spendVnd, 100 * 24_000, 'chỉ xem tháng 11');
  assert.equal(whole.spend, 200, 'số gốc không đổi');
});

test('sửa tỷ giá của tháng 12 không làm đổi số tháng 11 (số quá khứ không bị tỷ giá mới đè)', () => {
  const nov = { since: '2026-11-01', until: '2026-11-30', level: 'account' } as const;
  const before = buildReport(twoDays(), { ...nov, fx: HISTORY }).rows.find((r) => r.accountId === '9')!.spendVnd;
  const changed: FxHistory = { USD: [{ validFrom: '2026-11-01', rate: 24_000 }, { validFrom: '2026-12-01', rate: 99_999 }] };
  assert.equal(buildReport(twoDays(), { ...nov, fx: changed }).rows.find((r) => r.accountId === '9')!.spendVnd, before);
});

test('ngày sớm hơn tỷ giá đầu tiên dùng tỷ giá đầu tiên; thiếu tỷ giá ở bất kỳ loại tiền nào thì không quy đổi một phần', () => {
  const late: FxHistory = { USD: [{ validFrom: '2026-12-01', rate: 25_000 }] };
  assert.equal(buildReport(twoDays(), { ...WHOLE, fx: late }).rows.find((r) => r.accountId === '9')!.spendVnd, 100 * 25_000 + 100 * 25_000);
  const { rows, totals } = buildReport(twoDays(), { ...WHOLE, fx: { THB: [{ validFrom: '2026-11-01', rate: 700 }] } });
  assert.equal(rows.find((r) => r.accountId === '9')!.spendVnd, null);
  assert.ok(!totals.some((t) => t.converted), 'USD chưa có tỷ giá nên không có tổng quy đổi');
});

test('Overview: một dòng tổng duy nhất quy đổi VND, kể cả khi chỉ có một loại tiền; thiếu tỷ giá thì không có, không cộng một phần', () => {
  const db = setup();
  const usdOnly = buildReport(db, { ...query, level: 'account', accountIds: ['2'], fx: FX }).rows;
  assert.equal(vndTotal(usdOnly)?.spend, 2_500_000, '100 USD × 25.000');
  const vndOnly = buildReport(db, { ...query, level: 'account', accountIds: ['1', '3'] }).rows;
  assert.equal(vndTotal(vndOnly)?.spend, 3_000_000);
  assert.equal(vndTotal(vndOnly)?.currency, 'VND');
  const all = buildReport(db, { ...query, level: 'account', fx: FX }).rows;
  assert.equal(vndTotal(all)?.spend, 5_500_000);
  assert.equal(vndTotal(all)?.revenue, 5_000_000 + 250 * 25_000 + 1_500_000);
  const noRate = buildReport(db, { ...query, level: 'account' }).rows;
  assert.equal(vndTotal(noRate), null);
  assert.deepEqual(missingCurrencies(noRate), ['USD']);
  assert.equal(vndTotal([]), null);
});

test('toVnd: dòng hiển thị quy đổi VND, tính lại chỉ số tiền; thiếu tỷ giá thì giữ số gốc', () => {
  const db = setup();
  const usd = buildReport(db, { ...query, level: 'account', accountIds: ['2'], fx: FX }).rows[0];
  const v = toVnd(usd);
  assert.deepEqual([v.currency, v.originalCurrency, v.spend, v.revenue], ['VND', 'USD', 2_500_000, 6_250_000]);
  assert.equal(v.cpqc, usd.cpqc, '%CPQC không đổi khi đổi đơn vị');
  assert.equal(v.cost_per_order, 2_500_000, '1 đơn');
  assert.equal(v.aov, 6_250_000);
  const vnd = buildReport(db, { ...query, level: 'account', accountIds: ['1'] }).rows[0];
  assert.equal(toVnd(vnd), vnd, 'VND giữ nguyên');
  const noRate = buildReport(db, { ...query, level: 'account', accountIds: ['2'] }).rows[0];
  assert.deepEqual([toVnd(noRate).currency, toVnd(noRate).spend], ['USD', 100]);
  assert.equal(vndTotal([toVnd(usd)])?.spend, 2_500_000, 'tổng dựa trên dòng đã quy đổi vẫn đúng');
});
