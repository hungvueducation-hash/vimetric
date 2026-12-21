import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createHandler, LOCK_MINUTES, MAX_FAILED_LOGINS } from '../src/app.ts';
import { createUser } from '../src/auth.ts';
import { openDb } from '../src/db.ts';

const PASSWORD = 'mat-khau-dai-du';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Dựng server thật trên cổng ngẫu nhiên, với đồng hồ giả để thử hết hạn. */
async function start(allowedHosts: string[] = []) {
  const clock = { now: new Date('2026-12-21T05:00:00Z') };
  const dist = mkdtempSync(join(tmpdir(), 'vimetric-test-'));
  writeFileSync(join(dist, 'index.html'), '<h1>Đăng nhập</h1>');
  const db = openDb(':memory:');
  createUser(db, { email: 'hung@example.com', password: PASSWORD, role: 'manager' }, clock.now);
  const server: Server = createServer(createHandler(db, { dist, now: () => clock.now, allowedHosts }));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const post = (path: string, body: unknown, headers: Record<string, string> = JSON_HEADERS) =>
    fetch(base + path, { method: 'POST', headers, body: JSON.stringify(body) });
  const signIn = async (password = PASSWORD) => post('/api/login', { email: 'hung@example.com', password });
  const cookieOf = (res: Response) => res.headers.get('set-cookie')!.split(';')[0];
  return { base, clock, post, signIn, cookieOf, close: () => server.close() };
}

test('chưa đăng nhập thì mọi đường dẫn /api đều bị chặn', async () => {
  const s = await start();
  try {
    for (const path of ['/api/me', '/api/accounts', '/api/report?level=ad&since=2026-12-01&until=2026-12-20', '/api/khong-co']) {
      assert.equal((await fetch(s.base + path)).status, 401, path);
    }
  } finally {
    s.close();
  }
});

test('đăng nhập đúng: có cookie an toàn, rồi xem được số liệu; sai thì không lộ lý do', async () => {
  const s = await start();
  try {
    const bad = await s.signIn('sai-mat-khau');
    assert.equal(bad.status, 401);
    assert.equal(bad.headers.get('set-cookie'), null);
    const wrongEmail = await s.post('/api/login', { email: 'la@example.com', password: PASSWORD });
    assert.deepEqual(await wrongEmail.json(), await bad.json(), 'sai email và sai mật khẩu cho cùng một thông báo');

    const ok = await s.signIn();
    assert.equal(ok.status, 200);
    const cookie = ok.headers.get('set-cookie')!;
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.match(cookie, /Max-Age=604800/);
    assert.doesNotMatch(cookie, /Secure/, 'chạy localhost bằng http thì chưa bật Secure');

    const headers = { Cookie: s.cookieOf(ok) };
    const me = await (await fetch(s.base + '/api/me', { headers })).json();
    assert.equal(me.user.email, 'hung@example.com');
    assert.equal(me.user.role, 'manager');
    assert.equal((await fetch(s.base + '/api/accounts', { headers })).status, 200);
    assert.equal((await fetch(s.base + '/api/report?level=ad&since=2026-12-01&until=2026-12-20', { headers })).status, 200);
    assert.equal((await fetch(s.base + '/api/report?level=sai', { headers })).status, 400);
    const range = '/api/report?level=account&since=2026-12-01&until=2026-12-20';
    assert.equal((await fetch(s.base + range + '&account=1,2', { headers })).status, 200, 'chọn nhiều tài khoản');
    assert.equal((await fetch(s.base + range + '&account=1,abc', { headers })).status, 400, 'ID không phải số');
  } finally {
    s.close();
  }
});

test('phía sau HTTPS (x-forwarded-proto) thì cookie có Secure', async () => {
  const s = await start();
  try {
    const res = await s.post('/api/login', { email: 'hung@example.com', password: PASSWORD }, { ...JSON_HEADERS, 'X-Forwarded-Proto': 'https' });
    assert.match(res.headers.get('set-cookie')!, /Secure/);
  } finally {
    s.close();
  }
});

test('đăng nhập đòi POST, JSON, và đủ trường', async () => {
  const s = await start();
  try {
    assert.equal((await fetch(s.base + '/api/login')).status, 405);
    assert.equal((await fetch(s.base + '/api/login', { method: 'POST', body: 'email=a' })).status, 415);
    assert.equal((await s.post('/api/login', { email: 'a@example.com' })).status, 400);
    assert.equal((await s.post('/api/login', [1, 2])).status, 400);
    const huge = await fetch(s.base + '/api/login', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ email: 'a'.repeat(20_000), password: 'x' }) }).catch(() => null);
    assert.ok(!huge || huge.status === 400, 'thân yêu cầu quá lớn bị từ chối');
  } finally {
    s.close();
  }
});

