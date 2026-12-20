import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FacebookClient, toMetrics, usagePercent } from '../src/connectors/facebook.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

test('doanh thu thiếu là null, không phải 0', () => {
  const m = toMetrics({ spend: '10.5', actions: [{ action_type: 'omni_purchase', value: '2' }] });
  assert.equal(m.spend, 10.5);
  assert.equal(m.orders, 2);
  assert.equal(m.revenue, null);
});

test('đi hết các trang, chỉ dùng GET', async () => {
  const methods: string[] = [];
  const client = new FacebookClient('t', 'v24.0', async (url, init) => {
    methods.push(init!.method!);
    return String(url).includes('page2') ? json({ data: [{ ad_id: '2' }] }) : json({ data: [{ ad_id: '1' }], paging: { next: 'https://x/page2' } });
  });
  assert.equal((await client.insights('1', {})).length, 2);
  assert.deepEqual(methods, ['GET', 'GET']);
});

test('bị giới hạn thì thử lại; lỗi quyền thì dừng ngay', async () => {
  let calls = 0;
  const limited = new FacebookClient('secret', 'v24.0', async () => (++calls === 1 ? json({ error: { code: 17 } }, 400) : json({ data: [] })), async () => {});
  await limited.insights('1', {});
  assert.equal(calls, 2);

  calls = 0;
  const denied = new FacebookClient('secret', 'v24.0', async () => (calls++, json({ error: { code: 200, message: 'no access' } }, 403)), async () => {});
  await assert.rejects(denied.insights('1', {}), (e: Error) => e.message.includes('no access') && !e.message.includes('secret'));
  assert.equal(calls, 1);
});

test('đọc phần trăm hạn ngạch', () => {
  assert.equal(usagePercent('{"1":[{"call_count":10,"total_cputime":80,"total_time":5}]}'), 80);
  assert.equal(usagePercent(null), 0);
});
