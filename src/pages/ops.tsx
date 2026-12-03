import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Play, CalendarPlus, Lock } from 'lucide-react'
import { useStore } from '../store'
import { titleOf, money, fmtDate, runMonthlyInvoices, advanceDate, runAdsSync, addRun, saveRow } from '../schema'
import { Badge, Banner, Card, Page, Toggle } from '../ui'

export function Invoices() {
  const { db, update, toast } = useStore()
  const set = (id: string, patch: object, msg: string) => { update(d => { Object.assign(d.invoices.find(i => i.id === id)!, patch) }); toast(msg) }
  return (<Page eyebrow="Automation F" title="Invoices" actions={<>
    <button className="btn btn-p" onClick={() => { const n = update(runMonthlyInvoices); toast(n ? `${n} invoice(s) created` : 'Already created for this month') }}><Play size={15} />Run monthly invoices</button>
    <button className="btn" onClick={() => update(d => advanceDate(d, 7))}><CalendarPlus size={15} />Advance demo date (+7 days)</button></>}>
    <div className="card flex flex-wrap items-center gap-3"><Badge tone="warn">Invoicing service: Fakturoid (to be confirmed)</Badge><Badge>Demo date: {fmtDate(db.today)}</Badge>
      <div className="sm:ml-auto"><Toggle checked={db.approveInvoices} onChange={v => update(d => { d.approveInvoices = v })} label="Anička approves each invoice before sending" /></div>
      <p className="w-full text-sm text-muted">{db.approveInvoices ? 'New invoices stay as drafts until Anička presses Send.' : 'Approval is off: new monthly invoices are marked as sent right away (simulated).'} <b className="text-ink">No reminders are sent to clients automatically.</b> Numbers are assigned by the invoicing service in one unbroken sequence.</p></div>
    {db.notices.map(n => <Banner key={n} tone="warn">Notice to Anička: {n}</Banner>)}
    <div className="card !p-2"><div className="overflow-x-auto"><table className="tbl"><thead><tr>{['Number','Client','Issue date','Due date','Paid date','Amount (CZK)','Status',''].map(h => <th key={h} className="label">{h}</th>)}</tr></thead>
      <tbody>{[...db.invoices].sort((a, b) => b.Number.localeCompare(a.Number)).map(i => <tr key={i.id} className="anim-up">
        <td><Link className="num font-bold text-accent" to={`/tables/invoices/${i.id}`}>{i.Number}</Link></td><td>{titleOf(db, i.Client)}</td><td className="whitespace-nowrap">{fmtDate(i['Issue date'])}</td><td className="whitespace-nowrap">{fmtDate(i['Due date'])}</td><td className="whitespace-nowrap">{fmtDate(i['Paid date']) || '—'}</td><td className="num whitespace-nowrap">{money(i['Amount (CZK)'])}</td><td><Badge>{i.Status}</Badge></td>
        <td className="whitespace-nowrap">{i.Status === 'draft' && <button className="btn btn-p !py-1" onClick={() => set(i.id, { Status: 'sent', 'Share with client': true }, `${i.Number} sent (simulated)`)}>Send</button>}
          {['sent','overdue'].includes(i.Status) && <button className="btn !py-1" onClick={() => set(i.id, { Status: 'paid', 'Paid date': db.today }, `${i.Number} marked as paid`)}>Mark as paid</button>}</td></tr>)}</tbody></table></div></div>
  </Page>)
}

