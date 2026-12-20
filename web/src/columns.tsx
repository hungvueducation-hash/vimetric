import { Tag, Tooltip, Typography } from 'antd';
import type { TableColumnType } from 'antd';
import type { ReportRow } from '../../src/report.ts';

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
  column('spend', 'Chi phí', 'money', undefined, 130),
  column('cpqc', '%CPQC', 'percent', 'Chi phí ÷ doanh thu Facebook ghi nhận', 90),
  column('revenue', 'Doanh thu', 'money', 'Doanh thu mua hàng Facebook ghi nhận', 130),
  column('orders', 'Đơn', 'count', 'Lượt mua hàng Facebook ghi nhận', 70),
  column('close_rate', '%Chốt', 'percent', 'Đơn ÷ Mess', 85),
  column('mess', 'Mess', 'count', 'Lượt kết nối qua tin nhắn', 80),
  column('cost_per_mess', 'Giá/Mess', 'money'),
  column('mess_tt', 'Mess TT', 'count', 'Khách nhắn từ 2 tin', 90),
  column('cost_per_mess_tt', 'Giá Mess TT', 'money', undefined, 120),
  column('mess_tt_rate', '%Mess TT', 'percent', 'Mess TT ÷ Mess', 100),
  column('impressions', 'Hiển thị', 'count'),
  column('clicks', 'Lượt bấm', 'count'),
  column('ctr', 'CTR', 'percent', 'Lượt bấm ÷ hiển thị', 80),
  column('cpm', 'CPM', 'money', 'Chi phí cho 1.000 lượt hiển thị'),
  column('hook_rate', 'Hook', 'percent', 'Xem video 3 giây ÷ hiển thị', 80),
  column('hold_rate', 'Hold', 'percent', 'Xem hết hoặc ít nhất 15 giây ÷ hiển thị', 80),
];

const COLORS = { 'Cần tắt': 'red', 'Nên bật lại': 'green', 'Đạt': 'blue', 'Đang test': 'default', 'Thiếu dữ liệu': 'orange' } as const;

export const flagColumn: TableColumnType<ReportRow> = {
  key: 'flag', title: 'Gợi ý', width: 130,
  render: (_, r) => (r.flag ? <Tooltip title={r.reason}><Tag color={COLORS[r.flag]}>{r.flag}</Tag></Tooltip> : null),
};

export const countColumn: TableColumnType<ReportRow> = {
  key: 'toOff', title: 'Gợi ý', width: 150, sorter: sortBy('toOff'),
  render: (_, r) => (
    <>
      {r.toOff > 0 && <Tag color="red">{r.toOff} cần tắt</Tag>}
      {r.toOn > 0 && <Tag color="green">{r.toOn} nên bật</Tag>}
      {!r.toOff && !r.toOn && <Typography.Text type="secondary">{r.adCount} QC</Typography.Text>}
    </>
  ),
};

export const statusColumn: TableColumnType<ReportRow> = {
  key: 'status', title: 'Trạng thái', width: 100, dataIndex: 'status',
  render: (v: string) => (v ? <Tag color={v === 'ACTIVE' ? 'green' : 'default'}>{v === 'ACTIVE' ? 'Bật' : 'Tắt'}</Tag> : null),
};
