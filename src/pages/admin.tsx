import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus, Sparkles, Mic, Eye, MailX } from 'lucide-react'
import { useStore } from '../store'
import type { Row } from '../data'
import { titleOf, fmtDate, topAds, approvedProfile, monthsOf, calcText, money, uid, saveRow, NICHES, CALC } from '../schema'
import { Badge, Banner, Card, CountUp, Empty, Page, Sheet, Toggle, cn } from '../ui'

export const TaskLine = ({ t }: { t: Row }) => { const { db } = useStore(); const late = t['Due date'] && t['Due date'] < db.today && t.Status !== 'done'
  return <li className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 first:border-0">
    <Link to={`/tables/tasks/${t.id}`} className="min-w-0 font-bold hover:text-accent">{t.Task} {t._draft && <Badge tone="warn">AI DRAFT</Badge>}</Link>
    <span className="flex gap-1.5"><Badge>{t.Owner}</Badge><Badge>{t.Status}</Badge><Badge tone={late ? 'bad' : t['Due date'] === db.today ? 'warn' : 'soft'}>{t['Due date'] ? fmtDate(t['Due date']) : 'no due date'}</Badge></span></li> }

export function Today() {
  const { db, update } = useStore(); const [empty, setEmpty] = useState(false)
  const due = empty ? [] : db.tasks.filter(t => t.Owner === 'Anička' && t.Status !== 'done' && t['Due date'] && t['Due date'] <= db.today)
  const groups = db.clients.map(c => ({ c, ts: due.filter(t => t.Client === c.id) })).filter(g => g.ts.length)
  const overdue = db.invoices.filter(i => i.Status === 'overdue')
  return (<Page eyebrow="Dobré ráno, Aničko!" title="Today" actions={<Badge>{fmtDate(db.today)}</Badge>}>
    {db.notices.map(n => <Banner key={n} tone="warn">{n}</Banner>)}
    <div className="stagger grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3" title="Morning email" badge={<label className="flex items-center gap-2 text-xs font-bold">Send at <input type="time" className="input !w-auto !py-1" value={db.emailTime} onChange={e => update(d => { d.emailTime = e.target.value })} /> Prague time</label>}>
        <div className="mb-3"><Toggle checked={empty} onChange={setEmpty} label='Preview the "nothing due" state' /></div>
        {groups.length ? <div className="anim-up overflow-hidden rounded-2xl border border-line">
          <div className="bg-side p-4 text-sideink"><div className="num text-xs opacity-70">To: Anička · {db.emailTime} Europe/Prague</div><div className="font-serif text-lg font-semibold">{due.length} task(s) due today or overdue</div></div>
          <div className="space-y-3 p-4">{groups.map(g => <div key={g.c.id}><Link to={`/clients/${g.c.id}`} className="font-serif text-lg font-semibold text-accent">{g.c.Name}</Link><ul className="text-sm">{g.ts.map(t => <TaskLine key={t.id} t={t} />)}</ul></div>)}</div>
        </div> : <div className="anim-up rounded-2xl border border-dashed border-line p-8 text-center"><MailX className="mx-auto mb-2 text-accent" /><p className="font-bold">No email today</p><p className="text-sm text-muted">Nothing is due, so no morning email is sent.</p></div>}
      </Card>
      <div className="space-y-4 lg:col-span-2">
        <Card title="Overdue invoices" badge={<Badge tone={overdue.length ? 'bad' : 'ok'}>{overdue.length}</Badge>}>
          {overdue.length ? overdue.map(i => <Link key={i.id} to="/invoices" className="lift mb-2 flex justify-between gap-2 rounded-2xl border border-line p-3 text-sm"><span><b className="num">{i.Number}</b><br />{titleOf(db, i.Client)}</span><span className="text-right"><b className="num">{money(i['Amount (CZK)'])}</b><br /><span className="text-danger">due {fmtDate(i['Due date'])}</span></span></Link>) : <Empty>No overdue invoices.</Empty>}
        </Card>
        <Card title="Latest automation runs"><ul className="text-sm">{db.runs.slice(0, 6).map(r => <li key={r.id} className="border-t border-line py-2 first:border-0"><div className="flex justify-between gap-2"><b>{r.auto}</b><Badge tone={r.ok ? 'ok' : 'bad'}>{r.ok ? 'OK' : 'failed'}</Badge></div><div className="text-xs text-muted"><span className="num">{r.at}</span> · {r.note}</div></li>)}</ul></Card>
      </div>
    </div>
  </Page>)
}

