import { Alert, Card, Flex, Statistic, Tag, Tooltip, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { missingCurrencies, vndTotal, type Report, type ReportRow } from '../../src/report.ts';
import { ApiError, getJson } from './api.ts';
import { money } from './columns.tsx';
import { L } from './labels.ts';

const pct = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`);
const count = (v: number | null) => (v === null ? '—' : v.toLocaleString('vi-VN'));

/** Tổng quan US-01a: 8 chỉ số của khoảng ngày đang chọn ở bộ lọc thời gian chung, một thẻ duy nhất đã quy đổi VND (Hùng, 22/12). Thiếu tỷ giá thì không hiện thẻ, nói rõ cần tỷ giá nào. */
export function Overview({ accountIds, since, until, reload, onExpired }: { accountIds: string[]; since: string; until: string; reload: number; onExpired: () => void }) {
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    getJson<Report>(`/api/report?${new URLSearchParams({ level: 'account', since, until, account: accountIds.join(',') })}`)
      .then((r) => !stale && (setRows(r.rows), setError('')))
      .catch((e) => !stale && (e instanceof ApiError && e.status === 401 ? onExpired() : (setRows([]), setError(e.message))));
    return () => { stale = true; };
  }, [since, until, accountIds, reload]);

  const t = vndTotal(rows);
  const missing = missingCurrencies(rows);
  const fromOtherCurrency = rows.some((r) => r.currency !== 'VND');

  return (
    <div style={{ marginBottom: 12 }}>
      {error && <Alert type="error" message={error} style={{ marginBottom: 8 }} />}
      {rows.length === 0 && !error && <Typography.Text type="secondary">Không có số trong kỳ này.</Typography.Text>}
      {missing.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={L.overviewNeedsRates(missing)} />}
      {t && (
        <Card size="small" style={{ marginBottom: 8 }} title={fromOtherCurrency ? <Tooltip title={L.ratesNote}>{L.overview('VND', true)}</Tooltip> : L.overview('VND')}>
          <Flex gap={32} wrap>
            <Statistic title={L.metric.spend} value={money(t.spend, t.currency)} />
            <Statistic title={L.metric.cpqc} value={pct(t.cpqc)} />
            <Statistic title={L.metric.mess} value={count(t.mess)} />
            <Statistic title={L.metric.cost_per_mess} value={money(t.cost_per_mess, t.currency)} />
            <Statistic title={<>{L.metric.revenue} <Tag>{L.estimated}</Tag></>} value={money(t.revenue, t.currency)} />
            <Statistic title={<>{L.metric.orders} <Tag>{L.estimated}</Tag></>} value={count(t.orders)} />
            <Statistic title={<>{L.metric.cost_per_order} <Tag>{L.estimated}</Tag></>} value={money(t.cost_per_order, t.currency)} />
            <Statistic title={<>{L.metric.aov} <Tag>{L.estimated}</Tag></>} value={money(t.aov, t.currency)} />
          </Flex>
        </Card>
      )}
    </div>
  );
}
