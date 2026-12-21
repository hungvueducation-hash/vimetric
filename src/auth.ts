import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type Database from 'better-sqlite3';

export type Role = 'manager' | 'marketer';
export type User = { id: number; email: string; role: Role };

/** Phiên hết hạn khi không dùng quá chừng này ngày. */
export const SESSION_IDLE_DAYS = 7;
export const MIN_PASSWORD_LENGTH = 8;

const DAY_MS = 86_400_000;
// Chỉ ghi lại "lần dùng gần nhất" khi đã cũ hơn mốc này, để không ghi database ở mọi yêu cầu.
const TOUCH_AFTER_MS = 3_600_000;
const SCRYPT = { N: 16384, r: 8, p: 1 } as const;
const KEY_LENGTH = 64;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

/** Dạng lưu: scrypt:N:r:p:muối:băm (hex). Ghi cả tham số để sau này đổi độ khó vẫn kiểm tra được mật khẩu cũ. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, KEY_LENGTH, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('hex'), key.toString('hex')].join(':');
}

export function verifyPassword(password: string, stored: string): boolean {
  const [kind, n, r, p, salt, hash] = stored.split(':');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, Buffer.from(salt, 'hex'), expected.length, { N: Number(n), r: Number(r), p: Number(p) });
  return timingSafeEqual(actual, expected);
}

// Dùng khi không có người dùng, để đăng nhập sai email và sai mật khẩu tốn thời gian như nhau.
const DUMMY_HASH = hashPassword('không-phải-mật-khẩu-thật');

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Tạo người dùng. Ném lỗi nếu email sai dạng, mật khẩu ngắn, hoặc email đã có. */
export function createUser(db: Database.Database, input: { email: string; password: string; role: Role }, now: Date): User {
  const email = normalizeEmail(input.email);
  if (!isEmail(email)) throw new Error('Email không hợp lệ');
  if (input.password.length < MIN_PASSWORD_LENGTH) throw new Error(`Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự`);
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new Error('Email đã có tài khoản');
  const id = db
    .prepare('INSERT INTO users (email, password_hash, role, created_at) VALUES (?, ?, ?, ?)')
    .run(email, hashPassword(input.password), input.role, now.toISOString()).lastInsertRowid;
  return { id: Number(id), email, role: input.role };
}

/** Sai email hay sai mật khẩu đều trả null, không cho biết cái nào sai. Đúng thì trả mã phiên (chỉ hiện ở đây một lần). */
export function login(db: Database.Database, email: string, password: string, now: Date): { token: string; user: User } | null {
  const row = db.prepare('SELECT id, email, role, password_hash FROM users WHERE email = ?').get(normalizeEmail(email)) as
    | (User & { password_hash: string })
    | undefined;
  const ok = verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) return null;
  const token = randomBytes(32).toString('base64url');
  const at = now.toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(hashToken(token), row.id, at, at);
  return { token, user: { id: row.id, email: row.email, role: row.role } };
}

/** Người dùng của một mã phiên, hoặc null nếu mã sai, đã đăng xuất hoặc quá hạn. Mỗi lần dùng gia hạn thêm. */
export function sessionUser(db: Database.Database, token: string | undefined, now: Date): User | null {
  if (!token) return null;
  const row = db
    .prepare('SELECT u.id, u.email, u.role, s.last_seen_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?')
    .get(hashToken(token)) as (User & { last_seen_at: string }) | undefined;
  if (!row) return null;
  const idle = now.getTime() - new Date(row.last_seen_at).getTime();
  if (idle > SESSION_IDLE_DAYS * DAY_MS) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
    return null;
  }
  if (idle > TOUCH_AFTER_MS) db.prepare('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?').run(now.toISOString(), hashToken(token));
  return { id: row.id, email: row.email, role: row.role };
}

export const logout = (db: Database.Database, token: string) => db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token)).changes > 0;

/** Quản lý đặt lại mật khẩu cho một người. Mọi phiên đang đăng nhập của người đó bị huỷ. */
export function resetPassword(db: Database.Database, userId: number, newPassword: string): void {
  if (newPassword.length < MIN_PASSWORD_LENGTH) throw new Error(`Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự`);
  db.transaction(() => {
    const changed = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), userId).changes;
    if (!changed) throw new Error('Không có người dùng này');
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  })();
}

export const listUsers = (db: Database.Database) => db.prepare('SELECT id, email, role, created_at AS createdAt FROM users ORDER BY id').all();

export const userByEmail = (db: Database.Database, email: string) =>
  db.prepare('SELECT id, email, role FROM users WHERE email = ?').get(normalizeEmail(email)) as User | undefined;
