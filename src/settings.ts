// Thiết lập có ba lớp (US-36; tỷ giá có ngày hiệu lực nên nằm riêng ở fx.ts): hệ thống (mặc định trong code) → nhóm (quản lý đặt) → cá nhân (từng người đặt).
// Giá trị đang dùng của một người là lớp cụ thể nhất đang có giá trị. Bảng `settings` chỉ lưu lớp nhóm và cá nhân.
import type Database from 'better-sqlite3';
import type { User } from './auth.ts';
import { DEFAULT_MIN_RATES, MIN_RATE_KEYS, type CutPoint, type FunnelRules } from './funnel.ts';
import { DEFAULT_THRESHOLDS, type Thresholds } from './rules.ts';

export type Layer = 'group' | 'user';
export type Source = 'system' | 'group' | 'user';

export type Definition = {
  key: string;
  kind: 'number' | 'integer';
  min: number;
  max: number;
  /** Đơn vị hiện cạnh ô nhập. */
  unit: string;
  /** Giá trị lớp hệ thống; null là chưa có (chưa có giá trị nào như vậy). */
  default: number | null;
  /** Cho phép từng người đặt riêng. Hiện mọi giá trị đều cho; để false thì chỉ quản lý đặt cho cả nhóm. */
  personal: boolean;
  /** Đã có tính năng dùng giá trị này chưa. false thì màn hình thiết lập báo "chưa áp dụng". */
  used: boolean;
  /** Giá trị chọn từ danh sách thay vì nhập số (nhãn nằm ở giao diện). */
  choices?: number[];
};

/** Mặc định lấy từ `rules.ts`, để có đúng một nơi giữ các con số này. */
const BASE: Definition[] = [
  { key: 'threshold.cpqcPercent', kind: 'number', min: 1, max: 1000, unit: '%', default: DEFAULT_THRESHOLDS.cpqcPercent, personal: true, used: true },
  { key: 'threshold.minDays', kind: 'integer', min: 1, max: 60, unit: 'days', default: DEFAULT_THRESHOLDS.minDays, personal: true, used: true },
  { key: 'threshold.minSpend', kind: 'number', min: 0, max: 1_000_000_000_000, unit: 'VND', default: DEFAULT_THRESHOLDS.minSpend, personal: true, used: true },
  // Điểm cắt giữa marketing và sale (US-05b): 1 = bắt đầu nhắn tin, 2 = khách trả lời lần 2. Chỉ quản lý đặt cho cả nhóm.
  { key: 'funnel.cutPoint', kind: 'integer', min: 1, max: 2, unit: '', default: 2, personal: false, used: true, choices: [1, 2] },
  // Ngưỡng tỷ lệ tối thiểu từng bước phễu (US-06b): bước thấp hơn thì tô đỏ. Ban đầu là phân vị 25 trên dữ liệu thật.
  ...Object.values(MIN_RATE_KEYS).map((key): Definition => ({ key, kind: 'number', min: 0, max: 100, unit: '%', default: DEFAULT_MIN_RATES[key], personal: true, used: true })),
];

export function definition(key: string): Definition | null {
  const base = BASE.find((d) => d.key === key);
  if (base) return base;
  return null;
}

export class SettingError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const GROUP_USER_ID = 0; // lớp nhóm không thuộc người nào

type Stored = { value: number; updatedAt: string; updatedBy: string | null };

function stored(db: Database.Database, key: string, layer: Layer, userId: number): Stored | null {
  const row = db
    .prepare(
      `SELECT s.value, s.updated_at AS updatedAt, u.email AS updatedBy FROM settings s LEFT JOIN users u ON u.id = s.updated_by
       WHERE s.key = ? AND s.layer = ? AND s.user_id = ?`,
    )
    .get(key, layer, layer === 'group' ? GROUP_USER_ID : userId) as Stored | undefined;
  return row ?? null;
}

/** Giá trị đang dùng của `userId` cho `key`, và nó đến từ lớp nào. Khoá không có trong danh sách thì ném lỗi. */
export function effective(db: Database.Database, key: string, userId: number): { value: number | null; source: Source } {
  const def = definition(key);
  if (!def) throw new SettingError(404, `Không có thiết lập ${key}`);
  const mine = def.personal ? stored(db, key, 'user', userId) : null;
  if (mine) return { value: mine.value, source: 'user' };
  const group = stored(db, key, 'group', userId);
  if (group) return { value: group.value, source: 'group' };
  return { value: def.default, source: 'system' };
}

