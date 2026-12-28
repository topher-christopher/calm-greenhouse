import { useEffect, useRef } from 'react'
import type { Condition } from '../../types'
import { makeRng, range } from '../../utils/rng'
import type { Layout } from './layout'

/**
 * Rain, snow, fog and lightning between the garden and the glass, plus the
 * droplets and drifts that cling to the panes. Runs at 30fps, and only while
 * there is weather to draw.
 */
interface Props { layout: Layout; condition: Condition; wind: number; night: number; calm: boolean; width: number; height: number }

interface Bead { x: number; y: number; r: number; v: number; wait: number }

function beadSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = 48
  const g = c.getContext('2d')!
  g.beginPath()
  g.ellipse(24, 25, 17, 20, 0, 0, Math.PI * 2)
  const body = g.createLinearGradient(0, 4, 0, 46)
  body.addColorStop(0, 'rgba(40,62,86,.42)')
  body.addColorStop(0.55, 'rgba(190,214,232,.2)')
  body.addColorStop(1, 'rgba(245,251,255,.72)')
  g.fillStyle = body
  g.fill()
  g.lineWidth = 1.6
  g.strokeStyle = 'rgba(255,255,255,.35)'
  g.stroke()
  g.beginPath()
  g.ellipse(18, 15, 4.5, 3.2, -0.5, 0, Math.PI * 2)
  g.fillStyle = 'rgba(255,255,255,.95)'
  g.fill()
  return c
}

function mistSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 220
  const g = c.getContext('2d')!
  const rng = makeRng(12)
  for (let i = 0; i < 46; i++) {
    const r = range(rng, 34, 92)
    const x = range(rng, 90, 550)
    const y = range(rng, 78, 142)
    const m = g.createRadialGradient(x, y, 0, x, y, r)
    m.addColorStop(0, 'rgba(255,255,255,.13)')
    m.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = m
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return c
}

