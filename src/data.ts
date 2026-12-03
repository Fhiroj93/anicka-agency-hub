export type Row = { id: string; [k: string]: any }
export type TableKey = 'clients'|'icps'|'insights'|'calls'|'meetings'|'tasks'|'ads'|'numbers'|'invoices'|'lessons'
export type Run = { id: string; auto: string; at: string; ok: boolean; note: string }
export type DB = Record<TableKey, Row[]> & { today: string; emailTime: string; approveInvoices: boolean; runs: Run[]; notices: string[] }

export const START = '2026-12-03'
const client = (id: string, o: object): Row => ({ id, Status: 'active', 'Portal access': 'active', 'CRM link': '', ...o })
const task = (id: string, Task: string, Owner: string, due: string, Status: string, Client: string, Meeting: string, share: boolean): Row => ({ id, Task, Owner, 'Due date': due, Status, Client, Meeting, 'Share with client': share })
const ad = (id: string, Client: string, Name: string, Status: string, Spend: number, Leads: number, o: object = {}): Row => ({
  id, Name, Client, 'Meta ad ID': '', Format: 'video', 'Launch date': '2026-11-02', Status, Hook: '', Angle: '', Argument: '', 'Call to action': '', Script: '', 'Her final version': '', Flags: '',
  Spend, Impressions: Spend * 11, Clicks: Math.round(Spend * 11 * 0.017), Leads, CTR: Spend ? 1.7 : 0, 'Last sync date': '', 'Share with client': false, ...o })
const txt = (Hook: string, Angle: string, Argument: string, cta: string) => ({ Hook, Angle, Argument, 'Call to action': cta, Script: `${Hook}\n${Argument}\n${cta}` })
const month = (id: string, Client: string, who: string, m: string, v: number[]): Row => {
  const keys = ['Ad spend (CZK)','Leads','Questionnaires done','Leads called','Leads reached','Average hours to first call','Consultations booked','Consultations held','Sales','Revenue (CZK)']
  return { id, Name: `${who} – ${m}`, Client, Month: m, ...Object.fromEntries(keys.map((k, i) => [k, v[i]])) }
}
const inv = (id: string, n: string, Client: string, issue: string, due: string, paid: string, amount: number, Status: string): Row => ({
  id, Number: n, Client, Description: 'Měsíční marketingová spolupráce', 'Issue date': issue, 'Due date': due, 'Paid date': paid, 'Amount (CZK)': amount, Status, 'Invoice file (PDF)': `faktura-${n}.pdf`, 'Share with client': Status !== 'draft' })

