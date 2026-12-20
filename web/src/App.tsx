import { Alert, Button, DatePicker, Flex, Input, Segmented, Select, Switch, Table, Tag, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useState } from 'react';
import type { Level, Report, ReportRow } from '../../src/report.ts';
import { countColumn, flagColumn, metricColumns, statusColumn } from './columns.tsx';

type Account = { id: string; name: string; currency: string; timezone: string; fetchedAt: string | null };
type Parent = { key: 'campaignId' | 'adsetId'; id: string; name: string };

const LEVEL_OPTIONS = [
  { value: 'account', label: 'Tài khoản' },
  { value: 'campaign', label: 'Chiến dịch' },
  { value: 'adset', label: 'Nhóm quảng cáo' },
  { value: 'ad', label: 'Quảng cáo' },
];

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body;
}

export function App() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState<string>('');
  const [level, setLevel] = useState<Level>('campaign');
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf('month'), dayjs()]);
  const [search, setSearch] = useState('');
  const [onlyTodo, setOnlyTodo] = useState(false);
  const [parent, setParent] = useState<Parent | null>(null);
  const [report, setReport] = useState<Report>({ rows: [], total: null });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [since, until] = range.map((d) => d.format('YYYY-MM-DD'));

  useEffect(() => {
    getJson<Account[]>('/api/accounts').then(setAccounts).catch((e) => setError(e.message));
  }, [reload]);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    getJson<Report>(`/api/report?${new URLSearchParams({ level, since, until, account: accountId })}`)
      .then((r) => !stale && (setReport(r), setError('')))
      .catch((e) => !stale && (setReport({ rows: [], total: null }), setError(e.message)))
      .finally(() => !stale && setLoading(false));
    return () => { stale = true; };
  }, [level, since, until, accountId, reload]);

  const filtered = report.rows.filter(
    (r) =>
      r.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!onlyTodo || r.toOff > 0 || r.toOn > 0) &&
      (!parent || r[parent.key] === parent.id),
  );
  // Đang lọc thì dòng tổng của máy chủ không còn đúng, nên chỉ hiện khi xem đủ.
  const total = filtered.length === report.rows.length ? report.total : null;
  const fetched = accounts.filter((a) => !accountId || a.id === accountId).map((a) => a.fetchedAt).filter(Boolean).sort()[0];

  const drill = (row: ReportRow) => {
    setSearch('');
    if (level === 'account') { setAccountId(row.id); setLevel('campaign'); setParent(null); }
    if (level === 'campaign') { setParent({ key: 'campaignId', id: row.id, name: row.name }); setLevel('adset'); }
    if (level === 'adset') { setParent({ key: 'adsetId', id: row.id, name: row.name }); setLevel('ad'); }
  };

  return (
    <div style={{ padding: 16 }}>
      <Flex gap={12} wrap align="center" style={{ marginBottom: 12 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Vimetric</Typography.Title>
        <Select
          style={{ minWidth: 360 }}
          value={accountId}
          onChange={(v) => { setAccountId(v); setParent(null); }}
          options={[{ value: '', label: 'Tất cả tài khoản' }, ...accounts.map((a) => ({ value: a.id, label: `${a.name} (${a.currency})` }))]}
        />
        <DatePicker.RangePicker value={range} allowClear={false} format="DD/MM/YYYY" onChange={(v) => v?.[0] && v[1] && setRange([v[0], v[1]])} />
        <Input.Search placeholder="Tìm theo tên" allowClear value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 220 }} />
        <span><Switch checked={onlyTodo} onChange={setOnlyTodo} /> Chỉ việc cần làm</span>
        <Button onClick={() => setReload((n) => n + 1)}>Tải lại</Button>
        <Typography.Text type="secondary">
          {fetched ? `Số lấy lúc ${dayjs(fetched).format('HH:mm DD/MM')}` : 'Chưa có số, hãy chạy npm run sync'}
        </Typography.Text>
      </Flex>
      <Flex gap={8} align="center" style={{ marginBottom: 12 }}>
        <Segmented options={LEVEL_OPTIONS} value={level} onChange={(v) => { setLevel(v as Level); setParent(null); }} />
        {parent && <Tag closable onClose={() => setParent(null)}>Trong: {parent.name}</Tag>}
      </Flex>
      {error && <Alert type="error" message={error} style={{ marginBottom: 12 }} />}
      <Table<ReportRow>
        size="small"
        rowKey="id"
        loading={loading}
        dataSource={filtered}
        pagination={{ defaultPageSize: 50, showSizeChanger: true }}
        scroll={{ x: 'max-content', y: 'calc(100vh - 260px)' }}
        columns={[
          {
            key: 'name', title: 'Tên', dataIndex: 'name', fixed: 'left', width: 320, ellipsis: true,
            sorter: (a, b) => a.name.localeCompare(b.name),
            render: (name: string, row) => (level === 'ad' ? <span title={name}>{name}</span> : <a title={name} onClick={() => drill(row)}>{name}</a>),
          },
          ...(level === 'account' ? [] : [statusColumn]),
          level === 'ad' ? flagColumn : countColumn,
          ...metricColumns,
        ]}
        summary={() =>
          total && (
            <Table.Summary fixed>
              <Table.Summary.Row>
                <Table.Summary.Cell index={0}><b>Tổng {filtered.length} dòng</b></Table.Summary.Cell>
                {level !== 'account' && <Table.Summary.Cell index={1} />}
                <Table.Summary.Cell index={2}>{countColumn.render!(null, total, 0) as React.ReactNode}</Table.Summary.Cell>
                {metricColumns.map((c, i) => (
                  <Table.Summary.Cell key={c.key} index={i + 3} align="right">
                    <b>{c.render!(total[c.key as keyof ReportRow], total, 0) as React.ReactNode}</b>
                  </Table.Summary.Cell>
                ))}
              </Table.Summary.Row>
            </Table.Summary>
          )
        }
      />
    </div>
  );
}
