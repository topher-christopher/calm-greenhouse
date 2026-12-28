/**
 * Drawing kit for the built-in storybook artwork. Everything returns SVG strings
 * that are rasterised once (see GradedLayer), so filters and texture are free at
 * runtime. All art is painted in neutral daylight; mood lighting is added later.
 */
import type { Rng } from '../../../utils/rng'
import { clamp, smooth } from '../../../utils/color'

export interface Box { x: number; y: number; w: number; h: number }
export type Pt = [number, number]

export const n = (v: number) => String(Math.round(v * 10) / 10)
/** Warm brown pencil line used instead of black everywhere. */
export const INK = '#4b382b'
export const ink = (w = 2, o = 0.5, c = INK) =>
  `stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"`

/** Progress of `g` through the window a → b, eased. */
export const seg = (g: number, a: number, b: number) => smooth(clamp((g - a) / (b - a)))

export type Stop = [offset: number, color: string, opacity?: number]
const stopTags = (stops: Stop[]) => stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')
export const lin = (id: string, stops: Stop[], x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopTags(stops)}</linearGradient>`
export const rad = (id: string, stops: Stop[], cx = 0.5, cy = 0.5, r = 0.5) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stopTags(stops)}</radialGradient>`

export const FILTERS = `
<filter id="wobble" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".013" numOctaves="1" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="blur4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="blur10" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="blur22" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>`

export function svgDoc(box: Box, body: string, defs = '', pixelW?: number, pixelH?: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(box.x)} ${n(box.y)} ${n(box.w)} ${n(box.h)}" width="${Math.round(pixelW ?? box.w)}" height="${Math.round(pixelH ?? box.h)}"><defs>${FILTERS}${defs}</defs>${body}</svg>`
}
export const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`

/** Catmull-Rom through points, as a path. */
export function curve(pts: Pt[], closed = false): string {
  const at = (i: number): Pt => (closed ? pts[(i + pts.length) % pts.length] : pts[clamp(i, 0, pts.length - 1)])
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`
  const count = closed ? pts.length : pts.length - 1
  for (let i = 0; i < count; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)},${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)},${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])},${n(p2[1])}`
  }
  return closed ? `${d}Z` : d
}

export function blob(cx: number, cy: number, rx: number, ry: number, rng: Rng, jitter = 0.1, count = 9): string {
  const pts: Pt[] = []
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    const k = 1 + (rng() - 0.5) * 2 * jitter
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k])
  }
  return curve(pts, true)
}

/** Two-tone leaf growing from (x, y) towards `angle` (degrees, 0 = right, −90 = up). */
export function leaf(x: number, y: number, len: number, width: number, angle: number, light: string, dark: string, opts: { veins?: boolean; line?: number; bend?: number } = {}): string {
  if (len < 1.5) return ''
  const w = width
  const b = (opts.bend ?? 0.12) * len
  const top = `C${n(len * 0.2)},${n(-w)} ${n(len * 0.68)},${n(-w * 0.85 + b * 0.5)} ${n(len)},${n(b)}`
  const mid = `C${n(len * 0.7)},${n(b * 0.35)} ${n(len * 0.3)},${n(-b * 0.3)} 0,0`
  const low = `C${n(len * 0.66)},${n(w * 0.95 + b * 0.5)} ${n(len * 0.2)},${n(w * 0.95)} 0,0`
  const line = opts.line ?? Math.min(1.8, 0.7 + len / 60)
  let veins = ''
  if (opts.veins !== false && len > 26) {
    for (let i = 1; i <= 3; i++) {
      const vx = len * (0.16 + i * 0.18)
      const vb = b * (vx / len) ** 2
      veins += `M${n(vx)},${n(vb * 0.6)}l${n(len * 0.1)},${n(-w * 0.46)}M${n(vx)},${n(vb * 0.6)}l${n(len * 0.12)},${n(w * 0.44)}`
    }
    veins = `<path d="${veins}" fill="none" ${ink(line * 0.6, 0.55, '#eef3cf')}/>`
  }
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)})"><path d="M0,0${top}${low}Z" fill="${light}"/><path d="M${n(len)},${n(b)}${low}${''}C${n(len * 0.3)},${n(-b * 0.3)} ${n(len * 0.7)},${n(b * 0.35)} ${n(len)},${n(b)}Z" fill="${dark}" opacity=".75"/>${veins}<path d="M${n(len)},${n(b)}${mid}" fill="none" ${ink(line * 0.8, 0.5, '#f1f4d4')}/><path d="M0,0${top}${low}Z" fill="none" ${ink(line, 0.45, '#2f4a33')}/></g>`
}

/** Point and heading (degrees) on a quadratic curve. */
export function quad(p0: Pt, p1: Pt, p2: Pt, t: number): { p: Pt; a: number } {
  const u = 1 - t
  const p: Pt = [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]
  const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])
  const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])
  return { p, a: (Math.atan2(dy, dx) * 180) / Math.PI }
}
/** The first `t` of a quadratic curve, as a path. */
export function quadPart(p0: Pt, p1: Pt, p2: Pt, t: number): string {
  const c: Pt = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]
  const e = quad(p0, p1, p2, t).p
  return `M${n(p0[0])},${n(p0[1])}Q${n(c[0])},${n(c[1])} ${n(e[0])},${n(e[1])}`
}