export function seed(): DB {
  return {
    today: START, emailTime: '08:00', approveInvoices: true, notices: [],
    runs: [
      { id: 'r1', auto: 'A · Morning email', at: '2026-12-03 08:00', ok: true, note: 'Sent to Anička (simulated)' },
      { id: 'r2', auto: 'A · Meeting to tasks', at: '2026-11-26 15:42', ok: true, note: '1 meeting, 2 tasks saved' },
      { id: 'r3', auto: 'B · Ads sync', at: '2026-12-02 06:00', ok: true, note: 'Sample data sync' },
      { id: 'r4', auto: 'F · Invoices', at: '2026-11-30 09:10', ok: true, note: '1 draft created' },
    ],
    clients: [
      client('cl1', { Name: 'Sample Coach', Niche: 'life coach', 'Offer and price': '3měsíční koučovací program „Jasný směr“, 20 000 Kč', Package: 15000, 'Start date': '2026-08-15', 'Meta ad account ID': 'act_100200300', 'Contact person': 'Jana Vzorová', 'Portal login email': 'sample@example.com', 'Internal notes': 'Preferuje stručné e-maily. Před prosincem probrat navýšení rozpočtu.' }),
      client('cl2', { Name: 'Sample Business Coach', Niche: 'business coach', 'Offer and price': 'Mentoring pro podnikatele „Růst bez chaosu“, 30 000 Kč', Package: 20000, 'Start date': '2026-09-01', 'Meta ad account ID': 'act_400500600', 'Contact person': 'Petr Ukázka', 'Portal login email': 'business@example.com', 'Internal notes': 'Chce vidět čísla každé pondělí. Cenu spolupráce řešit až v lednu.' }),
    ],
    icps: [
      { id: 'ic1', Name: 'Ideální klient – profesionálka na rozcestí', Client: 'cl1', Version: 2, Date: '2026-10-10', Status: 'approved', Pains: 'Neví, jaký další profesní krok udělat. Odkládá rozhodnutí.', Desires: 'Práce, která dává smysl, a jasný plán na příští rok.', Objections: '„Nemám na to čas.“ „Je to drahé.“', 'Their own phrases': '„Točím se v kruhu.“', 'Buying triggers': 'Konec roku, odmítnuté povýšení, nová životní etapa.', 'Insights used': ['in1','in2'] },
      { id: 'ic2', Name: 'Ideální klient – návrh po říjnových hovorech', Client: 'cl1', Version: 3, Date: '2026-11-28', Status: 'draft', Pains: 'Nejasné priority.', Desires: 'Klid v rozhodování.', Objections: '„Zkusím to sama.“', 'Their own phrases': '„Potřebuju v tom mít systém.“', 'Buying triggers': 'Nový rok.', 'Insights used': ['in3'] },
      { id: 'ic3', Name: 'Ideální klient – majitel malé firmy', Client: 'cl2', Version: 1, Date: '2026-09-20', Status: 'approved', Pains: 'Všechno stojí na něm, firma neroste.', Desires: 'Tým, který funguje i bez něj.', Objections: '„Můj obor je jiný.“', 'Their own phrases': '„Jsem ve firmě za hasiče.“', 'Buying triggers': 'Ztráta zakázky, nábor prvního manažera.', 'Insights used': ['in4','in5'] },
    ],
    insights: [
      { id: 'in1', Quote: 'Točím se v kruhu a pořád odkládám rozhodnutí.', Type: 'pain', Source: 'sales call', Client: 'cl1', Date: '2026-11-18', Call: 'ca1' },
      { id: 'in2', Quote: 'Bojím se, že na to nebudu mít čas.', Type: 'objection', Source: 'survey', Client: 'cl1', Date: '2026-11-05', Call: '' },
      { id: 'in3', Quote: 'Potřebuju v tom mít konečně systém.', Type: 'phrase', Source: 'meeting', Client: 'cl1', Date: '2026-11-12', Call: '' },
      { id: 'in4', Quote: 'Bez mě se ve firmě nic nepohne.', Type: 'pain', Source: 'sales call', Client: 'cl2', Date: '2026-11-10', Call: 'ca2' },
      { id: 'in5', Quote: 'Chci mít volné pátky.', Type: 'desire', Source: 'comment', Client: 'cl2', Date: '2026-11-21', Call: '' },
    ],
    calls: [
      { id: 'ca1', Name: 'Konzultace – zájemkyně z reklamy', Client: 'cl1', Date: '2026-11-18', Channel: 'online', 'Recording link': 'demo://hovor-1118.mp3', Transcript: 'Koučka: Co vás přivádí? Zájemkyně: Točím se v kruhu a pořád odkládám rozhodnutí.', Summary: 'Zájem o program, chce začít v lednu.', Outcome: 'follow up', 'Main objections': 'Čas', 'Consent given': true },
      { id: 'ca2', Name: 'Konzultace – majitel e-shopu', Client: 'cl2', Date: '2026-11-10', Channel: 'phone', 'Recording link': 'demo://hovor-1110.mp3', Transcript: 'Kouč: Kde vás to nejvíc brzdí? Zájemce: Bez mě se ve firmě nic nepohne.', Summary: 'Koupil mentoring.', Outcome: 'sold', 'Main objections': 'Cena', 'Consent given': true },
    ],
    meetings: [
      { id: 'me1', Name: 'Měsíční porada – listopad', Client: 'cl1', Date: '2026-11-12', Summary: 'Prošli jsme říjnová čísla. Video reklamy fungují lépe než obrázky. Připravíme nové scénáře a upravíme dotazník.', Decisions: 'Navýšit rozpočet na 10 000 Kč. Natočit dvě nová videa.', 'Recording link': 'demo://porada-1112.mp3', 'Share with client': true },
      { id: 'me2', Name: 'Interní příprava prosincové kampaně', Client: 'cl1', Date: '2026-11-26', Summary: 'Domluvili jsme témata na prosinec a termín natáčení.', Decisions: 'Kampaň „Nový rok s jasným směrem“ spustit v polovině prosince.', 'Recording link': 'demo://porada-1126.mp3', 'Share with client': false },
      { id: 'me3', Name: 'Kontrola výsledků', Client: 'cl2', Date: '2026-11-19', Summary: 'Zrychlilo se volání zájemcům. Připravíme novou vstupní stránku.', Decisions: 'Volat nové zájemce do jednoho pracovního dne.', 'Recording link': 'demo://kontrola-1119.mp3', 'Share with client': true },
    ],
    tasks: [
      task('ta1','Poslat návrh prosincových videí','Anička','2026-12-03','doing','cl1','me2',true),
      task('ta2','Vyhodnotit listopadovou kampaň','Anička','2026-11-30','to do','cl1','me1',false),
      task('ta3','Natočit dvě nová videa','Client','2026-12-08','to do','cl1','me1',true),
      task('ta4','Upravit dotazník na vstupní stránce','Builder','','to do','cl1','me1',false),
      task('ta5','Dodat fotky na web','Client','2026-12-15','to do','cl1','',true),
      task('ta6','Připravit texty nové vstupní stránky','Anička','2026-12-03','to do','cl2','me3',true),
      task('ta7','Zavolat novým zájemcům','Client','2026-12-04','doing','cl2','me3',true),
      task('ta8','Nastavit měření formuláře','Builder','2026-12-10','to do','cl2','',false),
    ],
    ads: [
      ad('ad1','cl1','Video – příběh o rozhodnutí','her past script',4200,14, txt('Stojíte na rozcestí?','Osobní příběh','Ukážu vám, jak jsem si udělala v dalším kroku jasno.','Vyplňte krátký dotazník.')),
      ad('ad2','cl1','Obrázek – plán na rok','her past script',3000,5,{ Format: 'image', ...txt('Rok uteče rychle.','Plánování','Plán na jednu stránku pomůže vybrat priority.','Stáhněte si šablonu.') }),
      ad('ad3','cl1','Video – tři otázky','running',5000,25,{ 'Meta ad ID': '120210000001', 'Last sync date': '2026-12-02', 'Share with client': true, ...txt('Tři otázky před velkým rozhodnutím.','Praktický návod','Každá otázka zúží výběr.','Rezervujte si konzultaci.') }),
      ad('ad4','cl1','Karusel – kroky programu','running',2400,10,{ Format: 'carousel', 'Meta ad ID': '120210000002', 'Last sync date': '2026-12-02', 'Share with client': true, ...txt('Od zmatku k plánu.','Postup programu','Čtyři kroky za tři měsíce.','Zjistěte víc.') }),
      ad('ad5','cl1','Video – nový rok','approved',0,0,{ 'Share with client': true, 'Launch date': '', ...txt('Nový rok, jasný směr.','Sezónní','Prosinec je dobrý čas vybrat jednu prioritu.','Rezervujte si termín.'), 'Her final version': 'Nový rok si zaslouží jasný směr. Vyberte si se mnou jednu prioritu.' }),
      ad('ad6','cl1','AI návrh – sebedůvěra v ceně','AI draft',0,0,{ 'Launch date': '', ...txt('Ztrácíte sebevědomí, když máte říct svou cenu?','Vyjednávání','Připravená věta o ceně dodá rozhovoru strukturu.','Vyplňte dotazník.'), Flags: '„Ztrácíte sebevědomí, když máte říct svou cenu?“ – line names the viewer’s mental state (not allowed by Meta).' }),
      ad('ad7','cl2','Video – firma bez hasiče','running',4000,18,{ 'Meta ad ID': '120210000101', 'Last sync date': '2026-12-02', 'Share with client': true }),
      ad('ad8','cl2','Obrázek – volné pátky','running',2000,6,{ Format: 'image', 'Meta ad ID': '120210000102', 'Last sync date': '2026-12-02', 'Share with client': true }),
      ad('ad9','cl2','Karusel – delegování','ended',3000,10,{ Format: 'carousel', 'Meta ad ID': '120210000103', 'Last sync date': '2026-11-25' }),
      ad('ad10','cl2','Video – první manažer','her past script',2500,7, txt('Nábor prvního manažera.','Zkušenost','Tři věci, které si ujasnit před náborem.','Stáhněte si přehled.')),
    ],
    numbers: [
      month('mn1','cl1','Sample Coach','2026-09',[8000,32,18,28,22,6.0,8,6,1,20000]),
      month('mn2','cl1','Sample Coach','2026-10',[9000,40,24,36,30,5.2,12,9,1,20000]),
      month('mn3','cl1','Sample Coach','2026-11',[10000,50,30,45,38,4.5,15,11,2,40000]),
      month('mn4','cl2','Sample Business Coach','2026-09',[5000,0,0,0,0,0,0,0,0,0]),
      month('mn5','cl2','Sample Business Coach','2026-10',[6000,20,10,18,12,9.0,5,4,1,30000]),
      month('mn6','cl2','Sample Business Coach','2026-11',[7000,28,16,25,20,7.5,8,6,1,30000]),
    ],
    invoices: [
      inv('iv1','2026-0001','cl1','2026-09-01','2026-09-15','2026-09-11',15000,'paid'),
      inv('iv2','2026-0002','cl2','2026-09-02','2026-09-16','2026-09-14',20000,'paid'),
      inv('iv3','2026-0003','cl1','2026-10-01','2026-10-15','',15000,'overdue'),
      inv('iv4','2026-0004','cl2','2026-11-25','2026-12-09','',20000,'sent'),
      inv('iv5','2026-0005','cl1','2026-11-27','2026-12-11','',15000,'sent'),
      inv('iv6','2026-0006','cl2','2026-11-30','2026-12-14','',20000,'draft'),
    ],
    lessons: [
      { id: 'le1', Lesson: 'Videa s konkrétními otázkami přinášejí levnější zájemce než obecné obrázky.', Niche: 'life coach', Evidence: ['ad3','ad2','in1'], Date: '2026-11-20' },
      { id: 'le2', Lesson: 'U podnikatelů funguje konkrétní provozní problém lépe než slib růstu.', Niche: 'business coach', Evidence: ['ad7','in4'], Date: '2026-11-27' },
    ],
  }
}
