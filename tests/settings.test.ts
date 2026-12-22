import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createHandler } from '../src/app.ts';
import { createUser, type User } from '../src/auth.ts';
import { openDb } from '../src/db.ts';
import { cutPointFor, effective, listSettings, setSetting, SettingError, thresholdsFor } from '../src/settings.ts';

const NOW = new Date('2026-12-22T03:00:00Z');
const PASSWORD = 'mat-khau-dai-du';

function setup() {
  const db = openDb(':memory:');
  const manager = createUser(db, { email: 'quanly@example.com', password: PASSWORD, role: 'manager' }, NOW);
  const anna = createUser(db, { email: 'anna@example.com', password: PASSWORD, role: 'marketer' }, NOW);
  const binh = createUser(db, { email: 'binh@example.com', password: PASSWORD, role: 'marketer' }, NOW);
  return { db, manager, anna, binh };
}
const put = (db: ReturnType<typeof openDb>, user: User, key: string, layer: 'group' | 'user', value: number | null) =>
  setSetting(db, user, { key, layer, value }, NOW);
const rejects = (fn: () => void, status: number) =>
  assert.throws(fn, (e) => e instanceof SettingError && e.status === status);

test('chưa ai đặt: lấy mặc định của hệ thống', () => {
  const { db, anna } = setup();
  assert.deepEqual(effective(db, 'threshold.cpqcPercent', anna.id), { value: 50, source: 'system' });
  assert.deepEqual(effective(db, 'threshold.minDays', anna.id), { value: 3, source: 'system' });
  assert.deepEqual(effective(db, 'threshold.minSpend', anna.id), { value: 1_000_000, source: 'system' });
});

test('ba lớp: cá nhân thắng nhóm, nhóm thắng hệ thống; người khác không bị ảnh hưởng', () => {
  const { db, manager, anna, binh } = setup();
  put(db, manager, 'threshold.cpqcPercent', 'group', 45);
  assert.deepEqual(effective(db, 'threshold.cpqcPercent', anna.id), { value: 45, source: 'group' });
  put(db, anna, 'threshold.cpqcPercent', 'user', 40);
  assert.deepEqual(effective(db, 'threshold.cpqcPercent', anna.id), { value: 40, source: 'user' });
  assert.deepEqual(effective(db, 'threshold.cpqcPercent', binh.id), { value: 45, source: 'group' }, 'Bình chưa tự đặt nên vẫn theo nhóm');
  // Quản lý đổi nhóm sang 48: người đã tự đặt vẫn giữ 40 (US-05b)
  put(db, manager, 'threshold.cpqcPercent', 'group', 48);
  assert.equal(effective(db, 'threshold.cpqcPercent', anna.id).value, 40);
  assert.equal(effective(db, 'threshold.cpqcPercent', binh.id).value, 48);
});

test('về mặc định: xoá lớp cá nhân thì quay về giá trị của nhóm; xoá cả nhóm thì quay về hệ thống', () => {
  const { db, manager, anna } = setup();
  put(db, manager, 'threshold.minDays', 'group', 5);
  put(db, anna, 'threshold.minDays', 'user', 7);
  put(db, anna, 'threshold.minDays', 'user', null);
  assert.deepEqual(effective(db, 'threshold.minDays', anna.id), { value: 5, source: 'group' });
  put(db, manager, 'threshold.minDays', 'group', null);
  assert.deepEqual(effective(db, 'threshold.minDays', anna.id), { value: 3, source: 'system' });
});

test('phân quyền: marketer không đặt được lớp nhóm, nhưng đặt được lớp của mình; quản lý đặt được cả hai', () => {
  const { db, manager, anna } = setup();
  rejects(() => put(db, anna, 'threshold.cpqcPercent', 'group', 30), 403);
  put(db, anna, 'threshold.cpqcPercent', 'user', 30);
  put(db, manager, 'threshold.cpqcPercent', 'group', 45);
  put(db, manager, 'threshold.cpqcPercent', 'user', 42);
  assert.equal(effective(db, 'threshold.cpqcPercent', manager.id).value, 42);
  const row = listSettings(db, anna).find((r) => r.key === 'threshold.cpqcPercent')!;
  assert.deepEqual([row.canEditGroup, row.canEditUser], [false, true], 'marketer chỉ xem lớp nhóm');
});

test('kiểm tra giá trị: sai kiểu, ngoài khoảng, không nguyên, khoá lạ', () => {
  const { db, manager } = setup();
  rejects(() => put(db, manager, 'threshold.cpqcPercent', 'group', 0), 400);
  rejects(() => put(db, manager, 'threshold.cpqcPercent', 'group', 1001), 400);
  rejects(() => put(db, manager, 'threshold.cpqcPercent', 'group', Number.NaN), 400);
  rejects(() => put(db, manager, 'threshold.minDays', 'group', 2.5), 400);
  rejects(() => put(db, manager, 'khong.co', 'group', 1), 404);
  rejects(() => put(db, manager, 'fx.USD', 'group', 25000), 404); // tỷ giá nằm riêng, có ngày hiệu lực (fx.ts)
  assert.equal(effective(db, 'threshold.cpqcPercent', manager.id).value, 50, 'giá trị sai không được lưu');
});

