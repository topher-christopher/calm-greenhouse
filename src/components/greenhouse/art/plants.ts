/**
 * Six plants drawn as a function of growth (0 → 1), so they unfurl continuously:
 * Seed (0–.25) → Sprout (.25–.5) → Bud (.5–.75) → Full Bloom (.75–1).
 * Local coordinates: (0, 0) is the middle of the soil, up is negative y.
 * Foliage fits x ±150, y −310…0. The pot fits x ±74, y −12…118.
 */
import type { SpeciesId, Temper } from '../../../types'
import { makeRng, range, type Rng } from '../../../utils/rng'
import { lerp, mixHex } from '../../../utils/color'
import { face, type Eyes } from './faces'
import { ink, leaf, lin, n, quad, quadPart, rad, seg, svgDoc, type Box, type Pt } from './kit'

export const STAGES = ['Seed', 'Sprout', 'Bud', 'Full Bloom'] as const
export const stageOf = (g: number) => (g >= 0.97 ? 3 : g >= 0.62 ? 2 : g >= 0.2 ? 1 : 0)

export const FOLIAGE_BOX: Box = { x: -165, y: -325, w: 330, h: 340 }
export const POT_BOX: Box = { x: -95, y: -22, w: 190, h: 152 }
export const PLANT_BOX: Box = { x: -165, y: -325, w: 330, h: 455 }
export const POT_HEIGHT = 112

const LEAF: Record<SpeciesId, [string, string]> = {
  daisy: ['#8fb56a', '#648c4c'],
  lavender: ['#a3b98a', '#7a9468'],
  peony: ['#6f9e62', '#4a7549'],
  tulip: ['#93b87f', '#668f5c'],
  hydrangea: ['#7aa861', '#4f7d47'],
  orchid: ['#6d9c6a', '#46734f'],
}

const DEFS = [
  lin('pt-daisy', [[0, '#e9dcc4'], [0.4, '#fffaf0'], [1, '#ffffff']]),
  rad('pt-sun', [[0, '#ffdf73'], [0.6, '#f3b73c'], [1, '#d08a26']], 0.4, 0.35, 0.7),
  lin('pt-peony0', [[0, '#e27f95'], [0.55, '#f4b3be'], [1, '#fde0e0']]),
  lin('pt-peony1', [[0, '#d5627f'], [0.6, '#ee97a9'], [1, '#fac8cd']]),
  lin('pt-peony2', [[0, '#c24b6c'], [0.7, '#e27b93'], [1, '#f3a9b5']]),
  lin('pt-tulip', [[0, '#ffd08a'], [0.45, '#f7a068'], [1, '#e86f52']], 0, 1, 0, 0),
  lin('pt-tulipb', [[0, '#eda061'], [1, '#d2573f']], 0, 1, 0, 0),
  lin('pt-orchid', [[0, '#e39cc6'], [0.45, '#f7d5e6'], [1, '#fff6fa']]),
  lin('pt-shade', [[0, '#35427e', 0], [0.5, '#35427e', 0], [1, '#35427e', 0.38]]),
  lin('pt-soil', [[0, '#6b4a37'], [1, '#4a3126']]),
].join('')

interface Stem { base: number; tip: Pt; bend: number; delay: number; size: number; leaves: [t: number, side: 1 | -1, len: number][] }

function drawStem(s: Stem, g: number, color: string, width: number, species: SpeciesId, leafShape: { w: number; spread: number }, head: (x: number, y: number, a: number, size: number, g: number) => string) {
  const grow = seg(g, 0.08 + s.delay, 0.72 + s.delay * 0.8)
  if (grow <= 0.01) return ''
  const p0: Pt = [s.base, 2]
  const p2: Pt = s.tip
  const p1: Pt = [s.base + s.bend, s.tip[1] * 0.55]
  const [light, dark] = LEAF[species]
  // Young stems are drawn as the first part of the grown curve, so they climb it.
  let out = `<path d="${quadPart(p0, p1, p2, grow)}" fill="none" stroke="#3f5f3a" stroke-opacity=".5" stroke-width="${n(width + 2)}" stroke-linecap="round"/><path d="${quadPart(p0, p1, p2, grow)}" fill="none" stroke="${color}" stroke-width="${n(width)}" stroke-linecap="round"/>`
  for (const [t, side, len] of s.leaves) {
    const open = seg(grow, t, Math.min(1.02, t + 0.34))
    if (open <= 0) continue
    const { p, a } = quad(p0, p1, p2, t)
    const angle = a + side * lerp(14, leafShape.spread, open)
    out += leaf(p[0], p[1], len * open, len * leafShape.w * (0.5 + open * 0.5), angle, light, dark, { bend: side * -0.1 })
  }
  const end = quad(p0, p1, p2, grow)
  // First pair of leaves rides the tip until a bud forms.
  const baby = seg(g, 0.1 + s.delay, 0.26 + s.delay) * (1 - seg(g, 0.44, 0.62))
  if (baby > 0.02) {
    out += leaf(end.p[0], end.p[1], 30 * baby * s.size, 11 * s.size, end.a - 58, mixHex(light, '#d6e59a', 0.5), light, { veins: false })
    out += leaf(end.p[0], end.p[1], 30 * baby * s.size, 11 * s.size, end.a + 58, mixHex(light, '#d6e59a', 0.4), light, { veins: false })
  }
  return out + head(end.p[0], end.p[1], end.a, s.size, g)
}

