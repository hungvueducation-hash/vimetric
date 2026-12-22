import type Database from 'better-sqlite3';
import { addMetrics, emptyMetrics, ratios, SUM_KEYS, type Metrics } from './metrics.ts';

export const LEVELS = ['account', 'campaign', 'adset', 'ad'] as const;
export type Level = (typeof LEVELS)[number];
export type ReportRow = Metrics &
  ReturnType<typeof ratios> & {
    id: string; name: string; currency: string; status: string;
    accountId: string; campaignId: string | null; adsetId: string | null;
    adCount: number;
    /** Chi phí quy đổi về VND theo tỷ giá quản lý nhập; null khi chưa có tỷ giá của loại tiền này. Dùng để xếp hạng chéo các loại tiền. */
    spendVnd: number | null;
    /** Chỉ có ở dòng tổng: true là tổng đã quy đổi về VND (US-26 phần 2). */
    converted?: boolean;
  };
/** Tỷ giá về VND theo loại tiền, ví dụ { USD: 25000 }. VND không cần tỷ giá. */
export type Rates = Record<string, number>;
/**
 * `totals`: mỗi loại tiền một dòng tổng, không bao giờ cộng chéo tiền khác loại (US-26).
 * Có từ hai loại tiền trở lên và đủ tỷ giá thì thêm một dòng tổng đã quy đổi về VND ở đầu.
 * `rates`: tỷ giá đã dùng, để nơi hiển thị tự tính lại tổng cho các dòng đang lọc.
 */
export type Report = { rows: ReportRow[]; totals: ReportRow[]; rates: Rates };

const SUMS = [...SUM_KEYS, 'revenue'].map((k) => `SUM(d.${k}) AS ${k}`).join(', ');

type AdRow = {
  id: string; name: string; status: string;
  adsetId: string; adsetName: string; adsetStatus: string;
  campaignId: string; campaignName: string; campaignStatus: string;
  accountId: string; accountName: string; currency: string;
};

function sumsByAd(db: Database.Database, since: string, until: string) {
  const rows = db.prepare(`SELECT d.ad_id AS adId, ${SUMS} FROM daily d WHERE d.date BETWEEN ? AND ? GROUP BY d.ad_id`).all(since, until);
  return new Map((rows as (Metrics & { adId: string })[]).map(({ adId, ...m }) => [adId, m as Metrics]));
}

/** Chọn nhiều TKQC (US-02): `accountIds` rỗng hoặc không có nghĩa là tất cả. */
export function buildReport(db: Database.Database, q: { level: Level; since: string; until: string; accountIds?: string[]; rates?: Rates }): Report {
  const rates = q.rates ?? {};
  const chosen = q.accountIds ?? [];
  const ads = db
    .prepare(
      `SELECT ads.id, ads.name, ads.effective_status AS status,
         s.id AS adsetId, s.name AS adsetName, s.effective_status AS adsetStatus,
         c.id AS campaignId, c.name AS campaignName, c.effective_status AS campaignStatus,
         a.id AS accountId, a.name AS accountName, a.currency
       FROM ads JOIN adsets s ON s.id = ads.adset_id JOIN campaigns c ON c.id = s.campaign_id JOIN accounts a ON a.id = c.account_id
       ${chosen.length ? `WHERE a.id IN (${chosen.map(() => '?').join(', ')})` : ''}`,
    )
    .all(...chosen) as AdRow[];
  const inRange = sumsByAd(db, q.since, q.until);
  const groups = new Map<string, ReportRow>();

  for (const ad of ads) {
    const shown = inRange.get(ad.id);
    if (!shown?.spend) continue;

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
        adCount: 0, spendVnd: null,
      };
      groups.set(id, row);
    }
    addMetrics(row, shown);
    row.adCount++;
  }

  const rows = [...groups.values()]
    .map((r) => Object.assign(r, ratios(r), { spendVnd: toVnd(r.spend, r.currency, rates) }))
    .sort((a, b) => (b.spendVnd ?? b.spend) - (a.spendVnd ?? a.spend));
  return { rows, totals: totalsWithRates(rows, rates).totals, rates };
}

const toVnd = (amount: number, currency: string, rates: Rates) =>
  currency === 'VND' ? amount : rates[currency] > 0 ? amount * rates[currency] : null;

/**
 * Tổng cho các dòng, có tính quy đổi. Một loại tiền thì chỉ có tổng loại đó. Từ hai loại tiền trở lên: đủ tỷ giá thì thêm
 * dòng tổng quy đổi VND ở đầu (kèm tổng gốc từng loại, để xem được số gốc); thiếu tỷ giá thì chỉ có tổng gốc và `missing` nêu loại tiền còn thiếu.
 */
export function totalsWithRates(rows: ReportRow[], rates: Rates): { totals: ReportRow[]; missing: string[] } {
  const original = totalsByCurrency(rows);
  if (original.length < 2) return { totals: original, missing: [] };
  const missing = original.map((t) => t.currency).filter((c) => c !== 'VND' && !(rates[c] > 0));
  if (missing.length) return { totals: original, missing };
  const total = rows.reduce(
    (t, r) => {
      const rate = r.currency === 'VND' ? 1 : rates[r.currency];
      addMetrics(t, { ...r, spend: r.spend * rate, revenue: r.revenue === null ? null : r.revenue * rate });
      t.adCount += r.adCount;
      return t;
    },
    { ...rows[0], ...emptyMetrics(), currency: 'VND', id: 'total-VND-converted', name: 'Total', status: '', adCount: 0, spendVnd: null, converted: true } as ReportRow,
  );
  Object.assign(total, ratios(total), { spendVnd: total.spend });
  return { totals: [total, ...original], missing: [] };
}

/** Mỗi loại tiền một dòng tổng (theo thứ tự chữ cái); các dòng khác loại tiền không bao giờ được cộng chung. Không có dòng nào thì không có tổng. */
export function totalsByCurrency(rows: ReportRow[]): ReportRow[] {
  const byCurrency = Map.groupBy(rows, (r) => r.currency);
  return [...byCurrency.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, group]) => {
      const total = group.reduce((t, r) => {
        addMetrics(t, r);
        t.adCount += r.adCount;
        return t;
      }, { ...group[0], ...emptyMetrics(), currency, id: `total-${currency}`, name: 'Tổng', status: '', adCount: 0, spendVnd: null } as ReportRow);
      return Object.assign(total, ratios(total));
    });
}
