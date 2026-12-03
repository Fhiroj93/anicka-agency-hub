// Client portal: Czech, read-only. Every query is filtered by client and share flags.
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { LayoutDashboard, CheckSquare, Users, Megaphone, Receipt, LockKeyhole, Download } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts'
import { useStore } from '../store'
import type { DB } from '../data'
import { CALC, monthsOf, div } from '../schema'
import { Badge, Card, CountUp, Empty, cn } from '../ui'

export const portalData = (db: DB, cid: string) => ({
  months: monthsOf(db, cid),
  tasks: db.tasks.filter(t => t.Client === cid && t['Share with client'] && !t._draft),
  meetings: db.meetings.filter(m => m.Client === cid && m['Share with client'] && !m._draft).map(m => ({ id: m.id, Name: m.Name, Date: m.Date, Summary: m.Summary, Decisions: m.Decisions })),
  ads: db.ads.filter(a => a.Client === cid && a['Share with client'] && ['approved','running'].includes(a.Status)),
  invoices: db.invoices.filter(i => i.Client === cid && i.Status !== 'draft' && i['Share with client']),
})
const num = (v: number, en = false) => Math.round(v).toLocaleString(en ? 'en-US' : 'cs-CZ')
const kc = (v: number, en = false) => en ? `CZK ${num(v, true)}` : `${num(v)} Kč`
const date = (d: string, en = false) => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString(en ? 'en-GB' : 'cs-CZ', { timeZone: 'UTC' }) : en ? 'No due date' : 'bez termínu')
const mname = (m: string, en = false) => new Date(m + '-01T00:00:00Z').toLocaleDateString(en ? 'en-US' : 'cs-CZ', { month: 'long', timeZone: 'UTC' })
const CZ: Record<string, [string, string]> = { 'to do': ['čeká', 'soft'], doing: ['probíhá', 'warn'], done: ['hotovo', 'ok'], sent: ['odesláno', 'soft'], paid: ['zaplaceno', 'ok'], overdue: ['po splatnosti', 'bad'], approved: ['schváleno', 'soft'], running: ['běží', 'ok'], Client: ['Vy', 'accent'], 'Anička': ['Anička', 'soft'], Builder: ['Technik', 'soft'] }
const EN: Record<string, string> = { 'to do': 'To do', doing: 'In progress', done: 'Done', sent: 'Sent', paid: 'Paid', overdue: 'Overdue', approved: 'Approved', running: 'Running', Client: 'You', Builder: 'Builder' }
const Cz = ({ v, en }: { v: string; en: boolean }) => <Badge tone={CZ[v]?.[1]}>{en ? EN[v] || v : CZ[v]?.[0] || v}</Badge>
const TABS = [['', 'Overview', LayoutDashboard], ['ukoly', 'Tasks', CheckSquare], ['schuzky', 'Meetings', Users], ['reklamy', 'Ads', Megaphone], ['faktury', 'Invoices', Receipt]] as const
const CS_TABS: Record<string, string> = { Overview: 'Přehled', Tasks: 'Úkoly', Meetings: 'Schůzky', Ads: 'Reklamy', Invoices: 'Faktury' }

export function NoAccess() {
  const { language } = useStore(); const en = language === 'en'
  const nav = useNavigate()
  return <div className="anim-up mx-auto max-w-sm py-20 text-center"><LockKeyhole size={44} className="mx-auto mb-3 text-accent" /><h1 className="text-3xl font-bold">{en ? 'Access denied' : 'Nemáte přístup'}</h1><p className="my-3 text-muted">{en ? 'This page belongs to another account.' : 'Tato stránka patří jinému účtu.'}</p><button className="btn btn-p" onClick={() => nav(-1)}>{en ? 'Back' : 'Zpět'}</button></div>
}

function Overview({ months }: { months: ReturnType<typeof portalData>['months'] }) {
  const { language } = useStore(); const en = language === 'en'
  const cur = months.at(-1), prev = months.at(-2)
  if (!cur) return <Empty>{en ? 'No numbers yet.' : 'Zatím tu nejsou žádná čísla.'}</Empty>
  const money = (v: number) => kc(v, en), count = (v: number) => num(v, en)
  const metrics: [string, (r: any) => number | null, (v: number) => string][] = en ? [['Ad spend', r => r['Ad spend (CZK)'], money], ['Leads', r => r.Leads, count], ['Cost per lead', r => CALC['Cost per lead'](r), money]] : [['Útrata za reklamu', r => r['Ad spend (CZK)'], money], ['Zájemci', r => r.Leads, count], ['Cena za zájemce', r => CALC['Cost per lead'](r), money]]
  return <div className="stagger grid gap-3 md:grid-cols-3">{metrics.map(([label, get, fmt]) => { const v = get(cur), p = prev ? get(prev) : null
    const data = months.map(m => ({ m: mname(m.Month), v: get(m) }))
    return <Card key={label}><div className="label">{label}</div><div className="font-serif text-3xl font-bold"><CountUp value={v} format={fmt} /></div>
      <p className="text-xs text-muted">{mname(cur.Month, en)} · {en ? 'previous month' : 'minulý měsíc'}{prev ? ` (${mname(prev.Month, en)})` : ''}: <b>{p == null ? '—' : fmt(p)}</b></p>
      <div className="mt-2 h-28"><ResponsiveContainer><AreaChart data={data} margin={{ left: 24, right: 24, top: 6 }}><XAxis dataKey="m" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} interval={0} /><YAxis hide domain={[0, 'dataMax']} />
        <Tooltip formatter={(x: number) => [fmt(x), label]} contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 }} />
        <Area type="monotone" dataKey="v" stroke="var(--accent)" strokeWidth={2.5} fill="var(--peach)" fillOpacity={0.28} dot={{ r: 3, fill: 'var(--accent)' }} /></AreaChart></ResponsiveContainer></div></Card> })}</div>
}

