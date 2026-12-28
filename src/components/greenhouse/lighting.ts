/**
 * Turns "what time is it, and what is the weather doing" into light.
 * Artwork is painted in neutral daylight; this decides how it is tinted.
 */
import type { Condition } from '../../types'
import { clamp, hex, lerp, mix, rgba, smooth, type RGB } from '../../utils/color'
import { bulbsOf, FLAME, LAMP_BULB } from './art'
import type { Layout } from './layout'

export interface Light {
  sky: [RGB, RGB, RGB]
  /** Multiplied over the room, ceiling → floor. */
  room: [RGB, RGB]
  /** Multiplied over the garden. */
  land: RGB
  cloud: RGB
  /** Warm or cool air laid over the room near the glass. */
  haze: { color: RGB; a: number }
  beam: { color: RGB; a: number }
  stars: number
  /** Fairy lights, lantern and cottage window. */
  lamps: number
  dust: number
  /** 0 → 1 across the day or night, for placing the sun or moon. */
  arc: number
  sunUp: boolean
  sunColor: RGB
}

interface Key { sky: [string, string, string]; room: [string, string]; land: string; cloud: string; haze: [string, number]; beam: [string, number]; stars: number; lamps: number; dust: number; sun: string }

const KEYS: Record<'night' | 'dawn' | 'morning' | 'day' | 'golden' | 'dusk', Key> = {
  night: { sky: ['#0c1434', '#1c2b5c', '#43558c'], room: ['#56609c', '#4c4a80'], land: '#40548e', cloud: '#4c5c92', haze: ['#6f86d6', 0.05], beam: ['#b9ccff', 0.1], stars: 1, lamps: 1, dust: 0, sun: '#ffffff' },
  dawn: { sky: ['#8ea2d3', '#f6bfae', '#ffe1ba'], room: ['#f7d3cb', '#dcb3ae'], land: '#e6bcb6', cloud: '#ffd9cb', haze: ['#ffc3a3', 0.16], beam: ['#ffd2b0', 0.3], stars: 0.08, lamps: 0.42, dust: 0.4, sun: '#ffd9a8' },
  morning: { sky: ['#69b3e6', '#a6d7f0', '#e9f5ee'], room: ['#fffaf0', '#f2e8d8'], land: '#fbf7ea', cloud: '#ffffff', haze: ['#fff3d2', 0.07], beam: ['#fff1cc', 0.42], stars: 0, lamps: 0, dust: 0.75, sun: '#fff3cc' },
  day: { sky: ['#55a9e4', '#91cef2', '#def2f3'], room: ['#fffefa', '#faf2e4'], land: '#ffffff', cloud: '#ffffff', haze: ['#fff7dc', 0.06], beam: ['#fff6da', 0.5], stars: 0, lamps: 0, dust: 1, sun: '#fffbe2' },
  golden: { sky: ['#86a8cf', '#f8cf94', '#ffb068'], room: ['#ffdfb0', '#efb98a'], land: '#f6c48a', cloud: '#ffd3a1', haze: ['#ffb45e', 0.17], beam: ['#ffc277', 0.6], stars: 0, lamps: 0.38, dust: 1, sun: '#ffdf9b' },
  dusk: { sky: ['#3d3f80', '#9c72ad', '#f3a591'], room: ['#a893c9', '#7f6ea8'], land: '#8d77ad', cloud: '#c391b6', haze: ['#c98bd0', 0.12], beam: ['#ffb7a8', 0.05], stars: 0.4, lamps: 0.95, dust: 0, sun: '#ffb08a' },
}

const mixKey = (a: Key, b: Key, t: number) => {
  const c = (x: string, y: string) => mix(hex(x), hex(y), t)
  return {
    sky: a.sky.map((v, i) => c(v, b.sky[i])) as [RGB, RGB, RGB],
    room: a.room.map((v, i) => c(v, b.room[i])) as [RGB, RGB],
    land: c(a.land, b.land),
    cloud: c(a.cloud, b.cloud),
    haze: { color: c(a.haze[0], b.haze[0]), a: lerp(a.haze[1], b.haze[1], t) },
    beam: { color: c(a.beam[0], b.beam[0]), a: lerp(a.beam[1], b.beam[1], t) },
    stars: lerp(a.stars, b.stars, t),
    lamps: lerp(a.lamps, b.lamps, t),
    dust: lerp(a.dust, b.dust, t),
    sunColor: c(a.sun, b.sun),
  }
}

