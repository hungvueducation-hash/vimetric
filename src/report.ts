import type Database from 'better-sqlite3';
import { addDays, daysBetween, today } from './dates.ts';
import { addMetrics, emptyMetrics, ratios, SUM_KEYS, type Metrics } from './metrics.ts';
import { judge, reactivation, type Verdict } from './rules.ts';

export const LEVELS = ['account', 'campaign', 'adset', 'ad'] as const;
export type Level = (typeof LEVELS)[number];
export type ReportRow = Metrics &
  ReturnType<typeof ratios> & {
    id: string; name: string; currency: string; status: string;
    accountId: string; campaignId: string | null; adsetId: string | null;
    adCount: number; toOff: number; toOn: number; flag: Verdict['flag']; reason: string;
  };
export type Report = { rows: ReportRow[]; total: ReportRow | null };

const WATCH_DAYS = 7;
const SUMS = [...SUM_KEYS, 'revenue'].map((k) => `SUM(d.${k}) AS ${k}`).join(', ');

type AdRow = {
  id: string; name: string; status: string; created: string; goal: string | null;
  adsetId: string; adsetName: string; adsetStatus: string;
  campaignId: string; campaignName: string; campaignStatus: string;
  accountId: string; accountName: string; currency: string; timezone: string;
};

function sumsByAd(db: Database.Database, since: string, until: string) {
  const rows = db.prepare(`SELECT d.ad_id AS adId, ${SUMS} FROM daily d WHERE d.date BETWEEN ? AND ? GROUP BY d.ad_id`).all(since, until);
  return new Map((rows as (Metrics & { adId: string })[]).map(({ adId, ...m }) => [adId, m as Metrics]));
}

/** Số lúc thấy quảng cáo bị tắt, nếu trước đó từng thấy nó bật và việc tắt còn trong thời gian theo dõi. */
function atSwitchOff(db: Database.Database, adId: string, now: Date) {
  return db
    .prepare(
      `SELECT s.spend, s.revenue, r.fetched_at AS at FROM snapshots s JOIN runs r ON r.id = s.run_id
       WHERE s.ad_id = @adId AND s.run_id > (SELECT MAX(run_id) FROM snapshots WHERE ad_id = @adId AND effective_status = 'ACTIVE')
         AND r.fetched_at >= @from
       ORDER BY s.run_id LIMIT 1`,
    )
    .get({ adId, from: new Date(now.getTime() - WATCH_DAYS * 86_400_000).toISOString() }) as { spend: number; revenue: number | null } | undefined;
}

/** Đơn trung bình 30 ngày của mỗi tài khoản, chỉ tính quảng cáo-ngày có doanh thu. */
function averageOrders(db: Database.Database, now: Date) {
  const out = new Map<string, number>();
  for (const a of db.prepare('SELECT id, timezone FROM accounts').all() as { id: string; timezone: string }[]) {
    const until = today(now, a.timezone);
    const r = db
      .prepare(
        `SELECT SUM(d.revenue) / SUM(d.orders) FROM daily d JOIN ads ON ads.id = d.ad_id JOIN adsets s ON s.id = ads.adset_id
         JOIN campaigns c ON c.id = s.campaign_id WHERE c.account_id = ? AND d.revenue IS NOT NULL AND d.orders > 0 AND d.date BETWEEN ? AND ?`,
      )
      .pluck()
      .get(a.id, addDays(until, -29), until) as number | null;
    if (r) out.set(a.id, r);
  }
  return out;
}

export function buildReport(db: Database.Database, q: { level: Level; since: string; until: string; accountId?: string }, now = new Date()): Report {
  const ads = db
    .prepare(
      `SELECT ads.id, ads.name, ads.effective_status AS status, ads.created_time AS created, s.optimization_goal AS goal,
         s.id AS adsetId, s.name AS adsetName, s.effective_status AS adsetStatus,
         c.id AS campaignId, c.name AS campaignName, c.effective_status AS campaignStatus,
         a.id AS accountId, a.name AS accountName, a.currency, a.timezone
       FROM ads JOIN adsets s ON s.id = ads.adset_id JOIN campaigns c ON c.id = s.campaign_id JOIN accounts a ON a.id = c.account_id
       WHERE @accountId IS NULL OR a.id = @accountId`,
    )
    .all({ accountId: q.accountId ?? null }) as AdRow[];
  const inRange = sumsByAd(db, q.since, q.until);
  const lifetime = sumsByAd(db, '0000-00-00', '9999-99-99');
  const aov = averageOrders(db, now);
  const groups = new Map<string, ReportRow>();

  for (const ad of ads) {
    // Trạng thái luôn xét trên số từ lúc bắt đầu chạy, không phụ thuộc khoảng ngày đang xem.
    const life = lifetime.get(ad.id) ?? emptyMetrics();
    let verdict: Verdict = { flag: '', reason: '' };
    if (ad.status === 'ACTIVE') {
      const days = daysBetween(ad.created.slice(0, 10), today(now, ad.timezone));
      verdict = judge(life, days, aov.get(ad.accountId) ?? null, ad.goal);
    } else {
      const off = atSwitchOff(db, ad.id, now);
      verdict = (off && reactivation(off, life)) || verdict;
    }

    const shown = inRange.get(ad.id);
    if (!shown?.spend && verdict.flag !== 'Cần tắt' && verdict.flag !== 'Nên bật lại') continue;

    const [id, name, status] = {
      account: [ad.accountId, ad.accountName, ''],
      campaign: [ad.campaignId, ad.campaignName, ad.campaignStatus],
      adset: [ad.adsetId, ad.adsetName, ad.adsetStatus],
      ad: [ad.id, ad.name, ad.status],
    }[q.level];
    let row = groups.get(id);
    if (!row) {
      row = {
        ...emptyMetrics(), ...ratios(emptyMetrics()), id, name, status, currency: ad.currency, accountId: ad.accountId,
        campaignId: q.level === 'account' ? null : ad.campaignId,
        adsetId: q.level === 'adset' || q.level === 'ad' ? ad.adsetId : null,
        adCount: 0, toOff: 0, toOn: 0, flag: '', reason: '',
      };
      groups.set(id, row);
    }
    addMetrics(row, shown ?? emptyMetrics());
    row.adCount++;
    if (verdict.flag === 'Cần tắt') row.toOff++;
    if (verdict.flag === 'Nên bật lại') row.toOn++;
    if (q.level === 'ad') Object.assign(row, verdict);
  }

  const rows = [...groups.values()].map((r) => Object.assign(r, ratios(r))).sort((a, b) => b.spend - a.spend);
  return { rows, total: totalRow(rows) };
}

/** Không cộng tiền khác loại: có từ hai đơn vị tiền thì không có dòng tổng. */
export function totalRow(rows: ReportRow[]): ReportRow | null {
  if (!rows.length || new Set(rows.map((r) => r.currency)).size > 1) return null;
  const total = rows.reduce((t, r) => {
    addMetrics(t, r);
    t.adCount += r.adCount;
    t.toOff += r.toOff;
    t.toOn += r.toOn;
    return t;
  }, { ...rows[0], ...emptyMetrics(), id: 'total', name: 'Tổng', status: '', adCount: 0, toOff: 0, toOn: 0, flag: '', reason: '' } as ReportRow);
  return Object.assign(total, ratios(total));
}