const petalPath = (len: number, w: number, notch = 0) =>
  `M0,0C${n(-w * 0.7)},${n(-len * 0.25)} ${n(-w)},${n(-len * 0.85)} ${n(-w * 0.28)},${n(-len)}Q0,${n(-len * (1 - notch))} ${n(w * 0.28)},${n(-len)}C${n(w)},${n(-len * 0.85)} ${n(w * 0.7)},${n(-len * 0.25)} 0,0Z`

function budCup(x: number, y: number, a: number, r: number, tip: string, green = '#7fa45f') {
  if (r < 1) return ''
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a + 90)})"><path d="M${n(-r * 0.62)},${n(-r * 0.7)}C${n(-r * 0.6)},${n(-r * 1.8)} ${n(r * 0.6)},${n(-r * 1.8)} ${n(r * 0.62)},${n(-r * 0.7)}Z" fill="${tip}" ${ink(1.1, 0.35)}/><path d="M0,${n(r * 0.25)}C${n(-r)},${n(r * 0.1)} ${n(-r)},${n(-r * 0.9)} ${n(-r * 0.5)},${n(-r * 1.25)}Q${n(-r * 0.25)},${n(-r * 0.7)} 0,${n(-r * 1.1)}Q${n(r * 0.25)},${n(-r * 0.7)} ${n(r * 0.5)},${n(-r * 1.25)}C${n(r)},${n(-r * 0.9)} ${n(r)},${n(r * 0.1)} 0,${n(r * 0.25)}Z" fill="${green}" ${ink(1.3, 0.45, '#2f4a33')}/></g>`
}

// ------------------------------------------------------------------ flower heads

function daisyHead(x: number, y: number, a: number, size: number, g: number) {
  const bud = seg(g, 0.46, 0.68)
  const open = seg(g, 0.7, 1)
  const r = 44 * size
  if (bud <= 0) return ''
  let out = budCup(x, y, a, r * 0.32 * bud * (1 - open * 0.4), '#fff7e6')
  if (open > 0.02) {
    const count = 15
    out = out + `<g transform="translate(${n(x)} ${n(y - r * 0.2)}) rotate(${n((a + 90) * 0.7)}) scale(1 ${n(0.55 + open * 0.33)})">`
    for (const layer of [1, 0]) {
      for (let i = 0; i < count; i++) {
        const spin = (i / count) * 360 + layer * 12
        const len = r * (layer ? 1.02 : 0.92) * (0.35 + 0.65 * open) * (0.94 + 0.1 * Math.sin(i * 2.3))
        out += `<path transform="rotate(${n(spin)})" d="${petalPath(len, r * 0.17, 0.06)}" fill="url(#pt-daisy)" ${ink(0.9, 0.3, '#8a7a5e')}/>`
      }
    }
    out += `<circle r="${n(r * 0.31)}" fill="url(#pt-sun)" ${ink(1.2, 0.4)}/>`
    for (let i = 0; i < 16; i++) {
      const q = i * 2.4, d = r * 0.055 * Math.sqrt(i * 1.5)
      out += `<circle cx="${n(Math.cos(q) * d)}" cy="${n(Math.sin(q) * d)}" r="${n(r * 0.028)}" fill="#b8721f" opacity=".6"/>`
    }
    out += '</g>'
  }
  return out
}

