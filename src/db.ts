import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import type { AccountInfo, AdInfo } from './connectors/facebook.ts';
import { SUM_KEYS, type Metrics } from './metrics.ts';

const COLUMNS = [...SUM_KEYS, 'revenue'] as const;

// Số liệu chỉ lưu ở cấp ad; ad set và chiến dịch cộng lên từ đó.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, currency TEXT NOT NULL, timezone TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), name TEXT NOT NULL,
  objective TEXT, effective_status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS adsets (
  id TEXT PRIMARY KEY, campaign_id TEXT NOT NULL REFERENCES campaigns(id), name TEXT NOT NULL,
  optimization_goal TEXT, effective_status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ads (
  id TEXT PRIMARY KEY, adset_id TEXT NOT NULL REFERENCES adsets(id), name TEXT NOT NULL,
  created_time TEXT NOT NULL, effective_status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS daily (
  ad_id TEXT NOT NULL REFERENCES ads(id), date TEXT NOT NULL,
  ${SUM_KEYS.map((k) => `${k} REAL NOT NULL`).join(', ')}, revenue REAL,
  PRIMARY KEY (ad_id, date)
);
CREATE TABLE IF NOT EXISTS runs (
  id INTEGER PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), fetched_at TEXT NOT NULL
);
-- Ảnh chụp từ lúc bắt đầu chạy, mỗi lần lấy thêm dòng mới. Dùng để biết số tại lúc tắt.
CREATE TABLE IF NOT EXISTS snapshots (
  run_id INTEGER NOT NULL REFERENCES runs(id), ad_id TEXT NOT NULL REFERENCES ads(id),
  effective_status TEXT NOT NULL, spend REAL NOT NULL, orders REAL NOT NULL, revenue REAL,
  PRIMARY KEY (run_id, ad_id)
);
`;

export type DayRow = Metrics & { adId: string; date: string };
export type AccountData = { account: AccountInfo; ads: AdInfo[]; daily: DayRow[]; since: string; until: string };

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}

export function knownAdIds(db: Database.Database, accountId: string): string[] {
  return db
    .prepare('SELECT ads.id FROM ads JOIN adsets s ON s.id = ads.adset_id JOIN campaigns c ON c.id = s.campaign_id WHERE c.account_id = ?')
    .pluck()
    .all(accountId) as string[];
}

/** Ghi trọn một lần lấy của một tài khoản; lỗi giữa chừng thì không ghi gì. */
export function saveAccount(db: Database.Database, data: AccountData, fetchedAt: string): void {
  const { account } = data;
  db.transaction(() => {
    db.prepare(
      `INSERT INTO accounts VALUES (@account_id, @name, @currency, @timezone_name)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, currency = excluded.currency, timezone = excluded.timezone`,
    ).run(account);
    const upsert = (table: string, extra: string) =>
      db.prepare(`INSERT INTO ${table} VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, ${extra}, effective_status = excluded.effective_status`);
    const campaign = upsert('campaigns', 'objective = excluded.objective');
    const adset = upsert('adsets', 'optimization_goal = excluded.optimization_goal');
    const ad = upsert('ads', 'adset_id = excluded.adset_id');
    for (const a of data.ads) {
      campaign.run(a.campaign.id, account.account_id, a.campaign.name, a.campaign.objective ?? null, a.campaign.effective_status);
      adset.run(a.adset.id, a.campaign.id, a.adset.name, a.adset.optimization_goal ?? null, a.adset.effective_status);
      ad.run(a.id, a.adset.id, a.name, a.created_time, a.effective_status);
    }

    // Thay trọn khoảng ngày vừa lấy, để số Facebook đã điều chỉnh không còn sót.
    const remove = db.prepare('DELETE FROM daily WHERE ad_id = ? AND date BETWEEN ? AND ?');
    for (const a of data.ads) remove.run(a.id, data.since, data.until);
    const day = db.prepare(`INSERT OR REPLACE INTO daily (ad_id, date, ${COLUMNS.join(', ')}) VALUES (@adId, @date, ${COLUMNS.map((c) => `@${c}`).join(', ')})`);
    for (const d of data.daily) day.run(d);

    const run = db.prepare('INSERT INTO runs (account_id, fetched_at) VALUES (?, ?)').run(account.account_id, fetchedAt).lastInsertRowid;
    const snapshot = db.prepare(
      `INSERT INTO snapshots SELECT ?, ?, ?, COALESCE(SUM(spend), 0), COALESCE(SUM(orders), 0), SUM(revenue) FROM daily WHERE ad_id = ?`,
    );
    for (const a of data.ads) snapshot.run(run, a.id, a.effective_status, a.id);
  })();
}