export type SettingRow = Definition & {
  groupValue: number | null;
  groupUpdatedAt: string | null;
  groupUpdatedBy: string | null;
  userValue: number | null;
  userUpdatedAt: string | null;
  value: number | null;
  source: Source;
  canEditGroup: boolean;
  canEditUser: boolean;
};

/** Mọi thiết lập nhìn từ một người dùng: ba lớp, giá trị đang dùng, và lớp nào người này được sửa. */
export function listSettings(db: Database.Database, user: User): SettingRow[] {
  return BASE.map((d) => d.key).map((key) => {
    const def = definition(key)!;
    const group = stored(db, key, 'group', user.id);
    const mine = def.personal ? stored(db, key, 'user', user.id) : null;
    const now = effective(db, key, user.id);
    return {
      ...def,
      groupValue: group?.value ?? null, groupUpdatedAt: group?.updatedAt ?? null, groupUpdatedBy: group?.updatedBy ?? null,
      userValue: mine?.value ?? null, userUpdatedAt: mine?.updatedAt ?? null,
      value: now.value, source: now.source,
      canEditGroup: user.role === 'manager', canEditUser: def.personal,
    };
  });
}

/** Đặt (hoặc xoá, khi `value` là null) một giá trị ở lớp nhóm hoặc lớp cá nhân của chính người này. */
export function setSetting(db: Database.Database, user: User, input: { key: string; layer: Layer; value: number | null }, now: Date): void {
  const def = definition(input.key);
  if (!def) throw new SettingError(404, `Không có thiết lập ${input.key}`);
  if (input.layer === 'group' && user.role !== 'manager') throw new SettingError(403, 'Chỉ quản lý được đặt giá trị cho cả nhóm');
  if (input.layer === 'user' && !def.personal) throw new SettingError(403, 'Thiết lập này chỉ đặt cho cả nhóm, không đặt riêng từng người');
  const userId = input.layer === 'group' ? GROUP_USER_ID : user.id;
  if (input.value === null) {
    db.prepare('DELETE FROM settings WHERE key = ? AND layer = ? AND user_id = ?').run(input.key, input.layer, userId);
    return;
  }
  const v = input.value;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new SettingError(400, 'Giá trị phải là số');
  if (def.kind === 'integer' && !Number.isInteger(v)) throw new SettingError(400, 'Giá trị phải là số nguyên');
  if (v < def.min || v > def.max) throw new SettingError(400, `Giá trị phải từ ${def.min} đến ${def.max}`);
  db.prepare(
    `INSERT INTO settings (key, layer, user_id, value, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (key, layer, user_id) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
  ).run(input.key, input.layer, userId, v, now.toISOString(), user.id);
}


/** Ba ngưỡng đang dùng của một người (lớp cá nhân, rồi nhóm, rồi hệ thống). Để US-04 và US-05a gọi. */
export function thresholdsFor(db: Database.Database, userId: number): Thresholds {
  const get = (key: string, fallback: number) => effective(db, key, userId).value ?? fallback;
  return {
    cpqcPercent: get('threshold.cpqcPercent', DEFAULT_THRESHOLDS.cpqcPercent),
    minDays: get('threshold.minDays', DEFAULT_THRESHOLDS.minDays),
    minSpend: get('threshold.minSpend', DEFAULT_THRESHOLDS.minSpend),
  };
}

/** Điểm cắt marketing/sale của cả nhóm, để nhãn ở phễu (US-06b) đổi theo. */
export function cutPointFor(db: Database.Database, userId: number): CutPoint {
  return effective(db, 'funnel.cutPoint', userId).value === 1 ? 'first_message' : 'second_reply';
}

/** Điểm cắt và ngưỡng từng bước phễu đang dùng của một người, để tô đỏ và gắn nhãn marketing/sale ở phễu (US-06b). */
export function funnelRulesFor(db: Database.Database, userId: number): FunnelRules {
  return {
    cutPoint: cutPointFor(db, userId),
    minRates: Object.fromEntries(Object.values(MIN_RATE_KEYS).map((k) => [k, effective(db, k, userId).value ?? DEFAULT_MIN_RATES[k]])),
  };
}
