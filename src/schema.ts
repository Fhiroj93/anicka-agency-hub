import type { Row, TableKey, DB } from './data'
export type Field = { n: string; t?: 'long'|'num'|'date'|'bool'|'sel'|'rel'|'calc'|'auto'; o?: string[]; ref?: TableKey[]; multi?: boolean; back?: [TableKey, string]; def?: any }
const sel = (n: string, o: string): Field => ({ n, t: 'sel', o: o.split('/') })
const rel = (n: string, ref: TableKey, extra: Partial<Field> = {}): Field => ({ n, t: 'rel', ref: [ref], ...extra })
const f = (n: string, t?: Field['t'], def?: any): Field => ({ n, t, def })
const C = rel('Client', 'clients')
export const NICHES = 'life coach/business coach/therapist/other'
export const div = (a: any, b: any): number | null => (Number(b) ? Number(a) / Number(b) : null)
export const CALC: Record<string, (r: Row) => number | null> = {
  'Cost per lead': r => div(r['Ad spend (CZK)'] ?? r.Spend, r.Leads),
  'Cost per client': r => div(r['Ad spend (CZK)'], r.Sales),
  'Leads → Questionnaires': r => div(r['Questionnaires done'], r.Leads),
  'Questionnaires → Booked': r => div(r['Consultations booked'], r['Questionnaires done']),
  'Booked → Held': r => div(r['Consultations held'], r['Consultations booked']),
  'Held → Sales': r => div(r.Sales, r['Consultations held']),
}
export const money = (v: number | null) => (v == null ? '' : `${Math.round(v).toLocaleString('en-US')} CZK`)
export const calcText = (n: string, r: Row) => { const v = CALC[n](r); return v == null ? '' : n.startsWith('Cost') ? money(v) : `${Math.round(v * 100)} %` }

