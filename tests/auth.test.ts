import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createUser, hashPassword, listUsers, login, logout, resetPassword, SESSION_IDLE_DAYS, sessionUser, verifyPassword } from '../src/auth.ts';
import { openDb } from '../src/db.ts';

const day = (n: number) => new Date(Date.UTC(2026, 11, 21) + n * 86_400_000);
const PASSWORD = 'mat-khau-dai-du';

function setup() {
  const db = openDb(':memory:');
  const manager = createUser(db, { email: ' Hung@Example.com ', password: PASSWORD, role: 'manager' }, day(0));
  return { db, manager };
}

test('mật khẩu đúng thì khớp, sai thì không; mỗi lần băm ra chuỗi khác', () => {
  const a = hashPassword(PASSWORD);
  assert.equal(verifyPassword(PASSWORD, a), true);
  assert.equal(verifyPassword('sai-mat-khau', a), false);
  assert.notEqual(a, hashPassword(PASSWORD));
  assert.ok(!a.includes(PASSWORD));
  assert.equal(verifyPassword(PASSWORD, 'khong-phai-dinh-dang'), false);
});

test('tạo người dùng: email về chữ thường, không lưu mật khẩu thô, kiểm tra đầu vào', () => {
  const { db, manager } = setup();
  assert.equal(manager.email, 'hung@example.com');
  assert.equal(manager.role, 'manager');
  const stored = db.prepare('SELECT password_hash FROM users').pluck().get() as string;
  assert.ok(stored.startsWith('scrypt:') && !stored.includes(PASSWORD));
  assert.throws(() => createUser(db, { email: 'HUNG@example.com', password: PASSWORD, role: 'marketer' }, day(0)), /đã có tài khoản/);
  assert.throws(() => createUser(db, { email: 'khong-phai-email', password: PASSWORD, role: 'marketer' }, day(0)), /Email/);
  assert.throws(() => createUser(db, { email: 'b@example.com', password: 'ngan', role: 'marketer' }, day(0)), /ít nhất/);
  assert.throws(() => db.prepare("INSERT INTO users (email, password_hash, role, created_at) VALUES ('x@y.vn', 'h', 'admin', 'now')").run());
});

test('đăng nhập đúng được mã phiên; sai email và sai mật khẩu đều bị từ chối', () => {
  const { db } = setup();
  const ok = login(db, 'HUNG@example.com', PASSWORD, day(0));
  assert.ok(ok);
  assert.equal(ok.user.role, 'manager');
  assert.equal(login(db, 'hung@example.com', 'sai-mat-khau', day(0)), null);
  assert.equal(login(db, 'nguoi-la@example.com', PASSWORD, day(0)), null);
  assert.equal(db.prepare('SELECT COUNT(*) FROM sessions').pluck().get(), 1);
});

test('mã phiên không nằm trong database, chỉ có bản băm', () => {
  const { db } = setup();
  const { token } = login(db, 'hung@example.com', PASSWORD, day(0))!;
  const stored = db.prepare('SELECT token_hash FROM sessions').pluck().get() as string;
  assert.notEqual(stored, token);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM sessions').all()).includes(token));
});

test('phiên: mã đúng ra người dùng, mã sai hoặc thiếu thì không', () => {
  const { db, manager } = setup();
  const { token } = login(db, 'hung@example.com', PASSWORD, day(0))!;
  assert.deepEqual(sessionUser(db, token, day(1)), manager);
  assert.equal(sessionUser(db, 'ma-gia', day(1)), null);
  assert.equal(sessionUser(db, undefined, day(1)), null);
});

test(`phiên hết hạn sau ${SESSION_IDLE_DAYS} ngày không dùng; dùng thì được gia hạn`, () => {
  const { db } = setup();
  const { token } = login(db, 'hung@example.com', PASSWORD, day(0))!;
  assert.ok(sessionUser(db, token, day(6)), 'ngày 6 còn hạn, và gia hạn từ đây');
  assert.ok(sessionUser(db, token, day(12)), 'cách lần dùng gần nhất 6 ngày, vẫn còn hạn');
  assert.equal(sessionUser(db, token, day(20)), null, 'cách 8 ngày thì hết hạn');
  assert.equal(sessionUser(db, token, day(20)), null);
  assert.equal(db.prepare('SELECT COUNT(*) FROM sessions').pluck().get(), 0, 'phiên hết hạn bị xoá');
});

test('đăng xuất huỷ phiên', () => {
  const { db } = setup();
  const { token } = login(db, 'hung@example.com', PASSWORD, day(0))!;
  assert.equal(logout(db, token), true);
  assert.equal(sessionUser(db, token, day(0)), null);
  assert.equal(logout(db, token), false);
});

test('quản lý đặt lại mật khẩu: mật khẩu cũ hết dùng, mọi phiên cũ bị huỷ', () => {
  const { db, manager } = setup();
  const marketer = createUser(db, { email: 'mkt@example.com', password: PASSWORD, role: 'marketer' }, day(0));
  const old = login(db, 'mkt@example.com', PASSWORD, day(0))!.token;
  const other = login(db, 'hung@example.com', PASSWORD, day(0))!.token;
  resetPassword(db, marketer.id, 'mat-khau-moi-123');
  assert.equal(sessionUser(db, old, day(0)), null);
  assert.deepEqual(sessionUser(db, other, day(0)), manager, 'phiên của người khác không bị ảnh hưởng');
  assert.equal(login(db, 'mkt@example.com', PASSWORD, day(1)), null);
  assert.ok(login(db, 'mkt@example.com', 'mat-khau-moi-123', day(1)));
  assert.throws(() => resetPassword(db, marketer.id, 'ngan'), /ít nhất/);
  assert.throws(() => resetPassword(db, 999, 'mat-khau-moi-123'), /Không có người dùng/);
});

test('danh sách người dùng không lộ mật khẩu', () => {
  const { db } = setup();
  const users = listUsers(db);
  assert.equal(users.length, 1);
  assert.ok(!JSON.stringify(users).includes('scrypt'));
});
