/** The glasshouse itself: iron ribs, panes, knee wall, tiled floor, rug. Panes are left transparent. */
import type { Temper } from '../../../types'
import { miniFace } from './faces'
import { makeRng, range } from '../../../utils/rng'
import { mixHex } from '../../../utils/color'
import type { Layout } from '../layout'
import { curve, ink, leaf, lin, n, svgDoc, type Pt } from './kit'

const IRON = { light: '#a9c4ab', mid: '#7fa389', dark: '#55796a', line: '#33504a' }

export function roomArt(l: Layout, pxW: number, pxH: number): string {
  const rng = makeRng(19)
  const { W, H, cx, vp, hw, floor, knee, spring, apex } = l
  const at = (x: number, y: number, k: number): Pt => [cx + x * k, vp + (y - vp) * k]
  const P = (x: number, y: number, k: number) => at(x, y, k).map(n).join(',')
  const rise = spring - apex
  const vault = (deg: number, k: number): Pt => {
    const a = (deg * Math.PI) / 180
    return at(-Math.cos(a) * hw, spring - Math.sin(a) * rise, k)
  }
  const archPath = (k: number, from = knee) => {
    const pts: string[] = []
    for (let d = 0; d <= 180; d += 6) pts.push(vault(d, k).map(n).join(','))
    return `M${P(-hw, from, k)}L${pts.join('L')}L${P(hw, from, k)}`
  }
  const near = Math.max((W / 2) / hw, (H - vp) / (floor - vp), vp / (vp - apex)) * 1.25
  const defs = [
    lin('r-iron', [[0, IRON.light], [0.5, IRON.mid], [1, IRON.dark]], 0, 0, 1, 0),
    lin('r-wall', [[0, '#f7ead0'], [1, '#e2cba4']]),
    lin('r-wallside', [[0, '#e8d5b1'], [1, '#d1b68b']]),
    lin('r-sill', [[0, '#d9a870'], [1, '#a8733f']]),
    lin('r-floorshade', [[0, '#5b3a28', 0.34], [0.25, '#5b3a28', 0.06], [1, '#3f281c', 0.3]]),
    lin('r-pane', [[0, '#ffffff', 0.2], [0.45, '#ffffff', 0.03], [1, '#dff0ea', 0.13]], 0, 0, 1, 1),
    `<clipPath id="r-back"><path d="${archPath(1, floor)}Z"/></clipPath>`,
  ].join('')

  let s = ''

  // --- Glass: a breath of tint and a few long reflections, so panes read as panes.
  s += `<rect x="0" y="0" width="${n(W)}" height="${n(H)}" fill="#dcefe9" opacity=".07"/>`
  const kinds: [number, number, number, number][] = [[-0.86, 0.26, 34, 0.17], [-0.62, 0.1, 12, 0.2], [0.34, 0.24, 26, 0.13], [0.52, 0.1, 9, 0.18]]
  s += '<g clip-path="url(#r-back)">'
  for (const [fx, , w, o] of kinds) s += `<path d="M${n(cx + fx * hw + 120)},${n(apex)}l${w * 2},0L${n(cx + fx * hw + w * 2 - 60)},${n(knee)}l${-w * 2},0Z" fill="#fff" opacity="${o * 0.7}"/>`
  s += '</g>'

  // --- Side knee walls and floor in perspective.
  for (const side of [-1, 1]) {
    s += `<path d="M${P(side * hw, knee, 1)}L${P(side * hw, knee, near)}L${P(side * hw, floor, near)}L${P(side * hw, floor, 1)}Z" fill="url(#r-wallside)"/>`
    for (let i = 1; i < 16; i++) {
      const k = 1 / (1 - i * 0.048)
      if (k > near || k < 0) break
      s += `<path d="M${P(side * hw, knee + 12, k)}L${P(side * hw, floor, k)}" ${ink(1.6 * k, 0.22)}/>`
    }
    s += `<path d="M${P(side * hw, knee, 1)}L${P(side * hw, knee, near)}L${P(side * hw, knee + 15, near)}L${P(side * hw, knee + 15, 1)}Z" fill="url(#r-sill)" ${ink(1.8, 0.45)}/>`
    s += `<path d="M${P(side * hw, floor - 12, 1)}L${P(side * hw, floor - 12, near)}L${P(side * hw, floor, near)}L${P(side * hw, floor, 1)}Z" fill="#b98a56" ${ink(1.6, 0.4)}/>`
  }
  s += `<path d="M${P(-hw, floor, 1)}L${P(hw, floor, 1)}L${P(hw, floor, near)}L${P(-hw, floor, near)}Z" fill="#d9ab86"/>`
  const tiles = 10
  const depth = 3.1
  for (let r = 0; r < 24; r++) {
    const k0 = depth / (depth - r * 0.2)
    const k1 = depth / (depth - (r + 1) * 0.2)
    if (depth - (r + 1) * 0.2 <= 0.12 || vp + (floor - vp) * k0 > H + 20) break
    for (let c = 0; c < tiles; c++) {
      const x0 = -hw + (c * 2 * hw) / tiles
      const x1 = x0 + (2 * hw) / tiles
      const base = (r + c) % 2 ? '#cf8f6d' : '#f0dcbd'
      const fill = mixHex(base, rng() < 0.5 ? '#a96a4a' : '#fff1d6', rng() * 0.2)
      s += `<path d="M${P(x0, floor, k0)}L${P(x1, floor, k0)}L${P(x1, floor, k1)}L${P(x0, floor, k1)}Z" fill="${fill}" stroke="#8d6147" stroke-opacity=".42" stroke-width="${n(1.5 * k0)}" stroke-linejoin="round"/>`
    }
  }
  s += `<path d="M${P(-hw, floor, 1)}L${P(hw, floor, 1)}L${P(hw, floor, near)}L${P(-hw, floor, near)}Z" fill="url(#r-floorshade)"/>`

  // --- Back wall below the glass: cream tongue-and-groove with a honey sill.
  s += `<path d="M${n(cx - hw)},${n(knee)}H${n(cx + hw)}V${n(floor)}H${n(cx - hw)}Z" fill="url(#r-wall)"/>`
  for (let x = cx - hw + 26; x < cx + hw - 6; x += 26) s += `<path d="M${n(x)},${n(knee + 16)}V${n(floor - 14)}" ${ink(1.5, 0.2)}/><path d="M${n(x + 2)},${n(knee + 16)}V${n(floor - 14)}" ${ink(1.5, 0.5, '#fffaf0')}/>`
  s += `<rect x="${n(cx - hw)}" y="${n(floor - 14)}" width="${n(hw * 2)}" height="14" fill="#c99a63" ${ink(1.6, 0.4)}/>`

  // --- Back wall iron: uprights, transoms and a sunburst fanlight.
  const bar = (d: string, w: number) =>
    `<path d="${d}" fill="none" stroke="${IRON.line}" stroke-width="${n(w + 3)}" stroke-opacity=".55" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${IRON.mid}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${IRON.light}" stroke-width="${n(w * 0.34)}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${n(-w * 0.2)} ${n(-w * 0.2)})"/>`
  const cols = l.portrait ? 6 : 8
  for (let c = 1; c < cols; c++) {
    const x = cx - hw + (c * 2 * hw) / cols
    s += bar(`M${n(x)},${n(knee)}V${n(spring)}`, c % 2 === 0 ? 7 : 4)
  }
  s += bar(`M${n(cx - hw)},${n(spring + (knee - spring) * 0.52)}H${n(cx + hw)}`, 4)
  for (const f of [0.34, 0.68]) {
    let d = ''
    for (let a = 0; a <= 180; a += 6) {
      const q = (a * Math.PI) / 180
      d += `${a ? 'L' : 'M'}${n(cx - Math.cos(q) * hw * f)},${n(spring - Math.sin(q) * rise * f)}`
    }
    s += bar(d, 4)
  }
  for (let a = 22.5; a < 180; a += 22.5) {
    const q = (a * Math.PI) / 180
    const f = a % 45 === 0 ? 0.34 : 0.68
    s += bar(`M${n(cx - Math.cos(q) * hw * f)},${n(spring - Math.sin(q) * rise * f)}L${vault(a, 1).map(n).join(',')}`, 4)
  }
  s += bar(`M${n(cx - hw)},${n(spring)}H${n(cx + hw)}`, 10)
  s += `<path d="M${n(cx - hw * 0.12)},${n(spring)}A${n(hw * 0.12)},${n(hw * 0.12)} 0 0 1 ${n(cx + hw * 0.12)},${n(spring)}Z" fill="${IRON.mid}" stroke="${IRON.line}" stroke-opacity=".6" stroke-width="3"/>`

  // --- Long purlins running towards us, and side-wall rails.
  const runs = [30, 60, 90, 120, 150]
  for (const a of runs) {
    const p = vault(a, 1)
    const q = vault(a, near)
    s += taper(p, q, 4, 4 * near * 0.8)
  }
  for (const side of [-1, 1]) {
    for (const y of [spring, spring + (knee - spring) * 0.52]) s += taper(at(side * hw, y, 1), at(side * hw, y, near), y === spring ? 9 : 4, (y === spring ? 9 : 4) * near * 0.8)
  }

  // --- Ribs, thicker as they come forward.
  for (const k of [2.6, 2.02, 1.6, 1.26, 1]) {
    if (k > near) continue
    s += bar(archPath(k, knee), 8 + 7 * (k - 1) + (k === 1 ? 5 : 0))
  }
  // Scrollwork brackets where the back arch meets its spring line.
  for (const side of [-1, 1]) {
    const x = cx + side * hw
    const y = spring
    const scroll = (sx: number, sy: number, r: number) => {
      const pts: Pt[] = []
      for (let i = 0; i <= 22; i++) {
        const t = i / 22
        const a = t * Math.PI * 3.1
        const rr = r * (1 - t * 0.82)
        pts.push([sx - side * Math.cos(a) * rr, sy + Math.sin(a) * rr])
      }
      return bar(curve(pts), 3.4)
    }
    s += scroll(x - side * 31, y + 32, 24) + scroll(x - side * 66, y + 21, 13)
    s += bar(`M${n(x)},${n(y + 78)}Q${n(x - side * 16)},${n(y + 18)} ${n(x - side * 92)},${n(y + 6)}`, 3.4)
  }

  // --- Back sill, drawn over the uprights.
  s += `<rect x="${n(cx - hw - 12)}" y="${n(knee - 7)}" width="${n(hw * 2 + 24)}" height="20" rx="4" fill="url(#r-sill)" ${ink(2, 0.5)}/><path d="M${n(cx - hw - 6)},${n(knee - 3)}H${n(cx + hw + 6)}" ${ink(2, 0.6, '#f3d3a4')}/>`
  s += sillLife(l)
  s += rug(l)

  // --- Climbing vines on the second rib.
  s += climbingVine(l, vault, at)
  return svgDoc({ x: 0, y: 0, w: W, h: H }, `<g filter="url(#wobble)">${s}</g>`, defs, pxW, pxH)

  function taper(a: Pt, b: Pt, wa: number, wb: number) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2
    const poly = (ka: number, kb: number) => {
      const [dx, dy] = [Math.cos(ang), Math.sin(ang)]
      return `M${n(a[0] + dx * ka)},${n(a[1] + dy * ka)}L${n(b[0] + dx * kb)},${n(b[1] + dy * kb)}L${n(b[0] - dx * kb)},${n(b[1] - dy * kb)}L${n(a[0] - dx * ka)},${n(a[1] - dy * ka)}Z`
    }
    return `<path d="${poly(wa / 2 + 1.5, wb / 2 + 2)}" fill="${IRON.line}" opacity=".5"/><path d="${poly(wa / 2, wb / 2)}" fill="${IRON.mid}"/><path d="${poly(wa / 7, wb / 7)}" fill="${IRON.light}" opacity=".8"/>`
  }
}

