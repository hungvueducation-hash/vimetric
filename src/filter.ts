import type { ReportRow } from './report.ts';

/**
 * Bộ lọc của ô tìm kiếm (US-37), theo Facebook Ads Manager: nhiều bộ lọc cùng áp dụng (AND), dùng chung mọi tab cấp.
 * Chỉ số có 4 toán tử như Facebook (không có "bằng"); trường danh mục có "là / không phải là".
 */
export const OPS = ['gt', 'lt', 'between', 'notBetween'] as const;
export type Op = (typeof OPS)[number];

export type Filter =
  | { type: 'name'; text: string }
  | { type: 'id'; text: string }
  | { type: 'metric'; key: string; op: Op; a: number; b?: number }
  | { type: 'status'; not: boolean; values: string[] }
  | { type: 'flag'; not: boolean; values: string[] };

/** Cách lấy số của một cột theo khoá; null là dòng không có số (không khớp mọi bộ lọc chỉ số, giống Facebook). */
export type MetricGetter = (key: string) => ((row: ReportRow) => number | null) | undefined;

/** "Chứa tất cả": mọi từ gõ vào đều phải có trong chuỗi, không phân biệt hoa thường, không cần đúng thứ tự. */
export const containsAll = (value: string, text: string) => {
  const hay = value.toLowerCase();
  return text.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
};

/** Trạng thái chỉ chia hai: ACTIVE và còn lại (như cột Active/Off của bảng). */
export const statusOf = (row: ReportRow) => (row.status === 'ACTIVE' ? 'ACTIVE' : 'OFF');

export function matches(row: ReportRow, f: Filter, getter: MetricGetter): boolean {
  if (f.type === 'name') return containsAll(row.name, f.text);
  if (f.type === 'id') return row.id.toLowerCase().includes(f.text.trim().toLowerCase());
  if (f.type === 'status' || f.type === 'flag') {
    const v = f.type === 'status' ? statusOf(row) : row.flag;
    const has = v !== undefined && f.values.includes(v);
    return f.not ? !has : has;
  }
  const v = getter(f.key)?.(row);
  if (v === null || v === undefined || Number.isNaN(v)) return false;
  const b = f.b ?? f.a;
  const [lo, hi] = f.a <= b ? [f.a, b] : [b, f.a];
  if (f.op === 'gt') return v > f.a;
  if (f.op === 'lt') return v < f.a;
  const inside = v >= lo && v <= hi;
  return f.op === 'between' ? inside : !inside;
}

export const applyFilters = (rows: ReportRow[], filters: Filter[], getter: MetricGetter) => (filters.length ? rows.filter((r) => filters.every((f) => matches(r, f, getter))) : rows);

/** Lưu trong URL (`?filter=`) để tải lại hay gửi link vẫn còn, như Facebook. */
export const serializeFilters = (filters: Filter[]) => (filters.length ? JSON.stringify(filters) : '');

const isFilter = (f: unknown): f is Filter => {
  if (typeof f !== 'object' || f === null) return false;
  const o = f as Record<string, unknown>;
  if (o.type === 'name' || o.type === 'id') return typeof o.text === 'string' && o.text.trim() !== '';
  if (o.type === 'status' || o.type === 'flag') return typeof o.not === 'boolean' && Array.isArray(o.values) && o.values.every((v) => typeof v === 'string');
  if (o.type === 'metric') return typeof o.key === 'string' && OPS.includes(o.op as Op) && Number.isFinite(o.a) && (o.b === undefined || Number.isFinite(o.b));
  return false;
};

/** Chuỗi hỏng hay lạ thì bỏ qua phần hỏng, không làm vỡ trang. */
export function parseFilters(text: string | null | undefined): Filter[] {
  if (!text) return [];
  try {
    const data: unknown = JSON.parse(text);
    return Array.isArray(data) ? data.filter(isFilter) : [];
  } catch {
    return [];
  }
}
