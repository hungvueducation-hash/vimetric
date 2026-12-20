import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FacebookClient } from '../src/connectors/facebook.ts';
import { enabledAccounts, disableAccount, listAccounts, openDb, trackAccounts } from '../src/db.ts';
import { startDate, syncAccount } from '../src/sync.ts';

/** Facebook giả: một quảng cáo, ghi lại các khoảng ngày được hỏi. */
function fake(state: { status: string; spend: string; fail?: boolean }) {
  const ranges: { since: string; until: string }[] = [];
  const client = {
    account: async () => {
      if (state.fail) throw new Error('mất quyền');
      return { account_id: '1', name: 'Test', currency: 'VND', timezone_name: 'Asia/Ho_Chi_Minh' };
    },
    insights: async (_: string, p: Record<string, string>) => {
      if (p.level === 'account') return [{ spend: state.spend }];
      const range = JSON.parse(p.time_range);
      ranges.push(range);
      return range.since <= '2026-12-01' && range.until >= '2026-12-01' ? [{ ad_id: 'a', date_start: '2026-12-01', spend: state.spend }] : [];
    },
    ads: async () => [{
      id: 'a', name: 'ad', effective_status: state.status, created_time: '2026-12-01T00:00:00+0700',
      campaign: { id: 'c', name: 'camp', effective_status: 'ACTIVE' },
      adset: { id: 's', name: 'set', effective_status: 'ACTIVE' },
    }],
  } as unknown as FacebookClient;
  return { client, ranges };
}

const at = (date: string) => new Date(`${date}T05:00:00Z`);

test('ngày bắt đầu tính lùi từ lần thành công gần nhất', () => {
  assert.equal(startDate('2026-12-20', 7, null), '2026-11-21');
  assert.equal(startDate('2026-12-20', 7, '2026-12-20'), '2026-12-14');
  assert.equal(startDate('2026-12-20', 7, '2026-12-05'), '2026-11-29');
});

test('gián đoạn hay lỗi nhiều ngày vẫn lấy bù; lỗi được ghi lại', async () => {
  const db = openDb(':memory:');
  trackAccounts(db, ['1']);
  const state = { status: 'ACTIVE', spend: '10', fail: false };
  const { client, ranges } = fake(state);
  await syncAccount(db, client, '1', 7, at('2026-12-05'));

  state.fail = true;
  await assert.rejects(syncAccount(db, client, '1', 7, at('2026-12-15')), /mất quyền/);
  assert.equal((listAccounts(db)[0] as { error: string }).error, 'mất quyền');

  state.fail = false;
  ranges.length = 0;
  await syncAccount(db, client, '1', 7, at('2026-12-20'));
  assert.equal(ranges[0].since, '2026-11-29');
  assert.equal(ranges.at(-1)!.until, '2026-12-20');
  assert.equal((listAccounts(db)[0] as { error: string | null }).error, null);
});

test('chỉ thêm ảnh chụp khi số hoặc trạng thái thay đổi', async () => {
  const db = openDb(':memory:');
  trackAccounts(db, ['1']);
  const state = { status: 'ACTIVE', spend: '10' };
  const { client } = fake(state);
  const count = () => db.prepare('SELECT COUNT(*) FROM snapshots').pluck().get();
  await syncAccount(db, client, '1', 7, at('2026-12-02'));
  await syncAccount(db, client, '1', 7, at('2026-12-03'));
  assert.equal(count(), 1);
  state.status = 'PAUSED';
  await syncAccount(db, client, '1', 7, at('2026-12-04'));
  state.spend = '12';
  await syncAccount(db, client, '1', 7, at('2026-12-05'));
  assert.equal(count(), 3);
});

test('tài khoản ngừng theo dõi không còn trong danh sách lấy', () => {
  const db = openDb(':memory:');
  trackAccounts(db, ['1', '2']);
  disableAccount(db, '1');
  assert.deepEqual(enabledAccounts(db), ['2']);
});
