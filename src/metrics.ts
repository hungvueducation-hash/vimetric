/** Các số cộng được theo ngày. `revenue` null nghĩa là Facebook không ghi, khác với 0. */
export const SUM_KEYS = ['spend', 'impressions', 'clicks', 'link_clicks', 'mess', 'mess_tt', 'orders', 'video_3s', 'thruplay'] as const;
export type Metrics = Record<(typeof SUM_KEYS)[number], number> & { revenue: number | null };

export const emptyMetrics = (): Metrics => ({ ...(Object.fromEntries(SUM_KEYS.map((k) => [k, 0])) as Omit<Metrics, 'revenue'>), revenue: null });

export function addMetrics(into: Metrics, more: Metrics): Metrics {
  for (const k of SUM_KEYS) into[k] += more[k];
  if (more.revenue !== null) into.revenue = (into.revenue ?? 0) + more.revenue;
  return into;
}

const div = (a: number, b: number | null, scale = 1) => (b ? (a / b) * scale : null);

export function ratios(m: Metrics) {
  return {
    cpqc: div(m.spend, m.revenue, 100),
    cost_per_mess: div(m.spend, m.mess),
    cost_per_mess_tt: div(m.spend, m.mess_tt),
    mess_tt_rate: div(m.mess_tt, m.mess, 100),
    close_rate: div(m.orders, m.mess, 100),
    cost_per_order: div(m.spend, m.orders),
    aov: div(m.revenue ?? 0, m.orders),
    ctr: div(m.clicks, m.impressions, 100),
    cpm: div(m.spend, m.impressions, 1000),
    hook_rate: div(m.video_3s, m.impressions, 100),
    hold_rate: div(m.thruplay, m.impressions, 100),
  };
}
