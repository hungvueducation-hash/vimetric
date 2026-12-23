import type Database from 'better-sqlite3';
import { rateOn, type FxHistory } from './fx.ts';
import { addMetrics, emptyMetrics, ratios, SUM_KEYS, type Metrics } from './metrics.ts';
import { DEFAULT_THRESHOLDS, judge, reactivation, type Flag, type Thresholds, type Verdict } from './rules.ts';

export const LEVELS = ['account', 'campaign', 'adset', 'ad'] as const;
export type Level = (typeof LEVELS)[number];
export type ReportRow = Metrics &
  ReturnType<typeof ratios> & {
    id: string; name: string; currency: string; status: string;
    accountId: string; campaignId: string | null; adsetId: string | null;
    adCount: number;
    /**
     * Các số cộng được khác của Facebook, tên theo trường (`actions.link_click`, `video_p25_watched_actions`...), xem `toExtra`.
     * Chỉ gồm các ngày đã lấy lại sau khi có cột này; ngày chưa lấy lại không có khoá (khác 0).
     */
    extra: Record<string, number>;
    /** Phần tiền của `extra` (`social_spend`, `action_values.*`) đã quy đổi VND từng ngày; VND thì bằng số gốc. Không có khi thiếu tỷ giá. */
    moneyVnd: Record<string, number>;
    /** Chỉ có ở dòng đã quy đổi để hiển thị (`toVnd`): loại tiền gốc của tài khoản. */
    originalCurrency?: string;
    /**
     * Chi phí và doanh thu quy đổi về VND, từng ngày theo tỷ giá có hiệu lực vào ngày đó (US-26). VND thì bằng số gốc.
     * null khi loại tiền của dòng chưa có tỷ giá nào (không đoán). `revenueVnd` null còn khi Facebook không ghi doanh thu.
     */
    spendVnd: number | null;
    revenueVnd: number | null;
    /** Chỉ có ở cấp quảng cáo (US-04, US-05a): nhãn và lý do, xét trên số từ lúc quảng cáo bắt đầu chạy, không theo khoảng ngày đang xem. */
    flag?: Flag;
    reason?: string;
    /** Chỉ có ở dòng tổng: true là tổng đã quy đổi về VND. */
    converted?: boolean;
  };
/**
 * `totals`: mỗi loại tiền một dòng tổng, không bao giờ cộng chéo tiền khác loại (US-26).
 * Có từ hai loại tiền trở lên và đủ tỷ giá thì thêm một dòng tổng đã quy đổi về VND ở đầu.
 */
export type Report = { rows: ReportRow[]; totals: ReportRow[]; /** Mọi khoá có trong `extra` của các dòng, để giao diện dựng cột. */ extraKeys: string[] };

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

type Converted = { spendVnd: number | null; revenueVnd: number | null; moneyVnd?: Record<string, number> };

const isMoneyKey = (k: string) => k === 'social_spend' || k.startsWith('action_values.');
const parseExtra = (text: string | null): Record<string, number> => (text ? (JSON.parse(text) as Record<string, number>) : {});
const addInto = (into: Record<string, number>, more: Record<string, number>, factor = 1) => {
  for (const [k, v] of Object.entries(more)) into[k] = (into[k] ?? 0) + v * factor;
};

function extraByAd(db: Database.Database, since: string, until: string) {
  const rows = db.prepare('SELECT ad_id AS adId, extra FROM daily WHERE date BETWEEN ? AND ? AND extra IS NOT NULL').all(since, until) as { adId: string; extra: string }[];
  const byAd = new Map<string, Record<string, number>>();
  for (const r of rows) addInto(byAd.get(r.adId) ?? byAd.set(r.adId, {}).get(r.adId)!, parseExtra(r.extra));
  return byAd;
}

