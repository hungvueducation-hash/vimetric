import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toExtra, type AdInfo, type InsightRow } from '../src/connectors/facebook.ts';
import { openDb, saveAccount, type AccountData, type DayRow } from '../src/db.ts';
import type { FxHistory } from '../src/fx.ts';
import { emptyMetrics } from '../src/metrics.ts';
import { buildReport, toVnd } from '../src/report.ts';

test('toExtra: tên khoá theo trường Facebook, chỉ trường có trả về', () => {
  const row: InsightRow = {
    inline_post_engagement: '12', social_spend: '0.5',
    outbound_clicks: [{ action_type: 'outbound_click', value: '7' }],
    video_play_actions: [{ action_type: 'video_view', value: '100' }],
    video_p25_watched_actions: [{ action_type: 'video_view', value: '40' }],
    video_avg_time_watched_actions: [{ action_type: 'video_view', value: '3.5' }],
    actions: [{ action_type: 'link_click', value: '9' }, { action_type: 'omni_purchase', value: '2' }],
    action_values: [{ action_type: 'omni_purchase', value: '300' }],
  };
  assert.deepEqual(toExtra(row), {
    inline_post_engagement: 12, social_spend: 0.5, outbound_clicks: 7, video_play_actions: 100, video_p25_watched_actions: 40,
    'actions.link_click': 9, 'actions.omni_purchase': 2, 'action_values.omni_purchase': 300, video_watch_seconds: 350,
  });
  assert.deepEqual(toExtra({}), {}, 'Facebook không trả trường nào thì không có khoá, không ghi 0');
});

const ad: AdInfo = {
  id: 'a1', name: 'ad 1', effective_status: 'ACTIVE', created_time: '2026-11-01T00:00:00+0700',
  campaign: { id: 'c1', name: 'camp', effective_status: 'ACTIVE' }, adset: { id: 's1', name: 'set', effective_status: 'ACTIVE' },
};
const day = (date: string, spend: number, extra?: Record<string, number>): DayRow => ({ ...emptyMetrics(), spend, adId: 'a1', date, extra });
function build(currency: string, daily: DayRow[]) {
  const db = openDb(':memory:');
  const data: AccountData = { account: { account_id: '1', name: 'TK', currency, timezone_name: 'Asia/Ho_Chi_Minh' }, ads: [ad], daily, since: '2026-11-01', until: '2026-12-31' };
  saveAccount(db, data, '2026-12-31T00:00:00Z');
  return db;
}
const q = { level: 'ad' as const, since: '2026-11-01', until: '2026-12-31' };

test('số cộng được cộng qua ngày; ngày chưa lấy lại (không có extra) thì không có khoá', () => {
  const db = build('VND', [day('2026-11-05', 100, { 'actions.link_click': 4 }), day('2026-11-06', 100, { 'actions.link_click': 6, outbound_clicks: 2 }), day('2026-11-07', 100)]);
  const [row] = buildReport(db, q).rows;
  assert.deepEqual(row.extra, { 'actions.link_click': 10, outbound_clicks: 2 });
  assert.deepEqual(buildReport(db, q).extraKeys, ['actions.link_click', 'outbound_clicks']);
});

test('quy đổi VND từng ngày cho action_values.* và social_spend; toVnd gộp vào extra; lượt đếm không đổi', () => {
  const fx: FxHistory = { USD: [{ validFrom: '2026-01-01', rate: 25_000 }, { validFrom: '2026-12-01', rate: 26_000 }] };
  const db = build('USD', [
    day('2026-11-30', 10, { 'action_values.omni_checkout': 100, social_spend: 1, 'actions.link_click': 5 }),
    day('2026-12-01', 10, { 'action_values.omni_checkout': 100, social_spend: 1, 'actions.link_click': 5 }),
  ]);
  const [row] = buildReport(db, { ...q, fx }).rows;
  assert.equal(row.extra['action_values.omni_checkout'], 200, 'số gốc USD');
  assert.equal(row.moneyVnd['action_values.omni_checkout'], 100 * 25_000 + 100 * 26_000);
  const v = toVnd(row);
  assert.equal(v.extra['action_values.omni_checkout'], 5_100_000);
  assert.equal(v.extra.social_spend, 25_000 + 26_000);
  assert.equal(v.extra['actions.link_click'], 10, 'lượt đếm không quy đổi');
  const noRate = buildReport(db, q).rows[0];
  assert.deepEqual(noRate.moneyVnd, {}, 'thiếu tỷ giá thì không quy đổi');
  assert.equal(toVnd(noRate).currency, 'USD');
});