/** Little jars, seedlings and a watering can along the back sill, either side of the hero. */
function sillLife(l: Layout): string {
  const y = l.knee - 7
  const rng = makeRng(8)
  let s = ''
  const seedling = (x: number, k: number, c: string, temper: Temper) => {
    s += `<g transform="translate(${n(x)} ${n(y)}) scale(${k})"><path d="M-13,-24H13L10,0H-10Z" fill="${c}" ${ink(1.8, 0.5)}/><rect x="-15" y="-29" width="30" height="7" rx="2" fill="${mixHex(c, '#ffffff', 0.18)}" ${ink(1.8, 0.5)}/>${[-140, -112, -88, -62, -38].map((a) => leaf(0, -28, 24 + rng() * 12, 7, a, '#8fb873', '#5f8d50', { veins: false })).join('')}${miniFace(temper, temper === 'curious' ? 'open' : 'closed', 0, -12, 0.29)}</g>`
  }
  const jar = (x: number) => {
    s += `<g transform="translate(${n(x)} ${n(y)})"><path d="M-11,0V-30Q-11,-36 -7,-38V-44H7V-38Q11,-36 11,-30V0Z" fill="#d9ebe6" opacity=".6" ${ink(1.8, 0.45)}/><path d="M-10,-1V-17H10V-1Z" fill="#a5cdd0" opacity=".7"/><path d="M0,-6C-2,-30 -4,-44 -10,-60M0,-6C2,-30 5,-40 12,-54" fill="none" ${ink(2, 0.9, '#6f9358')}/>${leaf(-10, -60, 20, 8, -110, '#9fc27f', '#6e9a59', { veins: false })}${leaf(12, -54, 20, 8, -60, '#9fc27f', '#6e9a59', { veins: false })}${leaf(-5, -40, 16, 6, -170, '#9fc27f', '#6e9a59', { veins: false })}</g>`
  }
  const e = l.hw
  // Upright layouts hang shelves in front of the outer sill, so keep that part clear.
  if (!l.portrait) {
    seedling(l.cx - e * 0.84, 1, '#cf7f58', 'grumpy')
    seedling(l.cx - e * 0.7, 0.86, '#e0b58c', 'curious')
    seedling(l.cx + e * 0.85, 1.02, '#cf7f58', 'sunny')
  }
  jar(l.cx - e * 0.56)
  seedling(l.cx + e * 0.58, 0.9, '#8fb0b3', 'curious')
  jar(l.cx + e * 0.71)
  return s
}

