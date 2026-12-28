import { memo, useEffect, useMemo, useState } from 'react'
import { art, type Source } from '../../config/artManifest'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import type { Plant } from '../../types'
import { sfx } from '../../audio/engine'
import { fadeLevel } from '../../utils/bloom'
import { rgba } from '../../utils/color'
import { makeRng, range } from '../../utils/rng'
import { reducedMotion } from '../../utils/motion'
import { bulbsOf, DECOR_COUNT, FRONT_BOX, LAMP_BULB, POT_HEIGHT, TABLE_BOX, type Box } from './art'
import { GradedLayer } from './GradedLayer'
import { makeLayout, type Layout } from './layout'
import { Butterflies, Cat, Chime, Fireflies, Record, Steam, Tea } from './Life'
import { buildLightMap, lanternAt } from './lighting'
import { FloatingPlant, Hero, ShelfButtons, ShelfPlant, WateringCan } from './Plants'
import { Cottage, Sky, Water } from './Sky'
import { Sprite, type Stage } from './Sprite'
import { useAtmosphere } from './useAtmosphere'
import { WeatherCanvas } from './WeatherCanvas'

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight })
  const [size, setSize] = useState(read)
  useEffect(() => {
    let id = 0
    const on = () => { window.clearTimeout(id); id = window.setTimeout(() => setSize(read()), 160) }
    window.addEventListener('resize', on)
    window.addEventListener('orientationchange', on)
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on) }
  }, [])
  return size
}

/**
 * Which plant stands in each shelf slot. When shelves are full, newer plants stand in
 * front of older ones. A plant that is away on the pedestal leaves its place empty.
 */
export function shelved(plants: Plant[], count: number, away: (string | null)[] = []): (Plant | null)[] {
  const slots: (Plant | null)[] = Array(count).fill(null)
  for (const p of plants) if (!p.pressedAt && !away.includes(p.id)) slots[p.place % count] = p
  return slots
}