/** Quy đổi từng ngày của các quảng cáo khác VND. Thiếu tỷ giá ở bất kỳ ngày nào thì cả quảng cáo là null (không quy đổi một phần). */
function convertedByAd(db: Database.Database, since: string, until: string, fx: FxHistory): Map<string, Converted> {
  const rows = db
    .prepare(
      `SELECT d.ad_id AS adId, d.date, d.spend, d.revenue, d.extra, a.currency
       FROM daily d JOIN ads ON ads.id = d.ad_id JOIN adsets s ON s.id = ads.adset_id JOIN campaigns c ON c.id = s.campaign_id JOIN accounts a ON a.id = c.account_id
       WHERE d.date BETWEEN ? AND ? AND a.currency != 'VND'`,
    )
    .all(since, until) as { adId: string; date: string; spend: number; revenue: number | null; extra: string | null; currency: string }[];
  const byAd = new Map<string, Converted>();
  for (const r of rows) {
    const rate = rateOn(fx[r.currency], r.date);
    const prev = byAd.get(r.adId) ?? { spendVnd: 0, revenueVnd: null, moneyVnd: {} };
    if (rate === null || prev.spendVnd === null) {
      byAd.set(r.adId, { spendVnd: null, revenueVnd: null });
      continue;
    }
    const money = prev.moneyVnd ?? {};
    addInto(money, Object.fromEntries(Object.entries(parseExtra(r.extra)).filter(([k]) => isMoneyKey(k))), rate);
    byAd.set(r.adId, { spendVnd: prev.spendVnd + r.spend * rate, revenueVnd: r.revenue === null ? prev.revenueVnd : (prev.revenueVnd ?? 0) + r.revenue * rate, moneyVnd: money });
  }
  return byAd;
}

/**
 * Nhãn cho từng quảng cáo bằng ngưỡng truyền vào (của người đang xem). Xét trên toàn bộ số đã lấy (từ lúc bắt đầu chạy), không theo
 * khoảng ngày đang xem; "đã chạy N ngày" là số ngày có chi tiêu; chi tiêu so với ngưỡng là chi tiêu từ lúc chạy, quy đổi VND (thiếu tỷ giá thì không xét được).
 */
function verdictsByAd(db: Database.Database, t: Thresholds, fx: FxHistory, now: Date) {
  const sums = db.prepare(`SELECT d.ad_id AS adId, ${SUMS}, SUM(d.spend > 0) AS days FROM daily d GROUP BY d.ad_id`).all() as (Metrics & { adId: string; days: number })[];
  const vnd = convertedByAd(db, '0000-01-01', '9999-12-31', fx);
  const info = db
    .prepare(`SELECT ads.id AS adId, a.currency AS currency, s.optimization_goal AS goal FROM ads JOIN adsets s ON s.id = ads.adset_id JOIN campaigns c ON c.id = s.campaign_id JOIN accounts a ON a.id = c.account_id`)
    .all() as { adId: string; currency: string; goal: string | null }[];
  const meta = new Map(info.map((r) => [r.adId, r]));
  const out = new Map<string, { flag: Flag; reason: string }>();
  for (const { adId, days, ...m } of sums) {
    const i = meta.get(adId);
    if (i) out.set(adId, judge(m as Metrics, days, i.currency === 'VND' ? m.spend : (vnd.get(adId)?.spendVnd ?? null), i.goal, t));
  }
  const totals = new Map(sums.map(({ adId, days, ...m }) => [adId, m as Metrics]));
  for (const [adId, v] of reactivationsByAd(db, totals, t, now)) out.set(adId, v);
  return out;
}

const FLAG_ORDER: Flag[] = ['Cần tắt', 'Nên bật lại', 'Thiếu dữ liệu', 'Đang test', 'Đạt', ''];

/** Trạng thái Facebook của quảng cáo đang tắt (tự tắt, nhóm hoặc chiến dịch bị tắt). US-22 chỉ báo cho quảng cáo ở các trạng thái này. */
export const OFF_STATUSES = ['PAUSED', 'ADSET_PAUSED', 'CAMPAIGN_PAUSED'];
/** US-22: chỉ báo "Nên bật lại" trong chừng này ngày kể từ lúc thấy quảng cáo bị tắt. */
export const REACTIVATION_DAYS = 7;