/** How each kind of weather greys the sky, dims the room and coaxes the lamps on. */
const WEATHER: Record<Condition, { grey: number; tone: string; dim: string; sun: number; stars: number; lamps: number }> = {
  clear: { grey: 0, tone: '#ffffff', dim: '#ffffff', sun: 1, stars: 1, lamps: 0 },
  cloudy: { grey: 0.45, tone: '#c9d5dd', dim: '#f0f3f5', sun: 0.35, stars: 0.35, lamps: 0.12 },
  rain: { grey: 0.82, tone: '#93a5b5', dim: '#b9c5d2', sun: 0, stars: 0, lamps: 0.72 },
  snow: { grey: 0.68, tone: '#dbe4ec', dim: '#e9eff6', sun: 0.1, stars: 0, lamps: 0.5 },
  fog: { grey: 0.72, tone: '#dde3e2', dim: '#edf0ee', sun: 0.12, stars: 0.05, lamps: 0.42 },
  storm: { grey: 0.92, tone: '#69778f', dim: '#8d99b3', sun: 0, stars: 0, lamps: 0.95 },
}

const MIN = 60_000

export function lightAt(time: number, sun: { sunrise: number; sunset: number }, weather: Condition, cover = 0.5): Light {
  const { sunrise: up, sunset: down } = sun
  const mid = up + (down - up) * 0.46
  const track: [number, Key][] = [
    [up - 75 * MIN, KEYS.night],
    [up + 6 * MIN, KEYS.dawn],
    [up + 85 * MIN, KEYS.morning],
    [mid, KEYS.day],
    [down - 125 * MIN, KEYS.day],
    [down - 40 * MIN, KEYS.golden],
    [down + 22 * MIN, KEYS.dusk],
    [down + 80 * MIN, KEYS.night],
  ]
  track.sort((a, b) => a[0] - b[0])
  let from = KEYS.night
  let to = KEYS.night
  let t = 0
  for (let i = 0; i < track.length - 1; i++) {
    if (time >= track[i][0] && time < track[i + 1][0]) {
      from = track[i][1]
      to = track[i + 1][1]
      t = smooth((time - track[i][0]) / (track[i + 1][0] - track[i][0]))
    }
  }
  const k = mixKey(from, to, t)
  const w = WEATHER[weather]
  const grey = weather === 'cloudy' ? w.grey * (0.45 + 0.9 * cover) : w.grey
  // Overcast skies keep the brightness of the hour, so a rainy night is still night.
  const level = (k.sky[1][0] * 0.3 + k.sky[1][1] * 0.55 + k.sky[1][2] * 0.15) / 205
  const tone = hex(w.tone).map((v) => clamp(v * (0.16 + 0.86 * level), 0, 255)) as RGB
  const dim = hex(w.dim)
  const times = (c: RGB, d: RGB): RGB => [(c[0] * d[0]) / 255, (c[1] * d[1]) / 255, (c[2] * d[2]) / 255]
  // Grey weather drains the view as well as the sky, or the mountains would glow against it.
  const lit = times(k.land, mix([255, 255, 255], dim, 1.1))
  const glum = lit[0] * 0.3 + lit[1] * 0.55 + lit[2] * 0.15
  const sunUp = time >= up - 6 * MIN && time <= down + 6 * MIN
  const night = down < time ? time - down : time - (down - 86_400_000)
  const nightLength = 86_400_000 - (down - up)
  return {
    sky: [mix(k.sky[0], times(tone, [218, 224, 234]), grey), mix(k.sky[1], tone, grey), mix(k.sky[2], mix(tone, [255, 250, 240], 0.22 * level), grey)],
    room: [times(k.room[0], dim), times(k.room[1], dim)],
    land: mix(lit, [glum * 0.95, glum, glum * 1.07], grey * 0.8),
    cloud: mix(k.cloud, tone, grey * 0.55),
    haze: { color: mix(k.haze.color, tone, grey), a: k.haze.a * (weather === 'clear' ? 1 : 0.7) },
    beam: { color: k.beam.color, a: k.beam.a * (weather === 'cloudy' ? 1 - 0.8 * cover : w.sun) },
    stars: k.stars * w.stars,
    lamps: Math.max(k.lamps, w.lamps),
    dust: k.dust * (weather === 'cloudy' ? 0.5 : w.sun),
    arc: sunUp ? clamp((time - up) / (down - up)) : clamp(night / nightLength),
    sunUp,
    sunColor: k.sunColor,
  }
}