function rug(l: Layout): string {
  const { cx, pedestalBase: y } = l
  const rx = l.portrait ? 272 : 330
  const ry = l.portrait ? 74 : 72
  let s = `<ellipse cx="${n(cx)}" cy="${n(y + 8)}" rx="${rx + 10}" ry="${ry + 8}" fill="#3b2418" opacity=".25" filter="url(#blur10)"/>`
  for (let i = 0; i < 110; i++) {
    const a = (i / 110) * Math.PI * 2
    s += `<path d="M${n(cx + Math.cos(a) * rx * 0.98)},${n(y + Math.sin(a) * ry * 0.98)}L${n(cx + Math.cos(a) * (rx + 13))},${n(y + Math.sin(a) * (ry + 9) + 2)}" stroke="#f3e3c4" stroke-width="3" stroke-linecap="round"/>`
  }
  const rings: [number, string][] = [[1, '#c96f5c'], [0.93, '#f3e2c2'], [0.87, '#7f9f83'], [0.72, '#f3e2c2'], [0.68, '#d98e6b'], [0.5, '#f3e2c2'], [0.46, '#e3b45f']]
  for (const [k, c] of rings) s += `<ellipse cx="${n(cx)}" cy="${n(y)}" rx="${n(rx * k)}" ry="${n(ry * k)}" fill="${c}" ${ink(1.4, 0.28)}/>`
  const marks = (k: number, count: number, r: number, c: string) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      s += `<ellipse cx="${n(cx + Math.cos(a) * rx * k)}" cy="${n(y + Math.sin(a) * ry * k)}" rx="${r}" ry="${n(r * 0.42)}" fill="${c}"/>`
    }
  }
  marks(0.795, 34, 8, '#f3e2c2')
  marks(0.595, 26, 7, '#f7ead0')
  // Woven texture: faint concentric stitches.
  for (let k = 0.2; k < 1; k += 0.05) s += `<ellipse cx="${n(cx)}" cy="${n(y)}" rx="${n(rx * k)}" ry="${n(ry * k)}" fill="none" stroke="#5a3a28" stroke-opacity=".16" stroke-width="1.4" stroke-dasharray="5 4"/>`
  return s
}

