import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Mic, Plus, Upload, MailWarning, Sparkles } from 'lucide-react'
import { useStore } from '../store'
import { uid, saveRow, titleOf, addRun, calcText, fmtDate } from '../schema'
import { saveSimulatedMeeting, collect, createDrafts, buildPrompt } from '../ai'
import { Badge, Banner, Card, Empty, Page, Progress, Sheet, Tick, Toggle, useSteps } from '../ui'
import { RecordTable, RecLink } from './records'
import { TaskLine } from './admin'

const ClientSelect = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => { const { db } = useStore(); return <label className="block"><span className="label">Client</span><select className="input" value={value} onChange={e => onChange(e.target.value)}><option value="">Choose a client…</option>{db.clients.map(c => <option key={c.id} value={c.id}>{c.Name}</option>)}</select></label> }
const FakeUpload = ({ file, onFile }: { file: string; onFile: (n: string) => void }) => <div className="space-y-2"><label className="lift flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line p-5 text-center text-sm focus-within:border-accent"><Upload className="text-accent" /><b>{file || 'Choose an audio file'}</b><span className="text-muted">Simulated. Only the file name is read; nothing is uploaded.</span><input type="file" accept="audio/*" aria-label="Audio file" className="sr-only" onChange={e => onFile(e.target.files?.[0]?.name || '')} /></label>{!file && <button type="button" className="btn !py-1" onClick={() => onFile('demo-nahravka.mp3')}>Use sample file</button>}</div>
const HEALTH = 'This contains no health or therapy content'
const Blocked = () => <Banner>AI step blocked. File stored only</Banner>

export function Meetings() {
  const { db } = useStore()
  return <Page eyebrow="from talk to tasks" title="Meetings" actions={<Link className="btn btn-p" to="/meetings/new"><Mic size={15} />New meeting from recording</Link>}>
    <RecordTable t="meetings" rows={[...db.meetings].sort((a, b) => b.Date.localeCompare(a.Date))} cols={['Name','Client','Date','Decisions','Share with client','Tasks']} /></Page>
}

export function NewMeeting() {
  const { db, update } = useStore(); const [q] = useSearchParams()
  const [cid, setCid] = useState(q.get('client') || ''), [file, setFile] = useState(''), [text, setText] = useState(''), [ok, setOk] = useState(false), [fail, setFail] = useState(false)
  const [result, setResult] = useState(''), [failed, setFailed] = useState(false)
  const s = useSteps(4)
  const steps = ['Speech to text (Czech)', 'AI summary (JSON only)', 'Check (retry once if invalid)', 'Saved']
  const run = () => { setResult(''); setFailed(false)
    if (fail) s.start(() => { update(d => addRun(d, 'A · Meeting to tasks', false, 'Invalid JSON after 1 retry. Nothing saved. Email to Tohfa')); setFailed(true) }, 2)
    else s.start(() => setResult(update(d => saveSimulatedMeeting(d, cid, file)))) }
  const m = db.meetings.find(x => x.id === result), ts = db.tasks.filter(t => t.Meeting === result)
  const confirm = (t: 'meetings'|'tasks', id: string) => update(d => { d[t].find(x => x.id === id)!._draft = false })
  return (<Page eyebrow="Automation A" title="New meeting from recording" actions={<Link className="btn" to="/meetings">All meetings</Link>}>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="1 · Client and recording"><div className="space-y-3"><ClientSelect value={cid} onChange={setCid} /><FakeUpload file={file} onFile={setFile} />
        <label className="block"><span className="label">…or paste a transcript</span><textarea className="input min-h-[90px]" value={text} onChange={e => setText(e.target.value)} placeholder="Anička: Domluvili jsme se, že…" /></label></div></Card>
      <Card title="2 · Check and run"><div className="space-y-3"><Tick checked={ok} onChange={setOk}>{HEALTH}</Tick>{!ok && <Blocked />}<Toggle checked={fail} onChange={setFail} label="Simulate failure" />
        <button className="btn btn-p w-full" disabled={!ok || !cid || (!file && !text.trim()) || s.running} onClick={run}><Sparkles size={15} />{s.running ? 'Running…' : 'Run'}</button>
        <p className="text-xs text-muted">Needs a client, a file or transcript, and the health tick. Output is simulated sample text.</p></div></Card>
    </div>
    {s.at >= 0 && <Progress steps={steps} at={s.at} failedAt={failed ? 2 : undefined} />}
    {failed && <Card title={<span className="flex items-center gap-2"><MailWarning className="text-danger" />Error email (simulated)</span>} className="anim-up !border-danger"><p className="num text-xs text-muted">To: Tohfa · Subject: Automation A failed</p><p className="mt-2 text-sm">The AI summary was not valid JSON, also after one retry. <b>Nothing saved, no half-created rows.</b> Please run it again.</p></Card>}
    {m && <div className="stagger space-y-4">
      <Banner tone="ok">Saved. Nothing is shared or sent automatically.</Banner>
      <Card title={m.Name} badge={<span className="flex gap-2">{m._draft ? <><Badge tone="warn">AI DRAFT</Badge><button className="btn !py-1" onClick={() => confirm('meetings', m.id)}>Confirm</button></> : <Badge tone="ok">Confirmed</Badge>}</span>}>
        <div className="space-y-2 text-sm"><RecLink id={m.id} /><div className="label">Summary ({m.Summary.split(/\s+/).length} / 150 words)</div><p>{m.Summary}</p><div className="label">Decisions</div><p>{m.Decisions}</p></div></Card>
      <Card title="Tasks"><ul className="text-sm">{ts.map(t => <div key={t.id} className="flex flex-wrap items-center gap-2"><div className="min-w-0 flex-1"><TaskLine t={t} /></div>{t._draft ? <button className="btn !py-1" onClick={() => confirm('tasks', t.id)}>Confirm</button> : <Badge tone="ok">Confirmed</Badge>}</div>)}</ul></Card>
    </div>}
  </Page>)
}

