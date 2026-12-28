import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { sfx } from '../../audio/engine'
import { pressedPicture, plantPicture } from '../../config/artManifest'
import { speciesById } from '../../config/species'
import { TEMPERS, temperOf } from '../../config/tempers'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import type { Plant } from '../../types'
import { focusBySpecies, formatMinutes } from '../../utils/insights'
import { hashString } from '../../utils/rng'
import { Icon } from '../ui/Icon'

/** The pressed-flower album: a first spread about your focus, then one page per plant. */
export function AlbumPanel() {
  const plants = useGreenhouse((s) => s.plants)
  const openAt = useUi((s) => s.page)
  const set = useUi((s) => s.set)
  const pressed = useMemo(() => plants.filter((p) => p.pressedAt).sort((a, b) => a.pressedAt! - b.pressedAt!), [plants])
  const wide = window.innerWidth >= 760
  const per = wide ? 2 : 1
  const pages: ReactNode[] = [<FrontPage key="front" pressed={pressed} />, ...(pressed.length ? pressed.map((p) => <FlowerPage key={p.id} plant={p} />) : [<EmptyPage key="empty" />])]
  const last = Math.ceil(pages.length / per) - 1
  const start = openAt ? Math.floor((pressed.findIndex((p) => p.id === openAt) + 1) / per) : 0
  const [spread, setSpread] = useState(start)
  const [turn, setTurn] = useState<'next' | 'back' | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const touch = useRef<number | null>(null)
  const close = () => { sfx.tap(); set({ panel: null, page: null }) }
  const go = (d: 1 | -1) => {
    const to = Math.min(last, Math.max(0, spread + d))
    if (to === spread) return
    sfx.page()
    setTurn(d > 0 ? 'next' : 'back')
    setSpread(to)
  }

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    return () => before?.focus?.({ preventScroll: true })
  }, [])
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') close()
    if (e.key === 'ArrowRight') go(1)
    if (e.key === 'ArrowLeft') go(-1)
    if (e.key !== 'Tab') return
    const items = [...ref.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')]
    const edge = e.shiftKey ? items[0] : items[items.length - 1]
    if (document.activeElement === edge || document.activeElement === ref.current) { e.preventDefault(); (e.shiftKey ? items[items.length - 1] : items[0])?.focus() }
  }

  const shown = pages.slice(spread * per, spread * per + per)
  return (
    <div className="absolute inset-0 z-40 grid place-items-center px-3" style={{ paddingTop: 'calc(var(--safe-t) + 10px)', paddingBottom: 'calc(var(--safe-b) + 10px)' }}>
      <div className="scrim absolute inset-0 bg-[#231a24]/45" onClick={close} aria-hidden="true" />
      <div
        ref={ref} role="dialog" aria-modal="true" aria-label="Pressed-flower album" tabIndex={-1} onKeyDown={onKey}
        className="sheet sheet-up album relative outline-none"
        onPointerDown={(e) => { touch.current = e.clientX }}
        onPointerUp={(e) => { const d = touch.current === null ? 0 : e.clientX - touch.current; touch.current = null; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1) }}
      >
        <div key={spread} className={`album-spread ${turn ? `turn-${turn}` : ''}`}>
          {Array.from({ length: per }, (_, i) => <div key={i} className="album-page">{shown[i]}</div>)}
        </div>
        <nav className="flex items-center justify-between px-1 pt-2 text-[#f6ead0]" aria-label="Album pages">
          <button type="button" className="album-nav" disabled={spread === 0} onClick={() => go(-1)}><Icon name="back" size={20} />Back</button>
          <span className="nums text-[14px] font-semibold opacity-85">{spread + 1} of {last + 1}</span>
          <button type="button" className="album-nav" disabled={spread === last} onClick={() => go(1)}>Next<Icon name="next" size={20} /></button>
        </nav>
        <button type="button" onClick={close} aria-label="Close the album" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full text-ink-soft hover:bg-ink/5"><Icon name="close" /></button>
      </div>
    </div>
  )
}

const day = (t: number) => new Date(t).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })

