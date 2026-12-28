/**
 * The view beyond the glass: snowy mountains, a lake and a river winding down to
 * the greenhouse. It is painted pale, cool and nearly treeless on purpose, so the
 * plants indoors are always the greenest, sharpest things in the picture.
 */
import { makeRng, range } from '../../../utils/rng'
import { mixHex } from '../../../utils/color'
import type { Layout } from '../layout'
import { blob, curve, ink, lin, n, svgDoc, type Box, type Pt } from './kit'

const SUMMER = {
  far: '#a6bdd9', farShade: '#86a1c4', mid: '#93afc9', midShade: '#7a99b8', cap: '#fbfdff', foot: '#9dbab8', pines: '#86a8a4', mist: '#f2f7fa',
  water: '#c3e0ee', waterDeep: '#97c2da', shore: '#e9dfc4', bank: '#bccba6', meadow: '#aec497', near: '#9bb587', pine: '#7f9f8d', pineHi: '#a3bda3', shrub: '#93ae82', roof: '#b98072', path: '#ece0c6',
}
const WINTER: typeof SUMMER = {
  far: '#bccde0', farShade: '#9db4cc', mid: '#adc2d5', midShade: '#93acc3', cap: '#ffffff', foot: '#c9d7df', pines: '#a5bcc4', mist: '#f7fafc',
  water: '#dcebf3', waterDeep: '#bfd6e4', shore: '#f4f7f8', bank: '#e9eff2', meadow: '#eef3f5', near: '#f5f8f9', pine: '#9db5b8', pineHi: '#eef4f6', shrub: '#d3dfe2', roof: '#eef3f6', path: '#e0e7ea',
}

export const horizon = (l: Layout) => l.vp + (l.knee - l.vp) * 0.36
const depth = (l: Layout) => l.knee - horizon(l)

/** A small cabin on the far shore. */
export function cottageAt(l: Layout) {
  return { x: l.cx + l.hw * 0.6, y: horizon(l) + depth(l) * 0.36, k: l.portrait ? 0.62 : 0.74 }
}
/** Its lit windows in cabin units: one wide, one tucked under the gable, so they never read as a pair. */
export const COTTAGE_WINDOWS: Box[] = [{ x: -30, y: -27, w: 24, h: 17 }, { x: -7, y: -57, w: 11, h: 11 }]

/** Where the water catches the light. */
export function glintsAt(l: Layout): { x: number; y: number; w: number }[] {
  const rng = makeRng(12)
  const hz = horizon(l)
  const d = depth(l)
  const lake = Array.from({ length: 15 }, () => ({ x: l.cx + l.hw * range(rng, -1.75, 1.75), y: hz + d * range(rng, 0.07, 0.25), w: range(rng, 14, 34) }))
  const river = [0.42, 0.5, 0.6, 0.7, 0.82, 0.92].map((t) => ({ x: riverAt(l, t)[0] + range(rng, -0.25, 0.25) * riverAt(l, t)[1], y: hz + d * t, w: 12 + t * 22 }))
  // Sparkles sit above the painting, so keep them off the cabin and its pines.
  const cabin = cottageAt(l)
  return [...lake, ...river].filter((g) => Math.abs(g.x - cabin.x) > 92 * cabin.k + g.w / 2)
}

/** Centre and width of the river at depth `t` (0 = far shore, 1 = the greenhouse wall). */
function riverAt(l: Layout, t: number): Pt {
  const swing = Math.sin((t - 0.24) * 6.4)
  return [l.cx - l.hw * (0.5 + 0.2 * swing + 0.12 * t), 13 + 84 * Math.max(0, t - 0.2) ** 1.5 * (l.portrait ? 0.9 : 1.25)]
}

