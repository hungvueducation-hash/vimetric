// Quy tắc "cần tắt" và "nên bật lại" (PRD mục 3). Luật cố định, xét trên số từ lúc quảng cáo bắt đầu chạy.
import type { Metrics } from './metrics.ts';

/** `minSpend` là ngưỡng chi tiêu tính bằng VND: tiêu chưa tới mức này thì quảng cáo còn trong giai đoạn test. */
export type Thresholds = { cpqcPercent: number; minDays: number; minSpend: number };
export const DEFAULT_THRESHOLDS: Thresholds = { cpqcPercent: 50, minDays: 3, minSpend: 1_000_000 };
export type Flag = 'Đạt' | 'Cần tắt' | 'Đang test' | 'Thiếu dữ liệu' | 'Nên bật lại' | '';
export type Verdict = { flag: Flag; reason: string };

const NOT_EVALUATED = new Set(['POST_ENGAGEMENT', 'REACH']);
const money = (n: number) => Math.round(n).toLocaleString('vi-VN');
const meets = (m: Pick<Metrics, 'spend' | 'revenue'>, t: Thresholds) => !!m.revenue && (m.spend / m.revenue) * 100 < t.cpqcPercent;

/** `spendVnd`: chi tiêu từ lúc chạy, đã quy đổi VND để so với `minSpend`; null là chưa quy đổi được (thiếu tỷ giá). */
export function judge(m: Metrics, days: number, spendVnd: number | null, goal: string | null, t: Thresholds = DEFAULT_THRESHOLDS): Verdict {
  if (goal && NOT_EVALUATED.has(goal)) return { flag: '', reason: 'Mục tiêu tương tác/tiếp cận: không xét' };
  if (m.orders > 0 && !m.revenue) return { flag: 'Thiếu dữ liệu', reason: `Có ${m.orders} đơn nhưng Facebook không ghi doanh thu` };
  const cpqc = m.revenue ? `%CPQC ${Math.round((m.spend / m.revenue) * 100)}%` : 'Chưa có doanh thu';
  if (meets(m, t)) return { flag: 'Đạt', reason: `${cpqc}, dưới ${t.cpqcPercent}%` };
  if (spendVnd === null) return { flag: 'Thiếu dữ liệu', reason: 'Chưa có tỷ giá để quy đổi chi tiêu sang VND (xem Settings)' };
  const detail = `${cpqc}; đã chạy ${days} ngày, tiêu ${money(spendVnd)} VND (ngưỡng ${t.minDays} ngày và ${money(t.minSpend)} VND)`;
  return days >= t.minDays && spendVnd >= t.minSpend ? { flag: 'Cần tắt', reason: detail } : { flag: 'Đang test', reason: detail };
}

/** `atOff` là số lúc thấy quảng cáo bị tắt. */
export function reactivation(atOff: Pick<Metrics, 'spend' | 'revenue'>, now: Metrics, t: Thresholds = DEFAULT_THRESHOLDS): Verdict | null {
  if (meets(atOff, t) || !meets(now, t)) return null;
  const pct = (m: Pick<Metrics, 'spend' | 'revenue'>) => (m.revenue ? `${Math.round((m.spend / m.revenue) * 100)}%` : 'chưa có doanh thu');
  return { flag: 'Nên bật lại', reason: `Lúc tắt: ${pct(atOff)}; hiện tại: ${pct(now)}` };
}
