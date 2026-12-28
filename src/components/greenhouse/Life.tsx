/**
 * The small things that move: cat, tea, wind chime, record, butterflies and
 * fireflies. Only transforms and opacity are animated, never pixels.
 */
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { sfx } from '../../audio/engine'
import { art } from '../../config/artManifest'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import { makeRng, range } from '../../utils/rng'
import { PLAYER, RECORD, TEA, type CatPart } from './art'
import type { Layout } from './layout'
import { Sprite, type Stage } from './Sprite'

interface Props { layout: Layout; stage: Stage }

const box = (x: number, y: number, w: number, h: number, scale: number): CSSProperties => ({ left: x * scale, top: y * scale, width: w * scale, height: h * scale })

/** Asleep on the chair. Every minute or so it peeks at you, and it purrs if you say hello. */
export const Cat = memo(function Cat({ layout: l, stage, calm }: Props & { calm: boolean }) {
  const [mood, setMood] = useState<'asleep' | 'awake' | 'happy'>('asleep')
  useEffect(() => {
    if (calm && mood === 'asleep') return
    const wait = mood === 'asleep' ? 32_000 + Math.random() * 45_000 : mood === 'awake' ? 3600 : 4200
    const id = window.setTimeout(() => setMood(mood === 'asleep' ? 'awake' : 'asleep'), wait)
    return () => window.clearTimeout(id)
  }, [mood, calm])
  const own = art.cat(l)
  const { scale } = stage
  const body = art.catPart(l, 'body').box
  const fill: CSSProperties = { left: 0, top: 0, width: '100%', height: '100%' }
  const part = (id: CatPart, className = '', style?: CSSProperties) => <Sprite key={id} source={art.catPart(l, id)} stage={stage} className={className} style={{ ...fill, ...style }} fadeMs={0} />
  const eyes = (id: 'asleep' | 'awake' | 'happy') => part(id, 'transition-opacity duration-150', { opacity: mood === id ? 1 : 0 })
  return (
    <>
      {own ? <Sprite source={own} stage={stage} className="breathe" /> : (
        <>
          <Sprite source={art.catPart(l, 'tail')} stage={stage} className={mood === 'happy' ? 'cat-tail cat-tail-happy' : 'cat-tail'} />
          <div className="pointer-events-none absolute" style={box(body.x, body.y, body.w, body.h, scale)}>
            {part('body', 'breathe')}
            <div className={`cat-head absolute inset-0 ${mood === 'asleep' ? '' : 'cat-head-up'}`}>
              <div className="cat-nod absolute inset-0">
                {part('earL', 'cat-ear-l')}
                {part('earR', 'cat-ear-r')}
                {part('head')}
                {eyes('asleep')}{eyes('awake')}{eyes('happy')}
              </div>
            </div>
          </div>
        </>
      )}
      <div className="pointer-events-none absolute" style={{ left: (l.chair.x - 66 * l.chair.scale) * scale, top: (l.chair.y - 212 * l.chair.scale) * scale, fontSize: 24 * l.chair.scale * scale }} aria-hidden="true">
        {mood === 'asleep' && [0, 1, 2].map((i) => <span key={i} className="cat-z" style={{ animationDelay: `${i * 1.5 - 4}s` }}>z</span>)}
        {mood === 'happy' && [0, 1, 2].map((i) => <span key={i} className="cat-heart" style={{ left: `${i * 0.9 - 0.4}em`, animationDelay: `${i * 0.45}s` }}>♥</span>)}
      </div>
      <button
        type="button" className="absolute rounded-3xl" aria-label="Say hello to the cat" style={box(body.x + body.w * 0.08, body.y + 10, body.w * 0.84, body.h * 0.92, scale)}
        onClick={() => { sfx.purr(); setMood('happy') }}
      />
    </>
  )
})

