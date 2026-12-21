import { Alert, Button, Card, Flex, Segmented, Statistic, Tag, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useState } from 'react';
import type { Report, ReportRow } from '../../src/report.ts';
import { ApiError, getJson } from './api.ts';
import { money } from './columns.tsx';

type Period = 'day' | 'week' | 'month';
const PERIODS = [{ value: 'day', label: 'Ngày' }, { value: 'week', label: 'Tuần' }, { value: 'month', label: 'Tháng' }];

/** Khoảng ngày của kỳ chứa `at`: tuần từ thứ Hai đến Chủ nhật, tháng theo lịch. */
export function periodRange(period: Period, at: Dayjs): [Dayjs, Dayjs] {
  if (period === 'day') return [at, at];
  if (period === 'week') {
    const start = at.subtract((at.day() + 6) % 7, 'day');
    return [start, start.add(6, 'day')];
  }
  return [at.startOf('month'), at.endOf('month')];
}

const label = (period: Period, [from, to]: [Dayjs, Dayjs]) =>
  period === 'day' ? from.format('DD/MM/YYYY') : period === 'month' ? from.format('MM/YYYY') : `${from.format('DD/MM')} – ${to.format('DD/MM/YYYY')}`;

const pct = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`);
const count = (v: number | null) => (v === null ? '—' : v.toLocaleString('vi-VN'));

/** Tổng quan US-01a: 8 chỉ số theo ngày, tuần, tháng; mỗi loại tiền một hàng thẻ, không cộng chéo. */
export function Overview({ accountIds, latest, reload, onExpired }: { accountIds: string[]; latest: Dayjs; reload: number; onExpired: () => void }) {
  const [period, setPeriod] = useState<Period>('day');
  const [at, setAt] = useState<Dayjs | null>(null);
  const [totals, setTotals] = useState<ReportRow[]>([]);
  const [error, setError] = useState('');
  const base = at ?? latest;
  const range = periodRange(period, base);
  const [since, until] = range.map((d) => d.format('YYYY-MM-DD'));
  const canNext = range[1].isBefore(latest, 'day');

  useEffect(() => {
    let stale = false;
    getJson<Report>(`/api/report?${new URLSearchParams({ level: 'account', since, until, account: accountIds.join(',') })}`)
      .then((r) => !stale && (setTotals(r.totals), setError('')))
      .catch((e) => !stale && (e instanceof ApiError && e.status === 401 ? onExpired() : (setTotals([]), setError(e.message))));
    return () => { stale = true; };
  }, [since, until, accountIds, reload]);

  const step = (n: number) => setAt(base.add(n, period === 'day' ? 'day' : period === 'week' ? 'week' : 'month'));

  return (
    <div style={{ marginBottom: 12 }}>
      <Flex gap={8} align="center" wrap style={{ marginBottom: 8 }}>
        <Segmented options={PERIODS} value={period} onChange={(v) => { setPeriod(v as Period); setAt(null); }} />
        <Button onClick={() => step(-1)}>‹</Button>
        <Typography.Text strong>{label(period, range)}</Typography.Text>
        <Button onClick={() => step(1)} disabled={!canNext}>›</Button>
        <Button type="link" onClick={() => setAt(null)} disabled={!at}>Về hiện tại</Button>
      </Flex>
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
