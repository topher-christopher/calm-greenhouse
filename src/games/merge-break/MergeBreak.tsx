import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../../audio/engine'
import { Button } from '../../components/ui/Controls'
import { piecePicture } from '../../config/artManifest'
import { speciesById } from '../../config/species'
import type { Crate } from '../../types'
import { hashString, makeRng } from '../../utils/rng'
import { SPARKLE_MARGIN, Sparkles, type SparkleHandle } from '../shared/Sparkles'
import { COLS, ROWS, TIERS, createMerge, findPair, hasBloom, isOver, move, plantDrop, sameLoc, type Loc, type MergeState, type Piece } from './engine'

const HINT_MS = 2000

export function MergeBreak({ crate, attempt, onFinish }: { crate: Crate; attempt: number; onFinish: () => void }) {
  const seed = hashString(`${crate.id}:merge:${attempt}`)
  const rng = useMemo(() => makeRng(seed + 1), [seed])
  const [state, setState] = useState<MergeState>(() => createMerge(crate.drops, makeRng(seed)))
  const [history, setHistory] = useState<MergeState[]>([])
  const [picked, setPicked] = useState<Loc | null>(null)
  const [hint, setHint] = useState<[Loc, Loc] | null>(null)
  const [drag, setDrag] = useState<{ from: Loc; dx: number; dy: number } | null>(null)
  const press = useRef<{ from: Loc; x: number; y: number; moved: boolean } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const sparkles = useRef<SparkleHandle>(null)
  const over = isOver(state)
  const accent = speciesById(crate.species).accent

  // After two idle seconds, matching pairs shimmer.
  useEffect(() => {
    setHint(null)
    if (over) return
    const id = window.setTimeout(() => setHint(findPair(state)), HINT_MS)
    return () => window.clearTimeout(id)
  }, [state, picked, over])

  // The first bloom, or a crate with nothing left to pair, closes the break.
  useEffect(() => {
    if (!over) return
    sfx.bloom()
    const id = window.setTimeout(onFinish, hasBloom(state) ? 1700 : 700)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  const commit = (next: MergeState) => { setHistory((h) => [...h, state]); setState(next); setPicked(null) }

  const sparkle = (loc: Loc, count: number) => {
    const cell = root.current?.querySelector(`[data-loc="${loc.zone}-${loc.i}"]`)?.getBoundingClientRect()
    const box = root.current?.getBoundingClientRect()
    if (cell && box) sparkles.current?.burst(cell.left - box.left + cell.width / 2 + SPARKLE_MARGIN, cell.top - box.top + cell.height / 2 + SPARKLE_MARGIN, accent, count, count > 20 ? 1.4 : 0.8)
  }

  const tryMove = (from: Loc, to: Loc): boolean => {
    const m = move(state, from, to)
    if (!m) return false
    if (m.kind === 'merge') { sfx.merge(m.tier); sparkle(to, m.tier === 3 ? 46 : 12) } else sfx.drop()
    commit(m.state)
    return true
  }

  const dropNext = (cell?: number) => {
    if (over) return
    const empty = state.tray.flatMap((p, i) => (p ? [] : [i]))
    // New drops land near the middle, where the action is.
    const near = empty.sort((a, b) => dist(a) - dist(b)).slice(0, 6)
    const target = cell ?? near[Math.floor(rng() * near.length)]
    const next = target === undefined ? null : plantDrop(state, target)
    if (next) { sfx.drop(); commit(next) }
  }

  const tap = (loc: Loc) => {
    if (over) return
    const piece = state[loc.zone][loc.i]
    if (!picked) {
      if (piece) { sfx.tap(); setPicked(loc) } else if (loc.zone === 'tray') dropNext(loc.i)
      return
    }
    if (sameLoc(picked, loc)) return setPicked(null)
    if (!tryMove(picked, loc) && piece) { sfx.tap(); setPicked(loc) }
  }

  const locAt = (x: number, y: number): Loc | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      const id = (el as HTMLElement).dataset?.loc
      if (id) { const [zone, i] = id.split('-'); return { zone: zone as Loc['zone'], i: Number(i) } }
    }
    return null
  }

  const handlers = (loc: Loc) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (over || !state[loc.zone][loc.i] || e.button) return
      press.current = { from: loc, x: e.clientX, y: e.clientY, moved: false }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: React.PointerEvent) => {
      const p = press.current
      if (!p) return
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      if (!p.moved && Math.hypot(dx, dy) < 8) return
      p.moved = true
      setDrag({ from: p.from, dx, dy })
    },
    onPointerUp: (e: React.PointerEvent) => {
      const p = press.current
      press.current = null
      setDrag(null)
      if (!p?.moved) return
      const to = locAt(e.clientX, e.clientY)
      if (to) tryMove(p.from, to)
      // A drag also fires a click on release; ignore that one.
      suppress.current = true
      window.setTimeout(() => (suppress.current = false), 60)
    },
    onPointerCancel: () => { press.current = null; setDrag(null) },
    onClick: () => { if (!suppress.current) tap(loc) },
  })
  const suppress = useRef(false)

  const pickedTier = picked ? state[picked.zone][picked.i]?.tier : undefined
  const cell = (loc: Loc, piece: Piece | null) => {
    const isPicked = sameLoc(picked, loc)
    const dragging = drag && sameLoc(drag.from, loc)
    const match = !isPicked && piece && pickedTier !== undefined && piece.tier === pickedTier
    const hinted = hint && !picked && (sameLoc(hint[0], loc) || sameLoc(hint[1], loc))
    return (
      <button
        key={`${loc.zone}-${loc.i}`} type="button" data-loc={`${loc.zone}-${loc.i}`} {...handlers(loc)}
        aria-label={`${loc.zone === 'shelf' ? 'Cutting shelf' : `Row ${Math.floor(loc.i / COLS) + 1}, column ${(loc.i % COLS) + 1}`}: ${piece ? TIERS[piece.tier] : 'empty'}`}
        aria-pressed={isPicked}
        className={`plot ${isPicked ? 'plot-picked' : ''} ${match ? 'plot-match' : ''}`}
        style={{ zIndex: dragging ? 20 : undefined }}
      >
        {piece && (
          <span className="block h-full w-full" style={dragging ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.12)`, pointerEvents: 'none' } : undefined}>
            <img key={piece.id} src={piecePicture(piece.tier, crate.species)} alt="" draggable={false} className={`piece ${piece.tier === 3 ? 'piece-bloom' : ''} ${hinted ? 'shimmer' : ''}`} />
          </span>
        )}
      </button>
    )
  }

  const left = state.queue.length
  const pairWaiting = findPair(state)
  return (
    <div ref={root} className="relative mx-auto w-full max-w-[460px] sm:w-[460px]">
      <Chain species={crate.species} />
      <div className="tray grid gap-1.5" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, auto)` }}>
        {state.tray.map((p, i) => cell({ zone: 'tray', i }, p))}
      </div>
      <div className="mt-3 flex items-stretch gap-3">
        <button type="button" onClick={() => dropNext()} disabled={!left || over} className={`pouch ${left && !pairWaiting && !over ? 'pouch-call' : ''}`} aria-label={left ? `Plant the next drop: ${TIERS[state.queue[0]]}. ${left} left.` : 'No drops left'}>
          <span className="grid h-12 w-12 shrink-0 place-items-center">
            {left > 0 ? <img src={piecePicture(state.queue[0], crate.species)} alt="" className="h-full w-full" /> : null}
          </span>
          <span className="text-left leading-tight">
            <b className="nums block font-display text-[22px]">{left}</b>
            <span className="text-[13px] font-semibold text-ink-soft">{left === 1 ? 'drop left' : 'drops left'}</span>
          </span>
        </button>
        <div className="flex items-center gap-1.5 rounded-2xl bg-paper-deep/80 px-2 py-1.5" role="group" aria-label="Cutting shelf for spares">
          {state.shelf.map((p, i) => <div key={i} className="w-[58px]">{cell({ zone: 'shelf', i }, p)}</div>)}
        </div>
        <Button icon="undo" label="Undo" className="!px-3" disabled={!history.length || over} onClick={() => { sfx.undo(); setState(history[history.length - 1]); setHistory(history.slice(0, -1)); setPicked(null) }} />
      </div>
      <p className="mt-3 min-h-[20px] text-center text-[14px] font-semibold text-ink-soft" aria-live="polite">
        {over ? `Your ${speciesById(crate.species).name} is potted!` : picked ? 'Now tap its match, or an empty spot' : left && !pairWaiting ? 'Tap the pouch to plant the next drop' : 'Tap or drag two of a kind together'}
      </p>
      <Sparkles ref={sparkles} />
    </div>
  )
}

const dist = (i: number) => Math.hypot((i % COLS) - (COLS - 1) / 2, Math.floor(i / COLS) - (ROWS - 1) / 2)

function Chain({ species }: { species: Crate['species'] }) {
  return (
    <div className="mb-2.5 flex items-center justify-center gap-1 text-ink-faint" aria-label={`Two of a kind combine: ${TIERS.join(', then ')}`}>
      {([0, 1, 2, 3] as const).map((t) => (
        <span key={t} className="flex items-center gap-1">
          {t > 0 && <svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true"><path d="M1 5h12M10 1.5 13.5 5 10 8.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          <img src={piecePicture(t, species)} alt="" className={t === 3 ? 'h-10' : 'h-8 w-8'} />
        </span>
      ))}
    </div>
  )
}
