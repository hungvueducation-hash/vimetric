// Phễu từng bước (US-06a). Tên bước theo đúng trường Facebook. Tính từ các dòng báo cáo, không gọi thêm Facebook.
import type { ReportRow } from './report.ts';

/** Các bước từ trên xuống. `Hiển thị` lấy từ cột riêng; các bước còn lại lấy khoá trong `extra`. Mua lại (Odoo) chưa có ở giai đoạn 1. */
export const FUNNEL_STEPS = [
  { field: 'impressions', extra: null },
  { field: 'actions.link_click', extra: 'actions.link_click' },
  { field: 'actions.onsite_conversion.messaging_welcome_message_view', extra: 'actions.onsite_conversion.messaging_welcome_message_view' },
  { field: 'actions.onsite_conversion.total_messaging_connection', extra: 'actions.onsite_conversion.total_messaging_connection' },
  { field: 'actions.onsite_conversion.messaging_user_depth_2_message_send', extra: 'actions.onsite_conversion.messaging_user_depth_2_message_send' },
  { field: 'actions.omni_purchase', extra: 'actions.omni_purchase' },
] as const;

export type FunnelStep = {
  field: string;
  /** null là Facebook không trả số cho bước này (chưa có dữ liệu), khác với 0. */
  value: number | null;
  /** Bước gần nhất phía trên có số, dùng làm mốc cho `fromPrevious` (bước liền trước thiếu số thì lùi lên bước kế). null ở bước đầu. */
  previousField: string | null;
  /** % so với `previousField`; null khi bước này thiếu số, không có bước nào phía trên có số, hoặc mốc bằng 0. Có thể lớn hơn 100: hiện đúng số thật. */
  fromPrevious: number | null;
  /** % so với hiển thị. */
  fromTop: number | null;
  /** Chi tiêu ÷ số của bước; null khi không tính được (số 0, thiếu số, hoặc các dòng khác loại tiền). */
  costPer: number | null;
};

export type Funnel = { steps: FunnelStep[]; spend: number | null; currency: string | null; rows: number };

const pct = (a: number | null, b: number | null) => (a === null || !b ? null : (a / b) * 100);

/** Cộng các dòng rồi tính phễu. Chi phí mỗi bước chỉ có khi mọi dòng cùng loại tiền (không cộng chéo tiền khác loại). */
export function funnelOf(rows: ReportRow[]): Funnel {
  const extra: Record<string, number> = {};
  let impressions = 0;
  let spend = 0;
  for (const r of rows) {
    impressions += r.impressions;
    spend += r.spend;
    for (const [k, v] of Object.entries(r.extra)) extra[k] = (extra[k] ?? 0) + v;
  }
  const currencies = new Set(rows.map((r) => r.currency));
  const sameCurrency = currencies.size === 1;
  const steps: FunnelStep[] = [];
  for (const [i, s] of FUNNEL_STEPS.entries()) {
    const value = s.extra === null ? impressions : (extra[s.extra] ?? null);
    const prev = i === 0 ? undefined : steps.slice(0, i).findLast((p) => p.value !== null);
    steps.push({
      field: s.field,
      value,
      previousField: prev?.field ?? null,
      fromPrevious: prev ? pct(value, prev.value) : null,
      fromTop: i === 0 ? null : pct(value, impressions),
      costPer: sameCurrency && value ? spend / value : null,
    });
  }
  return { steps, spend: sameCurrency ? spend : null, currency: sameCurrency ? [...currencies][0] : null, rows: rows.length };
}
