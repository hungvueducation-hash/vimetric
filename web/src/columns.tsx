import { Tag, Tooltip } from 'antd';
import type { TableColumnType } from 'antd';
import type { ReportRow } from '../../src/report.ts';
import { L } from './labels.ts';

const num = (v: number | null, digits = 0) => (v === null ? '—' : v.toLocaleString('vi-VN', { maximumFractionDigits: digits }));
export const money = (v: number | null, currency: string) => num(v, currency === 'VND' ? 0 : 2);

type Key = keyof ReportRow;
const sortBy = (key: Key) => (a: ReportRow, b: ReportRow) => ((a[key] as number | null) ?? -1) - ((b[key] as number | null) ?? -1);

function column(key: Key, title: string, kind: 'money' | 'count' | 'percent', hint?: string, width = 110): TableColumnType<ReportRow> {
  return {
    key, dataIndex: key, width, align: 'right', sorter: sortBy(key),
    title: hint ? <Tooltip title={hint}>{title}</Tooltip> : title,
    render: (v: number | null, row) => (kind === 'money' ? money(v, row.currency) : kind === 'percent' ? (v === null ? '—' : `${num(v, 1)}%`) : num(v)),
  };
}

export const metricColumns: TableColumnType<ReportRow>[] = [
  // Chi phí xếp theo số đã quy đổi VND (nếu có tỷ giá), để các loại tiền xếp hạng chung được.
  { ...column('spend', L.metric.spend, 'money', undefined, 130), sorter: (a, b) => (a.spendVnd ?? a.spend) - (b.spendVnd ?? b.spend) },
  column('cpqc', L.metric.cpqc, 'percent', 'Chi phí ÷ doanh thu Facebook ghi nhận', 110),
  column('revenue', L.metric.revenue, 'money', 'Doanh thu mua hàng Facebook ghi nhận', 130),
  column('orders', L.metric.orders, 'count', 'Lượt mua hàng Facebook ghi nhận', 70),
  column('close_rate', L.metric.close_rate, 'percent', 'Đơn ÷ Mess', 85),
  column('cost_per_order', L.metric.cost_per_order, 'money', 'Chi phí ÷ đơn Facebook ghi nhận'),
  column('aov', L.metric.aov, 'money', 'Doanh thu ÷ đơn: giá trị trung bình một đơn, số ước tính từ Facebook'),
  column('mess', L.metric.mess, 'count', 'Lượt kết nối qua tin nhắn', 80),
  column('cost_per_mess', L.metric.cost_per_mess, 'money'),
  column('mess_tt', L.metric.mess_tt, 'count', 'Khách nhắn từ 2 tin', 90),
  column('cost_per_mess_tt', L.metric.cost_per_mess_tt, 'money', undefined, 120),
  column('mess_tt_rate', L.metric.mess_tt_rate, 'percent', 'Mess TT ÷ Mess', 100),
  column('impressions', L.metric.impressions, 'count'),
  column('clicks', L.metric.clicks, 'count'),
  column('ctr', L.metric.ctr, 'percent', 'Lượt bấm ÷ hiển thị', 80),
  column('cpm', L.metric.cpm, 'money', 'Chi phí cho 1.000 lượt hiển thị'),
  column('hook_rate', L.metric.hook_rate, 'percent', 'Xem video 3 giây ÷ hiển thị', 80),
  column('hold_rate', L.metric.hold_rate, 'percent', 'Xem hết hoặc ít nhất 15 giây ÷ hiển thị', 80),
];

export const currencyColumn: TableColumnType<ReportRow> = {
  key: 'currency', title: <Tooltip title="Loại tiền của tài khoản quảng cáo. Số tiền khác loại không bao giờ được cộng chung.">{L.currency}</Tooltip>,
  width: 70, dataIndex: 'currency', sorter: (a, b) => a.currency.localeCompare(b.currency),
};

export const countColumn: TableColumnType<ReportRow> = {
  key: 'adCount', title: L.adCount, width: 80, align: 'right', dataIndex: 'adCount', sorter: sortBy('adCount'),
};

const FLAG_COLOR: Record<string, string> = { 'Cần tắt': 'red', 'Đang test': 'blue', 'Thiếu dữ liệu': 'orange', 'Đạt': 'green', 'Nên bật lại': 'purple' };
/** Nhãn cấp quảng cáo (US-04); lý do hiện khi rê chuột. */
export const flagColumn: TableColumnType<ReportRow> = {
  key: 'flag', title: <Tooltip title={L.flagHint}>{L.flag}</Tooltip>, width: 130, dataIndex: 'flag',
  sorter: (a, b) => (a.flag ?? '').localeCompare(b.flag ?? ''),
  render: (v: string | undefined, row) => (v ? <Tooltip title={row.reason}><Tag color={FLAG_COLOR[v]}>{L.flags[v] ?? v}</Tag></Tooltip> : null),
};

/** Số từ lúc quảng cáo bắt đầu chạy: đây là số nhãn dựa vào, khác các cột theo khoảng ngày đang xem. */
export const lifetimeColumns: TableColumnType<ReportRow>[] = [
  { key: 'lifeSpend', title: <Tooltip title={L.lifeHint}>{L.life.spend}</Tooltip>, width: 130, align: 'right', sorter: (a, b) => (a.life?.spend ?? -1) - (b.life?.spend ?? -1), render: (_: unknown, r) => (r.life ? money(r.life.spend, r.currency) : null) },
  { key: 'lifeRevenue', title: <Tooltip title={L.lifeHint}>{L.life.revenue}</Tooltip>, width: 130, align: 'right', sorter: (a, b) => (a.life?.revenue ?? -1) - (b.life?.revenue ?? -1), render: (_: unknown, r) => (r.life ? money(r.life.revenue, r.currency) : null) },
  { key: 'lifeCpqc', title: <Tooltip title={L.lifeHint}>{L.life.cpqc}</Tooltip>, width: 110, align: 'right', sorter: (a, b) => (a.life?.cpqc ?? -1) - (b.life?.cpqc ?? -1), render: (_: unknown, r) => (r.life ? (r.life.cpqc === null ? '—' : `${num(r.life.cpqc, 1)}%`) : null) },
  { key: 'lifeDays', title: <Tooltip title={L.lifeHint}>{L.life.days}</Tooltip>, width: 90, align: 'right', sorter: (a, b) => (a.life?.days ?? -1) - (b.life?.days ?? -1), render: (_: unknown, r) => r.life?.days ?? null },
];

export const statusColumn: TableColumnType<ReportRow> = {
  key: 'status', title: L.status, width: 100, dataIndex: 'status',
  render: (v: string) => (v ? <Tag color={v === 'ACTIVE' ? 'green' : 'default'}>{v === 'ACTIVE' ? L.statusOn : L.statusOff}</Tag> : null),
};
