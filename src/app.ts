import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import type Database from 'better-sqlite3';
import { login, logout, normalizeEmail, SESSION_IDLE_DAYS, sessionUser, type User } from './auth.ts';
import { listAccounts } from './db.ts';
import { buildReport, LEVELS, type Level } from './report.ts';
import { addDays, today } from './dates.ts';
import { suggestMinRates } from './suggest.ts';
import { listFx, loadFx, setFxRate } from './fx.ts';
import { listSettings, setSetting, SettingError, thresholdsFor, funnelRulesFor, type Layer } from './settings.ts';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const COOKIE = 'vimetric_session';
const MAX_BODY = 10_000;
const MAX_ACCOUNTS = 100;
// Sai mật khẩu quá nhiều lần cho cùng một email thì tạm khoá, để không dò mật khẩu hàng loạt được.
export const MAX_FAILED_LOGINS = 10;
export const LOCK_MINUTES = 15;

/** allowedHosts: tên miền được phép gọi thêm ngoài localhost (chỉ đặt khi đã có HTTPS), không kèm cổng. */
export type AppOptions = { dist: string; now?: () => Date; allowedHosts?: string[] };

class FailedLogins {
  private byEmail = new Map<string, { count: number; since: number }>();
  isLocked(email: string, now: number): boolean {
    const f = this.byEmail.get(email);
    if (!f) return false;
    if (now - f.since > LOCK_MINUTES * 60_000) return this.byEmail.delete(email), false;
    return f.count >= MAX_FAILED_LOGINS;
  }
  fail(email: string, now: number) {
    const f = this.byEmail.get(email);
    if (f && now - f.since <= LOCK_MINUTES * 60_000) f.count += 1;
    else this.byEmail.set(email, { count: 1, since: now });
  }
  clear(email: string) {
    this.byEmail.delete(email);
  }
}

function cookieValue(header: string | undefined, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
}

function readJson(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  return new Promise((resolveBody) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY) return resolveBody(null), req.destroy();
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolveBody(value && typeof value === 'object' && !Array.isArray(value) ? value : null);
      } catch {
        resolveBody(null);
      }
    });
    req.on('error', () => resolveBody(null));
  });
}

