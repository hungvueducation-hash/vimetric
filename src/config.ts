import { homedir } from 'node:os';
import { join } from 'node:path';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Thiếu biến môi trường ${name} (xem .env.example)`);
  return value;
}

export const dbPath = () => process.env.VIMETRIC_DB_PATH?.trim() || join(homedir(), '.vimetric', 'vimetric.db');

export function loadConfig(accountArgs: string[] = []) {
  // ID trên dòng lệnh thêm tài khoản; FB_AD_ACCOUNT_IDS chỉ dùng khi database chưa theo dõi tài khoản nào.
  const clean = (list: string[]) => list.map((id) => id.trim().replace(/^act_/, '')).filter(Boolean);
  return {
    apiVersion: process.env.FB_API_VERSION?.trim() || 'v24.0',
    token: required('FB_ACCESS_TOKEN'),
    accountIds: clean(accountArgs),
    seedIds: clean((process.env.FB_AD_ACCOUNT_IDS ?? '').split(',')),
    dbPath: dbPath(),
  };
}

/** Địa chỉ server nghe. Mặc định chỉ máy này; chỉ đổi khi đã có HTTPS và hosting yêu cầu. */
export const listenHost = () => process.env.VIMETRIC_HOST?.trim() || '127.0.0.1';
/** Tên miền được phép gọi thêm ngoài localhost, cách nhau bằng dấu phẩy. Mặc định rỗng. */
export const allowedHosts = () => (process.env.VIMETRIC_ALLOWED_HOSTS ?? '').split(',').map((h) => h.trim()).filter(Boolean);
