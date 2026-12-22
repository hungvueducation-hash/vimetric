import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyFilters, containsAll, parseFilters, serializeFilters, type Filter, type MetricGetter } from '../src/filter.ts';
import type { ReportRow } from '../src/report.ts';

const row = (id: string, name: string, spend: number | null, status = 'ACTIVE', flag?: string) => ({ id, name, spend, status, flag }) as unknown as ReportRow;
const rows = [row('1', 'Philippines Copy', 0), row('2', 'Thailand 1', 50_000, 'PAUSED'), row('3', 'Thailand 2', 200_000, 'ACTIVE', 'Cần tắt'), row('4', 'Vietnam', null)];
const getter: MetricGetter = (key) => (key === 'spend' ? (r) => (r as unknown as { spend: number | null }).spend : undefined);
const ids = (filters: Filter[]) => applyFilters(rows, filters, getter).map((r) => r.id);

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
