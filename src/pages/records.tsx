import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus, Pencil } from 'lucide-react'
import { useStore } from '../store'
import type { Row, TableKey } from '../data'
import { TABLES, Field, titleOf, find, relValue, calcText, saveRow, uid, PREFIX, fmtDate } from '../schema'
import { Badge, Card, Empty, Page, Sheet, Tick, cn } from '../ui'

export const RecLink = ({ id }: { id: string }) => { const { db } = useStore(); const h = find(db, id); return h ? <Link to={`/tables/${h[0]}/${id}`} className="inline-block max-w-full truncate rounded-full bg-sage px-2.5 py-0.5 align-middle text-xs font-bold hover:text-accent">{titleOf(db, id)}</Link> : null }

export function Value({ row, fl, short }: { row: Row; fl: Field; short?: boolean }) {
  const { db } = useStore(); const v = row[fl.n]
  if (fl.t === 'rel') { const ids = relValue(db, row, fl); return ids.length ? <span className="flex flex-wrap gap-1">{ids.map(i => <RecLink key={i} id={i} />)}</span> : <span className="text-muted">—</span> }
  if (fl.t === 'calc') return <span className="num">{calcText(fl.n, row)}</span>
  if (fl.t === 'bool') return <Badge tone={v ? 'ok' : 'soft'}>{v ? 'Yes' : 'No'}</Badge>
  if (v === '' || v == null) return <span className="text-muted">—</span>
  if (fl.n === 'Status') return <Badge>{v}</Badge>
  if (fl.n === 'Flags') return <mark className="rounded bg-warnbg px-1 text-warn">{v}</mark>
  if (fl.t === 'date') return <span className="whitespace-nowrap">{fmtDate(v)}</span>
  if (fl.t === 'num') return <span className="num">{Number(v).toLocaleString('en-US')}</span>
  return <span className={cn('whitespace-pre-line break-words', short && 'line-clamp-2 min-w-[9rem]')}>{String(v)}</span>
}

function Editor({ t, initial, onDone, onCancel }: { t: TableKey; initial: Row; onDone: (id: string) => void; onCancel: () => void }) {
  const { db, update, toast } = useStore()
  const [r, setR] = useState<Row>(() => ({ ...initial, ...Object.fromEntries(TABLES[t].fields.filter(f => f.back).map(f => [f.n, relValue(db, initial, f)])) }))
  const [err, setErr] = useState('')
  const set = (k: string, v: any) => setR(x => ({ ...x, [k]: v }))
  const submit = () => {
    const title = TABLES[t].fields.find(f => f.n === TABLES[t].title)!
    if (title.t !== 'auto' && !String(r[title.n] || '').trim()) return setErr(`Fill in "${title.n}".`)
    if (TABLES[t].fields.some(f => f.n === 'Client') && !r.Client) return setErr('Choose a Client.')
    if (t === 'numbers' && db.numbers.some(x => x.id !== r.id && x.Client === r.Client && x.Month === r.Month)) return setErr('This client already has a row for that month.')
    update(d => saveRow(d, t, r)); toast('Saved (in memory)'); onDone(r.id)
  }
  return (<div className="space-y-3">
    {TABLES[t].fields.map(f => {
      if (f.t === 'calc' || f.t === 'auto') return <div key={f.n}><div className="label">{f.n}</div><p className="text-sm text-muted">{f.t === 'auto' ? r.Number || 'Assigned by the invoicing service' : calcText(f.n, r) || '(empty)'}</p></div>
      if (f.t === 'bool') return <Tick key={f.n} checked={!!r[f.n]} onChange={v => set(f.n, v)}>{f.n}</Tick>
      if (f.t === 'rel') {
        const options = f.ref!.flatMap(k => db[k]).map(o => o.id)
        if (!f.multi) return <label key={f.n} className="block"><span className="label">{f.n}</span><select className="input" value={r[f.n] || ''} onChange={e => set(f.n, e.target.value)}><option value="">—</option>{options.map(i => <option key={i} value={i}>{titleOf(db, i)}</option>)}</select></label>
        const picked: string[] = r[f.n] || []
        return <div key={f.n}><div className="label">{f.n}</div><div className="mt-1 max-h-36 space-y-1 overflow-y-auto rounded-xl border border-line p-2">{options.map(i => <label key={i} className="flex gap-2 text-sm"><input type="checkbox" checked={picked.includes(i)} onChange={e => set(f.n, e.target.checked ? [...picked, i] : picked.filter(x => x !== i))} />{titleOf(db, i)}</label>)}</div></div>
      }
      return <label key={f.n} className="block"><span className="label">{f.n}</span>
        {f.t === 'long' ? <textarea className="input min-h-[72px]" value={r[f.n] ?? ''} onChange={e => set(f.n, e.target.value)} />
          : f.t === 'sel' ? <select className="input" value={r[f.n] ?? ''} onChange={e => set(f.n, e.target.value)}>{f.o!.map(o => <option key={o}>{o}</option>)}</select>
          : <input className="input" type={f.t === 'num' ? 'number' : f.t === 'date' ? 'date' : f.n === 'Month' ? 'month' : 'text'} min={f.t === 'num' ? 0 : undefined} value={r[f.n] ?? ''} onChange={e => set(f.n, f.t === 'num' && e.target.value !== '' ? Number(e.target.value) : e.target.value)} />}
      </label>
    })}
    {err && <p role="alert" className="rounded-xl bg-dangerbg p-2 text-sm font-bold text-danger">{err}</p>}
    <div className="flex gap-2"><button className="btn btn-p" onClick={submit}>Save</button><button className="btn" onClick={onCancel}>Cancel</button></div>
  </div>)
}

