import { Button, Checkbox, Flex, Input, Popover, Typography } from 'antd';
import { useState } from 'react';
import type { CatalogColumn } from './catalog.tsx';

/** Nút "Columns" giống Ads Manager: bật/tắt từng cột, tìm theo tên, về bộ cột mặc định. */
export function ColumnPicker({ catalog, visible, onChange }: { catalog: CatalogColumn[]; visible: string[]; onChange: (keys: string[] | null) => void }) {
  const [search, setSearch] = useState('');
  const shown = catalog.filter((c) => c.key.toLowerCase().includes(search.trim().toLowerCase()));
  const groups = [...new Set(shown.map((c) => c.group))];
  const toggle = (key: string, on: boolean) => onChange(catalog.filter((c) => (c.key === key ? on : visible.includes(c.key))).map((c) => c.key));
  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      title={<Flex justify="space-between" align="center"><span>Columns ({visible.length}/{catalog.length})</span><Button size="small" type="link" onClick={() => onChange(null)}>Reset to default</Button></Flex>}
      content={
        <div style={{ width: 420 }}>
          <Input size="small" allowClear placeholder="Search columns" value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: 8 }} />
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {groups.map((g) => (
              <div key={g} style={{ marginBottom: 8 }}>
                <Typography.Text strong>{g}</Typography.Text>
                <Flex vertical gap={2} style={{ marginTop: 4 }}>
                  {shown.filter((c) => c.group === g).map((c) => (
                    <Checkbox key={c.key} checked={visible.includes(c.key)} onChange={(e) => toggle(c.key, e.target.checked)}>
                      <span style={{ wordBreak: 'break-all' }}>{c.key}</span>
                    </Checkbox>
                  ))}
                </Flex>
              </div>
            ))}
            {shown.length === 0 && <Typography.Text type="secondary">No matching column</Typography.Text>}
          </div>
        </div>
      }
    >
      <Button>Columns</Button>
    </Popover>
  );
}
