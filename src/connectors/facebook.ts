// Chỉ đọc: file này chỉ có lệnh GET. Không thêm hàm tạo, sửa, tắt hay bật quảng cáo.
import { setTimeout as sleep } from 'node:timers/promises';

import type { Metrics } from '../metrics.ts';

const ACTION = {
  orders: 'omni_purchase',
  mess: 'onsite_conversion.total_messaging_connection',
  mess_tt: 'onsite_conversion.messaging_user_depth_2_message_send',
  video_3s: 'video_view',
};
// Mọi trường CỘNG ĐƯỢC qua ngày và quảng cáo (Hùng chốt 22/12). Không lấy reach, frequency, unique_*, xếp hạng: không cộng được qua nhiều ngày.
export const INSIGHT_FIELDS = [
  'ad_id', 'spend', 'impressions', 'clicks', 'inline_link_clicks', 'inline_post_engagement', 'social_spend', 'outbound_clicks',
  'actions', 'action_values', 'video_play_actions', 'video_30_sec_watched_actions', 'video_p25_watched_actions', 'video_p50_watched_actions',
  'video_p75_watched_actions', 'video_p95_watched_actions', 'video_p100_watched_actions', 'video_thruplay_watched_actions', 'video_avg_time_watched_actions',
].join(',');
const RATE_LIMIT_CODES = new Set([1, 2, 4, 17, 32, 613, 80000, 80004]);

type Action = { action_type: string; value: string };
export type InsightRow = {
  ad_id?: string;
  date_start?: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  inline_link_clicks?: string;
  actions?: Action[];
  action_values?: Action[];
  video_thruplay_watched_actions?: Action[];
  [field: string]: unknown;
};
export type AdInfo = {
  id: string;
  name: string;
  effective_status: string;
  created_time: string;
  campaign: { id: string; name: string; objective?: string; effective_status: string };
  adset: { id: string; name: string; optimization_goal?: string; effective_status: string };
};
export type AccountInfo = { account_id: string; name: string; currency: string; timezone_name: string };

function action(list: Action[] | undefined, type: string): number | null {
  const found = list?.find((a) => a.action_type === type);
  return found ? Number(found.value) : null;
}

/** Facebook bỏ hẳn trường khi không có dữ liệu. Doanh thu thiếu giữ là null, không ghi 0. */
export function toMetrics(row: InsightRow): Metrics {
  return {
    spend: Number(row.spend ?? 0),
    impressions: Number(row.impressions ?? 0),
    clicks: Number(row.clicks ?? 0),
    link_clicks: Number(row.inline_link_clicks ?? 0),
    mess: action(row.actions, ACTION.mess) ?? 0,
    mess_tt: action(row.actions, ACTION.mess_tt) ?? 0,
    orders: action(row.actions, ACTION.orders) ?? 0,
    video_3s: action(row.actions, ACTION.video_3s) ?? 0,
    thruplay: Number(row.video_thruplay_watched_actions?.[0]?.value ?? 0),
    revenue: action(row.action_values, ACTION.orders),
  };
}

const ARRAY_FIELDS = [
  'outbound_clicks', 'video_play_actions', 'video_30_sec_watched_actions', 'video_p25_watched_actions', 'video_p50_watched_actions',
  'video_p75_watched_actions', 'video_p95_watched_actions', 'video_p100_watched_actions',
] as const;
const sumAction = (list: unknown) => (Array.isArray(list) ? (list as Action[]).reduce((t, a) => t + Number(a.value), 0) : null);

/**
 * Các số cộng được ngoài `Metrics`, tên theo trường Facebook: `actions.<action_type>`, `action_values.<action_type>`, `outbound_clicks`,
 * `video_p25_watched_actions`..., `inline_post_engagement`, `social_spend`. `video_watch_seconds` = thời gian xem trung bình × lượt phát
 * (để cộng được; trung bình lại bằng tổng giây ÷ tổng lượt phát). Trường Facebook không trả thì không có khoá (khác 0).
 */
