// Tỷ giá về VND có ngày hiệu lực (US-26). Tháng này một tỷ giá, tháng sau tỷ giá khác: mỗi ngày dùng tỷ giá có hiệu lực vào ngày đó.
import type Database from 'better-sqlite3';
import type { User } from './auth.ts';
import { SettingError } from './settings.ts';

export type FxPoint = { validFrom: string; rate: number };
/** Theo loại tiền, mỗi loại là danh sách tăng dần theo ngày hiệu lực. */
export type FxHistory = Record<string, FxPoint[]>;
export type FxEntry = FxPoint & { setAt: string; setBy: string | null };

const CURRENCY = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Hai loại tiền ngoài VND đã biết của nhóm (US-26); loại tiền khác tự hiện khi có TKQC dùng. */
const KNOWN = ['USD', 'THB'];

export function loadFx(db: Database.Database): FxHistory {
  const rows = db.prepare('SELECT currency, valid_from AS validFrom, rate FROM fx_rates ORDER BY currency, valid_from').all() as (FxPoint & { currency: string })[];
  const history: FxHistory = {};
  for (const { currency, ...point } of rows) (history[currency] ??= []).push(point);
  return history;
}

/**
 * Tỷ giá có hiệu lực vào `date` (YYYY-MM-DD): dòng mới nhất có ngày hiệu lực không sau `date`.
 * Ngày sớm hơn dòng đầu tiên dùng tỷ giá của dòng đầu tiên. Chưa có dòng nào thì null (không đoán).
 */
export function rateOn(points: FxPoint[] | undefined, date: string): number | null {
  if (!points?.length) return null;
  let found = points[0];
  for (const p of points) if (p.validFrom <= date) found = p;
  return found.rate;
}

function validDate(s: string): boolean {
  if (!DATE.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s; // loại 2026-02-30 (Date tự lùi sang 02-03)
}

/** Mọi loại tiền cần tỷ giá và lịch sử của từng loại, cho màn hình thiết lập. */
export function listFx(db: Database.Database): { currency: string; entries: FxEntry[] }[] {
  const accounts = db.prepare("SELECT DISTINCT currency FROM accounts WHERE currency IS NOT NULL AND currency != 'VND'").pluck().all() as string[];
  const saved = db.prepare('SELECT DISTINCT currency FROM fx_rates').pluck().all() as string[];
  const currencies = [...new Set([...KNOWN, ...accounts, ...saved])].filter((c) => CURRENCY.test(c) && c !== 'VND').sort();
  const entries = db
    .prepare('SELECT f.currency, f.valid_from AS validFrom, f.rate, f.set_at AS setAt, u.email AS setBy FROM fx_rates f LEFT JOIN users u ON u.id = f.set_by ORDER BY f.valid_from')
    .all() as (FxEntry & { currency: string })[];
  return currencies.map((currency) => ({ currency, entries: entries.filter((e) => e.currency === currency).map(({ currency: _c, ...e }) => e) }));
}

/** Quản lý thêm hoặc sửa một tỷ giá (cùng loại tiền, cùng ngày hiệu lực thì ghi đè), hoặc xoá khi `rate` là null. */
export function setFxRate(db: Database.Database, user: User, input: { currency: string; validFrom: string; rate: number | null }, now: Date): void {
  if (user.role !== 'manager') throw new SettingError(403, 'Chỉ quản lý được nhập tỷ giá');
  if (!CURRENCY.test(input.currency) || input.currency === 'VND') throw new SettingError(400, 'Loại tiền phải là mã 3 chữ cái hoa, khác VND');
  if (!validDate(input.validFrom)) throw new SettingError(400, 'Ngày hiệu lực không hợp lệ (cần dạng YYYY-MM-DD)');
  if (input.rate === null) {
    db.prepare('DELETE FROM fx_rates WHERE currency = ? AND valid_from = ?').run(input.currency, input.validFrom);
    return;
  }
  if (typeof input.rate !== 'number' || !Number.isFinite(input.rate) || input.rate <= 0 || input.rate > 1_000_000_000) {
    throw new SettingError(400, 'Tỷ giá phải là số lớn hơn 0');
  }
  db.prepare(
    `INSERT INTO fx_rates (currency, valid_from, rate, set_at, set_by) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (currency, valid_from) DO UPDATE SET rate = excluded.rate, set_at = excluded.set_at, set_by = excluded.set_by`,
  ).run(input.currency, input.validFrom, input.rate, now.toISOString(), user.id);
}
