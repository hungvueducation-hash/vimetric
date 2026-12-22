import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyFilters, containsAll, parseFilters, serializeFilters, type Filter, type MetricGetter } from '../src/filter.ts';
import type { ReportRow } from '../src/report.ts';

const row = (id: string, name: string, spend: number | null, status = 'ACTIVE', flag?: string) => ({ id, name, spend, status, flag }) as unknown as ReportRow;
const rows = [row('1', 'Philippines Copy', 0), row('2', 'Thailand 1', 50_000, 'PAUSED'), row('3', 'Thailand 2', 200_000, 'ACTIVE', 'Cần tắt'), row('4', 'Vietnam', null)];
const getter: MetricGetter = (key) => (key === 'spend' ? (r) => (r as unknown as { spend: number | null }).spend : undefined);
const ids = (filters: Filter[]) => applyFilters(rows, 'ad', filters, getter).map((r) => r.id);

test('tên chứa tất cả các từ, không phân biệt hoa thường, không cần đúng thứ tự', () => {
  assert.equal(containsAll('Thailand 1', 'thai 1'), true);
  assert.equal(containsAll('Thailand 1', '1 THAILAND'), true);
  assert.equal(containsAll('Thailand 1', 'thailand 2'), false);
  assert.deepEqual(ids([{ type: 'name', text: 'thailand' }]), ['2', '3']);
});

test('ID chứa chuỗi gõ vào', () => assert.deepEqual(ids([{ type: 'id', text: ' 3 ' }]), ['3']));

test('chỉ số: lớn hơn, nhỏ hơn, trong khoảng, ngoài khoảng; dòng không có số không khớp', () => {
  assert.deepEqual(ids([{ type: 'metric', key: 'spend', op: 'gt', a: 0 }]), ['2', '3']);
  assert.deepEqual(ids([{ type: 'metric', key: 'spend', op: 'lt', a: 100_000 }]), ['1', '2']);
  assert.deepEqual(ids([{ type: 'metric', key: 'spend', op: 'between', a: 50_000, b: 200_000 }]), ['2', '3']);
  assert.deepEqual(ids([{ type: 'metric', key: 'spend', op: 'between', a: 200_000, b: 50_000 }]), ['2', '3'], 'đảo đầu cuối vẫn đúng');
  assert.deepEqual(ids([{ type: 'metric', key: 'spend', op: 'notBetween', a: 50_000, b: 200_000 }]), ['1']);
});

test('chỉ số lạ (khoá không có) thì không dòng nào khớp', () => assert.deepEqual(ids([{ type: 'metric', key: 'khong_co', op: 'gt', a: 0 }]), []));

test('trạng thái và verdict: là / không phải là', () => {
  assert.deepEqual(ids([{ type: 'status', not: false, values: ['ACTIVE'] }]), ['1', '3', '4']);
  assert.deepEqual(ids([{ type: 'status', not: true, values: ['ACTIVE'] }]), ['2']);
  assert.deepEqual(ids([{ type: 'flag', not: false, values: ['Cần tắt'] }]), ['3']);
  assert.deepEqual(ids([{ type: 'flag', not: true, values: ['Cần tắt'] }]), ['1', '2', '4'], 'dòng chưa có nhãn không bị coi là "Cần tắt"');
});

test('nhiều bộ lọc cùng áp dụng (AND); không bộ lọc thì giữ nguyên', () => {
  assert.deepEqual(ids([{ type: 'name', text: 'thailand' }, { type: 'status', not: false, values: ['ACTIVE'] }]), ['3']);
  assert.deepEqual(ids([]), ['1', '2', '3', '4']);
});

test('lưu vào URL rồi đọc lại ra đúng bộ lọc; chuỗi hỏng hay bộ lọc lạ bị bỏ qua', () => {
  const filters: Filter[] = [{ type: 'name', text: 'abc' }, { type: 'metric', key: 'spend', op: 'between', a: 1, b: 2 }, { type: 'flag', not: true, values: ['Đạt'] }];
  assert.deepEqual(parseFilters(serializeFilters(filters)), filters);
  assert.equal(serializeFilters([]), '');
  assert.deepEqual(parseFilters('khong phai json'), []);
  assert.deepEqual(parseFilters('{"a":1}'), []);
  assert.deepEqual(parseFilters(JSON.stringify([{ type: 'name', text: 'ok' }, { type: 'metric', key: 'x', op: 'bang', a: 1 }, { type: 'name', text: '  ' }, 5, null])), [{ type: 'name', text: 'ok' }]);
});