export const TABLES: Record<TableKey, { label: string; title: string; fields: Field[] }> = {
  clients: { label: 'Clients', title: 'Name', fields: [f('Name'), sel('Niche', NICHES), f('Offer and price','long'), f('Package','num'), f('Start date','date'), sel('Status','active/paused/ended'), f('Meta ad account ID'), f('CRM link'), f('Contact person'), sel('Portal access','none/invited/active'), f('Portal login email'), f('Internal notes','long')] },
  icps: { label: 'Ideal client profile', title: 'Name', fields: [f('Name'), C, f('Version','num'), f('Date','date'), sel('Status','draft/approved'), f('Pains','long'), f('Desires','long'), f('Objections','long'), f('Their own phrases','long'), f('Buying triggers','long'), rel('Insights used','insights',{ multi: true })] },
  insights: { label: 'Insights', title: 'Quote', fields: [f('Quote','long'), sel('Type','pain/objection/desire/trigger/phrase'), sel('Source','sales call/survey/comment/meeting'), C, f('Date','date'), rel('Call','calls'), rel('Used in profile','icps',{ multi: true, back: ['icps','Insights used'] })] },
  calls: { label: 'Sales calls', title: 'Name', fields: [f('Name'), C, f('Date','date'), sel('Channel','phone/online'), f('Recording link'), f('Transcript','long'), f('Summary','long'), sel('Outcome','sold/not sold/follow up'), f('Main objections','long'), f('Consent given','bool')] },
  meetings: { label: 'Meetings', title: 'Name', fields: [f('Name'), C, f('Date','date'), f('Summary','long'), f('Decisions','long'), f('Recording link'), f('Share with client','bool'), rel('Tasks','tasks',{ multi: true, back: ['tasks','Meeting'] })] },
  tasks: { label: 'Tasks', title: 'Task', fields: [f('Task'), sel('Owner','Anička/Client/Builder'), f('Due date','date'), sel('Status','to do/doing/done'), C, rel('Meeting','meetings'), f('Share with client','bool')] },
  ads: { label: 'Ads', title: 'Name', fields: [f('Name'), C, f('Meta ad ID'), sel('Format','video/image/carousel'), f('Launch date','date'), sel('Status','her past script/AI draft/approved/rejected/running/ended'), f('Hook','long'), f('Angle'), f('Argument','long'), f('Call to action'), f('Script','long'), f('Her final version','long'), f('Flags','long'), f('Spend','num'), f('Impressions','num'), f('Clicks','num'), f('Leads','num'), f('CTR','num'), f('Cost per lead','calc'), f('Last sync date','date'), f('Share with client','bool')] },
  numbers: { label: 'Monthly numbers', title: 'Name', fields: [f('Name'), C, f('Month'), ...['Ad spend (CZK)','Leads','Questionnaires done','Leads called','Leads reached','Average hours to first call','Consultations booked','Consultations held','Sales','Revenue (CZK)'].map(n => f(n,'num')), ...Object.keys(CALC).map(n => f(n,'calc'))] },
  invoices: { label: 'Invoices', title: 'Number', fields: [f('Number','auto'), C, f('Description'), f('Issue date','date'), f('Due date','date'), f('Paid date','date'), f('Amount (CZK)','num'), sel('Status','draft/sent/paid/overdue'), f('Invoice file (PDF)'), f('Share with client','bool')] },
  lessons: { label: 'Agency playbook', title: 'Lesson', fields: [f('Lesson','long'), sel('Niche',NICHES), { n: 'Evidence', t: 'rel', ref: ['ads','insights'], multi: true }, f('Date','date')] },
}
export const find = (db: DB, id: string): [TableKey, Row] | null => {
  for (const k of Object.keys(TABLES) as TableKey[]) { const r = db[k].find(x => x.id === id); if (r) return [k, r] }
  return null
}
export const titleOf = (db: DB, id: string) => { const h = find(db, id); return h ? String(h[1][TABLES[h[0]].title] || '(untitled)') : '' }
export const relValue = (db: DB, r: Row, fl: Field): string[] => fl.back
  ? db[fl.back[0]].filter(x => ([] as string[]).concat(x[fl.back![1]] || []).includes(r.id)).map(x => x.id)
  : ([] as string[]).concat(r[fl.n] || []).filter(Boolean)