/** Focus time by plant. One measure, one colour; every bar carries its own label. */
function FrontPage({ pressed }: { pressed: Plant[] }) {
  const sessions = useGreenhouse((s) => s.sessions)
  const rows = useMemo(() => focusBySpecies(sessions), [sessions])
  const top = rows[0]
  return (
    <div className="flex h-full flex-col">
      <h2 className="pr-10 font-display text-[28px] font-bold leading-tight">Pressed flowers</h2>
      <p className="mt-1 text-[14.5px] text-ink-soft">{pressed.length ? `${pressed.length} ${pressed.length === 1 ? 'plant' : 'plants'} kept so far` : 'Every plant ends up here, one day.'}</p>
      <h3 className="mb-1 mt-6 font-display text-[18px] font-bold leading-snug">{top ? `You focus longest beside a ${speciesById(top.species).name}` : 'Your best company'}</h3>
      {top ? (
        <>
          <p className="mb-3 text-[13.5px] text-ink-soft">Focus time with each plant on the pedestal</p>
          <ul className="space-y-2.5">
            {rows.map((r) => (
              <li key={r.species} className="flex items-center gap-2.5" title={`${speciesById(r.species).name}: ${formatMinutes(r.minutes)} over ${r.sessions} ${r.sessions === 1 ? 'session' : 'sessions'}`}>
                <img src={plantPicture(r.species)} alt="" className="-my-1 h-[46px] w-[34px] shrink-0 object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2 text-[13.5px] leading-tight">
                    <span className="truncate font-bold">{speciesById(r.species).name}</span>
                    <span className="nums shrink-0 font-semibold text-ink-soft">{formatMinutes(r.minutes)}</span>
                  </span>
                  <span className="mt-1 block h-[9px] rounded-r-[4px] bg-moss" style={{ width: `${Math.max(3, (r.minutes / top.minutes) * 100)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="text-[15px] leading-relaxed text-ink-soft">After your first session, this page shows which plants you focus beside the longest.</p>}
    </div>
  )
}

function EmptyPage() {
  return (
    <div className="grid h-full place-content-center justify-items-center text-center">
      <img src={pressedPicture('daisy')} alt="" className="w-[150px] opacity-30" />
      <h3 className="mt-4 font-display text-[20px] font-bold">This page is waiting</h3>
      <p className="mx-auto mt-1.5 max-w-[270px] text-[15px] leading-relaxed text-ink-soft">When a plant finishes blooming on the pedestal, press it here to keep it for good.</p>
    </div>
  )
}

function FlowerPage({ plant: p }: { plant: Plant }) {
  const sp = speciesById(p.species)
  const lean = (hashString(p.id) % 7) - 3
  return (
    <article className="flex h-full flex-col">
      <div className="album-flower relative mx-auto min-h-0 flex-1" style={{ transform: `rotate(${lean * 0.45}deg)` }}>
        <img src={pressedPicture(p.species)} alt={`Pressed ${sp.name}`} className="h-full w-full object-contain" style={{ transform: `rotate(${lean * 1.6}deg)` }} />
        <i className="tape" style={{ left: '34%', bottom: '9%', transform: `rotate(${lean * 4 - 8}deg)` }} />
      </div>
      <div className="pt-3">
        <h3 className="font-display text-[23px] font-bold leading-tight">{sp.name}</h3>
        <p className="mt-0.5 text-[14px] text-ink-soft">{day(p.earnedAt)} to {day(p.pressedAt!)}</p>
        <p className="mt-2 text-[14.5px] leading-snug"><b>{TEMPERS[temperOf(p)].name}.</b> {formatMinutes(p.minutes + p.tended)} of focus together{p.waterings ? `, watered ${p.waterings} ${p.waterings === 1 ? 'time' : 'times'}` : ''}.</p>
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[14px] font-semibold">
          {p.category && <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-[13px] font-bold">{p.category}</span>}
          {p.isTest && <span className="rounded-full bg-[#dfeaec] px-2.5 py-0.5 text-[13px] font-bold text-[#2f5362]">Test plant</span>}
          {p.intent}
        </p>
      </div>
    </article>
  )
}