// Lọc theo số của cấp khác tab đang xem (như Facebook "Lượt hiển thị (Nhóm quảng cáo) > 0").
const node = (id: string, spend: number, campaignId: string | null, adsetId: string | null) => ({ id, name: id, spend, status: 'ACTIVE', accountId: 'A', campaignId, adsetId }) as unknown as ReportRow;
const campaigns = [node('c1', 500, null, null), node('c2', 5, null, null)];
const adsets = [node('s1', 300, 'c1', null), node('s2', 200, 'c1', null), node('s3', 5, 'c2', null)];
const ads = [node('a1', 100, 'c1', 's1'), node('a2', 1, 'c1', 's2'), node('a3', 1, 'c2', 's3')];
const others = { campaign: campaigns, adset: adsets, ad: ads };
const ofLevel = (rowsHere: ReportRow[], level: 'campaign' | 'adset' | 'ad', f: Filter) => applyFilters(rowsHere, level, [f], getter, others).map((r) => r.id);

test('lọc theo số của cấp trên: dòng khớp khi tổ tiên khớp', () => {
  const f: Filter = { type: 'metric', key: 'spend', level: 'campaign', op: 'gt', a: 100 };
  assert.deepEqual(ofLevel(adsets, 'adset', f), ['s1', 's2'], 'nhóm của chiến dịch c1 (spend 500)');
  assert.deepEqual(ofLevel(ads, 'ad', f), ['a1', 'a2']);
  const byAdset: Filter = { type: 'metric', key: 'spend', level: 'adset', op: 'gt', a: 250 };
  assert.deepEqual(ofLevel(ads, 'ad', byAdset), ['a1'], 'quảng cáo của nhóm s1');
});

test('lọc theo số của cấp dưới: dòng khớp khi có ít nhất một dòng con khớp', () => {
  const f: Filter = { type: 'metric', key: 'spend', level: 'ad', op: 'gt', a: 50 };
  assert.deepEqual(ofLevel(campaigns, 'campaign', f), ['c1'], 'chỉ c1 có quảng cáo chi trên 50');
  assert.deepEqual(ofLevel(adsets, 'adset', f), ['s1']);
});

test('cấp trùng tab hoặc không ghi cấp thì lọc theo số của chính dòng; chưa tải cấp khác thì tạm không lọc', () => {
  assert.deepEqual(ofLevel(adsets, 'adset', { type: 'metric', key: 'spend', level: 'adset', op: 'gt', a: 250 }), ['s1']);
  assert.deepEqual(ofLevel(adsets, 'adset', { type: 'metric', key: 'spend', op: 'gt', a: 250 }), ['s1']);
  assert.deepEqual(applyFilters(adsets, 'adset', [{ type: 'metric', key: 'spend', level: 'campaign', op: 'gt', a: 100 }], getter, {}).map((r) => r.id), ['s1', 's2', 's3']);
});

test('đọc lại bộ lọc cũ chưa có cấp vẫn được; cấp lạ bị bỏ', () => {
  assert.equal(parseFilters('[{"type":"metric","key":"spend","op":"gt","a":0}]').length, 1);
  assert.deepEqual(parseFilters('[{"type":"metric","key":"spend","level":"adset","op":"gt","a":0}]')[0], { type: 'metric', key: 'spend', level: 'adset', op: 'gt', a: 0 });
  assert.equal(parseFilters('[{"type":"metric","key":"spend","level":"xx","op":"gt","a":0}]').length, 0);
});

test('tên theo cấp: "Tên chiến dịch chứa ..." lọc nhóm và quảng cáo theo tên của chiến dịch cha; tên quảng cáo lọc ngược lên', () => {
  const named = (list: ReportRow[], names: Record<string, string>) => list.map((r) => ({ ...r, name: names[r.id] ?? r.id }) as ReportRow);
  const names = { c1: 'Thailand Sale', c2: 'Vietnam', a1: 'video 1', a2: 'anh 2', a3: 'video 3' };
  const o = { campaign: named(campaigns, names), adset: named(adsets, names), ad: named(ads, names) };
  const ids = (rowsHere: ReportRow[], level: 'campaign' | 'adset' | 'ad', f: Filter) => applyFilters(named(rowsHere, names), level, [f], getter, o).map((r) => r.id);
  assert.deepEqual(ids(adsets, 'adset', { type: 'name', level: 'campaign', text: 'thai' }), ['s1', 's2']);
  assert.deepEqual(ids(ads, 'ad', { type: 'name', level: 'campaign', text: 'vietnam' }), ['a3']);
  assert.deepEqual(ids(campaigns, 'campaign', { type: 'name', level: 'ad', text: 'video' }), ['c1', 'c2'], 'c1 có a1, c2 có a3');
  assert.deepEqual(ids(campaigns, 'campaign', { type: 'name', level: 'ad', text: 'anh' }), ['c1']);
  assert.deepEqual(ids(adsets, 'adset', { type: 'name', text: 's1' }), ['s1'], 'không ghi cấp: tên của chính dòng');
  assert.deepEqual(parseFilters('[{"type":"name","text":"x","level":"campaign"}]').length, 1);
  assert.deepEqual(parseFilters('[{"type":"name","text":"x","level":"zz"}]').length, 0);
});