export function SalesCalls() {
  const { db, update, toast } = useStore()
  const [open, setOpen] = useState(false), [cid, setCid] = useState(''), [file, setFile] = useState(''), [channel, setChannel] = useState('phone'), [consent, setConsent] = useState(false), [ok, setOk] = useState(false)
  const s = useSteps(3)
  const close = () => { setOpen(false); setCid(''); setFile(''); setConsent(false); setOk(false); s.clear() }
  const run = () => s.start(() => { update(d => { saveRow(d, 'calls', { id: uid('ca'), Name: `Hovor ${d.today}`, Client: cid, Date: d.today, Channel: channel, 'Recording link': `demo://${file}`, Transcript: 'Ukázkový přepis: Koučka: Co od spolupráce čekáte? Zájemce: Chci mít jasný plán a pravidelný termín.', Summary: '', Outcome: 'follow up', 'Main objections': '', 'Consent given': true }); addRun(d, 'Speech to text (sales call)', true, 'Transcript stored') }); toast('Transcript stored') })
  return (<Page eyebrow="listen and learn" title="Sales calls" actions={<button className="btn btn-p" onClick={() => setOpen(true)}><Plus size={15} />Add call recording</button>}>
    <div className="flex flex-wrap gap-2"><Badge tone="warn">Call recording method: decision pending</Badge><Badge>AI summary and insights: later (learning loop)</Badge></div>
    <RecordTable t="calls" rows={db.calls} cols={['Name','Client','Date','Channel','Transcript','Outcome','Consent given']} />
    <Sheet open={open} onClose={close} title="Add call recording">
      <p className="text-sm text-muted">The coach sends Anička the file, and she uploads it here.</p>
      <ClientSelect value={cid} onChange={setCid} />
      <label className="block"><span className="label">Channel</span><select className="input" value={channel} onChange={e => setChannel(e.target.value)}><option>phone</option><option>online</option></select></label>
      <FakeUpload file={file} onFile={setFile} />
      <Tick checked={consent} onChange={setConsent}>Consent given <span className="text-danger">(required)</span></Tick>
      <Tick checked={ok} onChange={setOk}>{HEALTH}</Tick>
      {!ok && <Blocked />}
      <button className="btn btn-p w-full" disabled={!consent || !ok || !cid || !file || s.at >= 0} onClick={run}>Upload and transcribe</button>
      {s.at >= 0 && <Progress steps={['Upload audio file', 'Speech to text', 'Transcript stored']} at={s.at} />}
      <Badge>AI summary and insights: later (learning loop)</Badge>
    </Sheet>
  </Page>)
}