/** Bộ xử lý yêu cầu: mọi đường dẫn /api cần đăng nhập, trừ /api/login. Trang web tĩnh tải được không cần đăng nhập (để hiện trang đăng nhập). */
export function createHandler(db: Database.Database, { dist, now = () => new Date(), allowedHosts = [] }: AppOptions) {
  const failed = new FailedLogins();
  const hosts = new Set(['localhost', '127.0.0.1', ...allowedHosts.map((h) => h.trim().toLowerCase()).filter(Boolean)]);
  const root = resolve(dist);

  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const send = (status: number, body: unknown, headers: Record<string, string | string[]> = {}) =>
      void res
        .writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers })
        .end(JSON.stringify(body));
    const sessionCookie = (value: string, maxAge: number) => {
      const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
      return `${COOKIE}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
    };

    // Chặn trang web lạ trỏ tên miền về máy này để đọc số (DNS rebinding).
    const host = (req.headers.host ?? '').toLowerCase().replace(/:\d+$/, '');
    if (!hosts.has(host)) return send(403, { error: 'Host không hợp lệ' });

    try {
      const token = cookieValue(req.headers.cookie, COOKIE);
      const isApi = url.pathname.startsWith('/api/');

      if (url.pathname === '/api/login') {
        if (req.method !== 'POST') return send(405, { error: 'Chỉ hỗ trợ POST' });
        if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Cần gửi JSON' });
        const body = await readJson(req);
        if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') return send(400, { error: 'Cần email và mật khẩu' });
        const email = normalizeEmail(body.email);
        const at = now();
        if (failed.isLocked(email, at.getTime())) return send(429, { error: `Sai quá nhiều lần. Thử lại sau ${LOCK_MINUTES} phút.` });
        const result = login(db, email, body.password, at);
        if (!result) {
          failed.fail(email, at.getTime());
          return send(401, { error: 'Email hoặc mật khẩu không đúng' });
        }
        failed.clear(email);
        return send(200, { user: result.user }, { 'Set-Cookie': sessionCookie(result.token, SESSION_IDLE_DAYS * 86_400) });
      }

      if (url.pathname === '/api/logout') {
        if (req.method !== 'POST') return send(405, { error: 'Chỉ hỗ trợ POST' });
        if (token) logout(db, token);
        return send(200, { ok: true }, { 'Set-Cookie': sessionCookie('', 0) });
      }

      if (isApi) {
        const user: User | null = sessionUser(db, token, now());
        if (!user) return send(401, { error: 'Chưa đăng nhập' });
        if (url.pathname === '/api/settings' && req.method === 'PUT') {
          if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Cần gửi JSON' });
          const body = await readJson(req);
          const layer = body?.layer;
          const value = body?.value;
          if (!body || typeof body.key !== 'string' || (layer !== 'group' && layer !== 'user') || (value !== null && typeof value !== 'number')) {
            return send(400, { error: 'Cần key, layer (group hoặc user) và value (số hoặc null)' });
          }
          setSetting(db, user, { key: body.key, layer: layer as Layer, value }, now());
          return send(200, { settings: listSettings(db, user) });
        }
        if (url.pathname === '/api/fx' && req.method === 'PUT') {
          if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Cần gửi JSON' });
          const body = await readJson(req);
          const rate = body?.rate;
          if (!body || typeof body.currency !== 'string' || typeof body.validFrom !== 'string' || (rate !== null && typeof rate !== 'number')) {
            return send(400, { error: 'Cần currency, validFrom (YYYY-MM-DD) và rate (số hoặc null)' });
          }
          setFxRate(db, user, { currency: body.currency, validFrom: body.validFrom, rate }, now());
          return send(200, { fx: listFx(db), canEdit: user.role === 'manager' });
        }
        if (req.method !== 'GET') return send(405, { error: 'Chỉ hỗ trợ GET' });
        if (url.pathname === '/api/settings') return send(200, { settings: listSettings(db, user) });
        if (url.pathname === '/api/settings/suggestions') {
          const until = today(now(), 'Asia/Ho_Chi_Minh');
          const since = addDays(until, -29); // 30 ngày gần nhất
          return send(200, { since, until, suggestions: suggestMinRates(db, since, until) });
        }
        if (url.pathname === '/api/fx') return send(200, { fx: listFx(db), canEdit: user.role === 'manager' });
        if (url.pathname === '/api/me') return send(200, { user });
        if (url.pathname === '/api/accounts') return send(200, listAccounts(db));
        if (url.pathname === '/api/report') {
          const [level, since, until] = ['level', 'since', 'until'].map((k) => url.searchParams.get(k) ?? '');
          if (!LEVELS.includes(level as Level) || !DATE.test(since) || !DATE.test(until)) return send(400, { error: 'Tham số không hợp lệ' });
          const accountIds = (url.searchParams.get('account') ?? '').split(',').filter(Boolean);
          if (accountIds.length > MAX_ACCOUNTS || accountIds.some((id) => !/^\d+$/.test(id))) return send(400, { error: 'Tham số không hợp lệ' });
          return send(200, { ...buildReport(db, { level: level as Level, since, until, accountIds, fx: loadFx(db), thresholds: thresholdsFor(db, user.id) }), funnelRules: funnelRulesFor(db, user.id) });
        }
        return send(404, { error: 'Không tìm thấy' });
      }

      if (req.method !== 'GET') return send(405, { error: 'Chỉ hỗ trợ GET' });
      const file = join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) return send(404, { error: 'Không tìm thấy' });
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
      createReadStream(file).pipe(res);
    } catch (error) {
      if (error instanceof SettingError) return send(error.status, { error: error.message });
      console.error(error);
      send(500, { error: 'Lỗi máy chủ' });
    }
  };
}
