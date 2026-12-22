import { LEVELS, type Level, type ReportRow } from './report.ts';

/**
 * Bộ lọc của ô tìm kiếm (US-37), theo Facebook Ads Manager: nhiều bộ lọc cùng áp dụng (AND), dùng chung mọi tab cấp.
 * Chỉ số có 4 toán tử như Facebook (không có "bằng"); trường danh mục có "là / không phải là".
 */
export const OPS = ['gt', 'lt', 'between', 'notBetween'] as const;
export type Op = (typeof OPS)[number];

export type Filter =
  /** `level`: tên của cấp nào (như Facebook "Tên chiến dịch chứa tất cả ..."); thiếu thì là cấp của tab đang xem. */
  | { type: 'name'; text: string; level?: Level }
  | { type: 'id'; text: string }
  /** `level`: số của cấp nào được đem ra so (như Facebook "Lượt hiển thị (Nhóm quảng cáo) > 0"), có thể khác tab đang xem. Thiếu thì là cấp của tab đang xem. */
  | { type: 'metric'; key: string; level?: Level; op: Op; a: number; b?: number }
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

const rank = (l: Level) => LEVELS.indexOf(l);
/** Mã của dòng ở cấp `target` (cấp đó cao hơn hoặc bằng cấp của dòng): chính nó, hoặc tổ tiên của nó. */
const idAt = (row: ReportRow, rowLevel: Level, target: Level) =>
  target === rowLevel ? row.id : target === 'account' ? row.accountId : target === 'campaign' ? row.campaignId : target === 'adset' ? row.adsetId : null;

/** Số liệu đã tải của các cấp khác tab đang xem (đã quy đổi VND như bảng), để lọc theo số của cấp khác. */
export type OtherLevels = Partial<Record<Level, ReportRow[]>>;

const valueTest = (f: Extract<Filter, { type: 'metric' }>, get: (row: ReportRow) => number | null | undefined) => (row: ReportRow) => {
  const v = get(row);
  if (v === null || v === undefined || Number.isNaN(v)) return false;
  const b = f.b ?? f.a;
  const [lo, hi] = f.a <= b ? [f.a, b] : [b, f.a];
  if (f.op === 'gt') return v > f.a;
  if (f.op === 'lt') return v < f.a;
  const inside = v >= lo && v <= hi;
  return f.op === 'between' ? inside : !inside;
};

/**
 * Đem phép kiểm tra `check` (làm trên dòng của cấp `target`) áp cho các dòng của cấp `level`.
 * Cùng cấp: kiểm tra chính dòng. Cấp cao hơn: dòng khớp khi tổ tiên khớp. Cấp thấp hơn: dòng khớp khi có ít nhất một dòng con khớp (như Facebook).
 * Chưa tải xong số của cấp đó thì tạm không lọc.
 */
function atLevel(check: (row: ReportRow) => boolean, target: Level, level: Level, others: OtherLevels): (row: ReportRow) => boolean {
  if (target === level) return check;
  const source = others[target];
  if (!source) return () => true;
  const deeper = rank(target) > rank(level);
  const hit = new Set<string>();
  for (const r of source) {
    if (!check(r)) continue;
    const id = deeper ? idAt(r, target, level) : r.id;
    if (id) hit.add(id);
  }
  return deeper ? (r) => hit.has(r.id) : (r) => {
    const id = idAt(r, level, target);
    return id !== null && hit.has(id);
  };
}

function test(f: Filter, level: Level, getter: MetricGetter, others: OtherLevels): (row: ReportRow) => boolean {
  if (f.type === 'name') return atLevel((r) => containsAll(r.name, f.text), f.level ?? level, level, others);
  if (f.type === 'id') return (r) => r.id.toLowerCase().includes(f.text.trim().toLowerCase());
  if (f.type === 'status' || f.type === 'flag') {
    return (r) => {
      const v = f.type === 'status' ? statusOf(r) : r.flag;
      const has = v !== undefined && f.values.includes(v);
      return f.not ? !has : has;
    };
  }
  const get = getter(f.key);
  if (!get) return () => false;
  return atLevel(valueTest(f, get), f.level ?? level, level, others);
}

export function applyFilters(rows: ReportRow[], level: Level, filters: Filter[], getter: MetricGetter, others: OtherLevels = {}) {
  if (!filters.length) return rows;
  const tests = filters.map((f) => test(f, level, getter, others));
  return rows.filter((r) => tests.every((t) => t(r)));
}

/** Lưu trong URL (`?filter=`) để tải lại hay gửi link vẫn còn, như Facebook. */
export const serializeFilters = (filters: Filter[]) => (filters.length ? JSON.stringify(filters) : '');

const isFilter = (f: unknown): f is Filter => {
  if (typeof f !== 'object' || f === null) return false;
  const o = f as Record<string, unknown>;
  if (o.type === 'name' || o.type === 'id') return typeof o.text === 'string' && o.text.trim() !== '' && (o.type === 'id' || o.level === undefined || LEVELS.includes(o.level as Level));
  if (o.type === 'status' || o.type === 'flag') return typeof o.not === 'boolean' && Array.isArray(o.values) && o.values.every((v) => typeof v === 'string');
  if (o.type === 'metric') return typeof o.key === 'string' && (o.level === undefined || LEVELS.includes(o.level as Level)) && OPS.includes(o.op as Op) && Number.isFinite(o.a) && (o.b === undefined || Number.isFinite(o.b));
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
