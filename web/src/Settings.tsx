import { Alert, Button, DatePicker, Drawer, Flex, InputNumber, Popconfirm, Select, Spin, Table, Tag, Tooltip, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import type { FxEntry } from '../../src/fx.ts';
import type { SettingRow } from '../../src/settings.ts';
import type { Suggestion } from '../../src/suggest.ts';
import { ApiError, getJson, putJson } from './api.ts';
import { L } from './labels.ts';
import { MIN_ADS_FOR_SUGGESTION as MIN_ADS } from '../../src/suggest.ts';

type Layer = 'group' | 'user';
type FxList = { currency: string; entries: FxEntry[] }[];

/** Màn hình thiết lập (US-36): nhìn được ba lớp của từng giá trị, sửa được lớp mình có quyền. Để trống rồi rời ô là xoá, quay về lớp dưới. */
export function Settings({ open, onClose, onExpired }: { open: boolean; onClose: () => void; onExpired: () => void }) {
  const [rows, setRows] = useState<SettingRow[] | null>(null);
  const [fx, setFx] = useState<FxList>([]);
  const [canEditFx, setCanEditFx] = useState(false);
  const [suggest, setSuggest] = useState<{ since: string; until: string; suggestions: Record<string, Suggestion> } | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');

  const fail = (e: unknown) => (e instanceof ApiError && e.status === 401 ? onExpired() : setError(e instanceof Error ? e.message : 'Lỗi không rõ'));

  useEffect(() => {
    if (!open) return;
    getJson<{ settings: SettingRow[] }>('/api/settings').then((r) => (setRows(r.settings), setError(''))).catch(fail);
    getJson<{ since: string; until: string; suggestions: Record<string, Suggestion> }>('/api/settings/suggestions').then(setSuggest).catch(fail);
    getJson<{ fx: FxList; canEdit: boolean }>('/api/fx').then((r) => (setFx(r.fx), setCanEditFx(r.canEdit))).catch(fail);
  }, [open]);

  const save = async (row: SettingRow, layer: Layer, value: number | null) => {
    const current = layer === 'group' ? row.groupValue : row.userValue;
    if (value === current) return;
    setSaving(`${row.key}:${layer}`);
    try {
      const r = await putJson<{ settings: SettingRow[] }>('/api/settings', { key: row.key, layer, value });
      setRows(r.settings);
      setError('');
      message.success(value === null ? 'Reset' : 'Saved');
    } catch (e) {
      fail(e);
    } finally {
      setSaving('');
    }
  };

  const saveFx = async (currency: string, validFrom: string, rate: number | null) => {
    setSaving(`fx:${currency}`);
    try {
      const r = await putJson<{ fx: FxList }>('/api/fx', { currency, validFrom, rate });
      setFx(r.fx);
      setError('');
      message.success(rate === null ? 'Removed' : 'Saved');
    } catch (e) {
      fail(e);
    } finally {
      setSaving('');
    }
  };

  const shown = (row: SettingRow, v: number | null) => (v === null ? '—' : L.settings.choice[row.key]?.[v] ?? `${v} ${row.unit}`.trim());

  const input = (row: SettingRow, layer: Layer) => {
    const editable = layer === 'group' ? row.canEditGroup : row.canEditUser;
    const value = layer === 'group' ? row.groupValue : row.userValue;
    if (!editable) return <Typography.Text type="secondary">{value === null ? '—' : L.settings.choice[row.key]?.[value] ?? value}</Typography.Text>;
    if (row.choices) {
      return (
        <Select
          size="small"
          style={{ width: 170 }}
          allowClear
          value={value ?? undefined}
          placeholder={shown(row, row.default)}
          disabled={saving === `${row.key}:${layer}`}
          options={row.choices.map((c) => ({ value: c, label: L.settings.choice[row.key]?.[c] ?? c }))}
          onChange={(v) => void save(row, layer, v ?? null)}
        />
      );
    }
    return (
      <Flex gap={6} align="center">
        <InputNumber
          key={`${row.key}:${layer}:${value}`}
          size="small"
          style={{ width: 110 }}
          min={row.min}
          max={row.max}
          step={row.kind === 'integer' ? 1 : undefined}
          defaultValue={value ?? undefined}
          disabled={saving === `${row.key}:${layer}`}
          placeholder={row.default === null ? '—' : String(row.default)}
          onBlur={(e) => {
            const text = e.target.value.trim().replace(',', '.');
            void save(row, layer, text === '' ? null : Number(text));
          }}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
        <Typography.Text type="secondary">{row.unit}</Typography.Text>
      </Flex>
    );
  };

  return (
    <Drawer title={L.settings.title} open={open} onClose={onClose} width={820}>
      {error && <Alert type="error" message={error} style={{ marginBottom: 12 }} />}
      {!rows && !error ? <Spin /> : (
        <Table<SettingRow>
          size="small"
          rowKey="key"
          pagination={false}
          dataSource={rows ?? []}
          columns={[
            {
              title: L.settings.setting, key: 'name', width: 230,
              render: (_: unknown, r) => (
                <>
                  <div>{L.settings.name(r.key)}</div>
                  {suggest?.suggestions[r.key] && (() => {
                    const g = suggest.suggestions[r.key];
                    return g.value === null ? (
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>{L.settings.suggest.notEnough(g.ads, MIN_ADS)}</Typography.Text>
                    ) : (
                      <Flex gap={6} align="center" wrap style={{ fontSize: 12 }}>
                        <Tooltip title={L.settings.suggest.how(dayjs(suggest.since).format('DD/MM'), dayjs(suggest.until).format('DD/MM'))}>
                          <Typography.Text type="secondary">{L.settings.suggest.text(g.value, g.ads)}</Typography.Text>
                        </Tooltip>
                        <Button size="small" type="link" style={{ padding: 0, height: 'auto' }} disabled={saving !== ''} onClick={() => save(r, 'user', g.value)}>{L.settings.suggest.forMe}</Button>
                        {r.canEditGroup && <Button size="small" type="link" style={{ padding: 0, height: 'auto' }} disabled={saving !== ''} onClick={() => save(r, 'group', g.value)}>{L.settings.suggest.forGroup}</Button>}
                      </Flex>
                    );
                  })()}
                  {!r.used && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{L.settings.notApplied}</Typography.Text>}
                </>
              ),
            },
            { title: <Tooltip title={L.settings.help.system}>{L.settings.system}</Tooltip>, key: 'system', width: 90, render: (_: unknown, r) => shown(r, r.default) },
            {
              title: <Tooltip title={L.settings.help.group}>{L.settings.group}</Tooltip>, key: 'group', width: 190,
              render: (_: unknown, r) => (
                <>
                  {input(r, 'group')}
                  {r.groupUpdatedAt && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{L.settings.updated(dayjs(r.groupUpdatedAt).format('DD/MM/YYYY HH:mm'), r.groupUpdatedBy)}</Typography.Text>}
                </>
              ),
            },
            { title: <Tooltip title={L.settings.help.mine}>{L.settings.mine}</Tooltip>, key: 'mine', width: 170, render: (_: unknown, r) => (r.personal ? input(r, 'user') : <Typography.Text type="secondary">—</Typography.Text>) },
            {
              title: <Tooltip title={L.settings.help.inUse}>{L.settings.inUse}</Tooltip>, key: 'inUse', width: 130,
              render: (_: unknown, r) => (r.value === null ? '—' : <>{L.settings.choice[r.key]?.[r.value] ?? r.value} <Tag>{L.settings.source[r.source]}</Tag></>),
            },
          ]}
        />
      )}
      <Typography.Title level={5} style={{ marginTop: 24 }}>{L.settings.fx.title}</Typography.Title>
      <Typography.Paragraph type="secondary">{L.settings.fx.note}</Typography.Paragraph>
      {!canEditFx && <Typography.Paragraph type="secondary">{L.settings.fx.managerOnly}</Typography.Paragraph>}
      {fx.map((c) => (
        <FxCurrency key={c.currency} currency={c.currency} entries={c.entries} canEdit={canEditFx} busy={saving === `fx:${c.currency}`} onSave={saveFx} />
      ))}
    </Drawer>
  );
}

/** Lịch sử tỷ giá của một loại tiền; quản lý thêm tỷ giá mới từ một ngày, hoặc xoá một dòng. */
function FxCurrency({ currency, entries, canEdit, busy, onSave }: {
  currency: string; entries: FxEntry[]; canEdit: boolean; busy: boolean;
  onSave: (currency: string, validFrom: string, rate: number | null) => Promise<void>;
}) {
  const [date, setDate] = useState<dayjs.Dayjs | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const add = async () => {
    if (!date || rate === null) return;
    await onSave(currency, date.format('YYYY-MM-DD'), rate);
    setDate(null);
    setRate(null);
  };
  return (
    <div style={{ marginBottom: 16 }}>
      <Typography.Text strong>{currency} → VND</Typography.Text>
      <Table<FxEntry>
        size="small"
        rowKey="validFrom"
        pagination={false}
        dataSource={entries}
        locale={{ emptyText: L.settings.fx.none }}
        columns={[
          { title: L.settings.fx.from, dataIndex: 'validFrom', width: 130, render: (d: string) => dayjs(d).format('DD/MM/YYYY') },
          { title: L.settings.fx.rate, dataIndex: 'rate', width: 120, align: 'right', render: (r: number) => r.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) },
          { title: L.settings.fx.setBy, key: 'by', render: (_: unknown, e) => <Typography.Text type="secondary" style={{ fontSize: 12 }}>{e.setBy ?? '—'}, {dayjs(e.setAt).format('DD/MM/YYYY HH:mm')}</Typography.Text> },
          ...(canEdit ? [{ title: '', key: 'x', width: 60, render: (_: unknown, e: FxEntry) => (
            <Popconfirm title={`Remove the ${currency} rate from ${dayjs(e.validFrom).format('DD/MM/YYYY')}?`} onConfirm={() => onSave(currency, e.validFrom, null)}>
              <Button size="small" type="link" danger disabled={busy}>Remove</Button>
            </Popconfirm>
          ) }] : []),
        ]}
      />
      {canEdit && (
        <Flex gap={8} align="center" style={{ marginTop: 8 }}>
          <DatePicker size="small" value={date} onChange={setDate} format="DD/MM/YYYY" placeholder={L.settings.fx.from} />
          <InputNumber size="small" style={{ width: 140 }} min={0} value={rate} onChange={setRate} placeholder={L.settings.fx.rate} />
          <Button size="small" type="primary" disabled={!date || rate === null || rate <= 0 || busy} onClick={() => void add()}>{L.settings.fx.add}</Button>
        </Flex>
      )}
    </div>
  );
}