export function toExtra(row: InsightRow): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of ['inline_post_engagement', 'social_spend'] as const) if (row[f] !== undefined) out[f] = Number(row[f]);
  for (const f of ARRAY_FIELDS) {
    const v = sumAction(row[f]);
    if (v !== null) out[f] = v;
  }
  for (const a of row.actions ?? []) out[`actions.${a.action_type}`] = Number(a.value);
  for (const a of row.action_values ?? []) out[`action_values.${a.action_type}`] = Number(a.value);
  const avg = sumAction(row.video_avg_time_watched_actions);
  const plays = out.video_play_actions;
  if (avg !== null && plays) out.video_watch_seconds = avg * plays;
  return out;
}

/** Phần trăm hạn ngạch cao nhất đọc từ header x-business-use-case-usage. */
export function usagePercent(header: string | null): number {
  if (!header) return 0;
  const entries = Object.values(JSON.parse(header) as Record<string, Record<string, unknown>[]>).flat();
  return Math.max(0, ...entries.flatMap((e) => [e.call_count, e.total_cputime, e.total_time].map((v) => Number(v ?? 0))));
}

export class FacebookClient {
  #base: string;
  #token: string;
  #fetch: typeof fetch;
  #wait: (ms: number) => Promise<unknown>;
  /** Mức hạn ngạch cao nhất Facebook báo trong phiên này (%), và số lượt gọi. */
  peakUsage = 0;
  calls = 0;

  constructor(token: string, apiVersion: string, fetcher: typeof fetch = fetch, wait: (ms: number) => Promise<unknown> = sleep) {
    this.#base = `https://graph.facebook.com/${apiVersion}/`;
    this.#token = token;
    this.#fetch = fetcher;
    this.#wait = wait;
  }

  async #get(url: string): Promise<any> {
    for (let attempt = 1; ; attempt++) {
      let status = 0;
      let body: any;
      try {
        this.calls++;
        const res = await this.#fetch(url, {
          method: 'GET',
          headers: { Authorization: `Bearer ${this.#token}` },
          signal: AbortSignal.timeout(120_000),
        });
        status = res.status;
        body = await res.json();
        if (res.ok) {
          const usage = usagePercent(res.headers.get('x-business-use-case-usage'));
          this.peakUsage = Math.max(this.peakUsage, usage);
          if (usage >= 75) await this.#wait(60_000);
          return body;
        }
      } catch (error) {
        body = { error: { message: (error as Error).name } };
      }
      const code = body?.error?.code;
      const retryable = status === 0 || status >= 500 || RATE_LIMIT_CODES.has(code);
      // Không đưa URL vào thông báo lỗi: trang tiếp theo của Facebook có thể chứa token.
      if (!retryable || attempt === 4) throw new Error(`Facebook API lỗi (HTTP ${status}, mã ${code ?? '-'}): ${body?.error?.message ?? 'không rõ'}`);
      await this.#wait(attempt * 15_000);
    }
  }

  #url(path: string, params: Record<string, string>): string {
    return `${this.#base}${path}?${new URLSearchParams(params)}`;
  }

  account(accountId: string): Promise<AccountInfo> {
    return this.#get(this.#url(`act_${accountId}`, { fields: 'account_id,name,currency,timezone_name' }));
  }

  async insights(accountId: string, params: Record<string, string>): Promise<InsightRow[]> {
    const rows: InsightRow[] = [];
    let url: string | undefined = this.#url(`act_${accountId}/insights`, { limit: '200', ...params });
    while (url) {
      const page: { data: InsightRow[]; paging?: { next?: string } } = await this.#get(url);
      rows.push(...page.data);
      url = page.paging?.next;
    }
    return rows;
  }

  async ads(ids: string[]): Promise<AdInfo[]> {
    const found: AdInfo[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const page = await this.#get(
        this.#url('', {
          ids: ids.slice(i, i + 50).join(','),
          fields: 'id,name,effective_status,created_time,campaign{id,name,objective,effective_status},adset{id,name,optimization_goal,effective_status}',
        }),
      );
      found.push(...(Object.values(page) as AdInfo[]));
    }
    return found;
  }
}