const FILTERS = ['all','her past script','AI draft','approved','rejected','running','ended']
export function AdCard({ id }: { id: string }) {
  const { db, update, toast } = useStore(); const a = db.ads.find(x => x.id === id)!
  const written = !!a['Her final version'].trim()
  const set = (k: string, v: string) => update(d => { d.ads.find(x => x.id === id)![k] = v })
  return (<article className="card lift space-y-3">
    <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><Link to={`/tables/ads/${id}`} className="font-serif text-lg font-semibold hover:text-accent">{a.Name}</Link><p className="text-xs text-muted">{titleOf(db, a.Client)} · {a.Format}</p></div>
      <div className="flex flex-wrap gap-1.5"><Badge>{a.Status}</Badge><Badge tone={a['Last sync date'] ? 'ok' : 'soft'}>{a['Last sync date'] ? 'Synced' : 'Never synced'}</Badge><span className="text-xs text-muted">Last sync date: {fmtDate(a['Last sync date']) || '—'}</span></div></div>
    <div className="grid gap-3 md:grid-cols-2">
      <div className="space-y-1.5 rounded-2xl bg-sage p-3 text-sm"><div className="flex justify-between"><span className="label">{a.Status === 'her past script' ? 'Past script' : 'AI draft'}</span>{a.Status === 'AI draft' && <Badge tone="warn">AI DRAFT – not published</Badge>}</div>
        {['Hook','Angle','Argument','Call to action','Script'].map(k => <div key={k}><b className="text-xs">{k}: </b><span className="whitespace-pre-line">{a[k] || '—'}</span></div>)}</div>
      <label className="flex flex-col gap-1"><span className="label">Her final version</span><textarea className="input min-h-[140px] flex-1 font-serif" value={a['Her final version']} onChange={e => set('Her final version', e.target.value)} placeholder="Empty. Write the final version here." /></label>
    </div>
    {a.Flags && <div className="rounded-2xl border-2 border-warn bg-warnbg p-3 text-sm text-warn"><b>⚑ Flags: </b>{a.Flags}</div>}
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="num text-xs text-muted">Spend {a.Spend.toLocaleString('en-US')} · Impr. {a.Impressions.toLocaleString('en-US')} · Clicks {a.Clicks} · Leads {a.Leads} · CTR {a.CTR}% · CPL {calcText('Cost per lead', a) || '—'}</span>
      {['AI draft','approved','rejected'].includes(a.Status) && <div className="flex items-center gap-2">{!written && <span className="text-xs text-muted">Write a final version first</span>}
        <button className="btn btn-p" disabled={!written || a.Status === 'approved'} onClick={() => { set('Status', 'approved'); toast('Approved') }}>Approve</button>
        <button className="btn" disabled={!written || a.Status === 'rejected'} onClick={() => { set('Status', 'rejected'); toast('Rejected') }}>Reject</button></div>}</div>
  </article>)
}
export function Ads() {
  const { db } = useStore(); const [q, setQ] = useSearchParams(); const f = q.get('status') || 'all'
  const rows = db.ads.filter(a => f === 'all' || a.Status === f)
  return (<Page eyebrow="drafts and results" title="Ads">
    <div className="flex gap-2 overflow-x-auto pb-1">{FILTERS.map(x => <button key={x} className={`btn whitespace-nowrap ${f === x ? 'btn-p' : ''}`} onClick={() => setQ(x === 'all' ? {} : { status: x })}>{x}<span className="num opacity-70">{x === 'all' ? db.ads.length : db.ads.filter(a => a.Status === x).length}</span></button>)}</div>
    <div key={f} className="stagger space-y-4">{rows.length ? rows.map(a => <AdCard key={a.id} id={a.id} />) : <Empty>No ads with this status.</Empty>}</div>
  </Page>)
}

export function Scripts() {
  const { db, update } = useStore(); const { id = '' } = useParams(); const nav = useNavigate()
  const [prompt, setPrompt] = useState(false), [made, setMade] = useState<string[]>([])
  const s = useSteps(3)
  if (!db.clients.some(c => c.id === id)) return <Empty>Client not found.</Empty>
  const c = collect(db, id)
  const run = () => s.start(() => setMade(update(d => { const n = d.ads.length; createDrafts(d, id); return d.ads.slice(n).map(a => a.id) })))
  const Box = ({ title, note, ids }: { title: string; note: string; ids: string[] }) => <Card title={title} badge={<Badge>{note}</Badge>}>{ids.length ? <div className="flex flex-wrap gap-1.5">{ids.map(i => <RecLink key={i} id={i} />)}</div> : <Empty>Nothing found.</Empty>}</Card>
  const found = (n: number, max: number) => n < max ? `only ${n} found, using those` : `${n} found`
  return (<Page eyebrow="Automation D" title={`Script drafts · ${c.client.Name}`} actions={<><button className="btn" onClick={() => setPrompt(true)}>View prompt</button><button className="btn" onClick={() => nav(`/clients/${id}`)}>Back to client</button></>}>
    <h2 className="text-xl font-semibold">What is collected</h2>
    <div className="stagger grid gap-4 md:grid-cols-2">
      <Box title="Latest approved profile" note={c.profile ? `v${c.profile.Version}` : 'missing'} ids={c.profile ? [c.profile.id] : []} />
      <Card title="Offer and price"><p className="text-sm">{c.client['Offer and price'] || 'Empty'}</p></Card>
      <Box title="Up to 10 “her past script” ads" note={found(c.past.length, 10)} ids={c.past.map(a => a.id)} />
      <Box title="Top 5 ads by Cost per lead" note={`${c.top.length} found`} ids={c.top.map(a => a.id)} />
      <Box title="10 newest Insights" note={found(c.insights.length, 10)} ids={c.insights.map(a => a.id)} />
    </div>
    {!c.profile && <Banner tone="warn">An approved Ideal client profile is needed before drafts can be created.</Banner>}
    <button className="btn btn-p" disabled={!c.profile || s.running} onClick={run}><Sparkles size={15} />{s.running ? 'Creating…' : 'Create 5 Czech drafts'}</button>
    {s.at >= 0 && <Progress steps={['Collect data', 'Write 5 drafts', 'Check Flags']} at={s.at} />}
    {made.length > 0 && !s.running && <><Banner tone="warn">AI DRAFT – not published</Banner><div className="stagger space-y-4">{made.map(i => <AdCard key={i} id={i} />)}</div></>}
    <Sheet open={prompt} onClose={() => setPrompt(false)} title="Prompt (plain text)"><pre className="num whitespace-pre-wrap rounded-2xl bg-side p-4 text-xs leading-relaxed text-sideink">{buildPrompt(db, id)}</pre></Sheet>
  </Page>)
}
