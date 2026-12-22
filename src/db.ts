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
  ${SUM_KEYS.map((k) => `${k} REAL NOT NULL`).join(', ')}, revenue REAL, extra TEXT,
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
CREATE INDEX IF NOT EXISTS snapshots_by_ad ON snapshots (ad_id, run_id);
-- Người dùng. email luôn là chữ thường. Hai vai: manager (quản lý), marketer.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('manager', 'marketer')), created_at TEXT NOT NULL
);
-- Phiên đăng nhập. Chỉ lưu bản băm của mã phiên, để lộ database cũng không lộ mã đang dùng được.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL, last_seen_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions (user_id);
-- Tài khoản cần lấy số. last_success_date tính theo múi giờ tài khoản. last_error_at là lúc BẮT ĐẦU chuỗi lỗi liên tiếp (xoá khi lấy thành công).
-- owner_user_id: người phụ trách (US-27); xoá người dùng thì để trống.
CREATE TABLE IF NOT EXISTS tracked_accounts (
  id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1,
  last_success_date TEXT, last_success_at TEXT, last_error TEXT, last_error_at TEXT,
  owner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL
);
-- Thiết lập hai lớp (US-36). Lớp hệ thống là mặc định trong code nên không lưu ở đây.
-- layer 'group': user_id = 0 (của cả nhóm, quản lý đặt); layer 'user': user_id là người đặt riêng cho mình.
CREATE TABLE IF NOT EXISTS settings (
  key TEXT NOT NULL, layer TEXT NOT NULL CHECK (layer IN ('group', 'user')), user_id INTEGER NOT NULL DEFAULT 0,
  value REAL NOT NULL, updated_at TEXT NOT NULL, updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  PRIMARY KEY (key, layer, user_id)
);
-- Tỷ giá về VND có ngày hiệu lực (US-26): mỗi dòng áp dụng từ valid_from đến trước dòng kế tiếp của cùng loại tiền.
-- Số liệu của một ngày được quy đổi theo tỷ giá có hiệu lực vào ngày đó; ngày sớm hơn dòng đầu tiên dùng tỷ giá của dòng đầu tiên.
CREATE TABLE IF NOT EXISTS fx_rates (
  currency TEXT NOT NULL, valid_from TEXT NOT NULL, rate REAL NOT NULL CHECK (rate > 0),
  set_at TEXT NOT NULL, set_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  PRIMARY KEY (currency, valid_from)
);
-- Database tạo trước khi có bảng này: tài khoản đã lấy thì vẫn theo dõi.
INSERT OR IGNORE INTO tracked_accounts (id) SELECT id FROM accounts;
`;

/** `extra`: các số cộng được khác của Facebook (JSON trong database), xem `toExtra`. Không có thì là chưa lấy. */
export type DayRow = Metrics & { adId: string; date: string; extra?: Record<string, number> };
export type AccountData = { account: AccountInfo; ads: AdInfo[]; daily: DayRow[]; since: string; until: string };

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  // Database tạo trước khi có cột người phụ trách: thêm cột, giữ nguyên dữ liệu cũ.
  const columns = db.prepare("SELECT name FROM pragma_table_info('tracked_accounts')").pluck().all();
  const dailyColumns = db.prepare("SELECT name FROM pragma_table_info('daily')").pluck().all();
  if (!dailyColumns.includes('extra')) db.exec('ALTER TABLE daily ADD COLUMN extra TEXT');
  if (!columns.includes('owner_user_id')) db.exec('ALTER TABLE tracked_accounts ADD COLUMN owner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
  return db;
}

export function knownAdIds(db: Database.Database, accountId: string): string[] {
  return db
    .prepare('SELECT ads.id FROM ads JOIN adsets s ON s.id = ads.adset_id JOIN campaigns c ON c.id = s.campaign_id WHERE c.account_id = ?')
    .pluck()
    .all(accountId) as string[];
}

export const trackAccounts = (db: Database.Database, ids: string[]) => {
  const add = db.prepare('INSERT INTO tracked_accounts (id) VALUES (?) ON CONFLICT(id) DO UPDATE SET enabled = 1');
  for (const id of ids) add.run(id);
};

export const disableAccount = (db: Database.Database, id: string) => db.prepare('UPDATE tracked_accounts SET enabled = 0 WHERE id = ?').run(id).changes;

export const enabledAccounts = (db: Database.Database) =>
  db.prepare('SELECT id FROM tracked_accounts WHERE enabled = 1 ORDER BY last_success_at').pluck().all() as string[];

export const lastSuccessDate = (db: Database.Database, id: string) =>
  db.prepare('SELECT last_success_date FROM tracked_accounts WHERE id = ?').pluck().get(id) as string | null | undefined;

export function markSuccess(db: Database.Database, id: string, date: string, at: string): void {
  db.prepare('UPDATE tracked_accounts SET last_success_date = ?, last_success_at = ?, last_error = NULL, last_error_at = NULL WHERE id = ?').run(date, at, id);
}

export function markError(db: Database.Database, id: string, message: string, at: string): void {
  db.prepare('UPDATE tracked_accounts SET last_error = ?, last_error_at = COALESCE(last_error_at, ?) WHERE id = ?').run(message, at, id);
}

export const listAccounts = (db: Database.Database) =>
  db
    .prepare(
      `SELECT t.id, COALESCE(a.name, t.id) AS name, a.currency, a.timezone, t.enabled, t.last_success_at AS fetchedAt, t.last_error AS error, t.last_error_at AS errorAt,
         t.owner_user_id AS ownerId, u.email AS owner
       FROM tracked_accounts t LEFT JOIN accounts a ON a.id = t.id LEFT JOIN users u ON u.id = t.owner_user_id ORDER BY name`,
    )
    .all();

/** Gán người phụ trách cho một tài khoản đang theo dõi; userId null thì bỏ gán. Trả về số tài khoản được sửa (0 nếu tài khoản chưa theo dõi). */
export const setAccountOwner = (db: Database.Database, accountId: string, userId: number | null) =>
  db.prepare('UPDATE tracked_accounts SET owner_user_id = ? WHERE id = ?').run(userId, accountId).changes;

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
    const day = db.prepare(`INSERT OR REPLACE INTO daily (ad_id, date, ${COLUMNS.join(', ')}, extra) VALUES (@adId, @date, ${COLUMNS.map((c) => `@${c}`).join(', ')}, @extra)`);
    for (const d of data.daily) day.run({ ...d, extra: d.extra ? JSON.stringify(d.extra) : null });

    const run = db.prepare('INSERT INTO runs (account_id, fetched_at) VALUES (?, ?)').run(account.account_id, fetchedAt).lastInsertRowid;
    // Chỉ thêm ảnh chụp khi trạng thái hoặc số khác lần trước; số tại một thời điểm là ảnh gần nhất trước đó.
    const snapshot = db.prepare(
      `INSERT INTO snapshots
       SELECT @run, @ad, @status, n.spend, n.orders, n.revenue
       FROM (SELECT ROUND(COALESCE(SUM(spend), 0), 2) AS spend, ROUND(COALESCE(SUM(orders), 0), 2) AS orders,
               ROUND(SUM(revenue), 2) AS revenue FROM daily WHERE ad_id = @ad) n
       WHERE NOT EXISTS (
         SELECT 1 FROM (SELECT * FROM snapshots WHERE ad_id = @ad ORDER BY run_id DESC LIMIT 1) p
         WHERE p.effective_status = @status AND ROUND(p.spend, 2) = n.spend AND ROUND(p.orders, 2) = n.orders
           AND ROUND(p.revenue, 2) IS n.revenue)`,
    );
    for (const a of data.ads) snapshot.run({ run, ad: a.id, status: a.effective_status });
  })();
}