function lavenderHead(rng: Rng) {
  return (x: number, y: number, a: number, size: number, g: number) => {
    const show = seg(g, 0.42, 0.72)
    const color = seg(g, 0.6, 1)
    if (show <= 0) return ''
    const rows = 9
    let out = `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a + 90)})">`
    const len = 92 * size * show
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1)
      const yy = 16 - t * len
      const w = (1 - Math.abs(t - 0.3) * 0.75) * 10.5 * size * (0.5 + 0.5 * show)
      for (const side of [-1, 1, 0]) {
        const base = mixHex('#7d68b4', '#b39ddb', rng() * 0.75 + (side === 0 ? 0.25 : 0))
        const fill = mixHex('#b7bf9a', base, 0.12 + 0.88 * color)
        const s = w * (side === 0 ? 0.62 : 0.6) * (0.72 + 0.28 * color)
        out += `<ellipse cx="${n(side * w * 0.72)}" cy="${n(yy - (side === 0 ? 3 : 0))}" rx="${n(s)}" ry="${n(s * 1.25)}" transform="rotate(${side * 32} ${n(side * w * 0.72)} ${n(yy)})" fill="${fill}" ${ink(0.8, 0.32, '#45356b')}/>`
        if (color > 0.5 && side !== 0 && i % 2 === 0) out += `<circle cx="${n(side * w * 0.95)}" cy="${n(yy - 2)}" r="${n(1.9 * size)}" fill="#e6dbf7" opacity="${n(color)}"/>`
      }
    }
    return out + '</g>'
  }
}

export function peonyBloom(r: number, open: number, rng: Rng): string {
  let out = ''
  const ring = (count: number, dist: number, len: number, w: number, fill: string, from: number) => {
    const k = seg(open, from, 1)
    for (let i = 0; i < count; i++) {
      const spin = (i / count) * 360 + rng() * 16 + from * 90
      const l = r * len * (0.45 + 0.55 * k) * (0.92 + rng() * 0.16)
      out += `<g transform="rotate(${n(spin)}) translate(0 ${n(-r * dist * k)})"><path d="${petalPath(l, r * w * (0.6 + 0.4 * k), 0.12)}" fill="url(#${fill})" ${ink(1.1, 0.32, '#8d3b52')}/></g>`
    }
  }
  ring(7, 0.26, 0.76, 0.74, 'pt-peony0', 0)
  ring(6, 0.17, 0.68, 0.7, 'pt-peony0', 0.1)
  ring(6, 0.1, 0.58, 0.58, 'pt-peony1', 0.2)
  ring(5, 0.05, 0.46, 0.48, 'pt-peony1', 0.3)
  ring(5, 0.01, 0.33, 0.34, 'pt-peony2', 0.4)
  ring(4, 0, 0.2, 0.22, 'pt-peony2', 0.5)
  return out + `<circle r="${n(r * 0.09)}" fill="#f7d489" ${ink(1, 0.35)}/>`
}

function peonyHead(rng: Rng) {
  return (x: number, y: number, a: number, size: number, g: number) => {
    const bud = seg(g, 0.44, 0.7)
    const open = seg(g, 0.68, 1)
    if (bud <= 0) return ''
    const r = 66 * size
    if (open < 0.12) return budCup(x, y, a, r * 0.42 * bud, '#ec93a7')
    const rr = r * (0.42 + 0.58 * open)
    return budCup(x, y, a, r * 0.42, '#ec93a7') + `<g transform="translate(${n(x)} ${n(y - rr * 0.34)}) rotate(${n((a + 90) * 0.5)}) scale(1 .92)">${peonyBloom(rr, open, rng)}</g>`
  }
}

