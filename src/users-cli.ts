// Quản lý người dùng bằng dòng lệnh (dùng khi cài đặt, và khi quản lý duy nhất quên mật khẩu).
// Chạy: npm run user -- create-manager <email>   (tạo quản lý; mật khẩu nhập trong terminal, không hiện ra)
//       npm run user -- reset-password <email>   (đặt lại mật khẩu, huỷ mọi phiên đăng nhập của người đó)
//       npm run user -- list                      (xem danh sách người dùng)
//       npm run user -- assign-account <id TKQC> <email|none>   (gán người phụ trách cho một TKQC; none là bỏ gán)
// Mật khẩu không nhận qua tham số dòng lệnh, để không nằm lại trong lịch sử lệnh.
import { pathToFileURL } from 'node:url';
import type Database from 'better-sqlite3';
import { createUser, listUsers, resetPassword, userByEmail } from './auth.ts';
import { dbPath } from './config.ts';
import { openDb, setAccountOwner } from './db.ts';

export type AskPassword = (prompt: string) => Promise<string>;

const USAGE = 'Cách dùng: npm run user -- create-manager <email> | reset-password <email> | assign-account <id TKQC> <email|none> | list';

/** Chạy một lệnh, trả về dòng thông báo. Lỗi dự kiến thì ném Error có nội dung tiếng Việt. */
export async function run(db: Database.Database, args: string[], ask: AskPassword, now = new Date()): Promise<string> {
  const [command, email] = args;
  if (command === 'assign-account') {
    const [, accountArg, who] = args;
    if (!accountArg || !who) throw new Error(USAGE);
    const accountId = accountArg.trim().replace(/^act_/, '');
    const owner = who === 'none' ? null : userByEmail(db, who);
    if (who !== 'none' && !owner) throw new Error(`Không có tài khoản người dùng ${who}.`);
    if (!setAccountOwner(db, accountId, owner?.id ?? null)) throw new Error(`TKQC ${accountId} chưa được theo dõi (thêm bằng npm run sync -- <id>).`);
    return owner ? `Đã gán TKQC ${accountId} cho ${owner.email}.` : `Đã bỏ người phụ trách của TKQC ${accountId}.`;
  }
  if (command === 'list') {
    const users = listUsers(db) as { email: string; role: string; createdAt: string }[];
    return users.length ? users.map((u) => `${u.email}\t${u.role}\t${u.createdAt}`).join('\n') : 'Chưa có người dùng nào.';
  }
  if ((command !== 'create-manager' && command !== 'reset-password') || !email) throw new Error(USAGE);

  const existing = userByEmail(db, email);
  if (command === 'create-manager' && existing) throw new Error(`${existing.email} đã có tài khoản (vai ${existing.role}). Muốn đổi mật khẩu thì dùng reset-password.`);
  if (command === 'reset-password' && !existing) throw new Error(`Không có tài khoản ${email}.`);

  const password = await ask('Mật khẩu mới: ');
  if (password !== (await ask('Nhập lại mật khẩu: '))) throw new Error('Hai lần nhập mật khẩu không giống nhau.');
  if (command === 'create-manager') {
    const user = createUser(db, { email, password, role: 'manager' }, now);
    return `Đã tạo quản lý ${user.email}.`;
  }
  resetPassword(db, existing!.id, password);
  return `Đã đặt lại mật khẩu cho ${existing!.email}. Mọi phiên đăng nhập cũ của người này đã bị huỷ.`;
}

/** Nhập mật khẩu trong terminal, không hiện ký tự. */
function askHidden(prompt: string): Promise<string> {
  const stdin = process.stdin;
  if (!stdin.isTTY) return Promise.reject(new Error('Cần chạy trong terminal để nhập mật khẩu.'));
  process.stdout.write(prompt);
  return new Promise((resolve, reject) => {
    let value = '';
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const done = (fn: () => void) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off('data', onData);
      process.stdout.write('\n');
      fn();
    };
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') return done(() => resolve(value));
        if (ch === '\u0003') return done(() => reject(new Error('Đã huỷ.')));
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const db = openDb(dbPath());
  try {
    console.log(await run(db, process.argv.slice(2), askHidden));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
