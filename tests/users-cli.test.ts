import assert from 'node:assert/strict';
import { test } from 'node:test';
import { login, sessionUser } from '../src/auth.ts';
import { openDb } from '../src/db.ts';
import { run } from '../src/users-cli.ts';

const at = new Date('2026-12-21T05:00:00Z');
/** Trả lần lượt các mật khẩu đã định, như người gõ vào terminal. */
const typing = (...passwords: string[]) => async () => passwords.shift() ?? '';

test('tạo quản lý đầu tiên rồi đăng nhập được', async () => {
  const db = openDb(':memory:');
  const message = await run(db, ['create-manager', 'Hung@Example.com'], typing('mat-khau-dai-du', 'mat-khau-dai-du'), at);
  assert.match(message, /hung@example.com/);
  assert.equal(login(db, 'hung@example.com', 'mat-khau-dai-du', at)?.user.role, 'manager');
});

test('hai lần nhập mật khẩu khác nhau thì không tạo gì', async () => {
  const db = openDb(':memory:');
  await assert.rejects(run(db, ['create-manager', 'a@example.com'], typing('mat-khau-dai-du', 'mat-khau-khac'), at), /không giống nhau/);
  assert.equal(db.prepare('SELECT COUNT(*) FROM users').pluck().get(), 0);
});

test('mật khẩu ngắn bị từ chối', async () => {
  const db = openDb(':memory:');
  await assert.rejects(run(db, ['create-manager', 'a@example.com'], typing('ngan', 'ngan'), at), /ít nhất/);
});

test('không tạo trùng email; đặt lại mật khẩu thì mật khẩu cũ hết dùng', async () => {
  const db = openDb(':memory:');
  await run(db, ['create-manager', 'a@example.com'], typing('mat-khau-dai-du', 'mat-khau-dai-du'), at);
  await assert.rejects(run(db, ['create-manager', 'A@example.com'], typing('x', 'x'), at), /đã có tài khoản/);
  const session = login(db, 'a@example.com', 'mat-khau-dai-du', at)!;
  const message = await run(db, ['reset-password', 'a@example.com'], typing('mat-khau-moi-123', 'mat-khau-moi-123'), at);
  assert.match(message, /huỷ/);
  assert.equal(sessionUser(db, session.token, at), null, 'phiên cũ đã bị huỷ');
  assert.equal(login(db, 'a@example.com', 'mat-khau-dai-du', at), null);
  assert.ok(login(db, 'a@example.com', 'mat-khau-moi-123', at));
});

test('reset người không có, lệnh sai, thiếu email', async () => {
  const db = openDb(':memory:');
  await assert.rejects(run(db, ['reset-password', 'khong-co@example.com'], typing('x', 'x'), at), /Không có tài khoản/);
  await assert.rejects(run(db, ['create-manager'], typing(), at), /Cách dùng/);
  await assert.rejects(run(db, ['xoa-het'], typing(), at), /Cách dùng/);
});

test('list: trống thì báo chưa có; có thì hiện email và vai, không lộ mật khẩu', async () => {
  const db = openDb(':memory:');
  assert.match(await run(db, ['list'], typing(), at), /Chưa có/);
  await run(db, ['create-manager', 'a@example.com'], typing('mat-khau-dai-du', 'mat-khau-dai-du'), at);
  const text = await run(db, ['list'], typing(), at);
  assert.match(text, /a@example.com\tmanager/);
  assert.ok(!text.includes('scrypt'));
});