function tulipHead(x: number, y: number, a: number, size: number, g: number) {
  const bud = seg(g, 0.44, 0.74)
  const open = seg(g, 0.7, 1)
  if (bud <= 0) return ''
  const h = 78 * size * (0.4 + 0.6 * bud)
  const w = h * (0.3 + 0.12 * open)
  const flare = h * 0.13 * open
  const green = 1 - seg(g, 0.6, 0.82)
  const side = (s: number) => `M0,0C${n(s * w * 1.25)},${n(-h * 0.08)} ${n(s * (w * 1.15))},${n(-h * 0.65)} ${n(s * (w * 0.82 + flare))},${n(-h * (1 - 0.04 * open))}C${n(s * w * 0.3)},${n(-h * 0.8)} ${n(-s * w * 0.1)},${n(-h * 0.5)} 0,0Z`
  return `<g transform="translate(${n(x)} ${n(y + 3)}) rotate(${n(a + 90)})">
    <path d="M0,0C${n(-w)},${n(-h * 0.3)} ${n(-w * 0.6)},${n(-h * 0.9)} 0,${n(-h * 1.02)}C${n(w * 0.6)},${n(-h * 0.9)} ${n(w)},${n(-h * 0.3)} 0,0Z" fill="url(#pt-tulipb)" ${ink(1.2, 0.35, '#7c2f22')}/>
    <path d="${side(-1)}" fill="url(#pt-tulip)" ${ink(1.3, 0.4, '#7c2f22')}/><path d="${side(1)}" fill="url(#pt-tulip)" ${ink(1.3, 0.4, '#7c2f22')}/>
    <path d="M0,1C${n(-w * 0.95)},${n(-h * 0.18)} ${n(-w * 0.62)},${n(-h * 0.72)} 0,${n(-h * 0.88)}C${n(w * 0.62)},${n(-h * 0.72)} ${n(w * 0.95)},${n(-h * 0.18)} 0,1Z" fill="url(#pt-tulip)" ${ink(1.3, 0.4, '#7c2f22')}/>
    <path d="M${n(-w * 0.2)},${n(-h * 0.24)}Q${n(-w * 0.26)},${n(-h * 0.5)} ${n(-w * 0.06)},${n(-h * 0.7)}M${n(w * 0.16)},${n(-h * 0.2)}Q${n(w * 0.24)},${n(-h * 0.42)} ${n(w * 0.12)},${n(-h * 0.6)}" fill="none" ${ink(1.4, 0.4, '#fff0d0')}/>
    ${green > 0.02 ? `<path d="M0,1C${n(-w)},${n(-h * 0.18)} ${n(-w * 0.62)},${n(-h * 0.72)} 0,${n(-h * 0.9)}C${n(w * 0.62)},${n(-h * 0.72)} ${n(w)},${n(-h * 0.18)} 0,1Z" fill="#9dbb76" opacity="${n(green * 0.85)}"/>` : ''}</g>`
}

function hydrangeaHead(rng: Rng) {
  const florets: { x: number; y: number; r: number; spin: number; tint: number; d: number }[] = []
  for (let i = 0; i < 46; i++) {
    const q = i * 2.39996
    const d = Math.sqrt((i + 0.6) / 46)
    florets.push({ x: Math.cos(q) * d, y: Math.sin(q) * d * 0.84, r: range(rng, 0.19, 0.24) * (1.12 - d * 0.25), spin: rng() * 90, tint: rng(), d })
  }
  florets.sort((p, q) => q.d - p.d)
  return (x: number, y: number, a: number, size: number, g: number) => {
    const bud = seg(g, 0.42, 0.72)
    const open = seg(g, 0.66, 1)
    if (bud <= 0) return ''
    const r = 64 * size * (0.35 + 0.65 * bud) * (0.8 + 0.2 * open)
    let out = `<g transform="translate(${n(x)} ${n(y - r * 0.42)}) rotate(${n((a + 90) * 0.4)})"><ellipse rx="${n(r * 0.95)}" ry="${n(r * 0.8)}" fill="${mixHex('#8fae74', '#5f7fb8', open)}"/>`
    for (const f of florets) {
      const lift = (-f.y * 0.6 - f.x * 0.35 + 0.6) / 1.5
      const blue = mixHex(mixHex('#6d8fcf', '#a9c6ee', Math.max(0, Math.min(1, lift))), '#c3a9e0', f.tint * 0.42)
      const fill = mixHex(mixHex('#d3e0ae', '#e9ecd2', f.tint), blue, 0.12 + f.tint * 0.2 * bud + seg(open, 0.02 + f.d * 0.2, 0.65 + f.d * 0.25) * (0.88 - f.tint * 0.2))
      const fr = f.r * r * (0.5 + 0.5 * open)
      out += `<g transform="translate(${n(f.x * r)} ${n(f.y * r)}) rotate(${n(f.spin)})">`
      for (let k = 0; k < 4; k++) out += `<path transform="rotate(${k * 90})" d="${petalPath(fr, fr * 0.72, 0.05)}" fill="${fill}" ${ink(0.7, 0.32, '#3d4f86')}/>`
      out += `<circle r="${n(fr * 0.15)}" fill="#fbf4d2"/></g>`
    }
    return out + `<ellipse cy="${n(r * 0.14)}" rx="${n(r * 0.98)}" ry="${n(r * 0.8)}" fill="url(#pt-shade)"/></g>`
  }
}

