import { Card, Progress, Table, Tag, Tooltip, Typography } from 'antd';
import { funnelOf, type FunnelRules, type FunnelStep } from '../../src/funnel.ts';
import type { Level, ReportRow } from '../../src/report.ts';
import { L } from './labels.ts';
import { num } from './columns.tsx';

const pct = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`);

/** Phễu phía trên bảng (US-06a): các dòng đã tick ở cấp hiện tại, không tick thì mọi dòng đang lọc. Hàng đã quy ra VND. */
export function Funnel({ rows, level, picked, rules }: { rows: ReportRow[]; level: Level; picked: boolean; rules?: FunnelRules }) {
  const funnel = funnelOf(rows, rules);
  const top = funnel.steps[0].value ?? 0;
  const noun = rows.length === 1 ? L.level[level] : L.levelPlural[level];
  return (
    <Card size="small" style={{ marginBottom: 12 }} title={L.funnel.title(rows.length, noun, picked)}>
      <Table<FunnelStep>
        size="small"
        rowKey="field"
        pagination={false}
        dataSource={funnel.steps}
        columns={[
          { title: L.funnel.step, dataIndex: 'field', render: (f: string) => <span title={f}>{f}</span> },
          { title: L.funnel.count, dataIndex: 'value', align: 'right', width: 130, render: (v: number | null) => (v === null ? <Typography.Text type="secondary">{L.funnel.noData}</Typography.Text> : num(v)) },
          {
            title: '', width: 200,
            render: (_: unknown, s) => (s.value === null || !top ? null : <Progress percent={Math.min(100, (s.value / top) * 100)} showInfo={false} size="small" />),
          },
          {
            title: L.funnel.fromPrevious, align: 'right', width: 150,
            render: (_: unknown, s) => (
              <Tooltip title={s.previousField ? `${s.previousField}` : undefined}>
                <span style={s.weak ? { color: '#cf1322', fontWeight: 600 } : s.fromPrevious !== null && s.fromPrevious > 100 ? { color: '#d48806' } : undefined}>{pct(s.fromPrevious)}</span>
              </Tooltip>
            ),
          },
          {
            title: L.funnel.threshold, align: 'right', width: 110,
            render: (_: unknown, s) => (s.minRate === null ? '—' : <Tooltip title={s.lowVolume ? L.funnel.lowVolume : undefined}><span>{s.lowVolume ? '…' : ''}{`< ${s.minRate}%`}</span></Tooltip>),
          },
          {
            title: L.funnel.owner, width: 110,
            render: (_: unknown, s) => (s.owner === null ? null : <Tag color={s.owner === 'marketing' ? 'blue' : 'purple'} variant="filled">{L.funnel.ownerName[s.owner]}</Tag>),
          },
          { title: L.funnel.fromTop, align: 'right', width: 130, render: (_: unknown, s) => pct(s.fromTop) },
          { title: L.funnel.costPer(funnel.currency ?? ''), align: 'right', width: 150, render: (_: unknown, s) => (s.costPer === null ? '—' : num(s.costPer)) },
        ]}
      />
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{L.funnel.note}</Typography.Text>
      {funnel.steps.some((s) => s.weak) && <div><Typography.Text type="danger" style={{ fontSize: 12 }}>{L.funnel.weakSummary(funnel.steps.filter((s) => s.weak).map((s) => L.funnel.ownerName[s.owner!]))}</Typography.Text></div>}
    </Card>
  );
}
