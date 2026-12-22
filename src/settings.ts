// Thiết lập có ba lớp (US-36): hệ thống (mặc định trong code) → nhóm (quản lý đặt) → cá nhân (từng người đặt).
// Giá trị đang dùng của một người là lớp cụ thể nhất đang có giá trị. Bảng `settings` chỉ lưu lớp nhóm và cá nhân.
import type Database from 'better-sqlite3';
import type { User } from './auth.ts';
import { DEFAULT_THRESHOLDS } from './rules.ts';

export type Layer = 'group' | 'user';
export type Source = 'system' | 'group' | 'user';

export type Definition = {
  key: string;
  kind: 'number' | 'integer';
  min: number;
  max: number;
  /** Đơn vị hiện cạnh ô nhập. */
  unit: string;
  /** Giá trị lớp hệ thống; null là chưa có (ví dụ tỷ giá: quản lý phải nhập). */
  default: number | null;
  /** Cho phép từng người đặt riêng. Tỷ giá là của cả nhóm nên không cho. */
  personal: boolean;
  /** Đã có tính năng dùng giá trị này chưa. false thì màn hình thiết lập báo "chưa áp dụng". */
  used: boolean;
};

/** Mặc định lấy từ `rules.ts`, để có đúng một nơi giữ các con số này. */
const BASE: Definition[] = [
  { key: 'threshold.cpqcPercent', kind: 'number', min: 1, max: 1000, unit: '%', default: DEFAULT_THRESHOLDS.cpqcPercent, personal: true, used: false },
  { key: 'threshold.minDays', kind: 'integer', min: 1, max: 60, unit: 'days', default: DEFAULT_THRESHOLDS.minDays, personal: true, used: false },
  { key: 'threshold.aovMultiple', kind: 'number', min: 0.1, max: 100, unit: '× avg order', default: DEFAULT_THRESHOLDS.aovMultiple, personal: true, used: false },
];

/** Tỷ giá quy đổi về VND cho một loại tiền (US-26 phần 2): chỉ quản lý đặt, chưa có mặc định. */
export const FX_KEY = /^fx\.[A-Z]{3}$/;
/** Hai loại tiền ngoài VND đã biết của nhóm (US-26); loại tiền khác tự hiện khi có TKQC dùng. */
const KNOWN_CURRENCIES = ['USD', 'THB'];

export function definition(key: string): Definition | null {
  const base = BASE.find((d) => d.key === key);
  if (base) return base;
  if (FX_KEY.test(key)) return { key, kind: 'number', min: 0.000001, max: 1_000_000_000, unit: 'VND', default: null, personal: false, used: true };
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
  const currencies = db.prepare("SELECT DISTINCT currency FROM accounts WHERE currency IS NOT NULL AND currency != 'VND'").pluck().all() as string[];
  const savedFx = (db.prepare("SELECT DISTINCT key FROM settings WHERE key LIKE 'fx.%'").pluck().all() as string[]).map((k) => k.slice(3));
  const fxKeys = [...new Set([...KNOWN_CURRENCIES, ...currencies, ...savedFx])].map((c) => `fx.${c}`).filter((k) => FX_KEY.test(k)).sort();
  return [...BASE.map((d) => d.key), ...fxKeys].map((key) => {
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

/** Tỷ giá về VND của nhóm, cho báo cáo (US-26). Chỉ lớp nhóm vì tỷ giá không đặt riêng từng người. */
export function fxRates(db: Database.Database): Record<string, number> {
  const rows = db.prepare("SELECT key, value FROM settings WHERE layer = 'group' AND key LIKE 'fx.%'").all() as { key: string; value: number }[];
  return Object.fromEntries(rows.filter((r) => FX_KEY.test(r.key)).map((r) => [r.key.slice(3), r.value]));
}