export function orchidBloom(r: number, open: number): string {
  const k = 0.35 + 0.65 * open
  const outer = [0, 128, -128].map((s) => `<path transform="rotate(${s})" d="${petalPath(r * k, r * 0.42 * k)}" fill="url(#pt-orchid)" ${ink(1, 0.32, '#8d4a77')}/>`).join('')
  const wings = [72, -72].map((s) => `<path transform="rotate(${s})" d="${petalPath(r * 1.02 * k, r * 0.62 * k)}" fill="url(#pt-orchid)" ${ink(1, 0.35, '#8d4a77')}/>`).join('')
  return `${outer}${wings}<path d="M0,${n(-r * 0.12)}C${n(-r * 0.34)},${n(r * 0.05)} ${n(-r * 0.22)},${n(r * 0.42 * k)} 0,${n(r * 0.46 * k)}C${n(r * 0.22)},${n(r * 0.42 * k)} ${n(r * 0.34)},${n(r * 0.05)} 0,${n(-r * 0.12)}Z" fill="#c45a98" ${ink(1, 0.4, '#7a2f5d')}/><circle r="${n(r * 0.12)}" fill="#ffe08a"/>`
}

function orchid(g: number): string {
  const [light, dark] = LEAF.orchid
  let out = ''
  const strap = (ang: number, len: number, w: number, from: number) => {
    const k = seg(g, from, from + 0.32)
    return leaf(0, 4, len * k, w * (0.4 + 0.6 * k), ang, light, dark, { bend: ang > -90 ? 0.28 : -0.28, veins: false })
  }
  out += strap(-164, 118, 22, 0.16) + strap(-16, 122, 22, 0.13) + strap(-140, 96, 20, 0.08) + strap(-42, 92, 20, 0.1)
  const arc = (p0: Pt, p1: Pt, p2: Pt, delay: number, blooms: number, size: number) => {
    const grow = seg(g, 0.22 + delay, 0.74 + delay)
    if (grow <= 0) return ''
    let s = `<path d="${quadPart(p0, p1, p2, grow)}" fill="none" stroke="#3f5f3a" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/><path d="${quadPart(p0, p1, p2, grow)}" fill="none" stroke="#86a363" stroke-width="4" stroke-linecap="round"/>`
    for (let i = blooms - 1; i >= 0; i--) {
      const t = 0.44 + (i / (blooms - 1)) * 0.56
      const seen = seg(grow, t - 0.06, t + 0.02)
      if (seen <= 0) continue
      const { p } = quad(p0, p1, p2, Math.min(t, grow))
      const open = seg(g, 0.64 + i * 0.035, 0.86 + i * 0.035)
      const r = 34 * size * (1 - i * 0.075)
      const off = i % 2 ? 9 : -9
      if (open < 0.05 || i === blooms - 1) out += ''
      s += open < 0.05
        ? `<ellipse cx="${n(p[0] + off * 0.4)}" cy="${n(p[1] + 9)}" rx="${n(7 * seen)}" ry="${n(10 * seen)}" fill="${mixHex('#a9c27c', '#e3a5c8', seg(g, 0.5, 0.7))}" ${ink(1.1, 0.4)}/>`
        : `<g transform="translate(${n(p[0] + off)} ${n(p[1] + 11)}) rotate(${off})">${orchidBloom(r * (0.55 + 0.45 * open), open)}</g>`
    }
    return s
  }
  out += arc([6, 0], [34, -330], [134, -196], 0.03, 5, 0.86)
  out += arc([-4, 0], [-22, -400], [-122, -222], 0, 6, 1)
  // Seedling stage, before the flower spikes.
  const baby = seg(g, 0.08, 0.2) * (1 - seg(g, 0.24, 0.4))
  if (baby > 0.02) out += leaf(0, 2, 34 * baby, 11, -120, '#bcd48a', light, { veins: false }) + leaf(0, 2, 34 * baby, 11, -60, '#c5da92', light, { veins: false })
  return out
}