const AUTOS = [
  { k: 'A', name: 'Meeting to tasks + morning email', trigger: 'A new meeting recording or transcript. The email runs daily at the set Prague time.', steps: ['Check the health tick','Speech to text (Czech)','AI summary (JSON only)','Check, retry once if invalid','Save Meeting and Tasks as AI DRAFT','Morning email of Anička’s due and overdue tasks (none due: no email)'], creds: ['SPEECH_TO_TEXT_API_KEY','CLAUDE_API_KEY','SUPABASE_SERVICE_KEY','EMAIL_SMTP_LOGIN'], err: 'Error email to Tohfa. Nothing saved, no half-created rows.', go: '/meetings/new' },
  { k: 'F', name: 'Invoices', trigger: 'Monthly run, plus a daily overdue check.', steps: ['Take each active client and Package price','Invoicing service assigns the next number','Create draft','Anička approves and sends','Mark paid or overdue, notify Anička'], creds: ['FAKTUROID_CLIENT_ID','FAKTUROID_CLIENT_SECRET','SUPABASE_SERVICE_KEY'], err: 'Stop and tell Tohfa. Never reuse or skip a number. No automatic reminders to clients.', go: '/invoices' },
  { k: 'D', name: 'Script drafts', trigger: 'Button “Generate 5 script drafts” on the client page.', steps: ['Collect approved profile, offer, past scripts, top ads, newest insights','Create 5 Czech drafts','Put risky lines into Flags','Save as AI draft, Her final version empty'], creds: ['CLAUDE_API_KEY','SUPABASE_SERVICE_KEY'], err: 'Invalid output is retried once, then nothing is saved and Tohfa is told.', go: '/clients' },
  { k: 'B', name: 'Ads sync', trigger: 'Daily.', steps: ['Read ad-level insights for the last 30 days','Fields: ad_id, ad_name, spend, impressions, clicks, ctr, actions, cost_per_action_type','Match ads by Meta ad ID','Update numbers and Last sync date','Create unknown ads as “running”','Pause between requests'], creds: ['META_ADS_ACCESS_TOKEN (ads_read)','SUPABASE_SERVICE_KEY'], err: 'Back off on rate limits, keep old numbers, tell Tohfa.', go: '/ads' },
]
export function Automations() {
  const { db, update, toast } = useStore()
  const [queue, setQueue] = useState<string[]>([]), [i, setI] = useState(-1)
  useEffect(() => { if (i < 0 || i >= queue.length) return; const t = setTimeout(() => setI(i + 1), 550); return () => clearTimeout(t) }, [i, queue])
  const sync = () => { const r = update(runAdsSync); setQueue(r.feed); setI(0); toast(`${r.updated} updated, ${r.created} created, 0 duplicates`) }
  const busy = i >= 0 && i < queue.length
  return (<Page eyebrow="what runs in the background" title="Automations">
    <div className="stagger grid gap-4 xl:grid-cols-2">{AUTOS.map(a => { const last = db.runs.find(r => r.auto.startsWith(a.k + ' ·'))
      return <article key={a.k} className="card lift space-y-3 text-sm">
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent font-serif text-xl font-bold text-onaccent">{a.k}</span><h2 className="text-xl font-semibold">{a.name}</h2></div>
        {a.k === 'B' && <><Badge tone="warn">Starts only after Meta read access is confirmed</Badge><div className="flex flex-wrap gap-1.5"><Badge>Attribution: 7-day click (default)</Badge><Badge>API version pinned</Badge><Badge>read-only access (ads_read)</Badge></div><p className="text-muted">Numbers will not exactly match her own records.</p></>}
        <div><div className="label">Trigger</div>{a.trigger}</div>
        <div><div className="label">Steps</div><ol className="list-decimal pl-5">{a.steps.map(s => <li key={s}>{s}</li>)}</ol></div>
        <div><div className="label">Credential names (no keys)</div><div className="flex flex-wrap gap-1">{a.creds.map(c => <code key={c} className="num rounded-lg bg-sage px-2 py-0.5 text-[11px]">{c}</code>)}</div></div>
        <div><div className="label">Last run</div>{last ? <span><Badge tone={last.ok ? 'ok' : 'bad'}>{last.ok ? 'OK' : 'failed'}</Badge> <span className="num text-xs">{last.at}</span> · {last.note}</span> : 'Not run yet'}</div>
        <div><div className="label">Error handling</div>{a.err}</div>
        {a.k === 'B' ? <><button className="btn btn-p" disabled={busy} onClick={sync}><Play size={15} />{busy ? 'Syncing…' : 'Run'}</button>
          {i >= 0 && <div className="num rounded-2xl bg-side p-3 text-xs text-sideink">{queue.slice(0, i + 1).map(q => <div key={q} className="anim-up">GET insights · ad_id {q} ✓ then pause</div>)}{!busy && <div>Done. Matched by Meta ad ID.</div>}</div>}<Link to="/ads" className="font-bold text-accent">See the ads →</Link></>
          : <Link className="btn" to={a.go}>Open</Link>}
      </article> })}</div>
    <h2 className="text-xl font-semibold">Later, not built now</h2>
    <div className="grid gap-4 md:grid-cols-2">{[['Learning loop','Calls → insights → new profile version. Needs Anička’s approval.'],['Pre-meeting report','A short report before each client meeting.']].map(([t, d]) => <div key={t} aria-disabled className="rounded-[18px] border-2 border-dashed border-line p-5 text-muted"><div className="flex items-center justify-between gap-2"><h3 className="text-lg font-semibold">{t}</h3><Lock size={18} /></div><p className="my-2 text-sm">{d}</p><Badge>Later, not built now</Badge></div>)}</div>
  </Page>)
}

export function Plan() {
  const rows = (r: string[][]) => <ul>{r.map(([a, b]) => <li key={a} className="flex justify-between gap-3 border-t border-line py-2 text-sm first:border-0"><span>{a}</span><b className="num whitespace-nowrap">{b}</b></li>)}</ul>
  return (<Page eyebrow="the road ahead" title="Plan & Stack" actions={<Badge tone="warn">estimates only</Badge>}>
    <div className="stagger grid gap-4 lg:grid-cols-2">
      <Card title="Deadline 15 Dec 2026 · P1–P3" badge={<Badge tone="accent">38–45 h total</Badge>}>{rows([['P1 hub','16–19 h'],['P2 client portal','8–10 h'],['P3 speech-to-text and Meeting→tasks','10–12 h'],['Tests and handover','4 h']])}<p className="mt-2 text-xs text-muted">estimates only</p></Card>
      <Card title="After Dec 15" badge={<Badge>rough estimate</Badge>}>{rows([['P4 invoices','8–10 h'],['P5 script drafts','6–8 h'],['P6 ads sync','6–8 h']])}<p className="mt-2 text-xs text-muted">estimates only</p></Card>
      <Card title="Stack and cost per month" badge={<Badge tone="warn">estimates only</Badge>} className="lg:col-span-2"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[['Supabase','database, logins and files','$25'],['n8n on Hostinger KVM 2 in Germany','automations','about $9–15'],['Claude API','Czech summaries, tasks and drafts','pay per use'],['Czech speech-to-text','tool to be tested','pay per use'],['Fakturoid','invoices','price to confirm'],['Claude Code','used by the builder to write the app code','—']].map(([a, b, c]) => <div key={a} className="lift rounded-2xl border border-line p-4"><h3 className="font-semibold">{a}</h3><p className="text-sm text-muted">{b}</p><p className="num mt-2 font-semibold text-accent">{c}</p></div>)}</div></Card>
      <Card title="Open decisions for Tohfa" className="lg:col-span-2"><ul className="grid gap-2 sm:grid-cols-2">{['Call recording (required or skip)','Health-data rule','Meta read access','Accountant’s invoice requirements','Domain and email sender'].map(d => <li key={d} className="flex items-center gap-3 rounded-2xl bg-sage p-3 text-sm font-bold"><span className="hand">?</span>{d}</li>)}</ul></Card>
    </div>
  </Page>)
}
