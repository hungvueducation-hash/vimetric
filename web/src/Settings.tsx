import { Alert, Drawer, Flex, InputNumber, Spin, Table, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import type { SettingRow } from '../../src/settings.ts';
import { ApiError, getJson, putJson } from './api.ts';
import { L } from './labels.ts';

type Layer = 'group' | 'user';

/** Màn hình thiết lập (US-36): nhìn được ba lớp của từng giá trị, sửa được lớp mình có quyền. Để trống rồi rời ô là xoá, quay về lớp dưới. */
export function Settings({ open, onClose, onExpired }: { open: boolean; onClose: () => void; onExpired: () => void }) {
  const [rows, setRows] = useState<SettingRow[] | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');

  const fail = (e: unknown) => (e instanceof ApiError && e.status === 401 ? onExpired() : setError(e instanceof Error ? e.message : 'Lỗi không rõ'));

  useEffect(() => {
    if (!open) return;
    getJson<{ settings: SettingRow[] }>('/api/settings').then((r) => (setRows(r.settings), setError(''))).catch(fail);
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

  const input = (row: SettingRow, layer: Layer) => {
    const editable = layer === 'group' ? row.canEditGroup : row.canEditUser;
    const value = layer === 'group' ? row.groupValue : row.userValue;
    if (!editable) return <Typography.Text type="secondary">{value ?? '—'}</Typography.Text>;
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
                  {!r.used && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{L.settings.notApplied}</Typography.Text>}
                </>
              ),
            },
            { title: L.settings.system, key: 'system', width: 90, render: (_: unknown, r) => (r.default === null ? '—' : `${r.default} ${r.unit}`) },
            {
              title: L.settings.group, key: 'group', width: 190,
              render: (_: unknown, r) => (
                <>
                  {input(r, 'group')}
                  {r.groupUpdatedAt && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{L.settings.updated(dayjs(r.groupUpdatedAt).format('DD/MM/YYYY HH:mm'), r.groupUpdatedBy)}</Typography.Text>}
                </>
              ),
            },
            { title: L.settings.mine, key: 'mine', width: 170, render: (_: unknown, r) => (r.personal ? input(r, 'user') : <Typography.Text type="secondary">—</Typography.Text>) },
            {
              title: L.settings.inUse, key: 'inUse', width: 130,
              render: (_: unknown, r) => (r.value === null ? '—' : <>{r.value} <Tag>{L.settings.source[r.source]}</Tag></>),
            },
          ]}
        />
      )}
    </Drawer>
  );
}