export function Greenhouse() {
  const { w, h } = useViewport()
  const deskStand = useUi((s) => s.deskStand)
  const portrait = w < h
  const dock = portrait ? (deskStand ? 70 : 236) : 120
  const layout = useMemo(() => makeLayout(w, h, dock), [w, h, dock])
  const scale = Math.max(w / layout.W, h / layout.H)
  const { light, condition, wind } = useAtmosphere()
  const map = useMemo(() => buildLightMap(layout, light), [layout, light])
  const calm = useMemo(reducedMotion, [])

  // Crisp on retina screens, but never more pixels than an iPad can comfortably hold.
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_800_000 / (layout.W * layout.H * scale * scale)))
  const density = scale * dpr
  const px = [Math.round(layout.W * density), Math.round(layout.H * density)] as const
  const scene = `${px.join('x')}-${Math.round(layout.floor)}`
  const full: Box = { x: 0, y: 0, w: layout.W, h: layout.H }

  const plants = useGreenhouse((s) => s.plants)
  const floating = useUi((s) => s.floating)
  const company = useGreenhouse((s) => s.company)
  const slots = useMemo(() => shelved(plants, layout.slots.length, [floating, company]), [plants, floating, company, layout])
  const decor = useMemo(() => layout.slots.flatMap((s, i) => {
    // Garden clutter keeps the shelves homely until plants move in.
    const taken = plants.some((p) => !p.pressedAt && p.place % layout.slots.length === i)
    return taken || i < 2 || i % 5 === 4 ? [] : [{ ...s, kind: (i * 3 + 1) % DECOR_COUNT }]
  }), [layout, plants])
  const stage: Stage = useMemo(() => ({ scale, density, map }), [scale, density, map])
  const night = !light.sunUp && light.lamps > 0.9
  const fair = condition === 'clear' || condition === 'cloudy'

  const room = useMemo<Source[]>(() => [
    art.room(layout, ...px),
    art.lights(layout, ...px),
    art.shelves(layout, ...px),
    art.bench(layout),
    ...decor.map((d) => art.decor(d.kind, d.x, d.y, d.scale * 2.7)),
    // Pots stay put, so they are painted in. Their leaves and faces move on layers of their own.
    ...layout.slots.flatMap((s, i): Source[] => {
      const p = slots[i]
      if (!p) return []
      const y = s.y - POT_HEIGHT * s.scale
      return [art.shelfPlant(p.species, s.x, y, s.scale) ?? art.pot(p.species, s.x, y, s.scale, p.minutes >= 45, fadeLevel(p, Date.now()))]
    }),
    art.pedestal(layout),
    ...(layout.lamp ? [art.lamp(layout.lamp)] : []),
    art.chair(layout),
    art.table(layout),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [layout, slots, decor, px[0], px[1]])
  const garden = useMemo(() => [art.outside(layout, condition === 'snow', Math.round(px[0] / 2), Math.round(px[1] / 2))], [layout, condition === 'snow', px[0], px[1]])
  const [ready, setReady] = useState(false)

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#2f4a40]">
      <div
        className="absolute bottom-0 left-1/2 transition-opacity duration-[1200ms]"
        style={{ width: layout.W * scale, height: layout.H * scale, transform: 'translateX(-50%)', opacity: ready ? 1 : 0, ['--gust' as string]: Math.min(2.6, 0.7 + wind / 18).toFixed(2) }}
      >
        <Sky layout={layout} light={light} condition={condition} wind={wind} scale={scale} />
        <GradedLayer sources={garden} box={full} density={density / 2} tint={light.land} fadeMs={2400} scene={scene} className="inset-0" />
        {condition !== 'snow' && <Water layout={layout} light={light} scale={scale} />}
        <Cottage layout={layout} light={light} scale={scale} />
        <WeatherCanvas layout={layout} condition={condition} wind={wind} night={light.sunUp ? 0 : 1} calm={calm} width={layout.W * scale} height={layout.H * scale} />
        <GradedLayer sources={room} box={full} density={density} map={map} fadeMs={2000} scene={scene} className="inset-0" onReady={() => setReady(true)} />
        <Glows layout={layout} lamps={light.lamps} scale={scale} />
        {layout.baskets.map((_, i) => <Sprite key={i} source={art.basket(layout, i)} stage={stage} className="swing" style={{ animationDelay: `${i * -3.4}s` }} />)}
        <Chime layout={layout} stage={stage} />
        {layout.slots.map((s, i) => { const p = slots[i]; return p && !art.shelfPlant(p.species, 0, 0, 1) && <ShelfPlant key={p.id} plant={p} slot={s} stage={stage} night={night} /> })}
        {decor.map((d) => d.kind === 0 && <Steam key={d.x} x={d.x - 2} y={d.y - 58 * d.scale * 2.7} k={0.6} scale={scale} />)}
        <Cat layout={layout} stage={stage} calm={calm} />
        <Record layout={layout} scale={scale} />
        <Sprite source={art.book(layout)} stage={stage} />
        <Tea layout={layout} scale={scale} />
        <AlbumButton layout={layout} scale={scale} />
        <Beams light={light} scale={scale} />
        <Butterflies layout={layout} scale={scale} out={light.sunUp && fair && !calm} />
        <Hero layout={layout} stage={stage} />
        <WateringCan layout={layout} stage={stage} />
        <Fireflies layout={layout} scale={scale} out={light.lamps > 0.6 && fair && !calm} />
        <Motes layout={layout} dust={light.dust} scale={scale} />
        {!layout.portrait && [0, 1].map((side) => {
          const box: Box = { ...FRONT_BOX, x: 0, y: layout.H - 236, w: FRONT_BOX.w * 0.62, h: FRONT_BOX.h * 0.62 }
          return (
            <div key={side} className="pointer-events-none absolute inset-0" style={side ? { transform: 'scaleX(-1)' } : undefined}>
              <Sprite source={art.foreground({ ...box, x: -46 })} stage={{ ...stage, density: density / 2 }} className="sway-slow" style={{ animationDelay: `${side * -4}s` }} />
            </div>
          )
        })}
        <ShelfButtons layout={layout} slots={slots} scale={scale} />
        {floating && <FloatingPlant layout={layout} scale={scale} id={floating} />}
      </div>
    </div>
  )
}