/**
 * US-22: quảng cáo đang tắt mà số hiện tại đạt ngưỡng còn số lúc tắt thì chưa (đơn đến muộn). Số lúc tắt là ảnh chụp đầu tiên của đợt tắt gần nhất
 * (ảnh chụp chỉ thêm khi trạng thái hoặc số đổi); quảng cáo lần đầu thấy đã tắt thì lấy ảnh đầu tiên. Quá `REACTIVATION_DAYS` ngày kể từ lúc đó thì thôi báo.
 */
function reactivationsByAd(db: Database.Database, current: Map<string, Metrics>, t: Thresholds, now: Date) {
  const rows = db
    .prepare(
      `SELECT s.ad_id AS adId, s.effective_status AS status, s.spend, s.revenue, r.fetched_at AS fetchedAt
       FROM snapshots s JOIN runs r ON r.id = s.run_id
       WHERE s.ad_id IN (SELECT id FROM ads WHERE effective_status IN (${OFF_STATUSES.map(() => '?').join(', ')}))
       ORDER BY s.ad_id, s.run_id`,
    )
    .all(...OFF_STATUSES) as { adId: string; status: string; spend: number; revenue: number | null; fetchedAt: string }[];
  const byAd = Map.groupBy(rows, (r) => r.adId);
  const out = new Map<string, Verdict>();
  for (const [adId, snaps] of byAd) {
    let first = snaps.length - 1;
    while (first > 0 && OFF_STATUSES.includes(snaps[first - 1].status)) first--;
    const off = snaps[first];
    const days = (now.getTime() - new Date(off.fetchedAt).getTime()) / 86_400_000;
    const m = current.get(adId);
    if (!OFF_STATUSES.includes(snaps[snaps.length - 1].status) || days > REACTIVATION_DAYS || !m) continue;
    const v = reactivation(off, m, t);
    if (v) out.set(adId, v);
  }
  return out;
}

/** Chọn nhiều TKQC (US-02): `accountIds` rỗng hoặc không có nghĩa là tất cả. */
export function buildReport(db: Database.Database, q: { level: Level; since: string; until: string; accountIds?: string[]; fx?: FxHistory; thresholds?: Thresholds; /** Giờ hiện tại, để thử; mặc định lấy giờ máy. */ now?: Date }): Report {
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
  const converted = convertedByAd(db, q.since, q.until, q.fx ?? {});
  const extras = extraByAd(db, q.since, q.until);
  const verdicts = q.level === 'ad' ? verdictsByAd(db, q.thresholds ?? DEFAULT_THRESHOLDS, q.fx ?? {}, q.now ?? new Date()) : null;
  const unconverted = new Set<string>(); // dòng có quảng cáo chưa quy đổi được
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
        adCount: 0, spendVnd: 0, revenueVnd: null, extra: {}, moneyVnd: {},
        ...(verdicts ? (({ flag, reason }) => ({ flag, reason }))(verdicts.get(ad.id) ?? { flag: '' as Flag, reason: '' }) : {}),
      };
      groups.set(id, row);
    }
    addMetrics(row, shown);
    row.adCount++;
    const adExtra = extras.get(ad.id) ?? {};
    addInto(row.extra, adExtra);
    const vnd: Converted = ad.currency === 'VND' ? { spendVnd: shown.spend, revenueVnd: shown.revenue, moneyVnd: Object.fromEntries(Object.entries(adExtra).filter(([k]) => isMoneyKey(k))) } : (converted.get(ad.id) ?? { spendVnd: null, revenueVnd: null });
    if (vnd.spendVnd === null) unconverted.add(id);
    else {
      row.spendVnd = (row.spendVnd ?? 0) + vnd.spendVnd;
      if (vnd.revenueVnd !== null) row.revenueVnd = (row.revenueVnd ?? 0) + vnd.revenueVnd;
      addInto(row.moneyVnd, vnd.moneyVnd ?? {});
    }
  }

  const rows = [...groups.values()]
    .map((r) => Object.assign(r, ratios(r), unconverted.has(r.id) ? { spendVnd: null, revenueVnd: null, moneyVnd: {} } : {}))
    .sort((a, b) => FLAG_ORDER.indexOf(a.flag ?? '') - FLAG_ORDER.indexOf(b.flag ?? '') || (b.spendVnd ?? b.spend) - (a.spendVnd ?? a.spend));
  return { rows, totals: totalsConverted(rows).totals, extraKeys: [...new Set(rows.flatMap((r) => Object.keys(r.extra)))].sort() };
}

