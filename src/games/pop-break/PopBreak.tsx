import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { tilePicture } from '../../config/artManifest'
import { useGreenhouse } from '../../store/useGreenhouse'
import type { Crate } from '../../types'
import { hashString, makeRng } from '../../utils/rng'
import { SPARKLE_MARGIN, Sparkles, type SparkleHandle } from '../shared/Sparkles'
import { COLS, LONE_BONUS, MEGA, ROWS, createPop, groupAt, isOver, multiplier, pop, tilesLeft, type Kind, type PopState } from './engine'

const LOOK: Record<Kind, { bg: string; edge: string; burst: string }> = {
  seed: { bg: '#f3dfc1', edge: '#d9b98c', burst: '#c08a56' },
  petal: { bg: '#fbdcdc', edge: '#e9aeb4', burst: '#f191a5' },
  dew: { bg: '#d8edf5', edge: '#a3cfe0', burst: '#7fc0de' },
  leaf: { bg: '#dcebc6', edge: '#afcd8e', burst: '#85b565' },
  sun: { bg: '#fdeebb', edge: '#ecca70', burst: '#f7bd3d' },
}

interface Float { id: number; x: number; y: number; text: string; big: boolean }

export function PopBreak({ crate, attempt, onFinish }: { crate: Crate; attempt: number; onFinish: () => void }) {
  const [state, setState] = useState<PopState>(() => createPop(crate.drops, makeRng(hashString(`${crate.id}:pop:${attempt}`))))
  const [hover, setHover] = useState<Set<number>>(new Set())
  const [floats, setFloats] = useState<Float[]>([])
  const [sweeping, setSweeping] = useState(false)
  const [bonus, setBonus] = useState(0)
  const [shake, setShake] = useState(0)
  const [nope, setNope] = useState<number | null>(null)
  const board = useRef<HTMLDivElement>(null)
  const sparkles = useRef<SparkleHandle>(null)
  const report = useGreenhouse((s) => s.reportHarvest)
  const best = useGreenhouse((s) => s.bestHarvest)
  const startBest = useMemo(() => best, [crate.id, attempt]) // eslint-disable-line react-hooks/exhaustive-deps
  const over = isOver(state)

  const center = (c: number, r: number) => {
    const { width, height } = board.current!.getBoundingClientRect()
    return [((c + 0.5) / COLS) * width, (1 - (r + 0.5) / ROWS) * height] as const
  }

  // Nothing left to pair: sweep any lone tiles into bonus sparkles, then finish.
  useEffect(() => {
    if (!over) return
    const lone = tilesLeft(state)
    const total = state.score + lone * LONE_BONUS
    const timers = [
      window.setTimeout(() => {
        setSweeping(true)
        setBonus(lone * LONE_BONUS)
        state.cols.forEach((col, c) => col.forEach((t, r) => { const [x, y] = center(c, r); sparkles.current?.burst(x + SPARKLE_MARGIN, y + SPARKLE_MARGIN, LOOK[t.kind].burst, 9, 0.8) }))
        sfx.bloom()
        report(total)
      }, 520),
      window.setTimeout(onFinish, 2300),
    ]
    return () => timers.forEach((t) => window.clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  const tapTile = (c: number, r: number, id: number) => {
    if (over) return
    const group = groupAt(state, c, r)
    const res = pop(state, c, r)
    if (!res) { sfx.tap(); setNope(id); window.setTimeout(() => setNope(null), 320); return }
    const kind = state.cols[c][r].kind
    const mega = res.count >= MEGA
    for (const [gc, gr] of group) { const [x, y] = center(gc, gr); sparkles.current?.burst(x + SPARKLE_MARGIN, y + SPARKLE_MARGIN, LOOK[kind].burst, mega ? 13 : 8, mega ? 1.5 : 1) }
    const mx = group.reduce((t, [gc]) => t + center(gc, 0)[0], 0) / group.length
    const my = group.reduce((t, [, gr]) => t + center(0, gr)[1], 0) / group.length
    const f = { id: state.nextId * 100 + state.pops, x: mx, y: my, text: `+${res.gained}`, big: mega }
    setFloats((all) => [...all, f])
    window.setTimeout(() => setFloats((all) => all.filter((o) => o.id !== f.id)), 1100)
    if (mega) setShake((n) => n + 1)
    sfx.pop(res.count, state.pops)
    setHover(new Set())
    setState(res.state)
  }

  const preview = (c: number, r: number) => {
    const g = groupAt(state, c, r)
    setHover(g.length > 1 ? new Set(g.map(([gc, gr]) => state.cols[gc][gr].id)) : new Set())
  }

  const score = state.score + bonus
  return (
    <div className="relative mx-auto w-full max-w-[460px] sm:w-[460px]">
      <div className="mb-2.5 flex items-end justify-between px-1">
        <div className="leading-tight">
          <b className="nums block font-display text-[27px] leading-none">{score}</b>
          <span className="text-[13px] font-semibold text-ink-soft">sparkles{startBest > 0 ? `, best ${Math.max(startBest, score)}` : ''}</span>
        </div>
        <div key={state.pops} className="chain-pill" aria-label={`Next pop is worth ${multiplier(state.pops)} times`}>×{multiplier(state.pops)}<span className="ml-1 text-[12.5px] font-bold opacity-80">next pop</span></div>
        <div className="text-right leading-tight">
          <b className="nums block font-display text-[27px] leading-none">{state.reserve.length}</b>
          <span className="text-[13px] font-semibold text-ink-soft">left in crate</span>
        </div>
      </div>
      <div key={shake} className={`tray relative ${shake ? 'mega' : ''}`}>
        <div ref={board} className="relative w-full" style={{ aspectRatio: `${COLS} / ${ROWS}` }} onPointerLeave={() => setHover(new Set())}>
          {state.cols.flatMap((col, c) => col.map((t, r) => (
            <button
              key={t.id} type="button" aria-label={`${t.kind}, group of ${groupAt(state, c, r).length}`}
              className="tile" onClick={() => tapTile(c, r, t.id)} onPointerEnter={(e) => e.pointerType === 'mouse' && preview(c, r)}
              style={{ width: `${100 / COLS}%`, height: `${100 / ROWS}%`, transform: `translate(${c * 100}%, ${(ROWS - 1 - r) * 100}%)`, zIndex: ROWS - r }}
            >
              <span className={`tile-face ${hover.has(t.id) ? 'tile-up' : ''} ${nope === t.id ? 'tile-nope' : ''} ${sweeping ? 'tile-sweep' : ''}`} style={{ background: LOOK[t.kind].bg, borderColor: LOOK[t.kind].edge, boxShadow: `0 3px 0 ${LOOK[t.kind].edge}` }}>
                <img src={tilePicture(t.kind)} alt="" draggable={false} className="h-[86%] w-[86%]" />
              </span>
            </button>
          )))}
          {floats.map((f) => <span key={f.id} className={`score-float ${f.big ? 'score-big' : ''}`} style={{ left: f.x, top: f.y }}>{f.big && <small>Mega-pop</small>}{f.text}</span>)}
        </div>
        <Sparkles ref={sparkles} />
      </div>
      <p className="mt-3 min-h-[20px] text-center text-[14px] font-semibold text-ink-soft" aria-live="polite">
        {over ? (tilesLeft(state) ? 'Sweeping the last few into sparkles' : 'Every last one. Beautiful.') : state.pops === 0 ? 'Tap groups of two or more. Each pop raises the multiplier.' : 'Save a big cluster for last'}
      </p>
    </div>
  )
}