export function Clients() {
  const { db, update, toast } = useStore(); const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const init = { Name: '', Niche: 'life coach', 'Offer and price': '', Package: '', 'Contact person': '', 'Portal login email': '' }
  const [f, setF] = useState<Record<string, string>>(init)
  const create = () => { const id = uid('cl'); update(d => saveRow(d, 'clients', { id, ...f, Package: Number(f.Package) || 0, 'Start date': d.today, Status: 'active', 'Portal access': 'none', 'Meta ad account ID': '', 'CRM link': '', 'Internal notes': '' })); setF(init); setOpen(false); toast('Client page created'); nav(`/clients/${id}`) }
  return (<Page eyebrow="your coaches" title="Clients" actions={<button className="btn btn-p" onClick={() => setOpen(true)}><Plus size={16} />New client</button>}>
    <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{db.clients.map(c => <Link key={c.id} to={`/clients/${c.id}`} className="card lift block space-y-3">
      <div className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-peach font-serif text-xl font-bold text-[#212F34]">{c.Name.split(' ').map((w: string) => w[0]).slice(0, 2).join('')}</span><div className="min-w-0"><h2 className="truncate text-xl font-semibold">{c.Name}</h2><p className="text-sm text-muted">{c.Niche}</p></div></div>
      <p className="num text-sm">{money(c.Package || 0)} / month</p><div className="flex flex-wrap gap-1.5"><Badge>{c.Status}</Badge><Badge>Portal: {c['Portal access']}</Badge></div></Link>)}</div>
    <Sheet open={open} onClose={() => setOpen(false)} title="New client">
      {Object.keys(init).map(k => <label key={k} className="block"><span className="label">{k}</span>{k === 'Niche' ? <select className="input" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}>{NICHES.split('/').map(n => <option key={n}>{n}</option>)}</select> : <input className="input" type={k === 'Package' ? 'number' : 'text'} value={f[k]} placeholder={k === 'Package' ? 'CZK per month' : ''} onChange={e => setF({ ...f, [k]: e.target.value })} />}</label>)}
      <button className="btn btn-p" disabled={!f.Name.trim()} onClick={create}>Create client page</button>
    </Sheet>
  </Page>)
}

