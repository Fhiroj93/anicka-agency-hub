// shadcn-style primitives on Radix
import { ReactNode, useEffect, useState } from 'react'
import * as D from '@radix-ui/react-dialog'
import * as S from '@radix-ui/react-switch'
import { clsx, ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { X, Check, Lock } from 'lucide-react'
export const cn = (...c: ClassValue[]) => twMerge(clsx(c))
const TONE: Record<string, string> = { ok: 'bg-okbg text-ok', warn: 'bg-warnbg text-warn', bad: 'bg-dangerbg text-danger', soft: 'bg-sage text-ink', accent: 'bg-accent text-onaccent' }
const STATUS: Record<string, string> = { paid: 'ok', active: 'ok', approved: 'ok', done: 'ok', running: 'ok', sold: 'ok', sent: 'soft', doing: 'soft', 'AI draft': 'warn', draft: 'warn', paused: 'warn', invited: 'warn', 'follow up': 'warn', overdue: 'bad', rejected: 'bad' }
export const Badge = ({ children, tone }: { children: ReactNode; tone?: string }) => <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-extrabold', TONE[tone || STATUS[String(children)] || 'soft'])}>{children}</span>
export const Page = ({ eyebrow, title, actions, children }: { eyebrow?: string; title: string; actions?: ReactNode; children: ReactNode }) => (
  <div className="anim-up space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">{eyebrow && <div className="hand">{eyebrow}</div>}<h1 className="text-3xl font-bold sm:text-4xl">{title}</h1></div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </header>{children}
  </div>)
export const Card = ({ title, badge, children, className }: { title?: ReactNode; badge?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn('card', className)}>{(title || badge) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{title}</h2>{badge}</div>}{children}</section>)
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">{children}</p>
export const Banner = ({ tone = 'bad', children }: { tone?: string; children: ReactNode }) => <div role="status" className={cn('anim-up rounded-2xl px-4 py-3 text-sm font-bold', TONE[tone])}>{children}</div>
export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
    <S.Root checked={checked} onCheckedChange={onChange} className="relative h-6 w-11 shrink-0 rounded-full border border-line bg-sage transition-colors data-[state=checked]:bg-accent">
      <S.Thumb className="block h-4 w-4 translate-x-1 rounded-full bg-card shadow transition-transform data-[state=checked]:translate-x-6" />
    </S.Root>{label}
  </label>)
export const Tick = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) => (
  <label className={cn('flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-sm font-bold transition-colors', checked ? 'border-accent bg-sage' : 'border-line')}>
    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" checked={checked} onChange={e => onChange(e.target.checked)} /><span>{children}</span>
  </label>)
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (<D.Root open={open} onOpenChange={o => !o && onClose()}><D.Portal>
    <D.Overlay className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm" />
    <D.Content aria-describedby={undefined} className="anim-slide fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-card text-ink shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-line p-4"><D.Title className="font-serif text-xl font-bold">{title}</D.Title><D.Close className="btn !p-2" aria-label="Close"><X size={16} /></D.Close></div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">{children}</div>
    </D.Content></D.Portal></D.Root>)
}
export function Progress({ steps, at, failedAt }: { steps: string[]; at: number; failedAt?: number }) {
  return (<ol className="grid gap-2 sm:grid-cols-4">{steps.map((s, i) => {
    const failed = failedAt === i, done = i < at && !failed, now = i === at && !failed
    return (<li key={s} className={cn('flex items-center gap-2 rounded-2xl border border-line p-3 text-xs font-bold transition-all duration-500', done && 'bg-okbg text-ok', now && 'border-accent', failed && 'bg-dangerbg text-danger')}>
      <span className={cn('num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sage text-ink', now && 'ring-pulse')}>{done ? <Check size={14} /> : failed ? '!' : i + 1}</span>{s}</li>)
  })}</ol>)
}
export function useSteps(total: number) {
  const [at, setAt] = useState(-1), [stopAt, setStop] = useState(total), [done, setDone] = useState<null | (() => void)>(null)
  useEffect(() => {
    if (at < 0 || !done) return
    if (at >= stopAt) { done(); setDone(null); return }
    const t = setTimeout(() => setAt(at + 1), 850); return () => clearTimeout(t)
  }, [at, done, stopAt])
  return { at, running: !!done, start: (fn: () => void, stop = total) => { setStop(stop); setAt(0); setDone(() => fn) }, clear: () => { setAt(-1); setDone(null) } }
}
export function CountUp({ value, format }: { value: number | null; format: (n: number) => string }) {
  const [v, setV] = useState(value ?? 0)
  useEffect(() => {
    if (value == null) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(value); return }
    let raf = 0; const t0 = performance.now()
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / 700); setV(value * (1 - (1 - p) ** 3)); if (p < 1) raf = requestAnimationFrame(tick) }
    setV(0); raf = requestAnimationFrame(tick); const end = setTimeout(() => setV(value), 800)
    return () => { cancelAnimationFrame(raf); clearTimeout(end) }
  }, [value])
  return <>{value == null ? '—' : format(v)}</>
}
export const LockIcon = Lock