const STEMS: Partial<Record<SpeciesId, Stem[]>> = {
  daisy: [
    { base: -16, tip: [-104, -176], bend: -10, delay: 0.05, size: 0.82, leaves: [[0.2, -1, 52], [0.5, 1, 40]] },
    { base: 18, tip: [104, -192], bend: 14, delay: 0.04, size: 0.86, leaves: [[0.18, 1, 56], [0.46, -1, 42]] },
    { base: 8, tip: [50, -122], bend: 10, delay: 0.09, size: 0.62, leaves: [[0.3, 1, 38]] },
    { base: -8, tip: [-46, -262], bend: -16, delay: 0.02, size: 0.92, leaves: [[0.16, -1, 64], [0.42, 1, 46], [0.66, -1, 32]] },
    { base: 4, tip: [34, -248], bend: 26, delay: 0, size: 1.08, leaves: [[0.12, 1, 62], [0.38, -1, 48]] },
  ],
  peony: [
    { base: -14, tip: [-88, -168], bend: -8, delay: 0.05, size: 0.7, leaves: [[0.24, -1, 74], [0.5, 1, 52], [0.72, -1, 44]] },
    { base: 14, tip: [92, -142], bend: 16, delay: 0.07, size: 0.6, leaves: [[0.2, 1, 76], [0.52, -1, 50], [0.7, 1, 42]] },
    { base: 0, tip: [8, -212], bend: -12, delay: 0, size: 1.12, leaves: [[0.14, -1, 78], [0.2, 1, 80], [0.44, -1, 72], [0.54, 1, 70]] },
  ],
  tulip: [
    { base: -14, tip: [-86, -190], bend: -4, delay: 0.05, size: 0.86, leaves: [] },
    { base: 14, tip: [90, -178], bend: 6, delay: 0.06, size: 0.84, leaves: [] },
    { base: -2, tip: [-26, -232], bend: -10, delay: 0.02, size: 0.96, leaves: [] },
    { base: 6, tip: [40, -218], bend: 4, delay: 0, size: 1, leaves: [] },
  ],
  hydrangea: [
    { base: -14, tip: [-82, -140], bend: -10, delay: 0.05, size: 0.88, leaves: [[0.26, -1, 84], [0.56, 1, 60]] },
    { base: 14, tip: [86, -128], bend: 12, delay: 0.06, size: 0.82, leaves: [[0.24, 1, 86], [0.54, -1, 58]] },
    { base: 0, tip: [2, -198], bend: 10, delay: 0, size: 1.06, leaves: [[0.16, -1, 86], [0.24, 1, 82], [0.5, -1, 74], [0.56, 1, 76]] },
  ],
}

function foliage(species: SpeciesId, g: number): string {
  const rng = makeRng(species.length * 97 + 5)
  const stem = '#7fa05c'
  switch (species) {
    case 'daisy':
      return STEMS.daisy!.map((s) => drawStem(s, g, stem, 4.4, 'daisy', { w: 0.24, spread: 52 }, daisyHead)).join('')
    case 'peony':
      return STEMS.peony!.map((s) => drawStem(s, g, '#789a58', 5.4, 'peony', { w: 0.27, spread: 58 }, peonyHead(rng))).join('')
    case 'hydrangea':
      return STEMS.hydrangea!.map((s) => drawStem(s, g, '#7c9a58', 5.6, 'hydrangea', { w: 0.33, spread: 60 }, hydrangeaHead(rng))).join('')
    case 'tulip': {
      const [light, dark] = LEAF.tulip
      const blade = (ang: number, len: number, w: number, from: number, x: number) =>
        leaf(x, 3, len * seg(g, from, from + 0.5), w, ang, light, dark, { bend: ang > -90 ? 0.2 : -0.2, veins: false })
      return blade(-128, 158, 17, 0.12, -10) + blade(-50, 164, 17, 0.1, 10)
        + STEMS.tulip!.map((s) => drawStem(s, g, '#8aad68', 5.6, 'tulip', { w: 0.2, spread: 30 }, tulipHead)).join('')
        + blade(-104, 142, 18, 0.16, -16) + blade(-74, 132, 18, 0.18, 14)
    }
    case 'lavender': {
      const [light, dark] = LEAF.lavender
      const stems: string[] = []
      for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) {
        const t = (i - 4) / 4
        const s: Stem = {
          base: t * 20, tip: [t * 112 + range(rng, -6, 6), -(236 - Math.abs(t) * 74 + range(rng, -14, 14))], bend: t * 14,
          delay: Math.abs(t) * 0.06, size: 0.82 + (1 - Math.abs(t)) * 0.22,
          leaves: [[0.08, t < 0 ? -1 : 1, 58], [0.2, t < 0 ? 1 : -1, 48], [0.34, t < 0 ? -1 : 1, 38]],
        }
        stems.push(drawStem(s, g, '#92a873', 3, 'lavender', { w: 0.085, spread: 24 }, lavenderHead(rng)))
      }
      const tuft = [-150, -128, -52, -30].map((ang) => leaf(0, 2, 62 * seg(g, 0.2, 0.55), 6, ang, light, dark, { veins: false })).join('')
      return stems.join('') + tuft
    }
    case 'orchid':
      return orchid(g)
  }
}

