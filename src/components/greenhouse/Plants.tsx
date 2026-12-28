/** The living plants: the one on the pedestal, the ones on the shelves, and those travelling between. */
import { memo, useEffect, useRef } from 'react'
import { sfx } from '../../audio/engine'
import { art, portrait } from '../../config/artManifest'
import { speciesById } from '../../config/species'
import { temperOf } from '../../config/tempers'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import type { Plant, Temper } from '../../types'
import { fadeLevel, isFinished, isThirsty } from '../../utils/bloom'
import { reducedMotion } from '../../utils/motion'
import { hashString } from '../../utils/rng'
import { growth, isPaused } from '../focus/timerEngine'
import { Icon } from '../ui/Icon'
import { CAN_REST, PLANT_BOX, POT_HEIGHT, SPOUT, type Eyes } from './art'
import type { Layout, Slot } from './layout'
import { Sprite, type Stage } from './Sprite'
import { useNow } from './useAtmosphere'

const gilded = (p: Plant) => p.minutes >= 45

/** Rests in one expression and flicks to another now and then: a blink, or a sleeper's peek. */
function PotFace({ temper, asleep, joy = false, x, y, k, big, seed, stage }: { temper: Temper; asleep: boolean; joy?: boolean; x: number; y: number; k: number; big: number; seed: string; stage: Stage }) {
  const dozing = asleep || temper === 'sleepy'
  const rest: Eyes = joy ? 'joy' : dozing ? 'closed' : 'open'
  const h = hashString(seed)
  const timing = { animationDuration: `${dozing ? 17 + (h % 14) : 5 + (h % 50) / 10}s`, animationDelay: `${-(h % 97) / 4}s` }
  const kind = dozing ? 'peek' : 'blink'
  return (
    <>
      <Sprite source={art.face(temper, rest, x, y, k, big)} stage={stage} fadeMs={0} className={joy ? '' : `${kind}-rest`} style={joy ? undefined : timing} />
      {!joy && <Sprite source={art.face(temper, dozing ? 'peek' : 'closed', x, y, k, big)} stage={stage} fadeMs={0} className={`${kind}-other`} style={timing} />}
    </>
  )
}

/** A shelf plant's moving parts. Its pot is painted into the room. */
export const ShelfPlant = memo(function ShelfPlant({ plant, slot, stage, night }: { plant: Plant; slot: Slot; stage: Stage; night: boolean }) {
  const { x, scale: k } = slot
  const y = slot.y - POT_HEIGHT * k
  const leaves = art.leaves(plant.species, x, y, k, fadeLevel(plant, Date.now()))
  const h = hashString(plant.id)
  return (
    <>
      <PotFace temper={temperOf(plant)} asleep={night} x={x} y={y} k={k} big={1.36} seed={plant.id} stage={stage} />
      <Sprite source={leaves} stage={stage} className="sway" style={{ transformOrigin: `50% ${((y - leaves.box.y) / leaves.box.h) * 100}%`, animationDuration: `${6.4 + (h % 40) / 10}s`, animationDelay: `${-(h % 70) / 10}s` }} />
    </>
  )
})

