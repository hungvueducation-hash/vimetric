import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createHandler } from '../src/app.ts';
import { createUser } from '../src/auth.ts';
import { openDb } from '../src/db.ts';
import { listFx, loadFx, rateOn, setFxRate } from '../src/fx.ts';
import { SettingError } from '../src/settings.ts';

const NOW = new Date('2026-12-22T03:00:00Z');
const PASSWORD = 'mat-khau-dai-du';

function setup() {
  const db = openDb(':memory:');
  const manager = createUser(db, { email: 'quanly@example.com', password: PASSWORD, role: 'manager' }, NOW);
  const anna = createUser(db, { email: 'anna@example.com', password: PASSWORD, role: 'marketer' }, NOW);
  return { db, manager, anna };
}
const rejects = (fn: () => void, status: number) => assert.throws(fn, (e) => e instanceof SettingError && e.status === status);

test('rateOn: lấy tỷ giá mới nhất không sau ngày đó; trước dòng đầu thì dùng dòng đầu; chưa có thì null', () => {
  const points = [{ validFrom: '2026-11-01', rate: 24_000 }, { validFrom: '2026-12-01', rate: 25_000 }];
  assert.equal(rateOn(points, '2026-11-30'), 24_000);
  assert.equal(rateOn(points, '2026-12-01'), 25_000, 'ngày hiệu lực tính từ chính ngày đó');
  assert.equal(rateOn(points, '2027-01-15'), 25_000, 'sau dòng cuối thì giữ tỷ giá cuối');
  assert.equal(rateOn(points, '2026-10-15'), 24_000, 'trước dòng đầu thì dùng dòng đầu');
  assert.equal(rateOn([], '2026-12-01'), null);
  assert.equal(rateOn(undefined, '2026-12-01'), null);
});

test('quản lý thêm, sửa, xoá tỷ giá; cùng loại tiền cùng ngày thì ghi đè; có người nhập và giờ nhập', () => {
  const { db, manager } = setup();
  setFxRate(db, manager, { currency: 'USD', validFrom: '2026-12-01', rate: 25_000 }, NOW);
  setFxRate(db, manager, { currency: 'USD', validFrom: '2026-11-01', rate: 24_000 }, NOW);
  assert.deepEqual(loadFx(db), { USD: [{ validFrom: '2026-11-01', rate: 24_000 }, { validFrom: '2026-12-01', rate: 25_000 }] }, 'sắp theo ngày');
  setFxRate(db, manager, { currency: 'USD', validFrom: '2026-12-01', rate: 25_500 }, NOW);
  assert.equal(loadFx(db).USD.length, 2);
  assert.equal(loadFx(db).USD[1].rate, 25_500);
  const usd = listFx(db).find((c) => c.currency === 'USD')!;
  assert.equal(usd.entries[1].setBy, 'quanly@example.com');
  assert.equal(usd.entries[1].setAt, NOW.toISOString());
  setFxRate(db, manager, { currency: 'USD', validFrom: '2026-12-01', rate: null }, NOW);
  assert.deepEqual(loadFx(db).USD.map((p) => p.validFrom), ['2026-11-01']);
});

test('chỉ quản lý được nhập; kiểm tra loại tiền, ngày và tỷ giá', () => {
  const { db, manager, anna } = setup();
  const base = { currency: 'USD', validFrom: '2026-12-01', rate: 25_000 };
  rejects(() => setFxRate(db, anna, base, NOW), 403);
  rejects(() => setFxRate(db, anna, { ...base, rate: null }, NOW), 403);
  rejects(() => setFxRate(db, manager, { ...base, currency: 'VND' }, NOW), 400);
  rejects(() => setFxRate(db, manager, { ...base, currency: 'usd' }, NOW), 400);
  rejects(() => setFxRate(db, manager, { ...base, validFrom: '2026-13-01' }, NOW), 400);
  rejects(() => setFxRate(db, manager, { ...base, validFrom: '2026-02-30' }, NOW), 400);
  rejects(() => setFxRate(db, manager, { ...base, validFrom: '1/12/2026' }, NOW), 400);
  rejects(() => setFxRate(db, manager, { ...base, rate: 0 }, NOW), 400);
  rejects(() => setFxRate(db, manager, { ...base, rate: -5 }, NOW), 400);
  rejects(() => setFxRate(db, manager, { ...base, rate: Number.NaN }, NOW), 400);
  assert.deepEqual(loadFx(db), {}, 'giá trị sai không được lưu');
});

test('danh sách có USD, THB và loại tiền lạ của TKQC đang theo dõi, không có VND', () => {
  const { db } = setup();
  db.prepare("INSERT INTO accounts (id, name, currency, timezone) VALUES ('1', 'A', 'VND', 'Asia/Ho_Chi_Minh'), ('2', 'B', 'EUR', 'Europe/Paris')").run();
  assert.deepEqual(listFx(db).map((c) => c.currency), ['EUR', 'THB', 'USD']);
});

async function start() {
  const dist = mkdtempSync(join(tmpdir(), 'vimetric-fx-'));
  writeFileSync(join(dist, 'index.html'), '<h1>x</h1>');
  const { db } = setup();
  const server = createServer(createHandler(db, { dist, now: () => NOW }));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = async (email: string) =>
    (await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) })).headers.get('set-cookie')!.split(';')[0];
  const put = (cookie: string, body: unknown, type = 'application/json') =>
    fetch(base + '/api/fx', { method: 'PUT', headers: { 'Content-Type': type, Cookie: cookie }, body: JSON.stringify(body) });
  return { base, login, put, close: () => server.close() };
}

test('API: cần đăng nhập; quản lý nhập tỷ giá, marketer xem được nhưng không nhập được; sai thì 400, không phải JSON thì 415', async () => {
  const s = await start();
  try {
    assert.equal((await fetch(s.base + '/api/fx')).status, 401);
    const manager = await s.login('quanly@example.com');
    const anna = await s.login('anna@example.com');
    const body = { currency: 'USD', validFrom: '2026-12-01', rate: 25_000 };
    assert.equal((await s.put('', body)).status, 401);
    assert.equal((await s.put(anna, body)).status, 403);
    const ok = await s.put(manager, body);
    assert.equal(ok.status, 200);
    const seen = (await (await fetch(s.base + '/api/fx', { headers: { Cookie: anna } })).json()).fx as { currency: string; entries: { rate: number }[] }[];
    assert.equal(seen.find((c) => c.currency === 'USD')!.entries[0].rate, 25_000, 'marketer thấy tỷ giá của nhóm');
    assert.equal((await s.put(manager, { ...body, rate: 0 })).status, 400);
    assert.equal((await s.put(manager, { currency: 'USD', rate: 1 })).status, 400);
    assert.equal((await s.put(manager, body, 'text/plain')).status, 415);
    assert.equal((await s.put(manager, { ...body, rate: null })).status, 200, 'rate null là xoá');
  } finally {
    s.close();
  }
});