/** Two lights with the same signature look the same, so nothing needs repainting. */
export const lightKey = (l: Light) =>
  JSON.stringify(l, (key, v) => (key === 'arc' ? Math.round(v * 60) : typeof v === 'number' ? Math.round(v > 1 ? v / 3 : v * 40) : v))

export interface LightMap { mul: HTMLCanvasElement; haze: HTMLCanvasElement }

/** Paints the room's light as a small image that every indoor layer is multiplied by. */
export function buildLightMap(l: Layout, light: Light): LightMap {
  const k = 0.25
  const make = () => {
    const c = document.createElement('canvas')
    c.width = Math.ceil(l.W * k)
    c.height = Math.ceil(l.H * k)
    const g = c.getContext('2d')!
    g.scale(k, k)
    return [c, g] as const
  }
  const [mul, g] = make()
  const base = g.createLinearGradient(0, 0, 0, l.H)
  base.addColorStop(0, rgba(light.room[0]))
  base.addColorStop(1, rgba(light.room[1]))
  g.fillStyle = base
  g.fillRect(0, 0, l.W, l.H)
  // Corners fall away gently, more so after dark.
  const edge = g.createRadialGradient(l.cx, l.H * 0.5, Math.min(l.W, l.H) * 0.35, l.cx, l.H * 0.5, Math.hypot(l.W, l.H) * 0.56)
  const shade = 0.05 + 0.3 * light.lamps
  edge.addColorStop(0, 'rgba(30,22,40,0)')
  edge.addColorStop(1, `rgba(30,22,40,${shade})`)
  g.fillStyle = edge
  g.fillRect(0, 0, l.W, l.H)

  g.globalCompositeOperation = 'lighter'
  const pool = (x: number, y: number, r: number, c: RGB, a: number) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r)
    rg.addColorStop(0, rgba(c, a))
    rg.addColorStop(0.35, rgba(c, a * 0.5))
    rg.addColorStop(1, rgba(c, 0))
    g.fillStyle = rg
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const lamps = light.lamps
  if (lamps > 0.02) {
    for (const b of bulbsOf(l)) pool(b.x, b.y, 250 * b.size, [255, 172, 88], 0.3 * lamps * b.size)
    const f = lanternAt(l)
    pool(f.x, f.y, 330, [255, 160, 74], 0.95 * lamps)
    pool(l.cx, l.pedestalTop - 170, 520, [255, 190, 118], 0.62 * lamps)
    pool(l.chair.x - 20, l.chair.y - 230, 380, [255, 178, 104], (l.lamp ? 0.4 : 0.6) * lamps)
    if (l.lamp) pool(l.lamp.x, l.lamp.y + LAMP_BULB[1] * l.lamp.scale, 400, [255, 176, 96], 0.8 * lamps)
    pool(l.cx, l.pedestalBase, 640, [255, 164, 90], 0.42 * lamps)
  }

  const [haze, h] = make()
  const hz = h.createRadialGradient(l.cx, l.spring, 20, l.cx, l.spring, l.hw * 2.1)
  hz.addColorStop(0, rgba(light.haze.color, Math.min(0.5, light.haze.a * 1.5)))
  hz.addColorStop(1, rgba(light.haze.color, 0))
  h.fillStyle = hz
  h.fillRect(0, 0, l.W, l.H)
  return { mul, haze }
}

export const lanternAt = (l: Layout) => ({ x: l.bench.x + FLAME[0] * l.bench.scale, y: l.bench.y + FLAME[1] * l.bench.scale })
