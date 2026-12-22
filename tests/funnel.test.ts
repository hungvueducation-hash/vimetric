import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyMetrics } from '../src/metrics.ts';
import { funnelOf } from '../src/funnel.ts';
import type { ReportRow } from '../src/report.ts';

const row = (x: Partial<ReportRow> & { extra?: Record<string, number> }): ReportRow =>
  ({ ...emptyMetrics(), id: 'r', name: 'r', currency: 'VND', status: '', accountId: '1', campaignId: null, adsetId: null, adCount: 1, spendVnd: 0, revenueVnd: null, extra: {}, moneyVnd: {}, ...x }) as ReportRow;
const CLICK = 'actions.link_click';
const MESS = 'actions.onsite_conversion.total_messaging_connection';
const D2 = 'actions.onsite_conversion.messaging_user_depth_2_message_send';
const BUY = 'actions.omni_purchase';

test('phễu: mỗi bước có số, % so với bước trước và so với hiển thị, chi phí mỗi bước', () => {
  const f = funnelOf([row({ impressions: 10_000, spend: 1_000_000, extra: { [CLICK]: 500, [MESS]: 100, [D2]: 50, [BUY]: 5 } })]);
  const by = Object.fromEntries(f.steps.map((s) => [s.field, s]));
  assert.equal(by[CLICK].fromPrevious, 5);
  assert.equal(by[MESS].fromPrevious, 20);
  assert.equal(by[D2].fromPrevious, 50);
  assert.equal(by[BUY].fromPrevious, 10);
  assert.equal(by[BUY].fromTop, 0.05);
  assert.equal(by[MESS].costPer, 10_000);
  assert.equal(f.currency, 'VND');
});

test('bước Facebook không trả số là "chưa có dữ liệu" (null), khác với 0; % tính so với bước gần nhất phía trên có số', () => {
  const f = funnelOf([row({ impressions: 1_000, spend: 100, extra: { [CLICK]: 50, [D2]: 0, [BUY]: 3 } })]);
  const by = Object.fromEntries(f.steps.map((s) => [s.field, s]));
  assert.equal(by['actions.onsite_conversion.messaging_welcome_message_view'].value, null);
  assert.equal(by[MESS].value, null);
  assert.equal(by[MESS].fromPrevious, null, 'bước thiếu số thì không có %');
  assert.equal(by[D2].value, 0, 'có số và bằng 0');
  assert.deepEqual([by[D2].previousField, by[D2].fromPrevious], [CLICK, 0], 'bước liền trước thiếu số nên so với bước bấm');
  assert.equal(by[BUY].fromPrevious, null, 'mốc là bước có số 0, không chia cho 0');
  assert.equal(by[D2].costPer, null, 'số 0 thì không có chi phí mỗi bước');
});

test('bước sau lớn hơn bước trước: hiện đúng số thật, % lớn hơn 100', () => {
  const f = funnelOf([row({ impressions: 1_000, spend: 100, extra: { [CLICK]: 20, [MESS]: 30 } })]);
  assert.equal(f.steps.find((s) => s.field === MESS)!.fromPrevious, 150);
});

test('cộng nhiều dòng; khác loại tiền thì không có chi phí mỗi bước', () => {
  const a = row({ impressions: 1_000, spend: 100, extra: { [CLICK]: 10 } });
  const b = row({ impressions: 3_000, spend: 300, extra: { [CLICK]: 30 } });
  const sum = funnelOf([a, b]);
  assert.equal(sum.steps[1].value, 40);
  assert.equal(sum.steps[1].costPer, 10);
  const mixed = funnelOf([a, row({ currency: 'USD', impressions: 1_000, spend: 5, extra: { [CLICK]: 10 } })]);
  assert.equal(mixed.steps[1].value, 20);
  assert.deepEqual([mixed.steps[1].costPer, mixed.spend, mixed.currency], [null, null, null]);
  assert.equal(funnelOf([]).steps[0].value, 0, 'không có dòng nào: hiển thị 0, các bước khác chưa có dữ liệu');
  assert.equal(funnelOf([]).steps[1].value, null);
});
