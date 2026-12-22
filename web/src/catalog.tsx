import { Tooltip } from 'antd';
import type { TableColumnType } from 'antd';
import type { ReportRow } from '../../src/report.ts';
import { metricColumns, metricKind, money, num } from './columns.tsx';

/** Danh mục cột có thể bật/tắt (US-03). Tên cột theo đúng trường Facebook Marketing API; cột tự tính ghi công thức hoặc tên trường tương đương. */
export type Kind = 'money' | 'count' | 'percent' | 'seconds';
/** `value` là số của cột trên một dòng (cho bộ lọc chỉ số, US-37), `kind` là đơn vị. */
export type CatalogColumn = { key: string; group: string; column: TableColumnType<ReportRow>; default: boolean; value: (r: ReportRow) => number | null; kind: Kind };
const ratio = (a: number | null | undefined, b: number | null | undefined, scale = 1) => (a === null || a === undefined || !b ? null : (a / b) * scale);
const show = (kind: Kind, v: number | null, r: ReportRow) =>
  kind === 'money' ? money(v, r.currency) : kind === 'percent' ? (v === null ? '—' : `${num(v, 1)}%`) : kind === 'seconds' ? (v === null ? '—' : `${num(v, 1)}s`) : num(v);

function derived(key: string, group: string, kind: Kind, get: (r: ReportRow) => number | null, hint?: string, width = 150): CatalogColumn {
  return {
    key, group, default: false, value: get, kind,
    column: {
      key, width, align: 'right', sorter: (a, b) => (get(a) ?? -1) - (get(b) ?? -1),
      title: <Tooltip title={hint}><span style={{ wordBreak: 'break-all' }}>{key}</span></Tooltip>,
      render: (_: unknown, r) => show(kind, get(r), r),
    },
  };
}

const x = (k: string) => (r: ReportRow) => r.extra[k] ?? null;

// Các cột đã có sẵn trong metricColumns (cột mặc định) nên không lặp lại ở phần hành động.
const HAVE_ACTION = new Set(['omni_purchase', 'onsite_conversion.total_messaging_connection', 'onsite_conversion.messaging_user_depth_2_message_send', 'video_view']);

export function buildCatalog(extraKeys: string[]): CatalogColumn[] {
  const base: CatalogColumn[] = metricColumns.map((column) => ({ key: String(column.key), group: 'Default', column, default: true, kind: metricKind[String(column.key)], value: (r: ReportRow) => (r[column.key as keyof ReportRow] as number | null | undefined) ?? null }));
  const fixed: CatalogColumn[] = [
    derived('cpc', 'Clicks', 'money', (r) => ratio(r.spend, r.clicks), 'Chi phí ÷ lượt bấm', 110),
    derived('inline_link_clicks', 'Clicks', 'count', (r) => r.link_clicks),
    derived('inline_link_click_ctr', 'Clicks', 'percent', (r) => ratio(r.link_clicks, r.impressions, 100), 'inline_link_clicks ÷ impressions'),
    derived('cost_per_inline_link_click', 'Clicks', 'money', (r) => ratio(r.spend, r.link_clicks), 'spend ÷ inline_link_clicks'),
    derived('outbound_clicks', 'Clicks', 'count', x('outbound_clicks')),
    derived('inline_post_engagement', 'Clicks', 'count', x('inline_post_engagement')),
    derived('social_spend', 'Clicks', 'money', x('social_spend')),
    derived('video_play_actions', 'Video', 'count', x('video_play_actions')),
    derived('video_30_sec_watched_actions', 'Video', 'count', x('video_30_sec_watched_actions')),
    derived('video_p25_watched_actions', 'Video', 'count', x('video_p25_watched_actions')),
    derived('video_p50_watched_actions', 'Video', 'count', x('video_p50_watched_actions')),
    derived('video_p75_watched_actions', 'Video', 'count', x('video_p75_watched_actions')),
    derived('video_p95_watched_actions', 'Video', 'count', x('video_p95_watched_actions')),
    derived('video_p100_watched_actions', 'Video', 'count', x('video_p100_watched_actions')),
    derived('video_thruplay_watched_actions', 'Video', 'count', (r) => r.thruplay),
    derived('cost_per_thruplay', 'Video', 'money', (r) => ratio(r.spend, r.thruplay), 'spend ÷ video_thruplay_watched_actions'),
    derived('video_avg_time_watched_actions', 'Video', 'seconds', (r) => ratio(r.extra.video_watch_seconds, r.extra.video_play_actions), 'Tổng giây xem ÷ tổng lượt phát'),
  ];
  const dynamic: CatalogColumn[] = [];
  for (const k of extraKeys) {
    if (k.startsWith('actions.')) {
      const t = k.slice('actions.'.length);
      if (HAVE_ACTION.has(t)) continue;
      dynamic.push(derived(k, 'Actions', 'count', x(k), undefined, 200));
      dynamic.push(derived(`cost_per_action_type.${t}`, 'Cost per action', 'money', (r) => ratio(r.spend, r.extra[k]), `spend ÷ ${k}`, 230));
    } else if (k.startsWith('action_values.')) {
      if (k === 'action_values.omni_purchase') continue;
      dynamic.push(derived(k, 'Action values', 'money', x(k), undefined, 200));
    }
  }
  return [...base, ...fixed, ...dynamic];
}
