// Máy chủ. Mặc định CHỈ nghe ở 127.0.0.1 và chặn Host lạ (xem app.ts).
// Chỉ mở ra ngoài khi đã có HTTPS: đặt VIMETRIC_ALLOWED_HOSTS (và VIMETRIC_HOST nếu hosting cần), xem .env.example.
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { createHandler } from './app.ts';
import { allowedHosts, dbPath, listenHost } from './config.ts';
import { openDb } from './db.ts';

const PORT = Number(process.env.PORT ?? 3132);
const handler = createHandler(openDb(dbPath()), { dist: resolve(import.meta.dirname, '../web/dist'), allowedHosts: allowedHosts() });

createServer(handler).listen(PORT, listenHost(), () => console.log(`Vimetric: http://localhost:${PORT}`));