export function Hero({ layout: l, stage }: { layout: Layout; stage: Stage }) {
  const { scale } = stage
  const session = useGreenhouse((s) => s.session)
  const next = useGreenhouse((s) => s.nextSpecies)
  const nextTemper = useGreenhouse((s) => s.nextTemper)
  const pending = useGreenhouse((s) => s.pending)
  const company = useGreenhouse((s) => s.plants.find((p) => p.id === s.company))
  const beside = useGreenhouse((s) => s.plants.find((p) => p.id === (s.session ?? s.pending?.crate)?.plantId))
  const { returning, deskStand, stage: act, watering, set } = useUi()
  const now = useNow(session ? 2000 : 60_000)
  const crate = pending?.crate
  const plant = session || crate ? beside : company
  // Between a break and the next session a pedestal without company holds nothing but resting soil.
  const g = plant ? 1 : session ? growth(session, now) : act === 'rest' ? 0 : 1
  const species = plant?.species ?? session?.species ?? crate?.species ?? next
  const temper = plant ? temperOf(plant) : session ? session.temper ?? 'sunny' : crate ? temperOf(crate) : nextTemper
  const { whole, pot, foliage } = art.hero(l, species, g, plant ? { gilded: gilded(plant), fade: fadeLevel(plant, now) } : undefined)
  const shaded = !!session && (isPaused(session) || returning)
  const lit = !!session && !shaded
  const soilY = l.pedestalTop - 110 * l.heroScale
  const name = speciesById(species).name
  const idle = !session && !pending && act === 'none'
  const ready = !!company && isFinished(company, now)
  const thirsty = !!company && isThirsty(company, now) && !watering

  return (
    <div className="absolute inset-0" style={{ pointerEvents: 'none' }}>
      <div className="absolute transition-opacity duration-[2600ms]" style={{ left: (l.cx - 250) * scale, top: -40 * scale, width: 500 * scale, height: (l.pedestalTop + 80) * scale, opacity: lit ? 1 : 0 }} aria-hidden="true">
        <div className="hero-beam h-full w-full" style={{ filter: `blur(${22 * scale}px)` }} />
      </div>
      <div className="absolute inset-0 transition-[filter] duration-[2600ms]" style={{ filter: shaded ? 'brightness(.66) saturate(.66)' : 'none', visibility: act === 'floating' ? 'hidden' : 'visible' }}>
        {whole ? <Sprite source={whole} stage={stage} /> : (
          <>
            <Sprite source={pot} stage={stage} fadeMs={700} />
            <PotFace temper={temper} asleep={g < 0.97 || shaded} joy={watering === 'pleased'} x={l.cx} y={soilY} k={l.heroScale} big={1.12} seed="hero" stage={stage} />
            <div className={`absolute inset-0 ${watering === 'pleased' ? 'perk' : ''}`} style={{ transformOrigin: `${l.cx * scale}px ${soilY * scale}px` }}>
              <Sprite source={foliage} stage={stage} fadeMs={900} className="sway" style={{ transformOrigin: `50% ${((soilY - foliage.box.y) / foliage.box.h) * 100}%` }} />
            </div>
          </>
        )}
      </div>
      {idle && !deskStand && (
        <>
          <button
            type="button" className="pointer-events-auto absolute rounded-3xl"
            style={{ left: (l.cx - 105) * scale, top: (l.pedestalTop - 330) * scale, width: 210 * scale, height: 340 * scale }}
            onClick={() => { sfx.tap(); set({ panel: 'pedestal' }) }}
            aria-label={`On the pedestal: ${name}${company ? '' : ', growing next'}. Choose a plant.`}
          />
          <div className="absolute flex -translate-x-1/2 justify-center" style={{ left: l.cx * scale, top: (l.pedestalTop + 40) * scale, width: 300 * scale }} aria-hidden="true">
            <span className="seed-tag">{company ? name : `Next: ${name}`}</span>
          </div>
        </>
      )}
      {idle && (thirsty || ready) && (
        <button
          type="button" data-reach="" className="bubble pointer-events-auto absolute" style={{ left: (l.cx + 172) * scale, top: (l.pedestalTop - 404) * scale }}
          onClick={() => (ready ? (sfx.page(), set({ keepsake: company!.id })) : waterPlant())}
          aria-label={ready ? `Your ${name} has finished blooming. Press it into the album.` : `Water your ${name}`}
        >
          <Icon name={ready ? 'book' : 'drop'} size={24} className={ready ? 'text-clay' : 'text-[#4f8fae]'} />
        </button>
      )}
      {watering === 'pleased' && (
        <div className="absolute" style={{ left: l.cx * scale, top: (l.pedestalTop - 230) * scale }} aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => <i key={i} className="glint absolute" style={{ left: Math.cos(i * 2.4) * (50 + (i % 4) * 32) * scale, top: Math.sin(i * 2.4) * (40 + (i % 5) * 26) * scale, animationDelay: `${(i % 6) * 0.16}s` }} />)}
        </div>
      )}
    </div>
  )
}

