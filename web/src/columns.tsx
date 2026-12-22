import { Tag, Tooltip } from 'antd';
import type { TableColumnType } from 'antd';
import type { ReportRow } from '../../src/report.ts';
import { L } from './labels.ts';

export const num = (v: number | null, digits = 0) => (v === null ? '—' : v.toLocaleString('vi-VN', { maximumFractionDigits: digits }));
export const money = (v: number | null, currency: string) => num(v, currency === 'VND' ? 0 : 2);

type Key = keyof ReportRow;
const sortBy = (key: Key) => (a: ReportRow, b: ReportRow) => ((a[key] as number | null) ?? -1) - ((b[key] as number | null) ?? -1);

/** Loại đơn vị của từng cột mặc định, để ô lọc biết số nhập vào là tiền, đếm hay %. */
export const metricKind: Record<string, 'money' | 'count' | 'percent'> = {};

function column(key: Key, title: string, kind: 'money' | 'count' | 'percent', hint?: string, width = 110): TableColumnType<ReportRow> {
  metricKind[key] = kind;
  return {
    key, dataIndex: key, width, align: 'right', sorter: sortBy(key),
    title: <Tooltip title={hint}><span style={{ wordBreak: 'break-all' }}>{title}</span></Tooltip>,
    render: (v: number | null, row) => (kind === 'money' ? money(v, row.currency) : kind === 'percent' ? (v === null ? '—' : `${num(v, 1)}%`) : num(v)),
  };
}

export const metricColumns: TableColumnType<ReportRow>[] = [
  // Chi phí xếp theo số đã quy đổi VND (nếu có tỷ giá), để các loại tiền xếp hạng chung được.
  { ...column('spend', L.metric.spend, 'money', undefined, 130), sorter: (a, b) => (a.spendVnd ?? a.spend) - (b.spendVnd ?? b.spend) },
  column('cpqc', L.metric.cpqc, 'percent', 'Chi phí ÷ doanh thu Facebook ghi nhận', 170),
  column('revenue', L.metric.revenue, 'money', 'Doanh thu mua hàng Facebook ghi nhận', 170),
  column('orders', L.metric.orders, 'count', 'Lượt mua hàng Facebook ghi nhận', 150),
  column('close_rate', L.metric.close_rate, 'percent', 'Đơn ÷ Mess', 190),
  column('cost_per_order', L.metric.cost_per_order, 'money', 'Chi phí ÷ đơn Facebook ghi nhận', 170),
  column('aov', L.metric.aov, 'money', 'Doanh thu ÷ đơn: giá trị trung bình một đơn, số ước tính từ Facebook', 190),
  column('mess', L.metric.mess, 'count', 'Lượt kết nối qua tin nhắn', 180),
  column('cost_per_mess', L.metric.cost_per_mess, 'money', undefined, 210),
  column('mess_tt', L.metric.mess_tt, 'count', 'Khách nhắn từ 2 tin', 190),
  column('cost_per_mess_tt', L.metric.cost_per_mess_tt, 'money', undefined, 230),
  column('mess_tt_rate', L.metric.mess_tt_rate, 'percent', 'Khách nhắn từ 2 tin ÷ lượt kết nối tin nhắn', 210),
  column('impressions', L.metric.impressions, 'count'),
  column('clicks', L.metric.clicks, 'count'),
  column('ctr', L.metric.ctr, 'percent', 'Lượt bấm ÷ hiển thị', 80),
  column('cpm', L.metric.cpm, 'money', 'Chi phí cho 1.000 lượt hiển thị'),
  column('hook_rate', L.metric.hook_rate, 'percent', 'Xem video 3 giây ÷ hiển thị', 170),
  column('hold_rate', L.metric.hold_rate, 'percent', 'Xem hết hoặc ít nhất 15 giây ÷ hiển thị', 190),
];

export const currencyColumn: TableColumnType<ReportRow> = {
  key: 'currency', title: <Tooltip title="Loại tiền gốc của tài khoản quảng cáo. Các cột tiền trong bảng đã quy đổi VND theo tỷ giá (xem Settings); chưa có tỷ giá thì giữ số gốc.">{L.currency}</Tooltip>,
  width: 70, dataIndex: 'currency', render: (_: unknown, r: ReportRow) => r.originalCurrency ?? r.currency,
  sorter: (a, b) => (a.originalCurrency ?? a.currency).localeCompare(b.originalCurrency ?? b.currency),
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

export const statusColumn: TableColumnType<ReportRow> = {
  key: 'status', title: L.status, width: 100, dataIndex: 'status',
  render: (v: string) => (v ? <Tag color={v === 'ACTIVE' ? 'green' : 'default'}>{v === 'ACTIVE' ? L.statusOn : L.statusOff}</Tag> : null),
};
