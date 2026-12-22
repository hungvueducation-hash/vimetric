// Đề xuất ngưỡng từ dữ liệu của nhóm (US-38). Với mỗi bước phễu: tỷ lệ của từng quảng cáo (cộng cả khoảng ngày), chỉ lấy quảng cáo
// đủ lượng ở bước liền trước, rồi đề xuất phân vị 25. Không tự đổi ngưỡng đang dùng; chỉ tính để người dùng bấm "dùng đề xuất".
import type Database from 'better-sqlite3';
import { FUNNEL_STEPS, MIN_RATE_KEYS, MIN_VOLUME } from './funnel.ts';

/** Số quảng cáo tối thiểu để dám đề xuất; ít hơn thì trả null. */
export const MIN_ADS_FOR_SUGGESTION = 30;
/** Mức phân vị dùng làm đề xuất: 25% quảng cáo kém nhất nằm dưới ngưỡng. */
export const SUGGESTION_PERCENTILE = 0.25;

export type Suggestion = { value: number | null; ads: number };

function percentile(sorted: number[], p: number): number {
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  return sorted[lo] + (sorted[Math.ceil(pos)] - sorted[lo]) * (pos - lo);
}

/** Đề xuất theo khoá thiết lập (`funnel.minRate.*`). `ads` là số quảng cáo đủ lượng đã dùng để tính. */
export function suggestMinRates(db: Database.Database, since: string, until: string): Record<string, Suggestion> {
  const rows = db.prepare('SELECT ad_id AS adId, impressions, extra FROM daily WHERE date BETWEEN ? AND ?').all(since, until) as { adId: string; impressions: number; extra: string | null }[];
  const totals = new Map<string, Record<string, number>>();
  for (const r of rows) {
    const t = totals.get(r.adId) ?? totals.set(r.adId, {}).get(r.adId)!;
    t.impressions = (t.impressions ?? 0) + r.impressions;
    for (const [k, v] of Object.entries(r.extra ? (JSON.parse(r.extra) as Record<string, number>) : {})) t[k] = (t[k] ?? 0) + v;
  }
  const out: Record<string, Suggestion> = {};
  for (const [i, step] of FUNNEL_STEPS.entries()) {
    const key = MIN_RATE_KEYS[step.field];
    if (!key) continue;
    const prev = FUNNEL_STEPS[i - 1].field;
    const rates: number[] = [];
    for (const t of totals.values()) {
      const base = t[prev] ?? 0;
      if (base >= (MIN_VOLUME[prev] ?? 0) && base > 0) rates.push(((t[step.field] ?? 0) / base) * 100);
    }
    rates.sort((a, b) => a - b);
    out[key] = { ads: rates.length, value: rates.length < MIN_ADS_FOR_SUGGESTION ? null : Math.round(percentile(rates, SUGGESTION_PERCENTILE) * 10) / 10 };
  }
  return out;
}