const POUR_MS = 4600
/** Waters the plant on the pedestal, with or without the watering can's journey. */
export function waterPlant() {
  const ui = useUi.getState()
  if (ui.watering || !useGreenhouse.getState().water()) return
  sfx.tap()
  const pleased = () => {
    ui.set({ watering: 'pleased' })
    window.setTimeout(() => ui.set({ watering: null }), 6000)
  }
  if (reducedMotion()) return pleased()
  ui.set({ watering: 'pouring' })
  window.setTimeout(() => sfx.water(), POUR_MS * 0.4)
  window.setTimeout(pleased, POUR_MS * 0.74)
}

/** Waits on the bench. When the plant is watered it drifts over, tips, and goes home. */
export function WateringCan({ layout: l, stage }: { layout: Layout; stage: Stage }) {
  const host = useRef<HTMLDivElement>(null)
  const pouring = useUi((s) => s.watering === 'pouring')
  const { scale } = stage
  const source = art.can(l)
  const k = l.bench.scale
  const foot = { x: l.bench.x + CAN_REST[0] * k, y: l.bench.y + CAN_REST[1] * k }
  const tilt = 34
  const spout = { x: l.cx - 34, y: l.pedestalTop - 372 }

  useEffect(() => {
    if (!pouring || !host.current) return
    const r = (tilt * Math.PI) / 180
    const dx = (spout.x - foot.x - k * (SPOUT[0] * Math.cos(r) - SPOUT[1] * Math.sin(r))) * scale
    const dy = (spout.y - foot.y - k * (SPOUT[0] * Math.sin(r) + SPOUT[1] * Math.cos(r))) * scale
    const at = (x: number, y: number, turn: number, offset: number, easing = 'ease-in-out') => ({ transform: `translate(${x}px, ${y}px) rotate(${turn}deg)`, offset, easing })
    const anim = host.current.animate([
      at(0, 0, 0, 0), at(0, -36 * scale, -6, 0.08, 'cubic-bezier(.45,0,.3,1)'), at(dx, dy - 14 * scale, -4, 0.34), at(dx, dy, tilt, 0.42), at(dx + 26 * scale, dy, tilt + 3, 0.56), at(dx, dy, tilt, 0.68),
      at(dx - 10 * scale, dy - 14 * scale, -3, 0.75, 'cubic-bezier(.45,0,.3,1)'), at(0, -24 * scale, 0, 0.95, 'ease-in'), at(0, 0, 0, 1),
    ], { duration: POUR_MS })
    // The journey is part of the scene, so let it finish even when the plant is already pleased.
    host.current.dataset.busy = '1'
    const el = host.current
    anim.finished.then(() => { delete el.dataset.busy }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pouring])

  return (
    <>
      <div ref={host} className="pointer-events-none absolute inset-0" style={{ transformOrigin: `${foot.x * scale}px ${foot.y * scale}px` }}>
        <Sprite source={source} stage={stage} />
      </div>
      {pouring && (
        <div className="pointer-events-none absolute" style={{ left: spout.x * scale, top: spout.y * scale }} aria-hidden="true">
          {Array.from({ length: 22 }, (_, i) => <i key={i} className="droplet absolute" style={{ left: ((i * 7) % 46) * scale, width: 7 * scale, height: 12 * scale, ['--fall' as string]: `${(150 + ((i * 37) % 70)) * scale}px`, animationDelay: `${POUR_MS * 0.42 + i * 52}ms` }} />)}
        </div>
      )}
    </>
  )
}

export function ShelfButtons({ layout: l, slots, scale }: { layout: Layout; slots: (Plant | null)[]; scale: number }) {
  const set = useUi((s) => s.set)
  return (
    <>
      {slots.map((p, i) => {
        if (!p) return null
        const s = l.slots[i]
        return (
          <button
            key={p.id} type="button" className="absolute rounded-2xl" aria-label={`${speciesById(p.species).name}, grown ${new Date(p.earnedAt).toLocaleDateString()}. Open keepsake.`}
            style={{ left: (s.x - 48) * scale, top: (s.y - 138) * scale, width: 96 * scale, height: 142 * scale }}
            onClick={() => { sfx.tap(); set({ keepsake: p.id }) }}
          />
        )
      })}
    </>
  )
}

/** A new plant drifts to its place on the shelf; a finished one drifts into the album. */
export function FloatingPlant({ layout: l, scale, id }: { layout: Layout; scale: number; id: string }) {
  const ref = useRef<HTMLImageElement>(null)
  const plant = useGreenhouse((s) => s.plants.find((p) => p.id === id))
  const set = useUi((s) => s.set)
  const fromShelf = useUi((s) => s.floatFrom === 'shelf')

  useEffect(() => {
    const el = ref.current
    const pressed = !!plant?.pressedAt
    const done = () => set(pressed ? { floating: null, stage: 'none', panel: 'album', page: id } : { floating: null, stage: 'rest' })
    if (!el || !plant) { done(); return }
    const slot = l.slots[plant.place % l.slots.length]
    // Transform that puts the pot's base at (x, y) at scale k.
    const pose = (x: number, y: number, k: number, turn = 0) =>
      `translate(${(x + PLANT_BOX.x * k) * scale}px, ${(y - POT_HEIGHT * k + PLANT_BOX.y * k) * scale}px) scale(${k}) rotate(${turn}deg)`
    el.style.width = `${PLANT_BOX.w * scale}px`
    el.style.height = `${PLANT_BOX.h * scale}px`
    const from = fromShelf ? slot : { x: l.cx, y: l.pedestalTop, scale: l.heroScale }
    const to = pressed ? { x: l.table.x + 23 * l.table.scale, y: l.table.y - 140 * l.table.scale, scale: 0.09 } : slot
    const lift = Math.min(to.y, from.y) - 90
    const quick = reducedMotion()
    const k = from.scale
    const anim = el.animate(
      quick
        ? [{ transform: pose(to.x, to.y, to.scale), opacity: 0 }, { transform: pose(to.x, to.y, to.scale), opacity: 1 }]
        : [
            // The very pot you were looking at lifts off, hovers a moment, then travels.
            { transform: pose(from.x, from.y, k), opacity: 1, offset: 0, easing: 'ease-in-out' },
            { transform: pose(from.x, from.y - 34, k), opacity: 1, offset: 0.26, easing: 'ease-in-out' },
            { transform: pose(from.x, from.y - 26, k), opacity: 1, offset: 0.4, easing: 'cubic-bezier(.5,0,.3,1)' },
            { transform: pose((from.x + to.x) / 2, lift, Math.min(k, 0.66), to.x < from.x ? -5 : 5), opacity: 1, offset: 0.7, easing: 'cubic-bezier(.4,0,.3,1)' },
            { transform: pose(to.x, to.y - 16, to.scale), opacity: 1, offset: 0.92, easing: 'ease-in' },
            { transform: pose(to.x, to.y, to.scale), opacity: pressed ? 0 : 1, offset: 1 },
          ],
      { duration: quick ? 500 : 4200, fill: 'forwards' },
    )
    let live = true
    anim.finished.then(() => {
      if (!live) return
      if (pressed) sfx.page()
      else sfx.land()
      // Let the shelf repaint with the plant on it before the travelling copy goes.
      done()
    }).catch(() => {})
    return () => { live = false; anim.cancel() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, l, scale])

  if (!plant) return null
  return <img ref={ref} src={portrait(plant)} alt="" className="pointer-events-none absolute left-0 top-0 z-20 max-w-none origin-top-left" />
}
