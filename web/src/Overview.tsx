import { Alert, Card, Flex, Statistic, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import type { Report, ReportRow } from '../../src/report.ts';
import { ApiError, getJson } from './api.ts';
import { money } from './columns.tsx';

const pct = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`);
const count = (v: number | null) => (v === null ? '—' : v.toLocaleString('vi-VN'));

/** Tổng quan US-01a: 8 chỉ số của khoảng ngày đang chọn ở bộ lọc thời gian chung; mỗi loại tiền một thẻ, không cộng chéo. */
export function Overview({ accountIds, since, until, reload, onExpired }: { accountIds: string[]; since: string; until: string; reload: number; onExpired: () => void }) {
  const [totals, setTotals] = useState<ReportRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    getJson<Report>(`/api/report?${new URLSearchParams({ level: 'account', since, until, account: accountIds.join(',') })}`)
      .then((r) => !stale && (setTotals(r.totals), setError('')))
      .catch((e) => !stale && (e instanceof ApiError && e.status === 401 ? onExpired() : (setTotals([]), setError(e.message))));
    return () => { stale = true; };
  }, [since, until, accountIds, reload]);

  return (
    <div style={{ marginBottom: 12 }}>
      {error && <Alert type="error" message={error} style={{ marginBottom: 8 }} />}
      {totals.length === 0 && !error && <Typography.Text type="secondary">Không có số trong kỳ này.</Typography.Text>}
      {totals.map((t) => (
        <Card key={t.currency} size="small" style={{ marginBottom: 8 }} title={`Tổng quan (${t.currency})`}>
          <Flex gap={32} wrap>
            <Statistic title="Chi phí" value={money(t.spend, t.currency)} />
            <Statistic title="%CPQC" value={pct(t.cpqc)} />
            <Statistic title="Mess" value={count(t.mess)} />
            <Statistic title="Giá/Mess" value={money(t.cost_per_mess, t.currency)} />
            <Statistic title={<>Doanh số <Tag>ước tính</Tag></>} value={money(t.revenue, t.currency)} />
            <Statistic title={<>Số đơn <Tag>ước tính</Tag></>} value={count(t.orders)} />
            <Statistic title={<>Giá/Đơn <Tag>ước tính</Tag></>} value={money(t.cost_per_order, t.currency)} />
            <Statistic title={<>TB đơn <Tag>ước tính</Tag></>} value={money(t.aov, t.currency)} />
          </Flex>
        </Card>
      ))}
    </div>
  );
}
