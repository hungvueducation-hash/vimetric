// Máy chủ chỉ đọc database. Chưa có đăng nhập nên CHỈ nghe ở 127.0.0.1.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { dbPath } from './config.ts';
import { openDb } from './db.ts';
import { buildReport, LEVELS, type Level } from './report.ts';

const PORT = Number(process.env.PORT ?? 3132);
const DIST = resolve(import.meta.dirname, '../web/dist');
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const db = openDb(dbPath());

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const send = (status: number, body: unknown) => res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));
  // Chặn trang web lạ trỏ tên miền về máy này để đọc số (DNS rebinding).
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) return send(403, { error: 'Host không hợp lệ' });
  if (req.method !== 'GET') return send(405, { error: 'Chỉ hỗ trợ GET' });
  try {
    if (url.pathname === '/api/accounts') {
      return send(200, db.prepare('SELECT a.id, a.name, a.currency, a.timezone, MAX(r.fetched_at) AS fetchedAt FROM accounts a LEFT JOIN runs r ON r.account_id = a.id GROUP BY a.id ORDER BY a.name').all());
    }
    if (url.pathname === '/api/report') {
      const [level, since, until] = ['level', 'since', 'until'].map((k) => url.searchParams.get(k) ?? '');
      if (!LEVELS.includes(level as Level) || !DATE.test(since) || !DATE.test(until)) return send(400, { error: 'Tham số không hợp lệ' });
      return send(200, buildReport(db, { level: level as Level, since, until, accountId: url.searchParams.get('account') || undefined }));
    }
    const file = join(DIST, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!file.startsWith(DIST + sep) || !existsSync(file) || !statSync(file).isFile()) return send(404, { error: 'Không tìm thấy' });
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  } catch (error) {
    console.error(error);
    send(500, { error: 'Lỗi máy chủ' });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Vimetric: http://localhost:${PORT}`));