/** Three soft ribbons that rise, widen and thin out, one after another. */
export function Steam({ x, y, k, scale }: { x: number; y: number; k: number; scale: number }) {
  return (
    <div className="pointer-events-none absolute" style={box(x - 22 * k, y - 78 * k, 44 * k, 80 * k, scale)} aria-hidden="true">
      {['M22,78C10,62 34,50 22,34C14,22 24,12 22,2', 'M15,78C27,64 5,52 14,36C22,24 10,14 14,4', 'M29,78C20,64 38,54 30,40C24,28 34,18 30,8'].map((d, i) => (
        <svg key={d} viewBox="0 0 44 80" className="steam absolute inset-0 h-full w-full overflow-visible" style={{ animationDelay: `${i * -2.1}s` }}>
          <path d={d} fill="none" stroke="#fff8ec" strokeWidth="9" strokeLinecap="round" opacity=".16" />
          <path d={d} fill="none" stroke="#fffaf0" strokeWidth="5" strokeLinecap="round" opacity=".28" />
          <path d={d} fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity=".5" />
        </svg>
      ))}
    </div>
  )
}

export const Tea = memo(function Tea({ layout: { table: t }, scale }: { layout: Layout; scale: number }) {
  return <Steam x={t.x + TEA[0] * t.scale} y={t.y + TEA[1] * t.scale} k={t.scale} scale={scale} />
})

/** Brass tubes on a cord. They swing harder when it is windy where you are. */
export const Chime = memo(function Chime({ layout: { chime }, stage }: Props) {
  if (!chime) return null
  const { ring, tubes } = art.chime(chime)
  const { scale } = stage
  const inside = (b: typeof ring.box): CSSProperties => ({ left: (b.x - ring.box.x) * scale, top: (b.y - ring.box.y) * scale })
  return (
    <div className="swing pointer-events-none absolute" style={box(ring.box.x, ring.box.y, ring.box.w, ring.box.h, scale)}>
      {tubes.map((t, i) => <Sprite key={t.key} source={t} stage={stage} className="tube" style={{ ...inside(t.box), animationDuration: `${[3.1, 3.7, 3.4, 2.9, 4.6][i]}s`, animationDelay: `${i * -0.9}s` }} />)}
      <Sprite source={ring} stage={stage} style={{ left: 0, top: 0 }} />
    </div>
  )
})

/** The record turns, and hums a few notes, whenever Vinyl Crackle is playing. */
export function Record({ layout: { bench: b }, scale }: { layout: Layout; scale: number }) {
  const playing = useGreenhouse((s) => s.mixer.vinyl > 0 && !s.muted)
  const set = useUi((s) => s.set)
  const x = b.x + (PLAYER[0] + RECORD.x) * b.scale
  const y = b.y + (PLAYER[1] + RECORD.y) * b.scale
  const w = RECORD.rx * 2 * b.scale
  return (
    <>
      <div className="pointer-events-none absolute" style={{ ...box(x - w / 2, y - w / 2, w, w, scale), transform: `scaleY(${RECORD.ry / RECORD.rx})` }} aria-hidden="true">
        <div className={`record h-full w-full rounded-full ${playing ? 'record-on' : ''}`} />
      </div>
      {playing && (
        <div className="pointer-events-none absolute" style={{ left: x * scale, top: (y - 30 * b.scale) * scale, fontSize: 25 * b.scale * scale }} aria-hidden="true">
          {['♪', '♫', '♩'].map((c, i) => <span key={c} className="music-note" style={{ animationDelay: `${i * -2.2}s` }}>{c}</span>)}
        </div>
      )}
      <button type="button" className="absolute rounded-2xl" aria-label="Record player: ambient sound" style={box(b.x + (PLAYER[0] - 46) * b.scale, b.y + (PLAYER[1] - 86) * b.scale, 92 * b.scale, 90 * b.scale, scale)} onClick={() => { sfx.tap(); set({ panel: 'sound' }) }} />
    </>
  )
}

