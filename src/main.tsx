import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Routes, Route, NavLink, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Sun, Moon, RotateCcw, Home, Users, Mic, Phone, Megaphone, Receipt, Zap, Table2, BookOpen, Map } from 'lucide-react'
import './index.css'
import { Provider, useStore } from './store'
import { Today, Clients, ClientPage } from './pages/admin'
import { Meetings, NewMeeting, SalesCalls, Ads, Scripts } from './pages/flows'
import { Invoices, Automations, Plan } from './pages/ops'
import { Tables, Playbook } from './pages/records'
import { Portal, NoAccess } from './pages/portal'
import { cn } from './ui'

const NAV = [['/', 'Today', Home], ['/clients', 'Clients', Users], ['/meetings', 'Meetings', Mic], ['/calls', 'Sales calls', Phone], ['/ads', 'Ads', Megaphone], ['/invoices', 'Invoices', Receipt], ['/automations', 'Automations', Zap], ['/tables', 'Tables', Table2], ['/playbook', 'Agency playbook', BookOpen], ['/plan', 'Plan & Stack', Map]] as const

function Shell() {
  const { reset, toast, toasts, version, language, setLanguage } = useStore(); const loc = useLocation(); const nav = useNavigate()
  const [dark, setDark] = useState(() => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches })
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (touched) document.documentElement.dataset.theme = dark ? 'dark' : 'light' }, [dark, touched])
  const parts = loc.pathname.split('/'), portal = parts[1] === 'portal', preview = loc.search.includes('preview=1')
  const role = portal && !preview ? parts[2] : 'admin'
  useEffect(() => { window.scrollTo(0, 0) }, [parts[1], parts[2]])
  return (<div className="min-h-screen">
    <header className="z-30 flex md:sticky md:top-[env(safe-area-inset-top,0px)] flex-wrap items-center gap-2 border-b border-line bg-card px-4 py-2.5">
      <div className="mr-auto flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-2xl bg-accent font-hand text-2xl font-bold text-onaccent">A</span><span className="font-serif text-lg font-bold">Anička’s <i className="font-normal text-accent">Agency Hub</i></span></div>
      <span className="rounded-full bg-warnbg px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-warn">DEMO – sample data only</span>
      <select aria-label="Role switcher" className="input !w-auto !rounded-full !py-1.5 font-bold" value={role} onChange={e => nav(e.target.value === 'admin' ? '/' : `/portal/${e.target.value}`)}>
        <option value="admin">Anička (admin)</option><option value="cl1">Client A: Sample Coach</option><option value="cl2">Client B: Sample Business Coach</option></select>
      <select aria-label="Language" className="input !w-auto !rounded-full !py-1.5 font-bold" value={language} onChange={e => setLanguage(e.target.value as 'cs' | 'en')}><option value="cs">Čeština</option><option value="en">English</option></select>
      <button className="btn !p-2" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => { setTouched(true); setDark(!dark) }}><span key={String(dark)} className="anim-up">{dark ? <Sun size={16} /> : <Moon size={16} />}</span></button>
      <button className="btn !py-1.5" onClick={() => { reset(); nav(role === 'admin' ? '/' : `/portal/${role}`); toast('Demo data reset') }}><RotateCcw size={14} />Reset demo data</button>
    </header>
    {preview && <div className="flex flex-wrap items-center justify-center gap-3 bg-accent p-2 text-sm font-bold text-onaccent">Preview as client (read-only)<button className="rounded-full bg-card px-3 py-1 text-ink" onClick={() => nav(`/clients/${parts[2]}`)}>Back to admin</button></div>}
    <div className={cn(!portal && 'md:flex')}>
      {!portal && <nav className="flex gap-1 overflow-x-auto bg-side p-2 text-sideink md:sticky md:top-[58px] md:h-[calc(100vh-58px)] md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto md:p-3">
        {NAV.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cn('flex items-center gap-2.5 whitespace-nowrap rounded-2xl px-3 py-2.5 text-sm font-bold transition-all duration-200 hover:translate-x-0.5', isActive ? 'bg-accent text-onaccent shadow-lg' : 'opacity-80 hover:bg-white/10 hover:opacity-100')}><Icon size={17} />{label}</NavLink>)}</nav>}
      <main key={version + '/' + parts[1] + '/' + parts[2]} className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-4 md:p-7">
        <Routes>
          <Route path="/" element={<Today />} /><Route path="/clients" element={<Clients />} /><Route path="/clients/:id" element={<ClientPage />} />
          <Route path="/meetings" element={<Meetings />} /><Route path="/meetings/new" element={<NewMeeting />} /><Route path="/calls" element={<SalesCalls />} />
          <Route path="/ads" element={<Ads />} /><Route path="/scripts/:id" element={<Scripts />} /><Route path="/invoices" element={<Invoices />} />
          <Route path="/automations" element={<Automations />} /><Route path="/tables/:t?/:id?" element={<TablesRoute />} />
          <Route path="/playbook" element={<Playbook />} /><Route path="/plan" element={<Plan />} />
          <Route path="/portal/:cid/denied" element={<NoAccess />} /><Route path="/portal/:cid/:tab?" element={<Portal />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
    <div aria-live="polite" className="pointer-events-none fixed bottom-20 right-4 z-[60] flex max-w-[85vw] flex-col gap-2 md:bottom-4">{toasts.map(t => <div key={t.id} className="anim-slide rounded-2xl bg-side px-4 py-3 text-sm font-bold text-sideink shadow-xl">✓ {t.m}</div>)}</div>
  </div>)
}
const TablesRoute = () => { const { t } = useParams(); return <Tables key={t || 'clients'} /> }
createRoot(document.getElementById('root')!).render(<React.StrictMode><Provider><MemoryRouter><Shell /></MemoryRouter></Provider></React.StrictMode>)
