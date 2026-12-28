import { memo, useMemo } from 'react'
import { art } from '../../config/artManifest'
import type { Condition } from '../../types'
import { mix, rgba } from '../../utils/color'
import { makeRng, range } from '../../utils/rng'
import { GradedLayer } from './GradedLayer'
import { CLOUD_BOX } from './art'
import { COTTAGE_WINDOWS, cottageAt, glintsAt, horizon } from './art'
import type { Layout } from './layout'
import type { Light } from './lighting'
import { FadeSwap } from './FadeSwap'

const CLOUDS: Record<Condition, number> = { clear: 3, cloudy: 8, rain: 9, snow: 7, fog: 3, storm: 10 }

/** Everything beyond the garden: sky colour, stars, sun, moon and drifting clouds. */
export const Sky = memo(function Sky({ layout: l, light, condition, wind, scale }: { layout: Layout; light: Light; condition: Condition; wind: number; scale: number }) {
  const [a, b, c] = light.sky
  const hz = (horizon(l) / l.H) * 100
  const gradient = `linear-gradient(180deg, ${rgba(a)} 0%, ${rgba(b)} ${hz * 0.58}%, ${rgba(c)} ${hz * 1.04}%)`

  const stars = useMemo(() => {
    const rng = makeRng(404)
    return [0, 1, 2].map((g) => {
      let shadows = ''
      for (let i = 0; i < 62; i++) {
        const o = range(rng, 0.35, 1)
        const blur = rng() < 0.08 ? 3 : 0
        shadows += `${i ? ',' : ''}${(rng() * l.W * scale).toFixed(0)}px ${(Math.pow(rng(), 1.25) * l.knee * 0.92 * scale).toFixed(0)}px ${blur}px ${rng() < 0.12 ? 0.6 : 0}px rgba(${rng() < 0.3 ? '255,236,206' : '240,245,255'},${o.toFixed(2)})`
      }
      return <i key={g} className="star" style={{ boxShadow: shadows, animationDelay: `${g * -2.3}s` }} />
    })
  }, [l, scale])

  // Sun and moon ride the same arc, from one side of the glass to the other.
  const x = light.sunUp ? 0.1 + light.arc * 0.8 : 0.24 + light.arc * 0.58
  const y = (horizon(l) - Math.sin(light.arc * Math.PI) * (horizon(l) - l.H * 0.13)) / l.H
  const orbVisible = light.sunUp ? { clear: 1, cloudy: 0.75, fog: 0.4, snow: 0.25, rain: 0, storm: 0 }[condition] : { clear: 1, cloudy: 0.7, fog: 0.35, snow: 0.2, rain: 0, storm: 0 }[condition]
  const size = (l.portrait ? 300 : 330) * scale

  return (
    <div className="absolute inset-0" aria-hidden="true">
      <FadeSwap id={gradient}><div className="h-full w-full" style={{ background: gradient }} /></FadeSwap>
      <div className="absolute inset-0 transition-opacity duration-[3000ms]" style={{ opacity: light.stars }}>{stars}</div>
      <div className="absolute transition-opacity duration-[2000ms]" style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: size, height: size, transform: 'translate(-50%,-50%)', opacity: orbVisible }}>
        {light.sunUp ? (
          <div className="h-full w-full rounded-full" style={{ background: `radial-gradient(circle, #fffdf2 0 13%, ${rgba(light.sunColor, 0.75)} 16%, ${rgba(light.sunColor, 0.28)} 34%, ${rgba(light.sunColor, 0)} 70%)` }} />
        ) : (
          <svg viewBox="-100 -100 200 200" className="h-full w-full">
            <defs>
              <radialGradient id="mg"><stop offset="0" stopColor="#dfe8ff" stopOpacity=".55" /><stop offset="1" stopColor="#dfe8ff" stopOpacity="0" /></radialGradient>
              <mask id="mm"><rect x="-40" y="-40" width="80" height="80" fill="#fff" /><circle cx="15" cy="-8" r="27" fill="#000" /></mask>
            </defs>
            <circle r="96" fill="url(#mg)" opacity=".7" />
            <circle r="30" fill="#f4eed8" opacity=".09" />
            <circle r="30" fill="#fbf4dd" mask="url(#mm)" />
          </svg>
        )}
      </div>
      {Array.from({ length: CLOUDS[condition] }, (_, i) => <Cloud key={i} i={i} l={l} light={light} heavy={condition !== 'clear' && condition !== 'fog'} wind={wind} scale={scale} />)}
    </div>
  )
})

