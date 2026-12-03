// Simulated AI outputs. No network calls anywhere in this prototype.
import type { DB, Row } from './data'
import { uid, addDays, approvedProfile, topAds, addRun, calcText } from './schema'

export function saveSimulatedMeeting(db: DB, cid: string, file: string) {
  const id = uid('me')
  db.meetings.push({ id, Name: `Schůzka ${db.today}`, Client: cid, Date: db.today, _draft: true, 'Recording link': file ? `demo://${file}` : '', 'Share with client': false,
    Summary: 'Probrali jsme výsledky kampaně a plán na další týdny. Shodli jsme se, že video s konkrétními otázkami zůstane hlavní reklamou. Anička připraví nové texty, klient dodá krátké video a technik zkontroluje formulář.',
    Decisions: 'Ponechat hlavní video. Připravit nové texty. Zkontrolovat formulář.' })
  const t = (Task: string, Owner: string, due: string) => db.tasks.push({ id: uid('ta'), Task, Owner, 'Due date': due, Status: 'to do', Client: cid, Meeting: id, 'Share with client': false, _draft: true })
  t('Připravit nové texty reklam', 'Anička', addDays(db.today, 7)); t('Natočit krátké video', 'Client', ''); t('Zkontrolovat formulář', 'Builder', '')
  addRun(db, 'A · Meeting to tasks', true, '1 meeting, 3 tasks saved as AI DRAFT')
  return id
}

export function collect(db: DB, cid: string) {
  return {
    client: db.clients.find(c => c.id === cid)!,
    profile: approvedProfile(db, cid),
    past: db.ads.filter(a => a.Client === cid && a.Status === 'her past script').slice(0, 10),
    top: topAds(db, cid),
    insights: db.insights.filter(i => i.Client === cid).sort((a, b) => b.Date.localeCompare(a.Date)).slice(0, 10),
  }
}

export function buildPrompt(db: DB, cid: string) {
  const c = collect(db, cid), p = c.profile
  const list = (rows: Row[], fn: (r: Row) => string) => rows.map(r => '- ' + fn(r)).join('\n') || '- (none)'
  return `You write ad script drafts in Czech for a marketing agency.
Create exactly 5 drafts. Each has: Hook, Angle, Argument, Call to action, Script.
Rules:
- No health or therapy content.
- Any line that names the viewer's health or mental state is not allowed by Meta. List it in Flags.
- Leave "Her final version" empty. Output JSON only.

OFFER AND PRICE
${c.client['Offer and price'] || '(empty)'}

APPROVED IDEAL CLIENT PROFILE${p ? ` (v${p.Version})` : ''}
${p ? ['Pains','Desires','Objections','Their own phrases','Buying triggers'].map(k => `${k}: ${p[k]}`).join('\n') : '(none)'}

HER PAST SCRIPTS (${c.past.length})
${list(c.past, a => `${a.Name}: ${a.Script.replace(/\n/g, ' ')}`)}

TOP ADS BY COST PER LEAD
${list(c.top, a => `${a.Name}: ${calcText('Cost per lead', a)}`)}

NEWEST INSIGHTS
${list(c.insights, i => `[${i.Type}] ${i.Quote}`)}`
}

type D = [string, string, string, string, string?]
const LIFE: D[] = [
  ['Jeden večer, jedno rozhodnutí.', 'Malý první krok', 'Místo velkého plánu si vyberte jednu otázku a odpovězte na ni.', 'Vyplňte krátký dotazník.'],
  ['Cítíte se zaseknutí a bez energie něco změnit?', 'Zrcadlení problému', 'Program rozdělí velkou změnu na čtyři zvládnutelné kroky.', 'Rezervujte si konzultaci.', 'Cítíte se zaseknutí a bez energie něco změnit?'],
  ['Co by se změnilo, kdybyste měli plán na jednu stránku?', 'Představa výsledku', 'Jedna stránka ukáže priority, termíny i další krok.', 'Stáhněte si šablonu.'],
  ['„Nemám na to čas.“ Slýchám to často.', 'Odpověď na námitku', 'Setkání trvá hodinu jednou za čtrnáct dní.', 'Zjistěte, jak program probíhá.'],
  ['Konec roku je dobrá chvíle udělat si jasno.', 'Sezónní spouštěč', 'Za tři měsíce můžete mít směr a konkrétní plán.', 'Vyberte si termín úvodního hovoru.'],
]
const BIZ: D[] = [
  ['Vaše firma nemá stát jen na vás.', 'Delegování', 'Nastavíme odpovědnosti tak, aby běžné věci šly bez vás.', 'Rezervujte si konzultaci.'],
  ['Jste vyčerpaní z toho, že všechno hasíte sami?', 'Zrcadlení problému', 'Jednoduchý týdenní rytmus ubere nečekané požáry.', 'Vyplňte dotazník.', 'Jste vyčerpaní z toho, že všechno hasíte sami?'],
  ['Volný pátek jako cíl na příští čtvrtletí.', 'Konkrétní přání', 'Začneme tím, co dnes bez vás nejde udělat.', 'Stáhněte si kontrolní seznam.'],
  ['„Můj obor je jiný.“ Postup přesto sedí.', 'Odpověď na námitku', 'Pracujeme s vašimi čísly a vašimi lidmi.', 'Domluvte si úvodní hovor.'],
  ['Před náborem manažera si ujasněte tři věci.', 'Spouštěč: nábor', 'Roli, pravomoci a způsob, jak poznáte úspěch.', 'Získejte přehled zdarma.'],
]
export function createDrafts(db: DB, cid: string) {
  const c = collect(db, cid)
  ;(c.client.Niche === 'business coach' ? BIZ : LIFE).forEach(([Hook, Angle, Argument, cta, flag], i) => db.ads.push({
    id: uid('ad'), Name: `AI draft ${i + 1} – ${Angle}`, Client: cid, 'Meta ad ID': '', Format: 'video', 'Launch date': '', Status: 'AI draft', Hook, Angle, Argument, 'Call to action': cta, Script: `${Hook}\n${Argument}\n${cta}`,
    'Her final version': '', Flags: flag ? `„${flag}“ – line names the viewer’s health or mental state (not allowed by Meta).` : '', Spend: 0, Impressions: 0, Clicks: 0, Leads: 0, CTR: 0, 'Last sync date': '', 'Share with client': false }))
  addRun(db, 'D · Script drafts', true, `5 Czech drafts for ${c.client.Name}`)
}
