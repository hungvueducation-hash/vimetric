import { Button, Flex, InputNumber, Select, Tag, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { applyFilters, OPS, type Filter, type MetricGetter, type Op } from '../../src/filter.ts';
import type { ReportRow } from '../../src/report.ts';
import type { CatalogColumn } from './catalog.tsx';
import { L } from './labels.ts';

const S = L.search;
const unit = (kind: CatalogColumn['kind']) => (kind === 'percent' ? '%' : kind === 'seconds' ? 's' : kind === 'money' ? 'VND' : '');

/** Một chip: chữ giống Facebook, giá trị in đậm. */
export function describe(f: Filter): React.ReactNode {
  if (f.type === 'name') return <>{S.fields.name} {S.contains} <b>{f.text}</b></>;
  if (f.type === 'id') return <>{S.fields.id} {S.containsId} <b>{f.text}</b></>;
  if (f.type === 'metric') {
    if (f.op === 'gt' || f.op === 'lt') return <>{f.key} {S.opSymbol[f.op]} <b>{f.a}</b></>;
    return <>{f.key} {f.op === 'between' ? S.ops.between : S.ops.notBetween} <b>{f.a} – {f.b ?? f.a}</b></>;
  }
  const names = f.values.map((v) => (f.type === 'status' ? S.statusValues[v] : L.flags[v]) ?? v).join(', ');
  return <>{S.fields[f.type]} {f.not ? S.isNot : S.is} <b>{names}</b></>;
}

type Step =
  | { kind: 'list' }
  | { kind: 'group'; group: string }
  | { kind: 'metric'; col: CatalogColumn; op: Op; a: number | null; b: number | null }
  | { kind: 'category'; type: 'status' | 'flag'; not: boolean; values: string[] };

type Props = {
  filters: Filter[];
  onChange: (filters: Filter[]) => void;
  catalog: CatalogColumn[];
  getter: MetricGetter;
  /** Các dòng đang xét (chưa lọc bằng ô này; đếm tự cộng thêm các chip đang có), để đếm "N rows match" trong khung chỉ số. */
  rows: ReportRow[];
};

/** Ô tìm kiếm và lọc giống Facebook Ads Manager (US-37): chip trong ô, danh sách thả xuống theo nhóm, khung chỉ số có toán tử. */
export function SearchFilter({ filters, onChange, catalog, getter, rows }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [step, setStep] = useState<Step>({ kind: 'list' });
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Danh sách thả xuống của antd Select nằm ngoài khung (portal), bấm vào đó không được tính là bấm ra ngoài.
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node) && !(e.target as Element).closest('.ant-select-dropdown')) close(); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const close = () => { setOpen(false); setStep({ kind: 'list' }); setText(''); };
  const add = (f: Filter) => { onChange([...filters, f]); close(); };

  const groups = [...new Set(catalog.map((c) => c.group))];
  const typed = text.trim();
  const hits = typed ? catalog.filter((c) => c.key.toLowerCase().includes(typed.toLowerCase())) : [];
  const openMetric = (col: CatalogColumn) => setStep({ kind: 'metric', col, op: 'gt', a: 0, b: null });

  const row = (label: React.ReactNode, onClick: () => void, key?: string) => (
    <div key={key} role="option" onClick={onClick} style={{ padding: '6px 12px', cursor: 'pointer' }} className="search-option">{label}</div>
  );
  const heading = (t: string) => <div key={t} style={{ padding: '6px 12px', color: '#8c8c8c', fontSize: 12 }}>{t}</div>;

  const panel = () => {
    if (step.kind === 'group') {
      return (
        <>
          <div style={{ padding: '6px 12px' }}><a onClick={() => setStep({ kind: 'list' })}>← {S.back}</a> <b style={{ marginLeft: 8 }}>{step.group}</b></div>
          {catalog.filter((c) => c.group === step.group).map((c) => row(c.key, () => openMetric(c), c.key))}
        </>
      );
    }
    if (step.kind === 'metric') {
      const { col, op, a, b } = step;
      const range = op === 'between' || op === 'notBetween';
      const ready = a !== null && (!range || b !== null);
      const candidate: Filter | null = ready ? { type: 'metric', key: col.key, op, a, ...(range && b !== null ? { b } : {}) } : null;
      const count = candidate ? applyFilters(applyFilters(rows, filters, getter), [candidate], getter).length : null;
      const set = (patch: Partial<typeof step>) => setStep({ ...step, ...patch });
      return (
        <div style={{ padding: 12, width: 440 }}>
          <div style={{ marginBottom: 8 }}><a onClick={() => setStep({ kind: 'list' })}>← {S.back}</a> <b style={{ marginLeft: 8, wordBreak: 'break-all' }}>{col.key}</b></div>
          <Flex gap={8} wrap align="center">
            <Select value={op} onChange={(v) => set({ op: v })} style={{ width: 170 }} options={OPS.map((o) => ({ value: o, label: S.ops[o] }))} />
            <InputNumber value={a} onChange={(v) => set({ a: v })} placeholder={range ? S.from : S.value} style={{ width: 110 }} addonAfter={unit(col.kind) || undefined} />
            {range && <InputNumber value={b} onChange={(v) => set({ b: v })} placeholder={S.to} style={{ width: 110 }} addonAfter={unit(col.kind) || undefined} />}
          </Flex>
          {count !== null && <Typography.Text type={count === 0 ? 'warning' : 'secondary'} style={{ display: 'block', marginTop: 8 }}>{S.rowsMatch(count)}</Typography.Text>}
          <Flex gap={8} justify="end" style={{ marginTop: 12 }}>
            <Button onClick={close}>{S.cancel}</Button>
            <Button type="primary" disabled={!candidate} onClick={() => candidate && add(candidate)}>{S.apply}</Button>
          </Flex>
        </div>
      );
    }
    if (step.kind === 'category') {
      const { type, not, values } = step;
      const options = type === 'status' ? Object.entries(S.statusValues) : Object.entries(L.flags);
      const candidate: Filter | null = values.length ? { type, not, values } : null;
      const count = candidate ? applyFilters(applyFilters(rows, filters, getter), [candidate], getter).length : null;
      return (
        <div style={{ padding: 12, width: 440 }}>
          <div style={{ marginBottom: 8 }}><a onClick={() => setStep({ kind: 'list' })}>← {S.back}</a> <b style={{ marginLeft: 8 }}>{S.fields[type]}</b></div>
          <Flex gap={8} wrap align="center">
            <Select value={not} onChange={(v) => setStep({ ...step, not: v })} style={{ width: 110 }} options={[{ value: false, label: S.is }, { value: true, label: S.isNot }]} />
            <Select mode="multiple" value={values} onChange={(v) => setStep({ ...step, values: v })} placeholder={S.chooseValue} style={{ minWidth: 220, flex: 1 }} options={options.map(([value, label]) => ({ value, label }))} />
          </Flex>
          {type === 'flag' && <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>{S.flagNote}</Typography.Text>}
          {count !== null && <Typography.Text type={count === 0 ? 'warning' : 'secondary'} style={{ display: 'block', marginTop: 8 }}>{S.rowsMatch(count)}</Typography.Text>}
          <Flex gap={8} justify="end" style={{ marginTop: 12 }}>
            <Button onClick={close}>{S.cancel}</Button>
            <Button type="primary" disabled={!candidate} onClick={() => candidate && add(candidate)}>{S.apply}</Button>
          </Flex>
        </div>
      );
    }
    if (typed) {
      return (
        <>
          {heading('Suggestions')}
          {row(S.nameContains(typed), () => add({ type: 'name', text: typed }))}
          {row(S.idContains(typed), () => add({ type: 'id', text: typed }))}
          {hits.length > 0 && heading(S.filterBy)}
          {hits.slice(0, 30).map((c) => row(c.key, () => openMetric(c), c.key))}
          <div style={{ padding: '6px 12px', color: '#8c8c8c', fontSize: 12 }}>{S.foundN(2 + hits.length)}</div>
        </>
      );
    }
    return (
      <>
        {heading(S.popular)}
        {row('spend > 0', () => add({ type: 'metric', key: 'spend', op: 'gt', a: 0 }))}
        {row(<>{S.fields.status} {S.is} {S.statusValues.ACTIVE}</>, () => add({ type: 'status', not: false, values: ['ACTIVE'] }))}
        {heading(S.filterBy)}
        {row(S.fields.name + ' (type to search)', () => input.current?.focus())}
        {row(S.fields.id + ' (type to search)', () => input.current?.focus())}
        {row(S.fields.status, () => setStep({ kind: 'category', type: 'status', not: false, values: [] }))}
        {row(S.fields.flag, () => setStep({ kind: 'category', type: 'flag', not: false, values: [] }))}
        {heading(S.metrics)}
        {groups.map((g) => row(<>{g} <span style={{ color: '#8c8c8c' }}>›</span></>, () => setStep({ kind: 'group', group: g }), g))}
      </>
    );
  };

  return (
    <div ref={box} style={{ position: 'relative', flex: 1, minWidth: 360 }}>
      <div
        onClick={() => setOpen(true)}
        style={{ border: `1px solid ${open ? '#1677ff' : '#d9d9d9'}`, borderRadius: 6, padding: '4px 8px', background: '#fff', display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}
      >
        {filters.map((f, i) => (
          <Tag key={i} closable style={{ margin: 0 }} onClose={(e) => { e.preventDefault(); onChange(filters.filter((_, j) => j !== i)); }}>{describe(f)}</Tag>
        ))}
        <input
          ref={input}
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); setStep({ kind: 'list' }); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close();
            if (e.key === 'Enter' && text.trim()) add({ type: 'name', text: text.trim() });
            if (e.key === 'Backspace' && !text && filters.length) onChange(filters.slice(0, -1));
          }}
          placeholder={filters.length ? '' : S.placeholder}
          style={{ border: 'none', outline: 'none', flex: 1, minWidth: 160, height: 24, background: 'transparent' }}
        />
        {filters.length > 0 && <a onClick={(e) => { e.stopPropagation(); onChange([]); close(); }} style={{ marginLeft: 'auto', fontSize: 13 }}>{S.clear}</a>}
      </div>
      {open && (
        <div role="listbox" style={{ position: 'absolute', zIndex: 20, top: '100%', left: 0, marginTop: 4, minWidth: 320, maxHeight: 420, overflowY: 'auto', background: '#fff', border: '1px solid #d9d9d9', borderRadius: 6, boxShadow: '0 6px 16px rgba(0,0,0,.12)' }}>
          {panel()}
        </div>
      )}
    </div>
  );
}