export function outsideArt(l: Layout, snow: boolean, pxW: number, pxH: number): string {
  const c = snow ? WINTER : SUMMER
  const rng = makeRng(63)
  const { W, H, cx, hw } = l
  const hz = horizon(l)
  const drop = depth(l)
  const tall = l.portrait ? 235 : 205
  const defs = [
    lin('o-far', [[0, c.far], [1, mixHex(c.far, c.mist, 0.6)]]),
    lin('o-farshade', [[0, c.farShade], [1, mixHex(c.farShade, c.mist, 0.5)]]),
    lin('o-mid', [[0, c.mid], [1, mixHex(c.mid, c.mist, 0.5)]]),
    lin('o-midshade', [[0, c.midShade], [1, mixHex(c.mid, c.mist, 0.42)]]),
    lin('o-mist', [[0, c.mist, 0], [0.55, c.mist, 0.75], [1, c.mist, 0]]),
    lin('o-water', [[0, c.waterDeep], [0.55, c.water], [1, c.water]]),
    lin('o-river', [[0, c.water], [1, c.waterDeep]]),
    lin('o-meadow', [[0, c.bank], [0.5, c.meadow]]),
    lin('o-near', [[0, c.meadow], [0.7, c.near]]),
  ].join('')
  const land = (y: number, amp: number, step: number, fill: string) => {
    const pts: Pt[] = []
    for (let x = -60; x <= W + 60 + step; x += step) pts.push([x, y + range(rng, -amp, amp)])
    return `<path d="${curve(pts)}L${n(W + 80)},${n(H)}L-80,${n(H)}Z" fill="${fill}"/>`
  }
  const line = (pts: Pt[]) => pts.map(([x, y]) => `${n(x)},${n(y)}`).join('L')

  /** One mountain: sunlit face, shaded face, and snow spilling down from the summit. */
  let clip = 0
  const mountain = (x: number, h: number, w: number, tone: 'far' | 'mid', cap: number) => {
    const foot = hz + 12
    const top = foot - h
    const slope = (dir: 1 | -1): Pt[] => Array.from({ length: 9 }, (_, i): Pt => {
      const t = i / 8
      const ease = t ** 0.88
      return [x + dir * w * ease + (i % 8 ? range(rng, -0.035, 0.035) * w : 0), top + h * t + (i % 8 ? range(rng, -0.03, 0.03) * h : 0)]
    })
    const left = slope(-1)
    const right = slope(1)
    const spine = Array.from({ length: 7 }, (_, i): Pt => [x + w * (0.05 + 0.16 * (i / 6)) * (i ? 1 : 0) + (i % 2 ? -0.05 : 0.04) * w * (i ? 1 : 0), top + h * (i / 6)])
    const shape = `M${line([...left].reverse())}L${line(right.slice(1))}Z`
    const id = `m${clip++}`
    let out = `<clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="url(#o-${tone})"/><path d="M${line(spine)}L${line([...right].reverse())}Z" fill="url(#o-${tone}shade)"/>`
    if (cap) {
      const teeth = 9
      const reach = h * cap
      const edge = Array.from({ length: teeth * 2 + 1 }, (_, i): Pt => [x + w * ((i / (teeth * 2)) * 2 - 1) * 0.72, top + reach * (i % 2 ? range(rng, 0.36, 0.56) : range(rng, 0.72, 1.1))])
      out += `<g clip-path="url(#${id})"><path d="M${n(x - w)},${n(top - 20)}L${line(edge)}L${n(x + w)},${n(top - 20)}Z" fill="${c.cap}" opacity=".93"/><path d="M${line(spine)}L${line([...right].reverse())}Z" fill="${c.farShade}" opacity=".3"/></g>`
    }
    return out
  }
  const pine = (x: number, y: number, k: number, tone = c.pine) => {
    let out = ''
    for (let i = 0; i < 4; i++) {
      const [w, top, low] = [[17, -34, 0], [14, -50, -16], [11, -64, -32], [7, -78, -48]][i]
      out += `<path d="M${n(x)},${n(y + top * k)}Q${n(x + w * 0.4 * k)},${n(y + (low - 8) * k)} ${n(x + w * k)},${n(y + low * k)}Q${n(x)},${n(y + (low + 5) * k)} ${n(x - w * k)},${n(y + low * k)}Q${n(x - w * 0.4 * k)},${n(y + (low - 8) * k)} ${n(x)},${n(y + top * k)}Z" fill="${mixHex(tone, c.pineHi, snow ? 0.25 + i * 0.16 : i * 0.13)}"/>`
    }
    return out
  }
  /** Distant woods: one soft serrated edge instead of separate trees. */
  const woods = (y: number, size: number, fill: string, gap: [number, number]) => {
    let d = `M-40,${n(y + 30)}`
    for (let x = -40; x < W + 40; ) {
      const step = range(rng, size * 0.5, size * 0.95)
      const thin = Math.min(1, Math.max(0.12, Math.min(Math.abs(x - gap[0]), Math.abs(x - gap[1]), x > gap[0] && x < gap[1] ? 0 : 1e4) / 90))
      const h = size * range(rng, 0.7, 1.5) * thin
      d += `L${n(x)},${n(y)}L${n(x + step / 2)},${n(y - h)}`
      x += step
    }
    return `<path d="${d}L${n(W + 60)},${n(y)}V${n(y + 30)}Z" fill="${fill}"/>`
  }
  const mist = (y: number, h: number) => `<rect x="-40" y="${n(y - h / 2)}" width="${n(W + 80)}" height="${n(h)}" fill="url(#o-mist)"/>`

  let s = ''
  for (const [at, h, w, cap] of [[-2.5, 0.62, 0.9, 0.3], [2.45, 0.66, 0.95, 0.3], [-1.55, 0.78, 0.85, 0.36], [1.62, 0.84, 0.9, 0.36], [0.22, 0.74, 0.8, 0.34], [-0.62, 1, 0.95, 0.4], [0.84, 0.94, 0.85, 0.38]]) s += mountain(cx + at * hw, h * tall, w * hw, 'far', cap)
  s += mist(hz - tall * 0.14, tall * 0.34)
  for (const [at, h, w] of [[-2.1, 0.42, 0.9], [-1.1, 0.36, 0.75], [2.1, 0.44, 0.95], [1.25, 0.4, 0.7], [-0.15, 0.24, 0.8], [0.6, 0.22, 0.7]]) s += mountain(cx + at * hw, h * tall, w * hw, 'mid', 0)
  s += mist(hz - 4, tall * 0.26)
  s += land(hz - drop * 0.05, 5, W / 6, c.foot) + woods(hz + drop * 0.05, 13, c.pines, [cx - hw * 0.35, cx + hw * 0.25])

  // The lake, brightest where it meets the far shore.
  s += `<path d="M-40,${n(hz + drop * 0.05)}H${n(W + 40)}V${n(hz + drop * 0.5)}H-40Z" fill="url(#o-water)"/>`
  for (let i = 0; i < 26; i++) {
    const y = hz + drop * range(rng, 0.075, 0.3)
    const x = range(rng, 0, W)
    s += `<path d="M${n(x)},${n(y)}q${n(range(rng, 18, 40))},${n(range(rng, -1.5, 1.5))} ${n(range(rng, 46, 110))},0" fill="none" stroke="${i % 3 ? '#ffffff' : c.waterDeep}" stroke-width="${n(range(rng, 1.2, 2.6))}" stroke-linecap="round" opacity=".5"/>`
  }
  // Near shore, with a thin sandy edge, and the river leaving through it.
  const shore = curve(Array.from({ length: 13 }, (_, i): Pt => [-60 + ((W + 120) * i) / 12, hz + drop * (0.31 + [0, 0.03, -0.03, 0.02, 0.05, 0.02, 0, -0.03, -0.05, -0.02, 0.03, 0, 0.02][i])]))
  s += `<path d="${shore}" fill="none" stroke="${c.shore}" stroke-width="7" opacity=".9"/><path d="${shore}L${n(W + 80)},${n(H)}L-80,${n(H)}Z" fill="url(#o-meadow)"/>`
  s += land(hz + drop * 0.6, 7, W / 5, 'url(#o-near)')
  const steps = Array.from({ length: 21 }, (_, i) => 0.2 + (i / 20) * 1.1)
  const bank = (extra: number) => {
    const side = (d: 1 | -1) => steps.map((t): Pt => { const [x, w] = riverAt(l, t); return [x + d * (w + extra), hz + drop * t] })
    return `${curve(side(-1))}L${curve(side(1).reverse()).slice(1)}Z`
  }
  s += `<path d="${bank(5)}" fill="${c.shore}" opacity=".9"/><path d="${bank(0)}" fill="url(#o-river)"/>`
  for (const t of [0.36, 0.45, 0.55, 0.66, 0.78, 0.9, 1]) {
    const [x, w] = riverAt(l, t)
    s += `<path d="M${n(x - w * 0.5)},${n(hz + drop * t)}q${n(w * 0.5)},${n(2 + t * 3)} ${n(w)},0" fill="none" stroke="#ffffff" stroke-width="${n(1.2 + t * 1.6)}" stroke-linecap="round" opacity=".55"/>`
  }

  // Three quiet groups of pines, all well away from the middle of the window.
  for (const [at, t, k] of [[-1.52, 0.44, 0.62], [-1.68, 0.5, 0.86], [-1.84, 0.46, 0.68], [1.5, 0.48, 0.66], [1.68, 0.55, 0.92], [1.86, 0.5, 0.72]]) s += pine(cx + at * hw * (l.portrait ? 0.78 : 1), hz + drop * t, k)

  // Low shrubs along the wall, close in tone to the meadow, and a few soft wildflowers.
  for (let i = 0; i < 18; i++) {
    const x = range(rng, 0, W)
    const r = range(rng, 9, 18)
    s += `<path d="${blob(x, l.knee + range(rng, 6, 24), r * 1.9, r, rng, 0.12)}" fill="${mixHex(c.shrub, c.near, rng() * 0.7)}"/>`
  }
  for (let i = 0; i < 44; i++) {
    const colour = snow ? '#ffffff' : ['#fffaf0', '#f6dda6', '#efc7c4', '#d9cdea'][Math.floor(rng() * 4)]
    s += `<circle cx="${n(range(rng, 0, W))}" cy="${n(hz + drop * range(rng, 0.7, 1.05))}" r="${n(range(rng, 1.2, 2.3))}" fill="${colour}" opacity=".75"/>`
  }

  // Drawn without the wobble, so the lamplight added in code lines up with the windows.
  const cot = cottageAt(l)
  const [big, small] = COTTAGE_WINDOWS
  const cabin = `<g transform="translate(${n(cot.x)} ${n(cot.y)}) scale(${cot.k})"><ellipse cx="2" cy="5" rx="62" ry="6" fill="${c.near}"/>${pine(-60, 4, 0.92)}${pine(56, 5, 1.1)}${pine(74, 7, 0.78)}
    <path d="M20,-54V-90H32V-44Z" fill="#a99184" ${ink(1.2, 0.3)}/><path d="M-38,5V-32L-2,-68L34,-32V5Z" fill="#dcc3a0" ${ink(1.3, 0.35)}/><path d="M-37,-22H33M-37,-13H33M-37,-4H33M-28,-41H24M-19,-50H15" ${ink(0.9, 0.18)}/>
    <path d="M-47,-26L-2,-73L43,-26" fill="none" stroke="#4b382b" stroke-opacity=".35" stroke-width="10" stroke-linejoin="round"/><path d="M-47,-26L-2,-73L43,-26" fill="none" stroke="${c.roof}" stroke-width="7.5" stroke-linejoin="round"/>
    <path d="M10,5V-20q0,-3 3,-3h9q3,0 3,3V5Z" fill="#8c7a69" ${ink(1.1, 0.4)}/>
    ${[big, small].map((w) => `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" rx="1" fill="#c9dbe2" ${ink(1.5, 0.45)}/>`).join('')}<path d="M${big.x + big.w / 2},${big.y}v${big.h}M${small.x + small.w / 2},${small.y}v${small.h}" ${ink(1.2, 0.5)}/></g>`
  return svgDoc({ x: 0, y: 0, w: W, h: H }, `<g filter="url(#wobble)">${s}</g>${cabin}`, defs, pxW, pxH)
}

export const CLOUD_BOX = { x: 0, y: 0, w: 460, h: 190 }
export function cloudArt(seed: number): string {
  const rng = makeRng(seed)
  const defs = lin('c', [[0, '#ffffff'], [0.62, '#f8fafc'], [1, '#d3dde8']]) + `<clipPath id="cc"><path d="M-20,-60H500V146Q240,160 -20,146Z"/></clipPath>`
  const count = 11
  let back = ''
  let front = ''
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const lift = Math.sin(t * Math.PI)
    const r = range(rng, 26, 40) + lift * range(rng, 14, 36)
    const x = 56 + t * 348
    back += `<path d="${blob(x, 142 - lift * range(rng, 30, 56), r, r * 0.92, rng, 0.05)}" fill="url(#c)"/>`
    front += `<path d="${blob(x + range(rng, -14, 14), 140 - lift * 10, r * 0.82, r * 0.6, rng, 0.05)}" fill="url(#c)" opacity=".92"/>`
  }
  return svgDoc(CLOUD_BOX, `<g filter="url(#blur1)"><g clip-path="url(#cc)">${back}${front}</g></g>`, defs + '<filter id="blur1"><feGaussianBlur stdDeviation="2.2"/></filter>')
}
