import { homedir } from 'node:os';
import { join } from 'node:path';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Thiếu biến môi trường ${name} (xem .env.example)`);
  return value;
}

export const dbPath = () => process.env.VIMETRIC_DB_PATH?.trim() || join(homedir(), '.vimetric', 'vimetric.db');

export function loadConfig(accountArgs: string[] = []) {
  const ids = accountArgs.length ? accountArgs : required('FB_AD_ACCOUNT_IDS').split(',');
  return {
    apiVersion: process.env.FB_API_VERSION?.trim() || 'v24.0',
    token: required('FB_ACCESS_TOKEN'),
    accountIds: ids.map((id) => id.trim().replace(/^act_/, '')).filter(Boolean),
    dbPath: dbPath(),
  };
}