export function Portal() {
  const { db, toast, language } = useStore(); const en = language === 'en'; const { cid = '', tab = '' } = useParams(); const loc = useLocation(); const q = loc.search
  const c = db.clients.find(x => x.id === cid)
  if (!c) return <NoAccess />
  if (c['Portal access'] === 'none') return <div className="anim-up mx-auto max-w-sm py-20 text-center"><LockKeyhole size={44} className="mx-auto mb-3 text-accent" /><h1 className="text-3xl font-bold">{en ? 'Portal access is disabled' : 'Přístup je vypnutý'}</h1><p className="mt-3 text-muted">{en ? 'Please contact Anička.' : 'Ozvěte se prosím Aničce.'}</p></div>
  const d = portalData(db, cid), other = db.clients.find(x => x.id !== cid)
  return (<div className="mx-auto max-w-4xl space-y-4 pb-28 md:pb-6">
    <header className="overflow-hidden rounded-3xl bg-side p-5 text-sideink"><div className="hand !text-peach">{en ? 'Hello,' : 'Dobrý den,'}</div><h1 className="text-3xl font-bold">{c.Name}</h1><p className="text-sm opacity-75">{c['Contact person']} · {en ? 'client portal (read-only)' : 'klientský portál (jen pro čtení)'}</p></header>
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:static md:flex md:gap-2 md:border-0 md:bg-transparent">
      {TABS.map(([k, label, Icon]) => <NavLink key={k} end to={`/portal/${cid}${k && '/' + k}${q}`} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-extrabold transition-all md:flex-row md:gap-2 md:rounded-full md:px-4 md:text-sm', isActive ? 'text-accent md:bg-accent md:text-onaccent' : 'text-muted hover:text-ink')}><Icon size={18} />{en ? label : CS_TABS[label]}</NavLink>)}</nav>
    <div key={tab} className="anim-up space-y-3">
      {!tab && <Overview months={d.months} />}
      {tab === 'ukoly' && (d.tasks.length ? <div className="stagger space-y-3">{d.tasks.map(t => <div key={t.id} className="card flex flex-wrap items-center justify-between gap-2"><b className="min-w-0">{t.Task}</b><span className="flex flex-wrap gap-1.5"><Cz v={t.Owner} en={en} /><Cz v={t.Status} en={en} /><Badge>{date(t['Due date'], en)}</Badge></span></div>)}</div> : <Empty>{en ? 'No shared tasks.' : 'Žádné sdílené úkoly.'}</Empty>)}
      {tab === 'schuzky' && (d.meetings.length ? <div className="stagger space-y-3">{d.meetings.map(m => <Card key={m.id} title={m.Name} badge={<Badge>{date(m.Date, en)}</Badge>}><div className="label">{en ? 'Summary' : 'Shrnutí'}</div><p className="mb-3 text-sm">{m.Summary}</p><div className="label">{en ? 'Decisions' : 'Rozhodnutí'}</div><p className="text-sm">{m.Decisions}</p></Card>)}</div> : <Empty>{en ? 'No shared meetings.' : 'Žádné sdílené schůzky.'}</Empty>)}
      {tab === 'reklamy' && (d.ads.length ? <div className="stagger grid gap-3 sm:grid-cols-2">{d.ads.map(a => { const cpl = div(a.Spend, a.Leads); return <Card key={a.id} title={a.Name} badge={<Cz v={a.Status} en={en} />}><dl className="grid grid-cols-3 gap-2 text-sm">{[[en ? 'Spend' : 'Útrata', kc(a.Spend, en)], [en ? 'Impressions' : 'Zobrazení', num(a.Impressions, en)], [en ? 'Clicks' : 'Kliknutí', num(a.Clicks, en)], ['CTR', `${a.CTR.toLocaleString(en ? 'en-US' : 'cs-CZ')} %`], [en ? 'Leads' : 'Zájemci', num(a.Leads, en)], [en ? 'Cost per lead' : 'Cena za zájemce', cpl == null ? '—' : kc(cpl, en)]].map(([k, v]) => <div key={k} className="rounded-xl bg-sage p-2"><dt className="label !text-[9px]">{k}</dt><dd className="num font-semibold">{v}</dd></div>)}</dl></Card> })}</div> : <Empty>{en ? 'No shared ads.' : 'Žádné sdílené reklamy.'}</Empty>)}
      {tab === 'faktury' && (d.invoices.length ? <div className="stagger space-y-3">{d.invoices.map(i => <div key={i.id} className="card flex flex-wrap items-center justify-between gap-3"><div><b className="num">{i.Number}</b> <Cz v={i.Status} en={en} /><p className="text-sm text-muted">{en ? 'Due' : 'Splatnost'} {date(i['Due date'], en)}</p></div><b className="num text-lg">{kc(i['Amount (CZK)'], en)}</b><button className="btn btn-p w-full sm:w-auto" onClick={() => toast(en ? `Demo: downloading ${i['Invoice file (PDF)']} is simulated.` : `Ukázka: stažení souboru ${i['Invoice file (PDF)']} je jen simulované.`)}><Download size={15} />{en ? 'Download PDF' : 'Stáhnout PDF'}</button></div>)}</div> : <Empty>{en ? 'No invoices yet.' : 'Zatím žádné faktury.'}</Empty>)}
    </div>
    {other && <p className="pt-4 text-center"><Link className="text-xs font-bold text-muted underline" to={`/portal/${other.id}/denied${q}`}>{en ? 'Try to open another client’s page' : 'Zkusit otevřít stránku jiného klienta'}</Link></p>}
  </div>)
}