export function nextInvoiceNumber(db: DB) {
  const year = db.today.slice(0, 4)
  const max = Math.max(0, ...db.invoices.filter(i => i.Number.startsWith(year)).map(i => Number(i.Number.slice(5))))
  return `${year}-${String(max + 1).padStart(4, '0')}`
}
export function saveRow(db: DB, t: TableKey, row: Row) {
  const stored = { ...row }
  for (const fl of TABLES[t].fields) {
    if (!fl.back || !(fl.n in stored)) continue
    const [bt, bf] = fl.back, picked: string[] = stored[fl.n] || []
    for (const other of db[bt]) {
      const on = picked.includes(other.id)
      if (Array.isArray(other[bf]) || bf === 'Insights used') {
        const set = new Set<string>(other[bf] || []); on ? set.add(row.id) : set.delete(row.id); other[bf] = [...set]
      } else if (on) other[bf] = row.id
      else if (other[bf] === row.id) other[bf] = ''
    }
    delete stored[fl.n]
  }
  const i = db[t].findIndex(x => x.id === row.id)
  if (i >= 0) db[t][i] = stored
  else { if (t === 'invoices') stored.Number = nextInvoiceNumber(db); db[t].push(stored) }
}
let n = 100
export const uid = (p: string) => `${p}${++n}`
export const PREFIX: Record<TableKey, string> = { clients:'cl', icps:'ic', insights:'in', calls:'ca', meetings:'me', tasks:'ta', ads:'ad', numbers:'mn', invoices:'iv', lessons:'le' }
export const addDays = (d: string, k: number) => new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10)
export const fmtDate = (d: string) => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '')
export const topAds = (db: DB, cid: string) => db.ads.filter(a => a.Client === cid && a.Leads > 0).sort((a, b) => a.Spend / a.Leads - b.Spend / b.Leads).slice(0, 5)
export const approvedProfile = (db: DB, cid: string) => db.icps.filter(p => p.Client === cid && p.Status === 'approved').sort((a, b) => b.Version - a.Version)[0]
export const monthsOf = (db: DB, cid: string) => db.numbers.filter(m => m.Client === cid).sort((a, b) => a.Month.localeCompare(b.Month))
export function addRun(db: DB, auto: string, ok: boolean, note: string) {
  db.runs.unshift({ id: uid('r'), auto, ok, note, at: `${db.today} ${new Date().toTimeString().slice(0, 5)}` })
}
export function advanceDate(db: DB, days = 7) {
  db.today = addDays(db.today, days)
  const late = db.invoices.filter(i => i.Status === 'sent' && !i['Paid date'] && i['Due date'] && i['Due date'] < db.today)
  late.forEach(i => (i.Status = 'overdue'))
  db.notices = late.map(i => `Invoice ${i.Number} (${titleOf(db, i.Client)}) is now overdue.`)
  addRun(db, 'F · Overdue check', true, late.length ? `${late.length} invoice(s) became overdue, Anička notified` : 'Nothing new overdue')
}
export function runMonthlyInvoices(db: DB) {
  const period = db.today.slice(0, 7)
  const due = db.clients.filter(c => c.Status === 'active' && Number(c.Package) > 0 && !db.invoices.some(i => i.Client === c.id && i._period === period))
  for (const c of due) {
    const number = nextInvoiceNumber(db), send = !db.approveInvoices
    db.invoices.push({ id: uid('iv'), Number: number, Client: c.id, Description: `Měsíční marketingová spolupráce ${period}`, 'Issue date': db.today, 'Due date': addDays(db.today, 14), 'Paid date': '', 'Amount (CZK)': Number(c.Package), Status: send ? 'sent' : 'draft', 'Invoice file (PDF)': `faktura-${number}.pdf`, 'Share with client': send, _period: period })
  }
  addRun(db, 'F · Invoices', true, due.length ? `${due.length} invoice(s) created for ${period}` : `Already created for ${period}, nothing added`)
  return due.length
}
export function runAdsSync(db: DB) {
  const feed = db.ads.filter(a => a['Meta ad ID'] && ['running','ended'].includes(a.Status)).map(a => a['Meta ad ID'] as string)
  if (!feed.includes('120210000999')) feed.push('120210000999')
  let updated = 0, created = 0
  for (const metaId of feed) {
    let a = db.ads.find(x => x['Meta ad ID'] === metaId)
    if (!a) {
      a = { id: uid('ad'), Name: 'Meta: video_novy_test', Client: 'cl1', 'Meta ad ID': metaId, Format: 'video', 'Launch date': db.today, Status: 'running', Hook: '', Angle: '', Argument: '', 'Call to action': '', Script: '', 'Her final version': '', Flags: '', Spend: 600, Impressions: 6400, Clicks: 96, Leads: 2, CTR: 1.5, 'Share with client': false }
      db.ads.push(a); created++
    } else updated++
    a._base ??= { Spend: a.Spend, Impressions: a.Impressions, Clicks: a.Clicks, Leads: a.Leads }
    a._n = (a._n || 0) + 1
    const k = 1 + 0.04 * a._n
    for (const key of ['Spend','Impressions','Clicks']) a[key] = Math.round(a._base[key] * k)
    a.Leads = a._base.Leads + Math.floor(a._n * a._base.Leads * 0.04)
    a.CTR = a.Impressions ? Math.round((a.Clicks / a.Impressions) * 10000) / 100 : 0
    a['Last sync date'] = db.today
  }
  addRun(db, 'B · Ads sync', true, `${updated} updated, ${created} created, 0 duplicates`)
  return { feed, updated, created }
}
