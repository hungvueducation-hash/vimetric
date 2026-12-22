import { Alert, Button, Flex, Input, Segmented, Select, Table, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import type { User } from '../../src/auth.ts';
import { missingCurrencies, toVnd, vndTotal, type Level, type Report, type ReportRow } from '../../src/report.ts';
import { today, vietnamDayNote } from '../../src/dates.ts';
import { freshness, STALE_AFTER_HOURS, type Problem } from '../../src/freshness.ts';
import { ApiError, getJson } from './api.ts';
import { DateFilter, datePresets, type DateRange } from './DateFilter.tsx';
import { buildCatalog } from './catalog.tsx';
import { ColumnPicker } from './ColumnPicker.tsx';
import type { FunnelRules } from '../../src/funnel.ts';
import { Funnel } from './Funnel.tsx';
import { Overview } from './Overview.tsx';
import { SearchFilter } from './SearchFilter.tsx';
import { applyFilters, parseFilters, serializeFilters, type Filter, type OtherLevels } from '../../src/filter.ts';
import { ResizableBox } from './ResizableBox.tsx';
import { Settings } from './Settings.tsx';
import { L } from './labels.ts';
import { countColumn, currencyColumn, flagColumn, statusColumn } from './columns.tsx';

type ReportResponse = Report & { funnelRules?: FunnelRules };
type Account = { id: string; name: string; currency: string | null; timezone: string | null; enabled: number; fetchedAt: string | null; error: string | null; errorAt: string | null; owner: string | null };

const ROLE_LABELS = { manager: 'Quản lý', marketer: 'Marketer' };
const at = (iso: string) => dayjs(iso).format('HH:mm DD/MM');
const ago = (hours: number) => (hours < 48 ? `${Math.floor(hours)} giờ trước` : `${Math.floor(hours / 24)} ngày trước`);
const lastSuccess = (p: Problem) => (p.fetchedAt ? `số đang hiện là của lúc ${at(p.fetchedAt)} (${ago(p.hoursAgo!)})` : 'chưa lấy được số nào');

export function App({ user, onSignOut, onExpired }: { user: User; onSignOut: () => void; onExpired: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  // Rỗng nghĩa là tất cả tài khoản (US-02: chọn được nhiều).
  const [accountIds, setAccountIds] = useState<string[]>([]);
  const [level, setLevel] = useState<Level>('campaign');
  const [picked, setRange] = useState<DateRange | null>(null);
  // Bộ lọc của ô tìm kiếm (US-37): dùng chung mọi tab cấp, lưu trong URL (?filter=) như Facebook nên tải lại vẫn còn.
  const [filters, setFilters] = useState<Filter[]>(() => parseFilters(new URLSearchParams(location.search).get('filter')));
  // Chọn dòng cộng dồn qua các thẻ như Ads Manager: chọn chiến dịch thì thẻ Nhóm quảng cáo và Quảng cáo chỉ hiện phần của chúng.
  const [selAccounts, setSelAccounts] = useState<string[]>([]);
  const [selCampaigns, setSelCampaigns] = useState<string[]>([]);
  const [selAdsets, setSelAdsets] = useState<string[]>([]);
  // Cột đang hiện: null là bộ mặc định; lựa chọn nhớ ở trình duyệt (US-03).
  const [chosenColumns, setChosenColumns] = useState<string[] | null>(() => {
    try { return JSON.parse(localStorage.getItem('vimetric.columns') ?? 'null'); } catch { return null; }
  });
  const [report, setReport] = useState<ReportResponse>({ rows: [], totals: [], extraKeys: [] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Ngày theo múi giờ của tài khoản đang xem, không theo giờ máy người xem.
  const zones = [...new Set(accounts.filter((a) => !accountIds.length || accountIds.includes(a.id)).map((a) => a.timezone).filter((z) => z !== null))];
  const latest = dayjs(zones.map((z) => today(new Date(), z)).sort().at(-1));
  // Mặc định là hôm nay (US-01a: biết hôm nay nên chạy tiếp, giảm hay tắt gì).
  const range: DateRange = picked ?? datePresets(latest)[0].range;
  const [since, until] = range.map((d) => d.format('YYYY-MM-DD'));
  const notes = zones.map((z) => vietnamDayNote(z)).filter(Boolean);

  useEffect(() => {
    const url = new URL(location.href);
    const text = serializeFilters(filters);
    if (text) url.searchParams.set('filter', text); else url.searchParams.delete('filter');
    history.replaceState(null, '', url);
  }, [filters]);

  useEffect(() => {
    getJson<Account[]>('/api/accounts').then(setAccounts).catch((e) => (e instanceof ApiError && e.status === 401 ? onExpired() : setError(e.message)));
  }, [reload]);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    getJson<ReportResponse>(`/api/report?${new URLSearchParams({ level, since, until, account: accountIds.join(',') })}`)
      .then((r) => !stale && (setReport(r), setError('')))
      .catch((e) => !stale && (e instanceof ApiError && e.status === 401 ? onExpired() : (setReport({ rows: [], totals: [], extraKeys: [] }), setError(e.message))))
      .finally(() => !stale && setLoading(false));
    return () => { stale = true; };
  }, [level, since, until, accountIds, reload]);

  // Bộ lọc chỉ số có thể lọc theo số của cấp khác tab đang xem (như Facebook): tải thêm báo cáo của các cấp đó.
  const otherLevels = [...new Set(filters.flatMap((f) => (f.type === 'metric' && f.level && f.level !== level ? [f.level] : [])))].sort();
  const [others, setOthers] = useState<OtherLevels>({});
  useEffect(() => {
    let stale = false;
    setOthers({});
    otherLevels.forEach((l) => {
      getJson<ReportResponse>(`/api/report?${new URLSearchParams({ level: l, since, until, account: accountIds.join(',') })}`)
        .then((r) => !stale && setOthers((o) => ({ ...o, [l]: r.rows.map(toVnd) })))
        .catch((e) => !stale && e instanceof ApiError && e.status === 401 && onExpired());
    });
    return () => { stale = true; };
  }, [otherLevels.join(','), since, until, accountIds, reload]);

  // Mỗi thẻ chỉ hiện phần của các dòng đã chọn ở thẻ trên; có nhiều cấp cùng được chọn thì cấp gần nhất thắng.
  const scope = (r: ReportRow) => {
    if (level === 'ad' && selAdsets.length) return selAdsets.includes(r.adsetId!);
    if ((level === 'ad' || level === 'adset') && selCampaigns.length) return selCampaigns.includes(r.campaignId!);
    if (level !== 'account' && selAccounts.length) return selAccounts.includes(r.accountId);
    return true;
  };
  const inScope = report.rows.map(toVnd).filter(scope);
  const catalog = buildCatalog(report.extraKeys);
  const getter = (key: string) => catalog.find((c) => c.key === key)?.value;
  const filtered = applyFilters(inScope, level, filters, getter, others);
  const countWith = (f: Filter, without: number | null) => applyFilters(inScope, level, [...filters.filter((_, i) => i !== without), f], getter, others).length;
  const selectable = level !== 'ad';
  const chooseAccounts = (ids: string[]) => { setSelAccounts(ids); setSelCampaigns([]); setSelAdsets([]); };
  const chooseCampaigns = (ids: string[]) => { setSelCampaigns(ids); setSelAdsets([]); };
  const selected = { account: selAccounts, campaign: selCampaigns, adset: selAdsets, ad: [] as string[] }[level];
  const choose = { account: chooseAccounts, campaign: chooseCampaigns, adset: setSelAdsets, ad: () => {} }[level];
  // Tổng tính lại từ các dòng đang hiện: một dòng duy nhất quy đổi VND (Hùng, 22/12). Thiếu tỷ giá thì không có dòng tổng, chỉ cảnh báo.
  const grandTotal = vndTotal(filtered);
  const totals = grandTotal ? [grandTotal] : [];
  const missing = missingCurrencies(filtered);
  const hasOtherCurrency = filtered.some((r) => (r.originalCurrency ?? r.currency) !== 'VND');
  const visibleKeys = chosenColumns ?? catalog.filter((c) => c.default).map((c) => c.key);
  const shownColumns = catalog.filter((c) => visibleKeys.includes(c.key)).map((c) => c.column);
  const pickColumns = (keys: string[] | null) => {
    setChosenColumns(keys);
    if (keys) localStorage.setItem('vimetric.columns', JSON.stringify(keys)); else localStorage.removeItem('vimetric.columns');
  };
  const owners = new Map(accounts.map((a) => [a.id, a.owner]));
  const { fetchedAt: fetched, failed, stale } = freshness(accounts.filter((a) => !accountIds.length || accountIds.includes(a.id)), new Date());
  const outdated = failed.length > 0 || stale.length > 0;

  const chosen = (n: number, clear: () => void) => (
    <Tag color="blue" closable onClose={(e) => { e.stopPropagation(); clear(); }} style={{ marginInlineStart: 8, marginInlineEnd: 0 }}>{L.selected(n)}</Tag>
  );
  // Nêu cấp gần nhất đang giới hạn thẻ này, ví dụ "Campaigns for 2 Ad Accounts".
  const limit = (above: 'account' | 'campaign' | 'adset') =>
    above === 'adset' && selAdsets.length ? L.scopeOf('adset', selAdsets.length)
    : above !== 'account' && selCampaigns.length ? L.scopeOf('campaign', selCampaigns.length)
    : selAccounts.length ? L.scopeOf('account', selAccounts.length)
    : '';
  const levelOptions = [
    { value: 'account', label: <>{L.level.account}{selAccounts.length > 0 && chosen(selAccounts.length, () => chooseAccounts([]))}</> },
    { value: 'campaign', label: <>{`${L.level.campaign}${limit('account')}`}{selCampaigns.length > 0 && chosen(selCampaigns.length, () => chooseCampaigns([]))}</> },
    { value: 'adset', label: <>{`${L.level.adset}${limit('campaign')}`}{selAdsets.length > 0 && chosen(selAdsets.length, () => setSelAdsets([]))}</> },
    { value: 'ad', label: `${L.level.ad}${limit('adset')}` },
  ];
  const drill = (row: ReportRow) => {
    if (level === 'account') { chooseAccounts([row.id]); setLevel('campaign'); }
    if (level === 'campaign') { chooseCampaigns([row.id]); setLevel('adset'); }
    if (level === 'adset') { setSelAdsets([row.id]); setLevel('ad'); }
  };

  return (
    <div style={{ padding: 16 }}>
      <Flex gap={12} wrap align="center" style={{ marginBottom: 12 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Vimetric</Typography.Title>
        <Select
          style={{ minWidth: 360 }}
          mode="multiple"
          allowClear
          maxTagCount="responsive"
          placeholder={`Tất cả tài khoản (${accounts.length})`}
          optionFilterProp="label"
          value={accountIds}
          onChange={(v) => { setAccountIds(v); chooseAccounts([]); }}
          options={accounts.map((a) => ({ value: a.id, label: `${a.name}${a.currency ? ` (${a.currency})` : ''}${a.enabled ? '' : ' - đã ngừng lấy'}` }))}
        />
        <DateFilter value={range} today={latest} onChange={setRange} />
        <Button onClick={() => setReload((n) => n + 1)}>Tải lại</Button>
        <Typography.Text type={outdated ? 'warning' : 'secondary'}>
          {fetched ? `Số lấy lúc ${at(fetched)}` : accounts.length ? 'Chưa có đủ số, xem cảnh báo bên dưới' : 'Chưa có số, hãy chạy npm run sync'}
        </Typography.Text>
        <Flex gap={8} align="center" style={{ marginLeft: 'auto' }}>
          <Typography.Text type="secondary">{user.email} ({ROLE_LABELS[user.role]})</Typography.Text>
          <Button onClick={() => setSettingsOpen(true)}>{L.settings.title}</Button>
          <Button onClick={onSignOut}>Đăng xuất</Button>
        </Flex>
      </Flex>
      <Settings open={settingsOpen} onClose={() => setSettingsOpen(false)} onExpired={onExpired} />
      <Overview accountIds={accountIds} since={since} until={until} reload={reload} onExpired={onExpired} />
      <div style={{ marginBottom: 12 }}><SearchFilter filters={filters} onChange={setFilters} catalog={catalog} level={level} countWith={countWith} /></div>
      <Flex gap={8} align="center" style={{ marginBottom: 12 }}>
        <Segmented options={levelOptions} value={level} onChange={(v) => setLevel(v as Level)} />
        <div style={{ marginLeft: 'auto' }}><ColumnPicker catalog={catalog} visible={visibleKeys} onChange={pickColumns} /></div>
      </Flex>
      <Funnel rules={report.funnelRules} rows={selected.length ? filtered.filter((r) => selected.includes(r.id)) : filtered} level={level} picked={selected.length > 0} />
      {notes.length > 0 && (
        <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
          Ngày theo múi giờ tài khoản quảng cáo. {notes.map((n) => <div key={n}>{n}.</div>)}
        </Typography.Paragraph>
      )}
      {failed.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message={`Lấy số bị lỗi ở ${failed.length} tài khoản, đang hiện số của lần lấy thành công trước đó`}
          description={failed.slice(0, 5).map((p) => (
            <div key={p.id}>{p.name}: {p.error}{p.errorAt ? ` (lỗi từ ${at(p.errorAt)})` : ''}; {lastSuccess(p)}</div>
          ))}
        />
      )}
      {stale.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message={`Số chưa được cập nhật hơn ${STALE_AFTER_HOURS} giờ ở ${stale.length} tài khoản, bộ hẹn giờ lấy số có thể chưa chạy`}
          description={stale.slice(0, 5).map((p) => <div key={p.id}>{p.name}: {lastSuccess(p)}</div>)}
        />
      )}
      {missing.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={L.missingRates(missing)} />}
      {error && <Alert type="error" message={error} style={{ marginBottom: 12 }} />}
      <ResizableBox fit={`${notes.length}-${failed.length}-${stale.length}-${!!error}`}>
        {(height) => (
          <Table<ReportRow>
            size="small"
            rowKey="id"
            loading={loading}
            rowSelection={selectable ? { fixed: true, selectedRowKeys: selected, onChange: (keys) => choose(keys as string[]) } : undefined}
            dataSource={filtered}
            pagination={{ defaultPageSize: 50, showSizeChanger: true }}
            scroll={{ x: 'max-content', y: Math.max(120, height - 135 - 50 * totals.length) }}
            columns={[
              {
                key: 'name', title: L.name, dataIndex: 'name', fixed: 'left', width: 320, ellipsis: true,
                sorter: (a, b) => a.name.localeCompare(b.name),
                render: (name: string, row) => (level === 'ad' ? <span title={name}>{name}</span> : <a title={name} onClick={() => drill(row)}>{name}</a>),
              },
              ...(level === 'account'
                ? [{ key: 'owner', title: L.owner, width: 170, ellipsis: true, render: (_: unknown, row: ReportRow) => owners.get(row.id) ?? <Typography.Text type="secondary">{L.unassigned}</Typography.Text> }]
                : [statusColumn]),
              ...(level === 'ad' ? [flagColumn] : []),
              ...(level === 'account' ? [currencyColumn] : []), // loại tiền gốc chỉ ở tab Ad Account (Hùng, 22/12)
              ...(level === 'ad' ? [] : [countColumn]),
              ...shownColumns,
            ]}
            summary={() =>
              totals.length > 0 && (
                <Table.Summary fixed>
                  {totals.map((total) => (
                    <Table.Summary.Row key={total.id}>
                      {[
                        ...(selectable ? [null] : []),
                        <b key="name">{hasOtherCurrency
                      ? <Tooltip title={L.ratesNote}>{L.total(filtered.length, 'VND', true)}</Tooltip>
                      : L.total(filtered.length, 'VND')}</b>,
                        null, // trạng thái hoặc người phụ trách
                        ...(level === 'ad' ? [null] : []), // nhãn
                        ...(level === 'account' ? [<b key="currency">{total.currency}</b>] : []),
                        ...(level === 'ad' ? [] : [<b key="count">{total.adCount}</b>]),
                        ...shownColumns.map((c) => <b key={c.key}>{c.render!(total[c.key as keyof ReportRow], total, 0) as React.ReactNode}</b>),
                      ].map((cell, i) => (
                        <Table.Summary.Cell key={i} index={i} align={i >= (selectable ? 1 : 0) + 2 + (level === 'ad' ? 1 : 0) + (level === 'account' ? 1 : 0) ? 'right' : 'left'}>{cell}</Table.Summary.Cell>
                      ))}
                    </Table.Summary.Row>
                  ))}
                </Table.Summary>
              )
            }
          />
        )}
      </ResizableBox>
    </div>
  );
}