export function RecordTable({ t, rows, cols }: { t: TableKey; rows: Row[]; cols?: string[] }) {
  const nav = useNavigate()
  const fields = TABLES[t].fields.filter(f => !cols || cols.includes(f.n))
  if (!rows.length) return <Empty>No rows yet.</Empty>
  return (<div className="card !p-2"><div className="overflow-x-auto"><table className="tbl"><thead><tr>{fields.map(f => <th key={f.n} className="label">{f.n}</th>)}<th /></tr></thead>
    <tbody>{rows.map(r => <tr key={r.id} className="cursor-pointer" onClick={e => { if (!(e.target as HTMLElement).closest('a,button')) nav(`/tables/${t}/${r.id}`) }}>
      {fields.map(f => <td key={f.n}><Value row={r} fl={f} short />{f.n === TABLES[t].title && r._draft && <div><Badge tone="warn">AI DRAFT</Badge></div>}</td>)}
      <td><Link className="btn !px-3 !py-1" to={`/tables/${t}/${r.id}`}>Open</Link></td></tr>)}</tbody></table></div></div>)
}

export function Tables() {
  const { db, update } = useStore(); const nav = useNavigate()
  const p = useParams(); const t = (p.t || 'clients') as TableKey
  const row = db[t].find(r => r.id === p.id)
  const [edit, setEdit] = useState(false), [adding, setAdding] = useState<Row | null>(null)
  const blank = (): Row => ({ id: uid(PREFIX[t]), ...Object.fromEntries(TABLES[t].fields.filter(f => !f.back && f.t !== 'calc' && f.t !== 'auto').map(f => [f.n, f.t === 'sel' ? f.o![0] : f.t === 'bool' ? false : f.multi ? [] : f.t === 'date' && f.n === 'Date' ? db.today : ''])),
    ...(t === 'tasks' ? { 'Share with client': false } : {}), ...(t === 'invoices' ? { 'Issue date': db.today } : {}) })
  const close = () => { setEdit(false); setAdding(null); nav(`/tables/${t}`) }
  const linked = row ? (Object.keys(TABLES) as TableKey[]).flatMap(k => TABLES[k].fields.filter(f => f.t === 'rel' && !f.back && f.ref!.includes(t)).map(f => ({ k, f, ids: db[k].filter(x => ([] as string[]).concat(x[f.n] || []).includes(row.id)).map(x => x.id) }))).filter(x => x.ids.length) : []
  return (<Page eyebrow="all your data" title="Tables" actions={<button className="btn btn-p" onClick={() => setAdding(blank())}><Plus size={16} />Add row</button>}>
    <nav className="flex gap-2 overflow-x-auto pb-1">{(Object.keys(TABLES) as TableKey[]).map(k => <Link key={k} to={`/tables/${k}`} className={cn('btn whitespace-nowrap', k === t && 'btn-p')}>{TABLES[k].label}<span className="num opacity-70">{db[k].length}</span></Link>)}</nav>
    <div key={t} className="anim-up"><RecordTable t={t} rows={db[t]} /></div>
    <Sheet open={!!row || !!adding} onClose={close} title={adding ? `New row · ${TABLES[t].label}` : row ? titleOf(db, row.id) : ''}>
      {adding ? <Editor key={adding.id} t={t} initial={adding} onCancel={close} onDone={id => { setAdding(null); nav(`/tables/${t}/${id}`) }} />
        : row && (edit ? <Editor key={row.id} t={t} initial={row} onCancel={() => setEdit(false)} onDone={() => setEdit(false)} /> : <div key={row.id} className="anim-up space-y-3">
          <div className="flex flex-wrap gap-2"><button className="btn btn-p" onClick={() => setEdit(true)}><Pencil size={14} />Edit</button>
            {t === 'clients' && <Link className="btn" to={`/clients/${row.id}`}>Open client page</Link>}
            {row._draft && <><Badge tone="warn">AI DRAFT</Badge><button className="btn" onClick={() => update(d => { d[t].find(x => x.id === row.id)!._draft = false })}>Confirm</button></>}</div>
          <dl className="divide-y divide-line">{TABLES[t].fields.map(f => <div key={f.n} className="grid gap-1 py-2 sm:grid-cols-[170px_1fr]"><dt className="label">{f.n}</dt><dd className="min-w-0 text-sm"><Value row={row} fl={f} /></dd></div>)}</dl>
          {linked.length > 0 && <Card title="Linked records">{linked.map(l => <div key={l.k + l.f.n} className="mb-2"><div className="label">{TABLES[l.k].label} · {l.f.n}</div><div className="flex flex-wrap gap-1">{l.ids.map(i => <RecLink key={i} id={i} />)}</div></div>)}</Card>}
        </div>)}
    </Sheet>
  </Page>)
}

export function Playbook() {
  const { db } = useStore()
  return (<Page eyebrow="what we have learned" title="Agency playbook" actions={<Badge tone="bad">Internal only</Badge>}>
    <div className="stagger grid gap-4 md:grid-cols-2">{db.lessons.map(l => <article key={l.id} className="card lift space-y-3">
      <div className="flex justify-between gap-2"><Badge>{l.Niche}</Badge><span className="text-xs text-muted">{fmtDate(l.Date)}</span></div>
      <Link to={`/tables/lessons/${l.id}`} className="block font-serif text-xl italic leading-snug hover:text-accent">{l.Lesson}</Link>
      <div><div className="label">Evidence</div><div className="mt-1 flex flex-wrap gap-1">{(l.Evidence || []).map((i: string) => <RecLink key={i} id={i} />)}</div></div>
    </article>)}</div>
    <Link className="btn" to="/tables/lessons">Add or edit lessons in Tables</Link>
  </Page>)
}