/** Soft halos on every bulb, in three groups that twinkle out of step. */
const Glows = memo(function Glows({ layout: l, lamps, scale }: { layout: Layout; lamps: number; scale: number }) {
  const bulbs = useMemo(() => bulbsOf(l), [l])
  const f = lanternAt(l)
  return (
    <div className="pointer-events-none absolute inset-0 transition-opacity duration-[3000ms]" style={{ opacity: lamps }} aria-hidden="true">
      {[0, 1, 2].map((g) => (
        <div key={g} className="twinkle absolute inset-0" style={{ animationDelay: `${g * -1.7}s` }}>
          {bulbs.filter((_, i) => i % 3 === g).map((b, i) => (
            <i key={i} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: b.x * scale, top: b.y * scale, width: 104 * b.size * scale, height: 104 * b.size * scale, background: 'radial-gradient(circle, rgba(255,247,214,1) 0 6%, rgba(255,214,132,.72) 11%, rgba(255,182,86,.26) 32%, rgba(255,164,70,0) 68%)' }} />
          ))}
        </div>
      ))}
      {l.lamp && <i className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: l.lamp.x * scale, top: (l.lamp.y + LAMP_BULB[1] * l.lamp.scale) * scale, width: 330 * scale, height: 330 * scale, background: 'radial-gradient(circle, rgba(255,240,196,.8) 0 5%, rgba(255,206,122,.42) 20%, rgba(255,176,88,.14) 44%, rgba(255,164,70,0) 70%)' }} />}
      <i className="flicker absolute -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: f.x * scale, top: f.y * scale, width: 210 * scale, height: 210 * scale, background: 'radial-gradient(circle, rgba(255,238,190,.95) 0 4%, rgba(255,186,92,.5) 14%, rgba(255,160,70,0) 66%)' }} />
    </div>
  )
})

/** Shafts of light leaning in from wherever the sun is. */
const Beams = memo(function Beams({ light, scale }: { light: ReturnType<typeof useAtmosphere>['light']; scale: number }) {
  const lean = (light.sunUp ? 0.5 - light.arc : 0) * 58
  const c = light.beam.color
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-[2500ms]" style={{ opacity: light.sunUp ? light.beam.a : 0 }} aria-hidden="true">
      {[0.2, 0.36, 0.53, 0.74].map((x, i) => (
        <i key={i} className="beam absolute" style={{ left: `${x * 100}%`, top: '-12%', width: (90 + (i % 3) * 62) * scale, height: '116%', transform: `translateX(-50%) rotate(${-lean}deg)`, transformOrigin: '50% 40%', background: `linear-gradient(180deg, ${rgba(c, 0.62)}, ${rgba(c, 0.26)} 52%, ${rgba(c, 0)} 92%)`, filter: `blur(${16 * scale}px)`, animationDelay: `${i * -4.1}s` }} />
      ))}
    </div>
  )
})

const Motes = memo(function Motes({ layout: l, dust, scale }: { layout: Layout; dust: number; scale: number }) {
  const motes = useMemo(() => {
    const rng = makeRng(17)
    return Array.from({ length: 26 }, () => ({ x: range(rng, 0.14, 0.86), y: range(rng, 0.2, 0.86), r: range(rng, 2.2, 5.6), s: range(rng, 15, 32), d: rng() * 32 }))
  }, [])
  return (
    <div className="pointer-events-none absolute inset-0 transition-opacity duration-[2500ms]" style={{ opacity: dust }} aria-hidden="true">
      {motes.map((m, i) => <i key={i} className="mote absolute rounded-full" style={{ left: m.x * l.W * scale, top: m.y * l.H * scale, width: m.r * scale, height: m.r * scale, animationDuration: `${m.s}s`, animationDelay: `${-m.d}s` }} />)}
    </div>
  )
})

/** The table is the way into the album. */
function AlbumButton({ layout: { table: t }, scale }: { layout: Layout; scale: number }) {
  const set = useUi((s) => s.set)
  return (
    <button
      type="button" aria-label="Open the pressed-flower album" className="absolute rounded-3xl" onClick={() => { sfx.page(); set({ panel: 'album', page: null }) }}
      style={{ left: (t.x + TABLE_BOX.x * t.scale) * scale, top: (t.y - 205 * t.scale) * scale, width: TABLE_BOX.w * t.scale * scale, height: 150 * t.scale * scale }}
    />
  )
}