/** The seed resting on the soil, then splitting as the shoot appears. */
function seed(g: number): string {
  const gone = seg(g, 0.14, 0.32)
  if (gone >= 1) return ''
  return `<g transform="translate(0 ${n(-7 + gone * 8)}) rotate(-18)" opacity="${n(1 - gone)}"><path d="M-12,2C-12,-9 6,-12 14,-1C9,9 -9,11 -12,2Z" fill="#b98554" ${ink(1.6, 0.55)}/><path d="M-7,-1Q1,-6 8,-2" fill="none" ${ink(1.5, 0.6, '#ecc894')}/></g>`
}

// ------------------------------------------------------------------ pots

type PotStyle = { body: [string, string, string]; deco: string }
const POTS: Record<SpeciesId, PotStyle> = {
  daisy: { body: ['#b9d3d6', '#8fb5bd', '#6a929e'], deco: speckles('#f7f2e2', '#55808c') },
  lavender: { body: ['#fbf1dc', '#ecdcbd', '#cbb48d'], deco: bands('#a893cf', '#c9b9e3') },
  peony: { body: ['#a9c3a0', '#85a581', '#60825f'], deco: scallops('#f6ecd4') },
  tulip: { body: ['#fbf4e6', '#eaddc6', '#c8b596'], deco: dots('#7b9cc4') },
  hydrangea: { body: ['#e6a07a', '#cf7d57', '#a65a3b'], deco: bands('#f4d4ba', '#f4d4ba') },
  orchid: { body: ['#f5cfc8', '#e5aaa4', '#c07f7d'], deco: speckles('#fff4ee', '#b06f70') },
}

function speckles(a: string, b: string) {
  const rng = makeRng(77)
  let s = ''
  for (let i = 0; i < 34; i++) s += `<circle cx="${n(range(rng, -56, 56))}" cy="${n(range(rng, 22, 106))}" r="${n(range(rng, 0.9, 2.4))}" fill="${rng() < 0.6 ? a : b}" opacity=".75"/>`
  return s
}
function bands(a: string, b: string) {
  return `<path d="M-70,84Q0,98 70,84" fill="none" stroke="${a}" stroke-width="7" opacity=".85"/><path d="M-70,96Q0,110 70,96" fill="none" stroke="${b}" stroke-width="3" opacity=".9"/>`
}
function dots(c: string) {
  let s = ''
  for (let r = 0; r < 2; r++) for (let i = -4; i <= 4; i++) s += `<circle cx="${i * 14 + (r ? 7 : 0)}" cy="${n(86 + r * 13 + 5 * (1 - (i / 4.5) ** 2))}" r="3.4" fill="${c}" opacity=".85"/>`
  return s
}
function scallops(c: string) {
  let s = ''
  for (let i = -4; i <= 4; i++) s += `<path d="M${i * 15 - 8},${n(18 + 4 * (1 - (i / 4.5) ** 2))}q8,17 16,0" fill="${c}" opacity=".8"/>`
  return s
}

const POT_DEFS = (id: SpeciesId) => {
  const [a, b, c] = POTS[id].body
  return lin('pot-body', [[0, b], [0.24, a], [0.6, b], [1, c]], 0, 0, 1, 0.12) + lin('pot-rim', [[0, b], [0.25, a], [1, c]], 0, 0, 1, 0)
    + `<clipPath id="pot-clip"><path d="M-62,12C-60,56 -52,92 -44,107Q0,118 44,107C52,92 60,56 62,12Z"/></clipPath>`
    + lin('pot-gold', [[0, '#c9922f'], [0.3, '#ffe6a0'], [0.6, '#d9a441'], [1, '#a8741f']], 0, 0, 1, 0)
}

export interface Look { temper: Temper; eyes: Eyes }

