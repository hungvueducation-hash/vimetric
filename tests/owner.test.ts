import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { createUser } from '../src/auth.ts';
import { listAccounts, openDb, setAccountOwner, trackAccounts } from '../src/db.ts';
import { run } from '../src/users-cli.ts';

const at = new Date('2026-12-21T05:00:00Z');
const owner = (db: ReturnType<typeof openDb>, id: string) => (listAccounts(db) as { id: string; owner: string | null }[]).find((a) => a.id === id)?.owner;

function setup() {
  const db = openDb(':memory:');
  trackAccounts(db, ['1', '2']);
  const user = createUser(db, { email: 'mkt@example.com', password: 'mat-khau-dai-du', role: 'marketer' }, at);
  return { db, user };
}

test('mặc định chưa có người phụ trách; gán rồi đổi rồi bỏ', () => {
  const { db, user } = setup();
  const other = createUser(db, { email: 'khac@example.com', password: 'mat-khau-dai-du', role: 'marketer' }, at);
  assert.equal(owner(db, '1'), null);
  assert.equal(setAccountOwner(db, '1', user.id), 1);
  assert.equal(owner(db, '1'), 'mkt@example.com');
  assert.equal(owner(db, '2'), null, 'tài khoản khác không bị ảnh hưởng');
  setAccountOwner(db, '1', other.id);
  assert.equal(owner(db, '1'), 'khac@example.com');
  setAccountOwner(db, '1', null);
  assert.equal(owner(db, '1'), null);
});

test('gán cho tài khoản chưa theo dõi thì không làm gì', () => {
  const { db, user } = setup();
  assert.equal(setAccountOwner(db, '999', user.id), 0);
});

test('xoá người dùng thì tài khoản về trạng thái chưa có người phụ trách, số liệu không mất', () => {
  const { db, user } = setup();
  setAccountOwner(db, '1', user.id);
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  assert.equal(owner(db, '1'), null);
  assert.equal(listAccounts(db).length, 2);
});

test('database cũ chưa có cột người phụ trách: mở lại thì thêm cột, giữ nguyên dữ liệu', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'vimetric-test-')), 'old.db');
  const old = new Database(path);
  old.exec(`CREATE TABLE tracked_accounts (id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1,
    last_success_date TEXT, last_success_at TEXT, last_error TEXT, last_error_at TEXT);
    INSERT INTO tracked_accounts (id, last_success_at) VALUES ('77', '2026-12-20T01:00:00Z');`);
  old.close();
  const db = openDb(path);
  const [row] = listAccounts(db) as { id: string; fetchedAt: string; owner: string | null }[];
  assert.deepEqual([row.id, row.fetchedAt, row.owner], ['77', '2026-12-20T01:00:00Z', null]);
  const again = openDb(path);
  assert.equal(listAccounts(again).length, 1, 'mở lần nữa không lỗi');
  db.close();
  again.close();
});

test('lệnh assign-account: gán, bỏ gán, và các lỗi', async () => {
  const { db, user } = setup();
  const nobody = async () => '';
  assert.match(await run(db, ['assign-account', 'act_1', 'MKT@example.com'], nobody, at), /Đã gán TKQC 1 cho mkt@example.com/);
  assert.equal(owner(db, '1'), user.email);
  assert.match(await run(db, ['assign-account', '1', 'none'], nobody, at), /Đã bỏ/);
  assert.equal(owner(db, '1'), null);
  await assert.rejects(run(db, ['assign-account', '1', 'la@example.com'], nobody, at), /Không có tài khoản người dùng/);
  await assert.rejects(run(db, ['assign-account', '999', 'mkt@example.com'], nobody, at), /chưa được theo dõi/);
  await assert.rejects(run(db, ['assign-account', '1'], nobody, at), /Cách dùng/);
});