function climbingVine(l: Layout, vault: (d: number, k: number) => Pt, at: (x: number, y: number, k: number) => Pt): string {
  const rng = makeRng(31)
  let s = ''
  const k = 1.26
  const grow = (from: number, to: number, side: 1 | -1) => {
    const pts: Pt[] = []
    const wall = 7
    for (let i = 0; i <= wall; i++) pts.push(at(side * l.hw, l.knee - (l.knee - l.spring) * (i / wall), k))
    for (let d = from; d <= to; d += 7) pts.push(vault(side < 0 ? d : 180 - d, k))
    const wavy = pts.map(([x, y], i): Pt => [x + Math.sin(i * 1.7) * 9, y + Math.cos(i * 1.3) * 6])
    s += `<path d="${curve(wavy)}" fill="none" ${ink(5, 0.85, '#6d7a46')}/>`
    const dense = wavy.flatMap((p, i): Pt[] => (i < wavy.length - 1 ? [p, [(p[0] + wavy[i + 1][0]) / 2, (p[1] + wavy[i + 1][1]) / 2]] : [p]))
    dense.forEach(([x, y], i) => {
      const fade = 1 - Math.max(0, i / dense.length - 0.65) * 1.4
      for (let j = 0; j < 3; j++) {
        const tone = rng()
        s += leaf(x + range(rng, -6, 6), y + range(rng, -6, 6), range(rng, 24, 40) * fade, range(rng, 9, 14) * fade, range(rng, 0, 360), mixHex('#7fae66', '#b0cd84', tone), mixHex('#4f7f4b', '#7ba35c', tone), { line: 1.1 })
      }
      if (i % 4 === 2) s += blossom(x + range(rng, -16, 16), y + range(rng, -12, 12), range(rng, 8, 12) * fade)
    })
  }
  grow(0, 46, -1)
  grow(0, 30, 1)
  return s
}

function blossom(x: number, y: number, r: number): string {
  let s = `<g transform="translate(${n(x)} ${n(y)})">`
  for (let i = 0; i < 5; i++) s += `<ellipse transform="rotate(${i * 72})" cx="0" cy="${n(-r * 0.62)}" rx="${n(r * 0.46)}" ry="${n(r * 0.6)}" fill="#fff5ee" ${ink(0.9, 0.35, '#b5788a')}/>`
  return `${s}<circle r="${n(r * 0.3)}" fill="#f2bf56"/></g>`
}