/**
 * Tổng cho các dòng, có tính quy đổi. Một loại tiền thì chỉ có tổng loại đó. Từ hai loại tiền trở lên: mọi dòng đã quy đổi được thì thêm
 * dòng tổng quy đổi VND ở đầu (kèm tổng gốc từng loại, để xem được số gốc); còn dòng chưa quy đổi được thì chỉ có tổng gốc,
 * và `missing` nêu các loại tiền chưa có tỷ giá.
 */
export function totalsConverted(rows: ReportRow[]): { totals: ReportRow[]; missing: string[] } {
  const original = totalsByCurrency(rows);
  if (original.length < 2) return { totals: original, missing: [] };
  const missing = [...new Set(rows.filter((r) => r.spendVnd === null).map((r) => r.currency))].sort();
  if (missing.length) return { totals: original, missing };
  const total = vndTotal(rows)!;
  return { totals: [total, ...original], missing: [] };
}

/**
 * Một dòng tổng duy nhất quy đổi VND, cho thẻ Overview (Hùng, 22/12: chỉ giữ một thẻ VND). Dùng được cả khi chỉ có một loại tiền (VND thì bằng số gốc).
 * null khi không có dòng nào, hoặc còn dòng chưa quy đổi được (thiếu tỷ giá): không cộng một phần.
 */
export function vndTotal(rows: ReportRow[]): ReportRow | null {
  if (rows.length === 0 || rows.some((r) => r.spendVnd === null)) return null;
  const total = rows.reduce(
    (t, r) => {
      addMetrics(t, { ...r, spend: r.spendVnd!, revenue: r.revenueVnd });
      t.adCount += r.adCount;
      return t;
    },
    { ...rows[0], ...emptyMetrics(), currency: 'VND', id: 'total-VND-converted', name: 'Total', status: '', adCount: 0, spendVnd: null, revenueVnd: null, extra: {}, moneyVnd: {}, converted: true } as ReportRow,
  );
  for (const r of rows) addInto(total.extra, { ...r.extra, ...r.moneyVnd });
  return Object.assign(total, ratios(total), { spendVnd: total.spend, revenueVnd: total.revenue });
}

/**
 * Dòng hiển thị mặc định quy đổi VND (Hùng, 22/12): chi phí, doanh thu và mọi chỉ số tiền suy ra từ chúng (chi phí mỗi đơn, mỗi tin nhắn, CPM...)
 * tính lại bằng VND. Chưa quy đổi được (thiếu tỷ giá) thì giữ nguyên số gốc và loại tiền gốc, không đoán.
 */
export function toVnd(row: ReportRow): ReportRow {
  if (row.currency === 'VND' || row.spendVnd === null) return row;
  const m = { ...row, spend: row.spendVnd, revenue: row.revenueVnd };
  return { ...m, ...ratios(m), extra: { ...row.extra, ...row.moneyVnd }, currency: 'VND', originalCurrency: row.currency };
}

/** Các loại tiền (khác VND) của những dòng chưa quy đổi được vì thiếu tỷ giá. */
export const missingCurrencies = (rows: ReportRow[]) => [...new Set(rows.filter((r) => r.spendVnd === null).map((r) => r.currency))].sort();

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
      }, { ...group[0], ...emptyMetrics(), currency, id: `total-${currency}`, name: 'Tổng', status: '', adCount: 0, spendVnd: null, revenueVnd: null, extra: {}, moneyVnd: {} } as ReportRow);
      for (const r of group) addInto(total.extra, r.extra);
      return Object.assign(total, ratios(total));
    });
}
