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

export type Owner = 'marketing' | 'sale';
export type CutPoint = 'first_message' | 'second_reply';

/** Khoá thiết lập của ngưỡng tỷ lệ tối thiểu cho từng bước (tỷ lệ so với bước liền trước, tính bằng %). Bước đầu và bước đơn chưa có ngưỡng. */
export const MIN_RATE_KEYS: Record<string, string> = {
  'actions.link_click': 'funnel.minRate.link_click',
  'actions.onsite_conversion.messaging_welcome_message_view': 'funnel.minRate.welcome_message_view',
  'actions.onsite_conversion.total_messaging_connection': 'funnel.minRate.total_messaging_connection',
  'actions.onsite_conversion.messaging_user_depth_2_message_send': 'funnel.minRate.user_depth_2_message_send',
};

/** Ngưỡng ban đầu: phân vị 25 (làm tròn) của tỷ lệ từng bước trên quảng cáo thật, 24/9–22/12/2026. Số tạm; US-38 sẽ để hệ thống đề xuất. */
export const DEFAULT_MIN_RATES: Record<string, number> = {
  [MIN_RATE_KEYS['actions.link_click']]: 0.5,
  [MIN_RATE_KEYS['actions.onsite_conversion.messaging_welcome_message_view']]: 35,
  [MIN_RATE_KEYS['actions.onsite_conversion.total_messaging_connection']]: 25,
  [MIN_RATE_KEYS['actions.onsite_conversion.messaging_user_depth_2_message_send']]: 35,
};

/** Số lượng tối thiểu ở bước liền trước để tỷ lệ đủ tin cậy; thấp hơn thì không tô đỏ. Số tạm, chọn theo phân bố thật. */
export const MIN_VOLUME: Record<string, number> = {
  impressions: 2000,
  'actions.link_click': 100,
  'actions.onsite_conversion.messaging_welcome_message_view': 50,
  'actions.onsite_conversion.total_messaging_connection': 30,
  'actions.onsite_conversion.messaging_user_depth_2_message_send': 30,
};

export type FunnelRules = { cutPoint: CutPoint; minRates: Record<string, number> };
export const DEFAULT_RULES: FunnelRules = { cutPoint: 'second_reply', minRates: DEFAULT_MIN_RATES };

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
  /** Bước này thuộc phần marketing hay sale, theo điểm cắt. null ở bước đầu. */
  owner: Owner | null;
  /** Ngưỡng tối thiểu (%) của bước này; null là bước chưa có ngưỡng. */
  minRate: number | null;
  /** true: tỷ lệ kém hơn ngưỡng (tô đỏ). false: đạt. null: chưa kết luận được (chưa có ngưỡng, thiếu số, hoặc bước liền trước chưa đủ lượng). */
  weak: boolean | null;
  /** Bước có ngưỡng nhưng bước làm mốc chưa đủ lượng để kết luận. */
  lowVolume: boolean;
};

export type Funnel = { steps: FunnelStep[]; spend: number | null; currency: string | null; rows: number };

const pct = (a: number | null, b: number | null) => (a === null || !b ? null : (a / b) * 100);

/** Cộng các dòng rồi tính phễu. Chi phí mỗi bước chỉ có khi mọi dòng cùng loại tiền (không cộng chéo tiền khác loại). */
export function funnelOf(rows: ReportRow[], rules: FunnelRules = DEFAULT_RULES): Funnel {
  const cutIndex = rules.cutPoint === 'first_message' ? 3 : 4; // bước cuối cùng còn thuộc marketing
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
    const key = MIN_RATE_KEYS[s.field];
    const minRate = key ? (rules.minRates[key] ?? DEFAULT_MIN_RATES[key]) : null;
    const rate = prev ? pct(value, prev.value) : null;
    const lowVolume = minRate !== null && !!prev && (prev.value ?? 0) < (MIN_VOLUME[prev.field] ?? 0);
    steps.push({
      owner: i === 0 ? null : i <= cutIndex ? 'marketing' : 'sale',
      minRate,
      lowVolume,
      weak: minRate === null || rate === null || lowVolume ? null : rate < minRate,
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
