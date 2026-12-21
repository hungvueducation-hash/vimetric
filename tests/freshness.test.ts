import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freshness, STALE_AFTER_HOURS, type AccountStatus } from '../src/freshness.ts';
import { markError, markSuccess, openDb, trackAccounts, listAccounts } from '../src/db.ts';

const now = new Date('2026-12-21T10:00:00Z');
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
const account = (id: string, over: Partial<AccountStatus> = {}): AccountStatus => ({ id, name: `TK ${id}`, enabled: 1, fetchedAt: hoursAgo(0.5), error: null, errorAt: null, ...over });

test('mọi tài khoản mới lấy gần đây: không cảnh báo, giờ lấy là lần cũ nhất', () => {
  const f = freshness([account('1', { fetchedAt: hoursAgo(0.2) }), account('2', { fetchedAt: hoursAgo(1.5) })], now);
  assert.deepEqual([f.failed, f.stale], [[], []]);
  assert.equal(f.fetchedAt, hoursAgo(1.5));
});

test('lấy lỗi: báo đúng tài khoản, lỗi từ lúc nào, và số đang hiện là của lần thành công trước', () => {
  const f = freshness([account('1'), account('2', { error: 'mất quyền', errorAt: hoursAgo(2), fetchedAt: hoursAgo(3) })], now);
  assert.equal(f.failed.length, 1);
  assert.deepEqual(f.failed[0], { id: '2', name: 'TK 2', fetchedAt: hoursAgo(3), error: 'mất quyền', errorAt: hoursAgo(2), hoursAgo: 3 });
  assert.deepEqual(f.stale, []);
});

test(`không có lỗi ghi lại nhưng quá ${STALE_AFTER_HOURS} giờ chưa lấy: báo số cũ (bộ hẹn giờ không chạy)`, () => {
  const f = freshness([account('1', { fetchedAt: hoursAgo(STALE_AFTER_HOURS - 0.1) }), account('2', { fetchedAt: hoursAgo(STALE_AFTER_HOURS + 0.1) })], now);
  assert.deepEqual(f.stale.map((p) => p.id), ['2']);
  assert.deepEqual(f.failed, []);
});

test('chưa lấy lần nào: báo, và không có giờ lấy chung', () => {
  const f = freshness([account('1'), account('2', { fetchedAt: null })], now);
  assert.deepEqual(f.stale.map((p) => [p.id, p.fetchedAt, p.hoursAgo]), [['2', null, null]]);
  assert.equal(f.fetchedAt, null, 'chưa đủ số thì không khẳng định số mới tới lúc nào');
});

test('tài khoản đã ngừng lấy không bị báo; không có tài khoản nào thì không có giờ lấy', () => {
  const stopped = account('1', { enabled: 0, fetchedAt: hoursAgo(500), error: 'cũ' });
  assert.deepEqual(freshness([stopped], now), { fetchedAt: null, failed: [], stale: [] });
  assert.deepEqual(freshness([], now), { fetchedAt: null, failed: [], stale: [] });
});

test('bị lỗi liên tiếp thì lỗi tính từ lần đầu; lấy thành công xoá lỗi', () => {
  const db = openDb(':memory:');
  trackAccounts(db, ['1']);
  markSuccess(db, '1', '2026-12-21', hoursAgo(5));
  markError(db, '1', 'mất quyền', hoursAgo(3));
  markError(db, '1', 'vẫn mất quyền', hoursAgo(2));
  const [a] = listAccounts(db) as AccountStatus[];
  assert.equal(a.error, 'vẫn mất quyền', 'nội dung lỗi là lần mới nhất');
  assert.equal(a.errorAt, hoursAgo(3), 'thời điểm là lúc bắt đầu lỗi');
  assert.equal(a.fetchedAt, hoursAgo(5));
  markSuccess(db, '1', '2026-12-21', hoursAgo(0.1));
  const [b] = listAccounts(db) as AccountStatus[];
  assert.deepEqual([b.error, b.errorAt], [null, null]);
});