/** A looping path through a few points, as smooth keyframes in pixels. */
function wander(rng: () => number, l: Layout, scale: number, area: { x: [number, number]; y: [number, number] }, stops: number): Keyframe[] {
  const pts = Array.from({ length: stops }, () => [range(rng, ...area.x) * l.W * scale, range(rng, ...area.y) * l.H * scale])
  pts.push(pts[0])
  return pts.map(([x, y], i) => {
    const ahead = pts[i + 1] ?? pts[1]
    return { transform: `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) rotate(${Math.max(-18, Math.min(18, (ahead[0] - x) / 9)).toFixed(0)}deg)`, easing: 'cubic-bezier(.45,.05,.55,.95)' }
  })
}

const WINGS = ['#f2b36b', '#a9c4e6', '#f0c1c8']
/** Fair-weather visitors. They settle for a moment at each stop. */
export const Butterflies = memo(function Butterflies({ layout: l, scale, out }: { layout: Layout; scale: number; out: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!out || !host.current) return
    const rng = makeRng(23)
    const flights = [...host.current.children].map((el, i) =>
      el.animate(wander(rng, l, scale, { x: i ? [0.55, 0.9] : [0.12, 0.5], y: [0.2, 0.62] }, 7), { duration: 46_000 + i * 9000, iterations: Infinity, delay: i * -13_000 }))
    return () => flights.forEach((f) => f.cancel())
  }, [l, scale, out])
  if (!out) return null
  const s = 15 * scale + 4
  return (
    <div ref={host} className="ui-in pointer-events-none absolute inset-0" aria-hidden="true">
      {WINGS.map((c, i) => (
        <div key={c} className="absolute left-0 top-0 flex" style={{ width: s * 2, height: s * 1.7 }}>
          {[0, 1].map((side) => (
            <svg key={side} viewBox="0 0 20 34" className="wing h-full w-1/2" style={{ transformOrigin: side ? '0 50%' : '100% 50%', animationDelay: `${i * -0.13}s` }}>
              <g transform={side ? undefined : 'translate(20 0) scale(-1 1)'} stroke="#5b4030" strokeWidth="1.2" strokeOpacity=".7">
                <path d="M0,17C2,4 14,-1 18,4C21,9 13,18 0,18Z" fill={c} /><path d="M0,18C10,17 16,22 13,28C10,34 2,30 0,20Z" fill={c} fillOpacity=".82" />
                <circle cx="13" cy="8" r="2" fill="#fff8e6" stroke="none" /><path d="M0,10V26" strokeWidth="2.4" />
              </g>
            </svg>
          ))}
        </div>
      ))}
    </div>
  )
})

/** Warm sparks drifting about the plants after dark. */
export const Fireflies = memo(function Fireflies({ layout: l, scale, out }: { layout: Layout; scale: number; out: boolean }) {
  const flies = useMemo(() => {
    const rng = makeRng(91)
    return Array.from({ length: 13 }, () => ({ x: range(rng, 0.05, 0.95), y: range(rng, 0.34, 0.8), size: range(rng, 15, 25), drift: range(rng, 11, 21), glow: range(rng, 3.2, 6.4), delay: rng() * 20, flip: rng() < 0.5 }))
  }, [])
  return (
    <div className="pointer-events-none absolute inset-0 transition-opacity duration-[3000ms]" style={{ opacity: out ? 1 : 0, visibility: out ? 'visible' : 'hidden' }} aria-hidden="true">
      {flies.map((f, i) => (
        <i key={i} className="firefly absolute" style={{ left: f.x * l.W * scale, top: f.y * l.H * scale, animationDuration: `${f.drift}s`, animationDelay: `${-f.delay}s`, animationDirection: f.flip ? 'reverse' : 'normal' }}>
          <i className="firefly-glow block rounded-full" style={{ width: f.size * scale, height: f.size * scale, animationDuration: `${f.glow}s`, animationDelay: `${-f.delay}s` }} />
        </i>
      ))}
    </div>
  )
})