test('đăng xuất làm cookie cũ hết dùng', async () => {
  const s = await start();
  try {
    const headers = { Cookie: s.cookieOf(await s.signIn()) };
    assert.equal((await fetch(s.base + '/api/me', { headers })).status, 200);
    const out = await fetch(s.base + '/api/logout', { method: 'POST', headers });
    assert.equal(out.status, 200);
    assert.match(out.headers.get('set-cookie')!, /Max-Age=0/);
    assert.equal((await fetch(s.base + '/api/me', { headers })).status, 401);
    assert.equal((await fetch(s.base + '/api/logout')).status, 405);
  } finally {
    s.close();
  }
});

test('phiên hết hạn sau 7 ngày không dùng', async () => {
  const s = await start();
  try {
    const headers = { Cookie: s.cookieOf(await s.signIn()) };
    s.clock.now = new Date('2026-12-27T05:00:00Z');
    assert.equal((await fetch(s.base + '/api/me', { headers })).status, 200);
    s.clock.now = new Date('2027-01-05T05:00:00Z');
    assert.equal((await fetch(s.base + '/api/me', { headers })).status, 401);
  } finally {
    s.close();
  }
});

test(`sai ${MAX_FAILED_LOGINS} lần thì khoá ${LOCK_MINUTES} phút, kể cả khi nhập đúng; hết khoá thì vào lại được`, async () => {
  const s = await start();
  try {
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) assert.equal((await s.signIn('sai-mat-khau')).status, 401);
    assert.equal((await s.signIn()).status, 429);
    assert.equal((await s.signIn('sai-mat-khau')).status, 429);
    s.clock.now = new Date(s.clock.now.getTime() + (LOCK_MINUTES + 1) * 60_000);
    assert.equal((await s.signIn()).status, 200);
  } finally {
    s.close();
  }
});

test('đã đăng nhập vẫn không dùng được phương thức ghi vào /api', async () => {
  const s = await start();
  try {
    const headers = { Cookie: s.cookieOf(await s.signIn()) };
    for (const path of ['/api/accounts', '/api/report', '/api/me']) {
      assert.equal((await fetch(s.base + path, { method: 'POST', headers })).status, 405, path);
    }
  } finally {
    s.close();
  }
});

test('trang web tĩnh tải được không cần đăng nhập; không đọc được file ngoài thư mục', async () => {
  const s = await start();
  try {
    const home = await fetch(s.base + '/');
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Đăng nhập/);
    assert.equal((await fetch(s.base + '/..%2f..%2fpackage.json')).status, 404);
    assert.equal((await fetch(s.base + '/khong-co.js')).status, 404);
  } finally {
    s.close();
  }
});

test('Host lạ bị chặn, kể cả khi đã đăng nhập', async () => {
  const s = await start();
  try {
    const cookie = s.cookieOf(await s.signIn());
    const port = new URL(s.base).port;
    const status = await new Promise<number>((done, fail) => {
      const req = request({ host: '127.0.0.1', port, path: '/api/me', headers: { Host: 'evil.example.com', Cookie: cookie } }, (res) => (res.resume(), done(res.statusCode!)));
      req.on('error', fail).end();
    });
    assert.equal(status, 403);
  } finally {
    s.close();
  }
});

test('Tên miền được cấu hình thì vào được, tên khác vẫn bị chặn', async () => {
  const s = await start(['vimetric.example.com']);
  try {
    const port = new URL(s.base).port;
    const statusFor = (host: string) =>
      new Promise<number>((done, fail) => {
        const req = request({ host: '127.0.0.1', port, path: '/api/me', headers: { Host: host } }, (res) => (res.resume(), done(res.statusCode!)));
        req.on('error', fail).end();
      });
    assert.equal(await statusFor('vimetric.example.com'), 401, 'tên miền cho phép: tới được bước kiểm tra đăng nhập');
    assert.equal(await statusFor('VIMETRIC.example.com:443'), 401, 'không phân biệt hoa thường, bỏ qua cổng');
    assert.equal(await statusFor('evil.example.com'), 403);
    assert.equal(await statusFor('vimetric.example.com.evil.com'), 403);
  } finally {
    s.close();
  }
});
