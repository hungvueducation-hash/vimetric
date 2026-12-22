import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AdInfo } from '../src/connectors/facebook.ts';
import { openDb, saveAccount, type DayRow } from '../src/db.ts';
import { MIN_RATE_KEYS } from '../src/funnel.ts';
import { emptyMetrics } from '../src/metrics.ts';
import { MIN_ADS_FOR_SUGGESTION, suggestMinRates } from '../src/suggest.ts';

const LINK = 'actions.link_click';
const WELCOME = 'actions.onsite_conversion.messaging_welcome_message_view';

/** n quảng cáo, quảng cáo thứ i có i link_click trên 100.000 impressions mỗi ngày (tỷ lệ 0,001 × i %), welcome luôn 50% link_click. */
function build(n: number) {
  const ads: AdInfo[] = [];
  const daily: DayRow[] = [];
  for (let i = 1; i <= n; i++) {
    ads.push({ id: `a${i}`, name: `ad ${i}`, effective_status: 'ACTIVE', created_time: '2026-11-01T00:00:00+0700', campaign: { id: 'c', name: 'c', effective_status: 'ACTIVE' }, adset: { id: 's', name: 's', effective_status: 'ACTIVE' } });
    daily.push({ ...emptyMetrics(), spend: 1, impressions: 100_000, adId: `a${i}`, date: '2026-12-01', extra: { [LINK]: i * 100, [WELCOME]: i * 50 } });
  }
  const db = openDb(':memory:');
  saveAccount(db, { account: { account_id: '1', name: 'TK', currency: 'VND', timezone_name: 'Asia/Ho_Chi_Minh' }, ads, daily, since: '2026-11-01', until: '2026-12-31' }, '2026-12-31T00:00:00Z');
  return db;
}

test('đề xuất là phân vị 25 của tỷ lệ từng quảng cáo, làm tròn 0,1', () => {
  const s = suggestMinRates(build(40), '2026-11-01', '2026-12-31');
  // tỷ lệ link/impressions của ad i = 0,1 × i %; 40 ad, phân vị 25 nằm ở vị trí 9,75 → 0,1 × 10,75 = 1,075 → 1,1
  assert.deepEqual(s[MIN_RATE_KEYS[LINK]], { ads: 40, value: 1.1 });
  // welcome/link luôn 50%, quảng cáo nào có link_click >= 100 đều đủ lượng (i × 100 >= 100)
  assert.deepEqual(s[MIN_RATE_KEYS[WELCOME]], { ads: 40, value: 50 });
});

test('ít quảng cáo đủ lượng hơn mức tối thiểu thì không đề xuất, vẫn báo số quảng cáo', () => {
  const s = suggestMinRates(build(MIN_ADS_FOR_SUGGESTION - 1), '2026-11-01', '2026-12-31');
  assert.deepEqual(s[MIN_RATE_KEYS[LINK]], { ads: MIN_ADS_FOR_SUGGESTION - 1, value: null });
});

test('ngoài khoảng ngày thì không tính; quảng cáo chưa đủ lượng ở bước trước bị loại', () => {
  const none = suggestMinRates(build(40), '2026-01-01', '2026-01-31');
  assert.deepEqual(none[MIN_RATE_KEYS[LINK]], { ads: 0, value: null });
  // connection/welcome: welcome = i × 50 >= 50 đủ lượng nhưng không ad nào có connection → tỷ lệ 0 với ad đủ lượng
  const s = suggestMinRates(build(40), '2026-11-01', '2026-12-31');
  assert.equal(s[MIN_RATE_KEYS['actions.onsite_conversion.total_messaging_connection']].value, 0);
});
