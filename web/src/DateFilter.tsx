import { DatePicker, Typography } from 'antd';
import type { Dayjs } from 'dayjs';

export type DateRange = [Dayjs, Dayjs];
export type Preset = { key: string; label: string; range: DateRange };

/**
 * Các mục chọn nhanh, theo Ads Manager của Facebook: "N ngày qua" tính đến hết hôm qua (không gồm hôm nay).
 * `today` là ngày hôm nay theo múi giờ tài khoản. Tuần từ thứ Hai đến Chủ nhật.
 */
export function datePresets(today: Dayjs): Preset[] {
  const yesterday = today.subtract(1, 'day');
  const weekStart = today.subtract((today.day() + 6) % 7, 'day');
  const lastWeekStart = weekStart.subtract(7, 'day');
  const lastMonth = today.subtract(1, 'month');
  const days = (n: number): DateRange => [today.subtract(n, 'day'), yesterday];
  return [
    { key: 'today', label: 'Hôm nay', range: [today, today] },
    { key: 'yesterday', label: 'Hôm qua', range: [yesterday, yesterday] },
    { key: 'today-yesterday', label: 'Hôm nay và hôm qua', range: [yesterday, today] },
    { key: '7d', label: '7 ngày qua', range: days(7) },
    { key: '14d', label: '14 ngày qua', range: days(14) },
    { key: '28d', label: '28 ngày qua', range: days(28) },
    { key: '30d', label: '30 ngày qua', range: days(30) },
    { key: 'this-week', label: 'Tuần này', range: [weekStart, today] },
    { key: 'last-week', label: 'Tuần trước', range: [lastWeekStart, lastWeekStart.add(6, 'day')] },
    { key: 'this-month', label: 'Tháng này', range: [today.startOf('month'), today] },
    { key: 'last-month', label: 'Tháng trước', range: [lastMonth.startOf('month'), lastMonth.endOf('month')] },
  ];
}

/** Mục chọn nhanh đang khớp với khoảng ngày; không khớp mục nào thì là "Tuỳ chỉnh". */
export function matchPreset(range: DateRange, today: Dayjs): Preset | null {
  return datePresets(today).find((p) => p.range[0].isSame(range[0], 'day') && p.range[1].isSame(range[1], 'day')) ?? null;
}

/** Bộ lọc thời gian duy nhất của cả ứng dụng: chọn nhanh bên trái, lịch hai tháng, bấm Cập nhật mới áp dụng. */
export function DateFilter({ value, today, onChange }: { value: DateRange; today: Dayjs; onChange: (range: DateRange) => void }) {
  const preset = matchPreset(value, today);
  return (
    <>
      <Typography.Text strong>{preset?.label ?? 'Tuỳ chỉnh'}:</Typography.Text>
      <DatePicker.RangePicker
        value={value}
        allowClear={false}
        needConfirm
        defaultPickerValue={[today.subtract(1, 'month'), today]}
        format="DD/MM/YYYY"
        disabledDate={(d) => d.isAfter(today, 'day')}
        presets={datePresets(today).map((p) => ({ label: p.label, value: p.range }))}
        locale={{ lang: { ok: 'Cập nhật', cancel: 'Huỷ' } } as never}
        onChange={(v) => v?.[0] && v[1] && onChange([v[0], v[1]])}
      />
    </>
  );
}