async function start() {
  const dist = mkdtempSync(join(tmpdir(), 'vimetric-settings-'));
  writeFileSync(join(dist, 'index.html'), '<h1>x</h1>');
  const { db } = setup();
  const server: Server = createServer(createHandler(db, { dist, now: () => NOW }));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = async (email: string) => {
    const res = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) });
    return res.headers.get('set-cookie')!.split(';')[0];
  };
  const putApi = (cookie: string, body: unknown, headers: Record<string, string> = { 'Content-Type': 'application/json' }) =>
    fetch(base + '/api/settings', { method: 'PUT', headers: { ...headers, Cookie: cookie }, body: JSON.stringify(body) });
  return { base, login, putApi, close: () => server.close() };
}

test('API: cần đăng nhập; quản lý đặt nhóm, marketer đặt riêng; marketer đặt nhóm bị 403', async () => {
  const s = await start();
  try {
    assert.equal((await fetch(s.base + '/api/settings')).status, 401);
    assert.equal((await s.putApi('', { key: 'threshold.minDays', layer: 'group', value: 4 })).status, 401);

    const manager = await s.login('quanly@example.com');
    const anna = await s.login('anna@example.com');

    const set = await s.putApi(manager, { key: 'threshold.minDays', layer: 'group', value: 4 });
    assert.equal(set.status, 200);
    const rows = (await set.json()).settings as { key: string; value: number; source: string }[];
    assert.deepEqual(rows.find((r) => r.key === 'threshold.minDays'), { ...rows.find((r) => r.key === 'threshold.minDays')!, value: 4, source: 'group' });

    assert.equal((await s.putApi(anna, { key: 'threshold.minDays', layer: 'group', value: 9 })).status, 403);
    const own = await s.putApi(anna, { key: 'threshold.minDays', layer: 'user', value: 6 });
    assert.equal(own.status, 200);
    const mine = ((await (await fetch(s.base + '/api/settings', { headers: { Cookie: anna } })).json()).settings as { key: string; value: number; source: string }[]).find((r) => r.key === 'threshold.minDays')!;
    assert.equal(mine.value, 6);
    assert.equal(mine.source, 'user');
    const theirs = ((await (await fetch(s.base + '/api/settings', { headers: { Cookie: manager } })).json()).settings as { key: string; value: number }[]).find((r) => r.key === 'threshold.minDays')!;
    assert.equal(theirs.value, 4, 'quản lý không bị ảnh hưởng bởi giá trị riêng của Anna');
  } finally {
    s.close();
  }
});

test('API: giá trị sai bị 400, thiếu trường bị 400, không phải JSON bị 415', async () => {
  const s = await start();
  try {
    const manager = await s.login('quanly@example.com');
    assert.equal((await s.putApi(manager, { key: 'threshold.cpqcPercent', layer: 'group', value: 5000 })).status, 400);
    assert.equal((await s.putApi(manager, { key: 'threshold.cpqcPercent', layer: 'nhom', value: 40 })).status, 400);
    assert.equal((await s.putApi(manager, { key: 'threshold.cpqcPercent', layer: 'group', value: '40' })).status, 400);
    assert.equal((await s.putApi(manager, { key: 'threshold.cpqcPercent', layer: 'group' })).status, 400);
    assert.equal((await s.putApi(manager, { key: 'khong.co', layer: 'group', value: 1 })).status, 404);
    assert.equal((await s.putApi(manager, { key: 'threshold.cpqcPercent', layer: 'group', value: 40 }, { 'Content-Type': 'text/plain' })).status, 415);
    const cleared = await s.putApi(manager, { key: 'threshold.cpqcPercent', layer: 'group', value: null });
    assert.equal(cleared.status, 200, 'value null là xoá, đưa về mặc định');
  } finally {
    s.close();
  }
});

test('thresholdsFor: nhóm 45% thì marketer chưa đặt thấy 45%, người đã đặt 40% vẫn thấy 40% (US-05b)', () => {
  const { db, manager, anna, binh } = setup();
  assert.deepEqual(thresholdsFor(db, anna.id), { cpqcPercent: 50, minDays: 3, minSpend: 1_000_000 });
  put(db, manager, 'threshold.cpqcPercent', 'group', 45);
  put(db, anna, 'threshold.cpqcPercent', 'user', 40);
  assert.equal(thresholdsFor(db, anna.id).cpqcPercent, 40);
  assert.equal(thresholdsFor(db, binh.id).cpqcPercent, 45);
});

test('điểm cắt marketing/sale: mặc định khách trả lời lần 2; chỉ quản lý đổi, cho cả nhóm', () => {
  const { db, manager, anna, binh } = setup();
  assert.equal(cutPointFor(db, anna.id), 'second_reply');
  rejects(() => put(db, anna, 'funnel.cutPoint', 'group', 1), 403);
  rejects(() => put(db, anna, 'funnel.cutPoint', 'user', 1), 403);
  rejects(() => put(db, manager, 'funnel.cutPoint', 'user', 1), 403);
  rejects(() => put(db, manager, 'funnel.cutPoint', 'group', 3), 400);
  rejects(() => put(db, manager, 'funnel.cutPoint', 'group', 1.5), 400);
  put(db, manager, 'funnel.cutPoint', 'group', 1);
  assert.equal(cutPointFor(db, anna.id), 'first_message');
  assert.equal(cutPointFor(db, binh.id), 'first_message');
  put(db, manager, 'funnel.cutPoint', 'group', null);
  assert.equal(cutPointFor(db, anna.id), 'second_reply');
  const row = listSettings(db, anna).find((r) => r.key === 'funnel.cutPoint')!;
  assert.equal(row.personal, false);
  assert.equal(row.canEditGroup, false);
});