export function WeatherCanvas({ layout: l, condition, wind, night, calm, width, height }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const wet = condition === 'rain' || condition === 'storm'
  const active = wet || condition === 'snow' || condition === 'fog'

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !active) return
    const px = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = Math.round(width * px)
    canvas.height = Math.round(height * px)
    const g = canvas.getContext('2d')!
    const S = canvas.width / l.W
    const rng = makeRng(99)
    const slant = 0.12 + Math.min(0.4, wind / 90)
    const areaScale = (l.W * l.H) / 1_440_000

    const rain = Array.from({ length: Math.round((condition === 'storm' ? 230 : 165) * areaScale) }, () => {
      const z = rng()
      return { x: rng() * l.W * 1.2, y: rng() * l.H, z, len: 16 + z * 34, v: 620 + z * 620 }
    })
    const flakes = Array.from({ length: Math.round(210 * areaScale) }, () => {
      const z = rng()
      return { x: rng() * l.W, y: rng() * l.H, z, r: 1.3 + z * z * 4.6, v: 22 + z * 46, sway: rng() * 7, w: 0.3 + rng() * 0.7 }
    })
    const beads: Bead[] = Array.from({ length: Math.round(190 * areaScale) }, () => ({
      x: rng() * l.W, y: rng() * l.H, r: 2 + Math.pow(rng(), 2.6) * 7.5, v: 0, wait: range(rng, 1, 40),
    }))
    const mist = Array.from({ length: 7 }, (_, i) => ({ x: rng() * l.W, y: l.vp + (l.knee - l.vp) * (0.05 + (i / 7) * 0.9), k: range(rng, 1.4, 2.6), v: range(rng, 5, 13) * (i % 2 ? 1 : -1), a: range(rng, 0.5, 0.95) }))
    const bead = beadSprite()
    const puff = mistSprite()
    const white = night > 0.5 ? '196,212,240' : '244,249,255'
    let strike = { at: 4 + rng() * 5, x: l.cx }

    const drift = () => {
      // Snow settled along the outside of the sills.
      g.fillStyle = night > 0.5 ? 'rgba(168,184,222,.95)' : 'rgba(250,253,255,.96)'
      const mound = (x0: number, y0: number, x1: number, y1: number, h0: number, h1: number) => {
        g.beginPath()
        g.moveTo(x0, y0 + 14)
        for (let i = 0; i <= 16; i++) {
          const t = i / 16
          const h = (h0 + (h1 - h0) * t) * (0.72 + 0.28 * Math.sin(i * 1.9) * Math.cos(i * 0.7))
          g.lineTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - h)
        }
        g.lineTo(x1, y1 + 14)
        g.fill()
      }
      mound(l.cx - l.hw, l.knee, l.cx + l.hw, l.knee, 26, 26)
      const k = l.cx / l.hw + 0.1
      for (const s of [-1, 1]) mound(l.cx + s * l.hw, l.knee, l.cx + s * l.hw * k, l.vp + (l.knee - l.vp) * k, 24, 46)
    }

    let raf = 0
    let last = performance.now()
    let time = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (now - last < 31) return
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      time += dt
      g.setTransform(S, 0, 0, S, 0, 0)
      g.clearRect(0, 0, l.W, l.H)

      if (condition === 'fog') {
        const veil = g.createLinearGradient(0, l.vp - 260, 0, l.knee + 160)
        veil.addColorStop(0, `rgba(${white},.05)`)
        veil.addColorStop(0.55, `rgba(${white},${night > 0.5 ? 0.26 : 0.6})`)
        veil.addColorStop(1, `rgba(${white},${night > 0.5 ? 0.18 : 0.4})`)
        g.fillStyle = veil
        g.fillRect(0, 0, l.W, l.H)
        for (const m of mist) {
          m.x += m.v * dt * (calm ? 0.2 : 1)
          const w = 640 * m.k
          if (m.x > l.W + w / 2) m.x = -w / 2
          if (m.x < -w / 2) m.x = l.W + w / 2
          g.globalAlpha = m.a * (night > 0.5 ? 0.35 : 0.9)
          g.drawImage(puff, m.x - w / 2, m.y - 110 * m.k, w, 220 * m.k)
        }
        g.globalAlpha = 1
      }

      if (condition === 'storm') {
        // Sheet lightning: a soft, distant swell behind the hills, never a strobe.
        const since = time - strike.at
        if (since > 1.8) strike = { at: time + 9 + rng() * 13, x: range(rng, l.W * 0.1, l.W * 0.9) }
        else if (since > 0) {
          const pulse = Math.exp(-(((since - 0.22) / 0.13) ** 2)) * 0.6 + Math.exp(-(((since - 0.72) / 0.34) ** 2)) * 0.8
          const a = pulse * (calm ? 0.16 : 0.5)
          const glow = g.createRadialGradient(strike.x, l.vp, 10, strike.x, l.vp, l.H * 0.62)
          glow.addColorStop(0, `rgba(236,232,255,${a})`)
          glow.addColorStop(1, 'rgba(206,206,255,0)')
          g.fillStyle = glow
          g.fillRect(0, 0, l.W, l.H)
        }
      }

      if (wet) {
        g.lineCap = 'round'
        for (const [lo, hi, w, a] of [[0, 0.45, 1, 0.24], [0.45, 0.8, 1.5, 0.34], [0.8, 1.01, 2.1, 0.44]]) {
          g.beginPath()
          for (const d of rain) {
            if (d.z < lo || d.z >= hi) continue
            d.y += d.v * dt * (calm ? 0.35 : 1)
            d.x -= d.v * dt * slant * (calm ? 0.35 : 1)
            if (d.y > l.H * 0.9) { d.y = -40; d.x = rng() * l.W * 1.25 }
            g.moveTo(d.x, d.y)
            g.lineTo(d.x + d.len * slant, d.y - d.len)
          }
          g.lineWidth = w
          g.strokeStyle = `rgba(${white},${a})`
          g.stroke()
        }
        for (const b of beads) {
          b.wait -= dt
          if (b.wait < 0 && b.r > 3) {
            // A heavy drop lets go, wandering a little and shrinking as it wets the pane.
            b.v = Math.min(150, b.v + 130 * dt)
            b.y += b.v * dt * (calm ? 0.4 : 1)
            b.x += Math.sin(b.y * 0.045) * 7 * dt
            b.r -= dt * 0.7
            const tail = Math.min(70, b.v * 0.5)
            const trail = g.createLinearGradient(0, b.y - tail, 0, b.y)
            trail.addColorStop(0, `rgba(${white},0)`)
            trail.addColorStop(1, `rgba(${white},.34)`)
            g.fillStyle = trail
            g.fillRect(b.x - b.r * 0.4, b.y - tail, b.r * 0.8, tail)
          }
          if (b.y > l.H || b.r < 1.8) Object.assign(b, { x: rng() * l.W, y: rng() * l.H * 0.7, r: 2 + Math.pow(rng(), 2.2) * 8, v: 0, wait: range(rng, 3, 44) })
          g.drawImage(bead, b.x - b.r * 1.3, b.y - b.r * 1.4, b.r * 2.6, b.r * 2.8)
        }
      }

      if (condition === 'snow') {
        for (const f of flakes) {
          f.y += f.v * dt * (calm ? 0.3 : 1)
          f.x += (Math.sin(time * f.w + f.sway) * 13 - wind * 0.5) * dt * (calm ? 0.3 : 1)
          if (f.y > l.H * 0.86) { f.y = -8; f.x = rng() * l.W * 1.1 }
          if (f.x < -10) f.x = l.W + 8
          g.globalAlpha = 0.45 + f.z * 0.5
          g.beginPath()
          g.arc(f.x, f.y, f.r, 0, Math.PI * 2)
          g.fillStyle = `rgb(${night > 0.5 ? '206,218,244' : '255,255,255'})`
          g.fill()
        }
        g.globalAlpha = 1
        drift()
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [l, condition, wind, night > 0.5, calm, width, height, active, wet])

  if (!active) return null
  return <canvas ref={ref} className="absolute inset-0 h-full w-full fade-in-slow" aria-hidden="true" />
}