export function ClientPage() {
  const { db, update } = useStore(); const { id = '' } = useParams(); const nav = useNavigate()
  const c = db.clients.find(x => x.id === id)
  if (!c) return <Empty>Client not found.</Empty>
  const p = approvedProfile(db, id), top = topAds(db, id)
  const tasks = db.tasks.filter(t => t.Client === id && t.Status !== 'done').sort((a, b) => (a['Due date'] || '9999').localeCompare(b['Due date'] || '9999'))
  const m = db.meetings.filter(x => x.Client === id).sort((a, b) => b.Date.localeCompare(a.Date))[0]
  const months = monthsOf(db, id), cur = months.at(-1), prev = months.at(-2)
  const inv = db.invoices.filter(i => i.Client === id)
  const nkeys = ['Ad spend (CZK)','Leads','Questionnaires done','Leads called','Leads reached','Average hours to first call','Consultations booked','Consultations held','Sales','Revenue (CZK)']
  return (<Page eyebrow={c.Niche} title={c.Name} actions={<>
    <button className="btn btn-p" onClick={() => nav(`/scripts/${id}`)}><Sparkles size={15} />Generate 5 script drafts</button>
    <button className="btn" onClick={() => nav(`/meetings/new?client=${id}`)}><Mic size={15} />New meeting from recording</button>
    <button className="btn" onClick={() => nav(`/portal/${id}?preview=1`)}><Eye size={15} />Preview as client</button></>}>
    <div className="card flex flex-wrap items-center gap-4 text-sm"><Badge>{c.Status}</Badge><span>{c['Offer and price'] || 'No offer yet'}</span>
      <label className="ml-auto flex items-center gap-2 font-bold">Portal access<select className="input !w-auto" value={c['Portal access']} onChange={e => update(d => { d.clients.find(x => x.id === id)!['Portal access'] = e.target.value })}>{['none','invited','active'].map(o => <option key={o}>{o}</option>)}</select></label></div>
    <div className="stagger grid gap-4 lg:grid-cols-2">
      <Card title="Latest approved Ideal client profile" badge={p && <Badge tone="ok">v{p.Version} approved</Badge>}>{p ? <div className="space-y-2 text-sm"><Link to={`/tables/icps/${p.id}`} className="font-serif text-lg text-accent">{p.Name}</Link>{['Pains','Desires','Objections','Their own phrases','Buying triggers'].map(k => <div key={k}><div className="label">{k}</div>{p[k]}</div>)}</div> : <Empty>No approved profile yet.</Empty>}</Card>
      <Card title="Top 5 ads by lowest Cost per lead">{top.length ? <ol className="space-y-2">{top.map((a, i) => <li key={a.id}><Link to={`/tables/ads/${a.id}`} className="lift flex items-center gap-3 rounded-2xl border border-line p-3 text-sm"><span className="hand">{i + 1}</span><span className="min-w-0 flex-1"><b className="block truncate">{a.Name}</b><span className="text-muted">{a.Leads} leads · {money(a.Spend)}</span></span><b className="num text-accent">{calcText('Cost per lead', a)}</b></Link></li>)}</ol> : <Empty>No ads with leads yet.</Empty>}</Card>
      <Card title="Open tasks by due date">{tasks.length ? <ul className="text-sm">{tasks.map(t => <TaskLine key={t.id} t={t} />)}</ul> : <Empty>No open tasks.</Empty>}</Card>
      <Card title="Last meeting" badge={m?._draft && <Badge tone="warn">AI DRAFT</Badge>}>{m ? <div className="space-y-2 text-sm"><Link to={`/tables/meetings/${m.id}`} className="font-serif text-lg text-accent">{m.Name}</Link><p className="text-muted">{fmtDate(m.Date)}</p><p>{m.Summary}</p><div className="label">Decisions</div><p>{m.Decisions}</p></div> : <Empty>No meetings yet.</Empty>}</Card>
      <Card className="lg:col-span-2" title="Monthly numbers" badge={<span className="text-xs text-muted">Latest recorded month next to the one before</span>}>{cur ? <>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">{([['Cost per lead', CALC['Cost per lead'](cur)], ['Cost per client', CALC['Cost per client'](cur)], ['Revenue', cur['Revenue (CZK)']]] as [string, number | null][]).map(([k, v]) => <div key={k} className="rounded-2xl bg-sage p-4"><div className="label">{k} · {cur.Month}</div><div className="font-serif text-3xl font-bold"><CountUp value={v} format={money} /></div></div>)}</div>
        <div className="overflow-x-auto"><table className="tbl"><thead><tr><th className="label">Metric</th><th className="label">{prev?.Month || 'Previous'}</th><th className="label">{cur.Month}</th></tr></thead><tbody>
          {[...nkeys, ...Object.keys(CALC)].map(k => <tr key={k}><td className="font-bold">{k}</td>{[prev, cur].map((r, i) => <td key={i} className="num">{!r ? '' : k in CALC ? calcText(k, r) : Number(r[k]).toLocaleString('en-US')}</td>)}</tr>)}</tbody></table></div></> : <Empty>No monthly numbers yet.</Empty>}</Card>
      <Card title="Invoices">{inv.length ? <ul className="text-sm">{inv.map(i => <li key={i.id} className="flex justify-between gap-2 border-t border-line py-2 first:border-0"><Link className="num font-bold hover:text-accent" to={`/tables/invoices/${i.id}`}>{i.Number}</Link><span className="num">{money(i['Amount (CZK)'])}</span><Badge>{i.Status}</Badge></li>)}</ul> : <Empty>No invoices yet.</Empty>}</Card>
      <Card title="Internal notes" badge={<Badge tone="bad">Private, never shown in portal</Badge>}><textarea aria-label="Internal notes" className="input min-h-[110px]" value={c['Internal notes'] || ''} onChange={e => update(d => { d.clients.find(x => x.id === id)!['Internal notes'] = e.target.value })} /></Card>
      <Card className={cn('lg:col-span-2 !border-dashed !border-accent')} title="Never visible to clients"><div className="flex flex-wrap gap-2">{['Internal notes','Recordings','Raw transcripts','AI drafts','Rejected scripts','Agency playbook','Other clients'].map(x => <Badge key={x} tone="bad">✕ {x}</Badge>)}</div></Card>
    </div>
  </Page>)
}
