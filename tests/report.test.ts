import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AdInfo } from '../src/connectors/facebook.ts';
import { today, vietnamDayNote, windows } from '../src/dates.ts';
import { openDb, saveAccount, type AccountData, type DayRow } from '../src/db.ts';
import { emptyMetrics, type Metrics } from '../src/metrics.ts';
import { buildReport } from '../src/report.ts';
import { judge, reactivation } from '../src/rules.ts';

const m = (x: Partial<Metrics>): Metrics => ({ ...emptyMetrics(), ...x });
// 5 tình huống viết trước trong PRD (ngưỡng chi tiêu mặc định 1.000.000 VND, thay cho 2 lần đơn trung bình ở bản đầu).
for (const [days, spend, orders, revenue, expected] of [
  [5, 2_500_000, 1, 1_000_000, 'Cần tắt'],
  [2, 2_500_000, 0, null, 'Đang test'],
  [5, 800_000, 0, null, 'Đang test'],
  [5, 2_500_000, 6, 6_000_000, 'Đạt'],
  [5, 2_500_000, 3, null, 'Thiếu dữ liệu'],
] as const) {
  test(`quy tắc: ${days} ngày, tiêu ${spend}, ${orders} đơn → ${expected}`, () => {
    assert.equal(judge(m({ spend, orders, revenue }), days, spend, null).flag, expected);
  });
}

test('nên bật lại chỉ khi lúc tắt chưa đạt và nay đạt', () => {
  const off = { spend: 2_000_000, revenue: 3_000_000 };
  assert.equal(reactivation(off, m({ spend: 2_000_000, revenue: 5_000_000 }))?.flag, 'Nên bật lại');
  assert.equal(reactivation(off, m(off)), null);
  assert.equal(reactivation({ spend: 1, revenue: 10 }, m({ spend: 1, revenue: 10 })), null);
});

test('ngày tính theo múi giờ tài khoản, khoảng dài được chia nhỏ', () => {
  const now = new Date('2026-12-01T03:00:00Z');
  assert.equal(today(now, 'America/Los_Angeles'), '2026-11-30');
  assert.equal(today(now, 'Asia/Ho_Chi_Minh'), '2026-12-01');
  assert.deepEqual(windows('2026-10-01', '2026-11-15'), [
    { since: '2026-10-01', until: '2026-10-30' },
    { since: '2026-10-31', until: '2026-11-15' },
  ]);
});

test('ghi rõ một ngày của tài khoản ứng với giờ Việt Nam', () => {
  const now = new Date('2026-12-20T05:00:00Z');
  assert.equal(vietnamDayNote('Asia/Ho_Chi_Minh', now), '');
  assert.equal(vietnamDayNote('Asia/Bangkok', now), '');
  assert.match(vietnamDayNote('US/Arizona', now), /14:00 ngày đó đến 14:00 ngày hôm sau/);
  assert.match(vietnamDayNote('Asia/Seoul', now), /22:00 ngày hôm trước đến 22:00 ngày đó/);
});

const ad = (id: string, status: string): AdInfo => ({
  id, name: id, effective_status: status, created_time: '2026-12-01T00:00:00+0700',
  campaign: { id: 'c', name: 'camp', effective_status: 'ACTIVE' },
  adset: { id: 's', name: 'set', effective_status: 'ACTIVE' },
});
const day = (adId: string, spend: number, orders: number, revenue: number | null): DayRow => ({ ...m({ spend, orders, revenue }), adId, date: '2026-12-05' });
const data = (ads: AdInfo[], daily: DayRow[]): AccountData => ({
  account: { account_id: '1', name: 'Test', currency: 'VND', timezone_name: 'Asia/Ho_Chi_Minh' },
  ads, daily, since: '2026-12-01', until: '2026-12-10',
});
const now = new Date('2026-12-10T05:00:00Z');
const query = { since: '2026-12-01', until: '2026-12-10' } as const;

test('cộng từ ad lên chiến dịch; lấy lại thì thay số cũ', () => {
  const db = openDb(':memory:');
  const d = data([ad('a', 'ACTIVE'), ad('b', 'ACTIVE')], [day('a', 3_000_000, 1, 1_000_000), day('b', 1_000_000, 5, 5_000_000)]);
  saveAccount(db, d, now.toISOString());
  saveAccount(db, d, now.toISOString());
  const { rows, totals } = buildReport(db, { ...query, level: 'campaign' });
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].spend, rows[0].revenue, rows[0].adCount], [4_000_000, 6_000_000, 2]);
  assert.equal(totals.length, 1);
  assert.equal(Math.round(totals[0].cpqc!), 67);
});
