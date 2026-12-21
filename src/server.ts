// Máy chủ. Chưa có HTTPS nên CHỈ nghe ở 127.0.0.1 và chặn Host lạ (xem app.ts). Mở ra ngoài khi đã có HTTPS.
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { createHandler } from './app.ts';
import { dbPath } from './config.ts';
import { openDb } from './db.ts';

const PORT = Number(process.env.PORT ?? 3132);
const handler = createHandler(openDb(dbPath()), { dist: resolve(import.meta.dirname, '../web/dist') });

createServer(handler).listen(PORT, '127.0.0.1', () => console.log(`Vimetric: http://localhost:${PORT}`));