function Cloud({ i, l, light, heavy, wind, scale }: { i: number; l: Layout; light: Light; heavy: boolean; wind: number; scale: number }) {
  const rng = makeRng(i * 71 + 9)
  const size = range(rng, 0.7, 1.15) * (heavy ? 1.35 : 0.85)
  const top = range(rng, 0.02, heavy ? 0.42 : 0.5) * horizon(l)
  const seconds = range(rng, 260, 420) / (0.7 + Math.min(1.6, wind / 22))
  const sources = useMemo(() => [art.cloud((i % 5) + 1)], [i])
  return (
    <div className="cloud absolute" style={{ top: top * scale, width: '100%', animationDuration: `${seconds}s`, animationDelay: `${-((i * 0.37 + 0.13) % 1) * seconds}s`, opacity: 0.94 }}>
      <GradedLayer sources={sources} box={CLOUD_BOX} density={scale * size} tint={light.cloud} fadeMs={2400} style={{ width: CLOUD_BOX.w * scale * size, height: CLOUD_BOX.h * scale * size }} />
    </div>
  )
}

/** Lamplight and chimney smoke at the cabin by the lake. */
export function Cottage({ layout: l, light, scale }: { layout: Layout; light: Light; scale: number }) {
  const c = cottageAt(l)
  const at = (dx: number, dy: number) => ({ left: (c.x + dx * c.k) * scale, top: (c.y + dy * c.k) * scale })
  const u = c.k * scale
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-0 transition-opacity duration-[3000ms]" style={{ opacity: light.lamps }}>
        {/* One low, wide pool of light around the whole cabin, never a halo per window. */}
        <i className="absolute -translate-x-1/2 -translate-y-1/2" style={{ ...at(-8, -14), width: 170 * u, height: 92 * u, background: 'radial-gradient(closest-side, rgba(255,196,112,.3), rgba(255,176,90,.1) 55%, rgba(255,170,80,0))' }} />
        {COTTAGE_WINDOWS.map((w) => (
          <i key={w.x} className="absolute" style={{ ...at(w.x, w.y), width: w.w * u, height: w.h * u, borderRadius: u, background: 'linear-gradient(#f7bd6c, #ffdc98)' }}>
            <i className="absolute inset-y-0 left-1/2 -translate-x-1/2" style={{ width: 1.6 * u, background: '#7a5236' }} />
          </i>
        ))}
      </div>
      {[0, 1, 2].map((i) => <i key={i} className="smoke absolute rounded-full" style={{ ...at(26, -92), width: 13 * c.k * 1.2 * scale, height: 13 * c.k * 1.2 * scale, animationDelay: `${i * -3}s`, background: rgba(light.cloud, 0.75) }} />)}
    </div>
  )
}

/** Slow sparkles on the lake and river, in whatever colour the sky is. */
export const Water = memo(function Water({ layout: l, light, scale }: { layout: Layout; light: Light; scale: number }) {
  const glints = useMemo(() => glintsAt(l), [l])
  const colour = rgba(light.lamps > 0.5 ? mix(light.sky[2], [255, 236, 200], 0.45) : mix(light.sky[2], [255, 255, 255], 0.7))
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {glints.map((g, i) => <i key={i} className="water-glint absolute rounded-full" style={{ left: (g.x - g.w / 2) * scale, top: g.y * scale, width: g.w * scale, height: Math.max(1, 2 * scale), background: colour, animationDuration: `${4 + (i % 5) * 0.9}s`, animationDelay: `${-i * 1.37}s` }} />)}
    </div>
  )
})
