import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AdInfo } from '../src/connectors/facebook.ts';
import { openDb, saveAccount, type AccountData, type DayRow } from '../src/db.ts';
import { emptyMetrics, ratios } from '../src/metrics.ts';
import { buildReport, totalsByCurrency } from '../src/report.ts';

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
