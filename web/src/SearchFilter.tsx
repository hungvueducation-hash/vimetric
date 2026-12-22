import { Button, Flex, Input, InputNumber, Select, Tag, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { OPS, type Filter, type Op } from '../../src/filter.ts';
import { LEVELS, type Level } from '../../src/report.ts';
import type { CatalogColumn } from './catalog.tsx';
import { L } from './labels.ts';

const S = L.search;
const unit = (kind: CatalogColumn['kind']) => (kind === 'percent' ? '%' : kind === 'seconds' ? 's' : kind === 'money' ? 'VND' : '');

/** Một chip: chữ giống Facebook (`Chỉ số (Cấp) > giá trị`), giá trị in đậm. */
export function describe(f: Filter, tabLevel: Level): React.ReactNode {
  if (f.type === 'name') return <>{S.fields.name} ({L.level[f.level ?? tabLevel]}) {S.contains} <b>{f.text}</b></>;
  if (f.type === 'id') return <>{S.fields.id} {S.containsId} <b>{f.text}</b></>;
  if (f.type === 'metric') {
    const head = `${f.key} (${L.level[f.level ?? tabLevel]})`;
    if (f.op === 'gt' || f.op === 'lt') return <>{head} {S.opSymbol[f.op]} <b>{f.a}</b></>;
    return <>{head} {f.op === 'between' ? S.ops.between : S.ops.notBetween} <b>{f.a} – {f.b ?? f.a}</b></>;
  }
  const names = f.values.map((v) => (f.type === 'status' ? S.statusValues[v] : L.flags[v]) ?? v).join(', ');
  return <>{S.fields[f.type]} {f.not ? S.isNot : S.is} <b>{names}</b></>;
}

/** `edit` là vị trí chip đang sửa (null là thêm mới). */
type Step =
  | { kind: 'list' }
  | { kind: 'group'; group: string }
  | { kind: 'metric'; col: CatalogColumn; level: Level; op: Op; a: number | null; b: number | null; edit: number | null }
  | { kind: 'category'; type: 'status' | 'flag'; not: boolean; values: string[]; edit: number | null }
  | { kind: 'text'; type: 'name' | 'id'; text: string; level: Level; edit: number | null };

type Props = {
  filters: Filter[];
  onChange: (filters: Filter[]) => void;
  catalog: CatalogColumn[];
  /** Cấp của tab đang xem: là cấp mặc định của bộ lọc chỉ số mới. */
  level: Level;
  /** Số dòng của tab đang xem còn lại khi thêm bộ lọc này vào các chip đang có (`without`: chip đang sửa, bỏ ra khỏi phép tính). */
  countWith: (f: Filter, without: number | null) => number;
};

/** Ô tìm kiếm và lọc giống Facebook Ads Manager (US-37): chip trong ô (bấm vào chip để sửa), danh sách thả xuống theo nhóm, khung chỉ số có cấp và toán tử. */
export function SearchFilter({ filters, onChange, catalog, level, countWith }: Props) {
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
  /** Thêm mới, hoặc thay đúng chip đang sửa. */
  const save = (f: Filter, edit: number | null) => { onChange(edit === null ? [...filters, f] : filters.map((x, i) => (i === edit ? f : x))); close(); };

  const groups = [...new Set(catalog.map((c) => c.group))];
  const typed = text.trim();
  const hits = typed ? catalog.filter((c) => c.key.toLowerCase().includes(typed.toLowerCase())) : [];
  const openMetric = (col: CatalogColumn) => setStep({ kind: 'metric', col, level, op: 'gt', a: 0, b: null, edit: null });

  const editChip = (i: number) => {
    const f = filters[i];
    if (f.type === 'metric') {
      const col = catalog.find((c) => c.key === f.key);
      if (!col) return;
      setStep({ kind: 'metric', col, level: f.level ?? level, op: f.op, a: f.a, b: f.b ?? null, edit: i });
    } else if (f.type === 'name' || f.type === 'id') setStep({ kind: 'text', type: f.type, text: f.text, level: f.type === 'name' ? f.level ?? level : level, edit: i });
    else setStep({ kind: 'category', type: f.type, not: f.not, values: f.values, edit: i });
    setText('');
    setOpen(true);
  };

  const row = (label: React.ReactNode, onClick: () => void, key?: string) => (
    <div key={key} role="option" onClick={onClick} style={{ padding: '6px 12px', cursor: 'pointer' }} className="search-option">{label}</div>
  );
  const heading = (t: string) => <div key={t} style={{ padding: '6px 12px', color: '#8c8c8c', fontSize: 12 }}>{t}</div>;
  const head = (title: React.ReactNode, edit: number | null) => (
    <div style={{ marginBottom: 8 }}>
      {edit === null && <a onClick={() => setStep({ kind: 'list' })} style={{ marginRight: 8 }}>← {S.back}</a>}
      <b style={{ wordBreak: 'break-all' }}>{title}</b>
    </div>
  );
  const buttons = (candidate: Filter | null, edit: number | null) => (
    <Flex gap={8} justify="end" style={{ marginTop: 12 }}>
      <Button onClick={close}>{S.cancel}</Button>
      <Button type="primary" disabled={!candidate} onClick={() => candidate && save(candidate, edit)}>{S.apply}</Button>
    </Flex>
  );
  const count = (candidate: Filter | null, edit: number | null) => {
    if (!candidate) return null;
    const n = countWith(candidate, edit);
    return <Typography.Text type={n === 0 ? 'warning' : 'secondary'} style={{ display: 'block', marginTop: 8 }}>{S.rowsMatch(n)}</Typography.Text>;
  };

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
      const { col, op, a, b, edit } = step;
      const range = op === 'between' || op === 'notBetween';
      const candidate: Filter | null = a !== null && (!range || b !== null) ? { type: 'metric', key: col.key, level: step.level, op, a, ...(range && b !== null ? { b } : {}) } : null;
      const set = (patch: Partial<typeof step>) => setStep({ ...step, ...patch });
      return (
        <div style={{ padding: 12, width: 520 }}>
          {head(col.key, edit)}
          <Flex gap={8} wrap align="center">
            <Select value={step.level} onChange={(v) => set({ level: v })} style={{ width: 130 }} options={LEVELS.map((l) => ({ value: l, label: L.level[l] }))} />
            <Select value={op} onChange={(v) => set({ op: v })} style={{ width: 160 }} options={OPS.map((o) => ({ value: o, label: S.ops[o] }))} />
            <InputNumber value={a} onChange={(v) => set({ a: v })} placeholder={range ? S.from : S.value} style={{ width: 110 }} addonAfter={unit(col.kind) || undefined} />
            {range && <InputNumber value={b} onChange={(v) => set({ b: v })} placeholder={S.to} style={{ width: 110 }} addonAfter={unit(col.kind) || undefined} />}
          </Flex>
          {count(candidate, edit)}
          {buttons(candidate, edit)}
        </div>
      );
    }
    if (step.kind === 'category') {
      const { type, not, values, edit } = step;
      const options = type === 'status' ? Object.entries(S.statusValues) : Object.entries(L.flags);
      const candidate: Filter | null = values.length ? { type, not, values } : null;
      return (
        <div style={{ padding: 12, width: 440 }}>
          {head(S.fields[type], edit)}
          <Flex gap={8} wrap align="center">
            <Select value={not} onChange={(v) => setStep({ ...step, not: v })} style={{ width: 110 }} options={[{ value: false, label: S.is }, { value: true, label: S.isNot }]} />
            <Select mode="multiple" value={values} onChange={(v) => setStep({ ...step, values: v })} placeholder={S.chooseValue} style={{ minWidth: 220, flex: 1 }} options={options.map(([value, label]) => ({ value, label }))} />
          </Flex>
          {type === 'flag' && <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>{S.flagNote}</Typography.Text>}
          {count(candidate, edit)}
          {buttons(candidate, edit)}
        </div>
      );
    }
    if (step.kind === 'text') {
      const { type, edit } = step;
      const candidate: Filter | null = step.text.trim() ? (type === 'name' ? { type, text: step.text.trim(), level: step.level } : { type, text: step.text.trim() }) : null;
      return (
        <div style={{ padding: 12, width: 440 }}>
          {head(`${S.fields[type]} ${type === 'name' ? S.contains : S.containsId}`, edit)}
          <Flex gap={8}>
            {type === 'name' && <Select value={step.level} onChange={(v) => setStep({ ...step, level: v })} style={{ width: 130 }} options={LEVELS.map((l) => ({ value: l, label: L.level[l] }))} />}
            <Input autoFocus value={step.text} onChange={(e) => setStep({ ...step, text: e.target.value })} onPressEnter={() => candidate && save(candidate, edit)} />
          </Flex>
          {count(candidate, edit)}
          {buttons(candidate, edit)}
        </div>
      );
    }
    if (typed) {
      return (
        <>
          {heading(S.suggestions)}
          {LEVELS.map((l) => row(S.nameContains(L.level[l], typed), () => save({ type: 'name', text: typed, level: l }, null), l))}
          {row(S.idContains(typed), () => save({ type: 'id', text: typed }, null))}
          {hits.length > 0 && heading(S.filterBy)}
          {hits.slice(0, 30).map((c) => row(c.key, () => openMetric(c), c.key))}
          <div style={{ padding: '6px 12px', color: '#8c8c8c', fontSize: 12 }}>{S.foundN(LEVELS.length + 1 + hits.length)}</div>
        </>
      );
    }
    return (
      <>
        {heading(S.popular)}
        {row('spend > 0', () => save({ type: 'metric', key: 'spend', level, op: 'gt', a: 0 }, null))}
        {row(<>{S.fields.status} {S.is} {S.statusValues.ACTIVE}</>, () => save({ type: 'status', not: false, values: ['ACTIVE'] }, null))}
        {heading(S.filterBy)}
        {row(`${S.fields.name} (${S.typeToSearch})`, () => input.current?.focus())}
        {row(`${S.fields.id} (${S.typeToSearch})`, () => input.current?.focus())}
        {row(S.fields.status, () => setStep({ kind: 'category', type: 'status', not: false, values: [], edit: null }))}
        {row(S.fields.flag, () => setStep({ kind: 'category', type: 'flag', not: false, values: [], edit: null }))}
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
          <Tag
            key={i}
            closable
            style={{ margin: 0, cursor: 'pointer' }}
            title={S.editHint}
            onClick={(e) => { e.stopPropagation(); editChip(i); }}
            onClose={(e) => { e.preventDefault(); onChange(filters.filter((_, j) => j !== i)); close(); }}
          >
            {describe(f, level)}
          </Tag>
        ))}
        <input
          ref={input}
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); setStep({ kind: 'list' }); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close();
            if (e.key === 'Enter' && text.trim()) save({ type: 'name', text: text.trim(), level }, null);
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