/** The pot. Its face is left off wherever the face is drawn separately, so it can blink. */
function pot(species: SpeciesId, opts: { gilded?: boolean; look?: Look; faceScale?: number }): string {
  const p = POTS[species]
  return `<ellipse cx="4" cy="110" rx="62" ry="10" fill="#3b2a1e" opacity=".28" filter="url(#blur4)"/>
  <path d="M-62,12C-60,56 -52,92 -44,107Q0,118 44,107C52,92 60,56 62,12Z" fill="url(#pot-body)"/>
  <g clip-path="url(#pot-clip)">${p.deco}<path d="M-66,14Q0,34 66,14L66,24Q0,44 -66,24Z" fill="#3b2a1e" opacity=".16"/><path d="M-48,30C-46,62 -42,84 -38,96" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".32"/></g>
  <path d="M-62,12C-60,56 -52,92 -44,107Q0,118 44,107C52,92 60,56 62,12Z" fill="none" ${ink(2.2, 0.5)}/>
  ${opts.look ? face(opts.look.temper, opts.look.eyes, opts.faceScale) : ''}
  <path d="M-70,0L-68,14Q0,32 68,14L70,0Z" fill="url(#${opts.gilded ? 'pot-gold' : 'pot-rim'})" ${ink(2.2, 0.5)}/>
  <ellipse cx="0" cy="0" rx="70" ry="13" fill="url(#pot-rim)" ${ink(2, 0.5)}/>
  <ellipse cx="0" cy="1" rx="61" ry="9.6" fill="url(#pt-soil)"/>
  <path d="M-52,1Q-30,-9 -8,-4T34,-5T54,2Q0,12 -52,1Z" fill="#7a5641"/>
  ${[-38, -22, 20, 41, 30].map((x, i) => `<circle cx="${x}" cy="${[0, 3, 1, 1, 4][i]}" r="${[1.6, 1.2, 1.7, 1.3, 1][i]}" fill="#a98466"/>`).join('')}`
}

/** Petals that have come loose, lying around the foot of an older plant. */
function fallen(species: SpeciesId, fade: number): string {
  const c = { daisy: '#fff6e2', lavender: '#b3a0d8', peony: '#eea3b1', tulip: '#f2a06f', hydrangea: '#9db8e0', orchid: '#efc3dc' }[species]
  return ([[-66, 108, 20], [58, 113, -30], [-80, 117, -12], [76, 106, 40], [-52, 119, 60]] as const).slice(0, fade * 2 - 1)
    .map(([x, y, r]) => `<ellipse transform="translate(${x} ${y}) rotate(${r})" rx="7.5" ry="4.2" fill="${c}" ${ink(1.2, 0.4)}/>`).join('')
}

/** Older flowers settle and soften in colour. They never look dead. */
function aged(inner: string, fade: number): string {
  if (!fade) return inner
  const t = fade / 3
  return `<filter id="aged" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="matrix" values="${[[1 - 0.2 * t, 0.2 * t, 0, 0, 0.03 * t], [0.07 * t, 1 - 0.13 * t, 0, 0, 0.01 * t], [0.05 * t, 0.12 * t, 1 - 0.32 * t, 0, 0], [0, 0, 0, 1, 0]].flat().map((v) => v.toFixed(3)).join(' ')}"/></filter><g filter="url(#aged)" transform="skewX(${n(-2.4 * t)}) scale(${(1 + 0.03 * t).toFixed(3)} ${(1 - 0.09 * t).toFixed(3)})">${inner}</g>`
}

// ------------------------------------------------------------------ public builders

export const foliageArt = (species: SpeciesId, g: number, fade = 0) => svgDoc(FOLIAGE_BOX, seed(g) + aged(foliage(species, g), fade), DEFS)
export const potArt = (species: SpeciesId, gilded = false, fade = 0) => svgDoc(POT_BOX, pot(species, { gilded }) + (fade ? fallen(species, fade) : ''), DEFS + POT_DEFS(species))

export interface PlantLook { species: SpeciesId; gilded?: boolean; look?: Look; faceScale?: number; g?: number; fade?: number }

/** A complete potted plant as a standalone picture (cards, drawers, games). */
export const plantArt = ({ species, gilded, look, faceScale = 1.12, g = 1, fade = 0 }: PlantLook) =>
  svgDoc(PLANT_BOX, pot(species, { gilded, look, faceScale }) + (fade ? fallen(species, fade) : '') + seed(g) + aged(foliage(species, g), fade), DEFS + POT_DEFS(species))

/** The flower as an album page keeps it: flat, dry and a little faded. */
export const pressedArt = (species: SpeciesId) =>
  svgDoc(FOLIAGE_BOX, `<filter id="dry" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="matrix" values=".74 .2 .04 0 .015 .1 .74 .06 0 .01 .08 .18 .56 0 .01 0 0 0 .95 0"/></filter><g transform="translate(5 5)" opacity=".16" filter="url(#blur4)">${foliage(species, 1)}</g><g filter="url(#dry)">${foliage(species, 1)}</g>`, DEFS)
