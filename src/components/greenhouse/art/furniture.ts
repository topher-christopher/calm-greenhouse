/** Everything standing or hanging in the room. Local origin is bottom-centre unless noted. */
import { makeRng, range } from '../../../utils/rng'
import { mixHex } from '../../../utils/color'
import { swagPoints, type Layout, type Plank } from '../layout'
import { miniFace } from './faces'
import { blob, curve, ink, leaf, lin, n, rad, svgDoc, type Box, type Pt } from './kit'

const WOOD = { light: '#e6b880', mid: '#cf9860', dark: '#a87043', deep: '#7d4f2d' }
const DEFS = [
  lin('f-wood', [[0, WOOD.light], [0.5, WOOD.mid], [1, WOOD.dark]]),
  lin('f-woodv', [[0, WOOD.dark], [0.3, WOOD.light], [0.65, WOOD.mid], [1, WOOD.deep]], 0, 0, 1, 0),
  lin('f-front', [[0, '#c48c55'], [1, '#94602f']]),
  lin('f-velvet', [[0, '#d98f83'], [0.55, '#c37468'], [1, '#9c524c']]),
  lin('f-velvetside', [[0, '#cd8074'], [1, '#8f4a46']], 0, 0, 1, 1),
  rad('f-cushion', [[0, '#e6a295'], [0.7, '#cd8074'], [1, '#ae6058']], 0.45, 0.25, 0.85),
  lin('f-knit', [[0, '#fdf4e0'], [1, '#e3d0ab']]),
  lin('f-tin', [[0, '#7fa9a5'], [0.3, '#b7d4cd'], [0.6, '#86aea9'], [1, '#54807e']], 0, 0, 1, 0),
  lin('f-clay', [[0, '#c0714c'], [0.28, '#e79c76'], [0.65, '#cb7a55'], [1, '#95522f']], 0, 0, 1, 0),
  rad('f-cat', [[0, '#f8c283'], [0.6, '#eda55b'], [1, '#cf8240']], 0.4, 0.25, 0.85),
  lin('f-shade', [[0, '#fbe6bd'], [0.6, '#f3cf97'], [1, '#dba968']]),
  lin('f-brass', [[0, '#a8792f'], [0.35, '#f0cf85'], [0.7, '#c99a4a'], [1, '#8a5f22']], 0, 0, 1, 0),
  lin('f-cloth', [[0, '#7d9f86'], [0.5, '#64896f'], [1, '#4a6b57']], 0, 0, 1, 1),
  lin('f-lace', [[0, '#fffdf6'], [1, '#eadfc8']]),
].join('')

const shadow = (x: number, y: number, rx: number, ry: number, o = 0.3) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="#33211a" opacity="${o}" filter="url(#blur10)"/>`
const rough = (inner: string) => `<g filter="url(#wobble)">${inner}</g>`

// ------------------------------------------------------------------ shelves

function board(p: Plank): string {
  const rng = makeRng(Math.round(p.x + p.y))
  let s = `<path d="M${n(p.x + 9)},${n(p.y - 9)}H${n(p.x + p.w - 9)}L${n(p.x + p.w)},${n(p.y)}H${n(p.x)}Z" fill="${WOOD.light}" ${ink(1.8, 0.45)}/><rect x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="13" rx="2.5" fill="url(#f-front)" ${ink(2, 0.5)}/>`
  for (let i = 0; i < 4; i++) {
    const x = p.x + range(rng, 10, p.w * 0.7)
    s += `<path d="M${n(x)},${n(p.y + range(rng, 3, 10))}q${n(p.w * 0.08)},${n(range(rng, -2, 2))} ${n(p.w * 0.18)},0" fill="none" ${ink(1.1, 0.35, WOOD.deep)}/>`
  }
  return s
}

export function shelvesArt(l: Layout, pxW: number, pxH: number): string {
  let s = ''
  const standing = l.planks.filter((p) => !p.hung)
  if (standing.length) {
    const p = standing[0]
    const top = Math.min(...standing.map((q) => q.y)) - 26
    const foot = l.bench.y
    s += shadow(p.x + p.w / 2, foot, p.w * 0.6, 16)
    for (const x of [p.x + 20, p.x + p.w - 32]) s += `<rect x="${n(x)}" y="${n(top + 10)}" width="9" height="${n(foot - top - 26)}" fill="${WOOD.deep}" opacity=".75"/>`
    for (const q of standing) s += board(q)
    for (const x of [p.x + 2, p.x + p.w - 14]) s += `<rect x="${n(x)}" y="${n(top)}" width="12" height="${n(foot - top)}" rx="4" fill="url(#f-woodv)" ${ink(2, 0.5)}/><circle cx="${n(x + 6)}" cy="${n(top - 5)}" r="8" fill="${WOOD.mid}" ${ink(2, 0.5)}/>`
  }
  const hung = l.planks.filter((p) => p.hung)
  for (const x of [...new Set(hung.map((p) => p.x))]) {
    const col = hung.filter((p) => p.x === x)
    const lowest = Math.max(...col.map((p) => p.y))
    const w = col[0].w
    for (const rx of [x + 13, x + w - 13]) {
      s += `<path d="M${n(rx)},-20V${n(lowest + 20)}" ${ink(5.5, 0.55, '#6d5236')}/><path d="M${n(rx)},-20V${n(lowest + 20)}" ${ink(3.6, 1, '#e9d6ae')}/><path d="M${n(rx)},-20V${n(lowest + 20)}" ${ink(3.6, 0.5, '#b99a66')} stroke-dasharray="2 7"/>`
    }
    for (const p of col) {
      s += board(p)
      for (const rx of [x + 13, x + w - 13]) s += `<circle cx="${n(rx)}" cy="${n(p.y + 19)}" r="6" fill="#e9d6ae" ${ink(1.6, 0.5)}/><path d="M${n(rx - 3)},${n(p.y + 24)}l-3,12M${n(rx)},${n(p.y + 24)}v14M${n(rx + 3)},${n(p.y + 24)}l3,12" ${ink(2, 0.9, '#e0c998')}/>`
    }
  }
  s += bunting(l.planks.reduce((a, b) => (b.y < a.y ? b : a)))
  return svgDoc({ x: 0, y: 0, w: l.W, h: l.H }, rough(s), DEFS, pxW, pxH)
}

/** Scraps of cotton pinned along the front of the highest shelf. */
function bunting(p: Plank): string {
  const colours = ['#e9b0a0', '#f3e2c2', '#9dbb9a', '#ecc57c', '#a9c4cf']
  const count = Math.round((p.w - 40) / 27)
  const step = (p.w - 40) / count
  const at = (i: number): Pt => [p.x + 20 + i * step, p.y + 9 + Math.sin((i / count) * Math.PI) * 9]
  let s = ''
  for (let i = 0; i < count; i++) {
    const [a, b] = [at(i + 0.1), at(i + 0.9)]
    s += `<path d="M${n(a[0])},${n(a[1])}L${n(b[0])},${n(b[1])}L${n((a[0] + b[0]) / 2)},${n((a[1] + b[1]) / 2 + 24)}Z" fill="${colours[i % 5]}" ${ink(1.5, 0.45)}/>`
  }
  return `${s}<path d="${curve(Array.from({ length: count + 1 }, (_, i) => at(i)))}" fill="none" ${ink(2, 0.9, '#f7ebd2')}/>`
}

// ------------------------------------------------------------------ potting bench

export const BENCH_BOX: Box = { x: -185, y: -235, w: 370, h: 262 }
/** Where the lantern flame sits, in bench units. */
export const FLAME: Pt = [-104, -134]

/** Where the watering can waits and the record player stands, in bench units. */
export const CAN_REST: Pt = [-22, -95]
export const PLAYER: Pt = [102, -95]
/** Centre and size of the turning record, from the player's foot. */
export const RECORD = { x: -7, y: -25, rx: 25, ry: 8 }

export function benchArt(): string {
  let s = shadow(0, 0, 150, 15)
  for (const x of [-132, 116]) s += `<path d="M${x},-88h16l-2,88h-12Z" fill="url(#f-woodv)" ${ink(2, 0.5)}/>`
  s += `<rect x="-124" y="-38" width="248" height="10" rx="3" fill="url(#f-front)" ${ink(1.8, 0.45)}/>`
  // Seed crate and rolled burlap below.
  s += `<path d="M-92,-38V-74H-8V-38Z" fill="#d9a870" ${ink(1.8, 0.5)}/><path d="M-92,-62H-8M-92,-50H-8" ${ink(1.5, 0.4)}/>`
  for (let i = 0; i < 5; i++) s += `<rect x="${-86 + i * 15}" y="${-84 - (i % 2) * 5}" width="12" height="18" rx="1" fill="${['#f3e2c2', '#e9b7a4', '#c7d8b4', '#f3e2c2', '#bcd0d6'][i]}" ${ink(1.2, 0.45)}/>`
  s += `<path d="M22,-38q-4,-34 24,-36q34,-3 36,18q1,16 -8,18Z" fill="#d8c39a" ${ink(1.8, 0.5)}/><path d="M34,-66q14,8 34,2M30,-52q20,8 46,2" fill="none" ${ink(1.3, 0.35)}/>`
  s += `<path d="M-142,-100H142L148,-90H-148Z" fill="${WOOD.light}" ${ink(1.8, 0.45)}/><rect x="-148" y="-91" width="296" height="14" rx="3" fill="url(#f-front)" ${ink(2, 0.5)}/>`
  s += lantern(-104, -95) + recordPlayer(PLAYER[0], PLAYER[1])
  return svgDoc(BENCH_BOX, rough(s), DEFS)
}

function lantern(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})"><path d="M-14,-66a14,14 0 0 1 28,0" fill="none" ${ink(3, 0.8, '#5b4a3a')}/><path d="M-20,-52L-9,-68H9L20,-52Z" fill="#7a6a55" ${ink(1.8, 0.6)}/><rect x="-18" y="-52" width="36" height="44" fill="#fbe7b2" opacity=".5"/><rect x="-6" y="-30" width="12" height="22" rx="2" fill="#fff6df" ${ink(1.3, 0.4)}/><path d="M0,-46q8,9 0,15q-8,-6 0,-15Z" fill="#f6b13f"/><path d="M-18,-52V-8M18,-52V-8M0,-52V-46" ${ink(3, 0.85, '#5b4a3a')}/><rect x="-22" y="-9" width="44" height="9" rx="2" fill="#7a6a55" ${ink(1.8, 0.6)}/></g>`
}

/** Origin is the bottom of the can. The spout tip is at SPOUT. */
export const CAN_BOX: Box = { x: -78, y: -104, w: 176, h: 116 }
export const SPOUT: Pt = [84, -74]
export const canArt = () => svgDoc(CAN_BOX, rough(`<path d="M30,-46C52,-40 58,-62 70,-80" fill="none" ${ink(13, 0.55)}/><path d="M30,-46C52,-40 58,-62 70,-80" fill="none" ${ink(9, 1, '#86aea9')}/><path d="M60,-88L84,-76L80,-70L58,-80Z" fill="url(#f-tin)" ${ink(1.8, 0.5)}/><path d="M-32,-50C-66,-60 -62,-10 -34,-14" fill="none" ${ink(9, 0.5)}/><path d="M-32,-50C-66,-60 -62,-10 -34,-14" fill="none" ${ink(5.5, 1, '#9cc0ba')}/><path d="M-34,-58L-38,0H38L34,-58Z" fill="url(#f-tin)" ${ink(2, 0.5)}/><ellipse cx="0" cy="-58" rx="34" ry="8" fill="#54807e" ${ink(2, 0.5)}/><path d="M-22,-62C-20,-88 20,-88 22,-62" fill="none" ${ink(8, 0.5)}/><path d="M-22,-62C-20,-88 20,-88 22,-62" fill="none" ${ink(5, 1, '#9cc0ba')}/><path d="M-37,-14Q0,-6 37,-14M-36,-22Q0,-14 36,-22" fill="none" ${ink(1.6, 0.4)}/><g transform="translate(0 -36)">${[0, 72, 144, 216, 288].map((a) => `<ellipse transform="rotate(${a})" cy="-7" rx="4.6" ry="6.4" fill="#fdf3e0"/>`).join('')}<circle r="4" fill="#eebd55"/></g>`), DEFS)

function recordPlayer(x: number, y: number): string {
  const r = RECORD
  return `<g transform="translate(${x} ${y})"><path d="M-37,-24L-33,-74Q-32,-79 -27,-79H27Q32,-79 33,-74L37,-24Z" fill="#c97f6b" ${ink(2, 0.5)}/><path d="M-30,-28L-27,-71H27L30,-28Z" fill="#f0dfbd" ${ink(1.4, 0.35)}/><path d="M-20,-62H20M-21,-54H21M-22,-46H22M-23,-38H23" ${ink(2.4, 0.3, '#a8875a')} stroke-dasharray="1 5"/><path d="M-40,-27H40L43,-17H-43Z" fill="#f4e4c4" ${ink(1.8, 0.5)}/><path d="M-43,-17H43V-3Q43,0 40,0H-40Q-43,0 -43,-3Z" fill="#b86a57" ${ink(2, 0.5)}/><ellipse cx="${r.x}" cy="${r.y}" rx="${r.rx}" ry="${r.ry}" fill="#3a3030" ${ink(1.4, 0.6)}/><ellipse cx="${r.x}" cy="${r.y}" rx="8" ry="2.7" fill="#e3b45f"/><path d="M31,-25L31,-34L12,-29" fill="none" ${ink(3, 0.8, '#6b5a49')}/><circle cx="31" cy="-25" r="3.6" fill="#8d7a63" ${ink(1.2, 0.5)}/><circle cx="-30" cy="-9" r="3" fill="#f0dfbd" ${ink(1, 0.5)}/><circle cx="-20" cy="-9" r="3" fill="#f0dfbd" ${ink(1, 0.5)}/><path d="M6,-9H34" ${ink(2.6, 0.5, '#f0dfbd')} stroke-dasharray="1 4"/></g>`
}

// ------------------------------------------------------------------ armchair and cat

export const CHAIR_BOX: Box = { x: -190, y: -372, w: 380, h: 402 }

export function chairArt(): string {
  let s = shadow(0, -2, 165, 18, 0.34)
  for (const x of [-118, 100]) s += `<path d="M${x},-46h18l-4,46h-9Z" fill="url(#f-woodv)" ${ink(1.8, 0.5)}/>`
  // Tall buttoned back with soft wings.
  s += `<path d="M-116,-120C-134,-220 -134,-318 -96,-340C-60,-366 60,-366 96,-340C134,-318 134,-220 116,-120Z" fill="url(#f-velvet)" ${ink(2.4, 0.5)}/>`
  s += `<path d="M-92,-128C-104,-220 -102,-300 -78,-316C-46,-336 46,-336 78,-316C102,-300 104,-220 92,-128Z" fill="url(#f-cushion)" ${ink(1.6, 0.3)}/>`
  for (const [x, y] of [[-48, -286], [0, -292], [48, -286], [-26, -250], [26, -250], [-50, -214], [0, -216], [50, -214]]) {
    s += `<path d="M${x - 15},${y - 9}Q${x},${y + 3} ${x + 15},${y - 9}M${x - 13},${y + 11}Q${x},${y - 1} ${x + 13},${y + 11}" fill="none" ${ink(1.5, 0.28, '#6d2f2c')}/><circle cx="${x}" cy="${y}" r="4.2" fill="#a9584f" ${ink(1.2, 0.45)}/>`
  }
  // Seat, apron and rolled arms.
  s += `<path d="M-124,-112H124V-54Q0,-42 -124,-54Z" fill="url(#f-velvetside)" ${ink(2.2, 0.5)}/>`
  s += `<path d="M-104,-152Q0,-168 104,-152Q116,-132 106,-108Q0,-96 -106,-108Q-116,-132 -104,-152Z" fill="url(#f-cushion)" ${ink(2.2, 0.45)}/>`
  s += `<path d="M-100,-114Q0,-102 100,-114" fill="none" ${ink(1.8, 0.35, '#6d2f2c')}/>`
  for (const d of [-1, 1]) {
    s += `<g transform="scale(${d} 1)"><path d="M98,-196C98,-222 154,-222 154,-192C154,-176 148,-170 146,-160L140,-50Q120,-44 104,-50L104,-166C100,-174 98,-184 98,-196Z" fill="url(#f-velvet)" ${ink(2.2, 0.5)}/><path d="M112,-192a14,13 0 1 1 26,4a9,8 0 1 1 -16,-3" fill="none" ${ink(1.8, 0.4, '#6d2f2c')}/></g>`
  }
  s += knitThrow()
  return svgDoc(CHAIR_BOX, rough(s), DEFS)
}

/** A chunky cream throw over the right arm. */
function knitThrow(): string {
  let s = `<path d="M88,-212C104,-232 150,-230 160,-206C166,-160 164,-120 160,-78Q132,-68 106,-78C110,-120 104,-170 88,-212Z" fill="url(#f-knit)" ${ink(2, 0.45)}/>`
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 110 + c * 13 + r * 0.4
      const y = -202 + r * 14
      s += `<path d="M${x - 5},${y - 4}q5,1 5,8q0,-7 5,-8" fill="none" ${ink(1.7, 0.5, '#b89b6a')}/>`
    }
  }
  for (let i = 0; i < 9; i++) s += `<path d="M${109 + i * 6},-77v13" ${ink(3, 0.95, '#f3e4c2')}/>`
  return s
}

export const CAT_BOX: Box = { x: -120, y: -262, w: 240, h: 140 }

const stripe = (d: string) => `<path d="${d}" fill="none" ${ink(5.5, 0.55, '#b5652b')}/>`
const HEAD = 'translate(-52 -164) rotate(-7)'
export const TAIL_BOX: Box = { x: 34, y: -172, w: 84, h: 122 }

/**
 * The cat in pieces, so its ears, tail, head and eyes can move on their own.
 * Every piece shares the chair's origin, so it always lies exactly on the seat.
 */
export const catParts = {
  tail: () => {
    const d = 'M72,-152C104,-146 100,-112 84,-98C70,-86 68,-70 80,-66C90,-63 95,-70 92,-77'
    return svgDoc(TAIL_BOX, rough(`<path d="${d}" fill="none" ${ink(17, 0.55)}/><path d="${d}" fill="none" ${ink(13, 1, '#eda55b')}/>${stripe('M87,-126l13,4')}${stripe('M77,-104l12,8')}${stripe('M68,-86l12,3')}<path d="M75,-68C84,-60 97,-68 92,-77" fill="none" ${ink(12.4, 1, '#fff4e0')}/>`), DEFS)
  },
  body: () => svgDoc(CAT_BOX, `<ellipse cx="4" cy="-137" rx="92" ry="9" fill="#4a1f1c" opacity=".35" filter="url(#blur4)"/>${rough(`
    <path d="M-74,-140C-92,-168 -72,-218 -14,-226C50,-234 88,-198 86,-164C85,-146 72,-138 52,-137H-50C-62,-137 -70,-136 -74,-140Z" fill="url(#f-cat)" ${ink(2.2, 0.55)}/>
    ${stripe('M-16,-224q8,14 4,28')}${stripe('M12,-226q9,16 4,34')}${stripe('M40,-218q8,16 1,33')}${stripe('M64,-202q4,14 -4,28')}
    <path d="M26,-140C24,-170 66,-182 80,-156" fill="none" ${ink(2, 0.4)}/>
    <path d="M36,-139C36,-149 66,-150 70,-139Z" fill="#fff4e0" ${ink(1.6, 0.4)}/><path d="M-44,-137C-46,-148 -16,-150 -12,-138Z" fill="#fff4e0" ${ink(1.6, 0.4)}/><path d="M-34,-138v-5M-25,-138v-6M50,-139v-5M59,-139v-5" ${ink(1.4, 0.4)}/>`)}`, DEFS),
  earL: () => svgDoc(CAT_BOX, rough(`<g transform="${HEAD}"><path d="M-31,-10L-29,-40L-8,-25Z" fill="#eda55b" ${ink(2, 0.55)}/><path d="M-26,-20L-25,-33L-14,-26Z" fill="#f2b3a0"/></g>`), DEFS),
  earR: () => svgDoc(CAT_BOX, rough(`<g transform="${HEAD}"><path d="M31,-10L30,-40L9,-25Z" fill="#eda55b" ${ink(2, 0.55)}/><path d="M26,-20L26,-33L15,-26Z" fill="#f2b3a0"/></g>`), DEFS),
  head: () => svgDoc(CAT_BOX, rough(`<g transform="${HEAD}">
      <path d="M-35,2C-37,-22 -20,-31 0,-31C20,-31 37,-22 35,2C34,20 18,27 0,27C-18,27 -34,20 -35,2Z" fill="url(#f-cat)" ${ink(2.2, 0.55)}/>
      <path d="M-15,12C-15,2 -6,1 0,4C6,1 15,2 15,12C15,22 8,26 0,26C-8,26 -15,22 -15,12Z" fill="#fff4e0"/>
      <path d="M0,-30v11M-9,-28l2,10M9,-28l-2,10" ${ink(4, 0.55, '#b5652b')}/>
      <path d="M-4,8h8l-4,4.6Z" fill="#dd7f76"/><path d="M0,13q-3,5 -7,3M0,13q3,5 7,3" fill="none" ${ink(1.8, 0.7)}/>
      <path d="M-18,11l-20,-3M-18,15l-19,3M18,11l20,-3M18,15l19,3" ${ink(1.2, 0.55, '#fff8ea')}/>
      <ellipse cx="-22" cy="9" rx="6" ry="3.6" fill="#e8796c" opacity=".35"/><ellipse cx="22" cy="9" rx="6" ry="3.6" fill="#e8796c" opacity=".35"/></g>`), DEFS),
  asleep: () => svgDoc(CAT_BOX, rough(`<g transform="${HEAD}"><path d="M-23,1q7,7 14,0M9,1q7,7 14,0" fill="none" ${ink(2.6, 0.9)}/></g>`), DEFS),
  awake: () => svgDoc(CAT_BOX, rough(`<g transform="${HEAD}">${[-16, 16].map((x) => `<ellipse cx="${x}" cy="1" rx="6.6" ry="6" fill="#d9e08a" ${ink(2, 0.85)}/><ellipse cx="${x}" cy="1" rx="2.7" ry="5" fill="#35281f"/><circle cx="${x + 1.8}" cy="-1.6" r="1.4" fill="#fff"/>`).join('')}</g>`), DEFS),
  happy: () => svgDoc(CAT_BOX, rough(`<g transform="${HEAD}"><path d="M-23,4q7,-9 14,0M9,4q7,-9 14,0" fill="none" ${ink(2.8, 0.9)}/></g>`), DEFS),
}
export type CatPart = keyof typeof catParts

// ------------------------------------------------------------------ side table, tea and the album

export const TABLE_BOX: Box = { x: -84, y: -184, w: 168, h: 200 }
/** The album leans on the back of the table. Shares the table's origin. */
export const BOOK_BOX: Box = { x: -20, y: -206, w: 88, h: 90 }
/** Where the tea steams, in table units. */
export const TEA: Pt = [-37, -152]

export function tableArt(): string {
  let s = shadow(3, 0, 62, 10, 0.34)
  for (const d of [-1, 1]) s += `<path d="M${d * 4},-30C${d * 24},-26 ${d * 38},-14 ${d * 48},0H${d * 37}C${d * 28},-12 ${d * 16},-17 ${d * 3},-18Z" fill="${WOOD.mid}" ${ink(1.9, 0.5)}/>`
  s += `<path d="M-7,-112C-4,-86 -12,-70 -6,-48C-3,-38 -8,-28 -7,-12H7C8,-28 3,-38 6,-48C12,-70 4,-86 7,-112Z" fill="url(#f-woodv)" ${ink(2, 0.5)}/>`
  s += `<path d="M-72,-122V-114C-72,-104 -36,-98 0,-98C36,-98 72,-104 72,-114V-122Z" fill="url(#f-front)" ${ink(2, 0.5)}/><ellipse cx="0" cy="-122" rx="72" ry="14" fill="${WOOD.light}" ${ink(2, 0.5)}/><ellipse cx="0" cy="-122" rx="60" ry="10.5" fill="none" ${ink(1.2, 0.3, WOOD.deep)}/>`
  s += `<g transform="translate(-38 -119)"><ellipse cx="0" cy="0" rx="25" ry="6" fill="#fbf4e4" ${ink(1.7, 0.5)}/><ellipse cx="0" cy="-1" rx="15" ry="3" fill="#dccdaf" opacity=".7"/><path d="M-17,-30H17C17,-10 10,-3 0,-3C-10,-3 -17,-10 -17,-30Z" fill="#e4a793" ${ink(1.9, 0.5)}/><path d="M16,-25q12,0 8,9q-4,6 -12,5" fill="none" ${ink(3, 0.65, '#8f5243')}/><ellipse cx="0" cy="-30" rx="17" ry="4" fill="#fbf4e4" ${ink(1.7, 0.5)}/><ellipse cx="0" cy="-29.6" rx="13.6" ry="2.7" fill="#9a5b34"/>${[-9, 0, 9].map((x) => `<circle cx="${x}" cy="${-17 + Math.abs(x) * -0.2}" r="2.5" fill="#fff4e4"/>`).join('')}</g>`
  return svgDoc(TABLE_BOX, rough(s), DEFS)
}

export function bookArt(): string {
  const petals = [0, 60, 120, 180, 240, 300].map((a) => `<ellipse transform="rotate(${a})" cy="-7" rx="4.2" ry="7" fill="#f4c9bd" ${ink(0.9, 0.4)}/>`).join('')
  return svgDoc(BOOK_BOX, rough(`<ellipse cx="24" cy="-121" rx="36" ry="5" fill="#33211a" opacity=".3" filter="url(#blur4)"/><path d="M52,-128L60,-124L48,-190L44,-188Z" fill="${WOOD.deep}" ${ink(1.4, 0.5)}/><g transform="translate(23 -122) rotate(-3)"><path d="M-27,-1V-69Q-27,-74 -22,-74H26Q31,-74 31,-69V-1Z" fill="#f6ead0" ${ink(1.7, 0.5)}/><path d="M27,-70V-3M29,-68V-4" ${ink(0.9, 0.4)}/><path d="M-30,0V-72Q-30,-77 -25,-77H21Q26,-77 26,-72V0Z" fill="url(#f-cloth)" ${ink(2, 0.55)}/><path d="M-21,-77V0" ${ink(2.4, 0.45, '#36503f')}/><rect x="-15" y="-67" width="35" height="44" rx="3" fill="#f8efd9" ${ink(1.3, 0.45)}/><path d="M3,-27C1,-38 3,-44 3,-50" fill="none" ${ink(2.2, 0.9, '#6f9358')}/>${leaf(3, -34, 13, 4.5, -35, '#9fc27f', '#6e9a59', { veins: false, line: 1 })}${leaf(3, -31, 12, 4.5, -145, '#9fc27f', '#6e9a59', { veins: false, line: 1 })}<g transform="translate(3 -52)">${petals}<circle r="3.6" fill="#eebd55"/></g><path d="M-12,-13H16" ${ink(3, 0.9, '#e9cf93')}/><path d="M11,-77V6L15,1L19,6V-77Z" fill="#c9705a" ${ink(1.1, 0.45)}/></g>`), DEFS)
}

// ------------------------------------------------------------------ floor lamp

export const LAMP_BOX: Box = { x: -72, y: -420, w: 144, h: 436 }
/** Where its light comes from, in lamp units. */
export const LAMP_BULB: Pt = [0, -330]

export function lampArt(): string {
  let fringe = ''
  for (let i = 0; i <= 14; i++) {
    const t = (i / 14) * 2 - 1
    fringe += `M${n(t * 56)},${n(-318 + 8 * (1 - t * t))}v11`
  }
  return svgDoc(LAMP_BOX, rough(`${shadow(0, -2, 40, 8, 0.32)}<ellipse cx="0" cy="-6" rx="30" ry="8" fill="url(#f-brass)" ${ink(1.9, 0.5)}/><path d="M-4,-8L-3,-322H3L4,-8Z" fill="url(#f-brass)" ${ink(1.6, 0.5)}/><circle cx="0" cy="-150" r="7" fill="url(#f-brass)" ${ink(1.5, 0.5)}/><path d="M-32,-402C-36,-362 -46,-336 -58,-318Q0,-300 58,-318C46,-336 36,-362 32,-402Q0,-411 -32,-402Z" fill="url(#f-shade)" ${ink(2.2, 0.5)}/><path d="M-16,-406C-18,-366 -22,-334 -27,-311M16,-406C18,-366 22,-334 27,-311M0,-407V-309" fill="none" ${ink(1.4, 0.3, '#a87743')}/><path d="${fringe}" ${ink(2.6, 0.95, '#f7e6c4')}/><path d="M-58,-318Q0,-300 58,-318M-32,-402Q0,-393 32,-402" fill="none" ${ink(3.4, 0.9, '#c98a6d')}/><path d="M24,-308V-282" ${ink(1.5, 0.8, '#d6b06a')}/><circle cx="24" cy="-279" r="3.4" fill="#e3b45f" ${ink(1, 0.5)}/>`), DEFS)
}

// ------------------------------------------------------------------ wind chime

/** Origin is the wooden ring; its cord runs `drop` upwards. */
export const chimeBox = (drop: number): Box => ({ x: -40, y: -drop, w: 80, h: drop + 14 })
export const chimeArt = (drop: number) => svgDoc(chimeBox(drop), rough(`<path d="M0,${-drop}V-34M0,-34L-26,-2M0,-34L26,-2M0,-34V-2" fill="none" ${ink(2.2, 0.95, '#ead6ac')}/><ellipse cx="0" cy="0" rx="31" ry="7" fill="${WOOD.mid}" ${ink(2, 0.5)}/><ellipse cx="0" cy="-2" rx="25" ry="4.4" fill="${WOOD.light}" ${ink(1.2, 0.35)}/>`), DEFS)
/** Five tubes and, last, the leaf that catches the wind. */
export const TUBES = [-24, -13, 13, 24, 0].map((x, i) => ({ x, y: 4, len: [62, 76, 84, 70, 98][i], sail: i === 4 }))
export const TUBE_BOX: Box = { x: -14, y: -2, w: 28, h: 128 }
export function tubeArt(i: number): string {
  const { len, sail } = TUBES[i]
  return svgDoc(TUBE_BOX, sail
    ? `<path d="M0,0V${len}" ${ink(1.5, 0.9, '#d9c194')}/><circle cx="0" cy="46" r="7" fill="${WOOD.mid}" ${ink(1.5, 0.5)}/>${leaf(0, len - 8, 32, 10, 92, '#a7c98a', '#6c9a5c', { line: 1.4 })}`
    : `<path d="M0,0V14" ${ink(1.4, 0.9, '#d9c194')}/><rect x="-3.6" y="13" width="7.2" height="${len}" rx="2.6" fill="url(#f-brass)" ${ink(1.5, 0.5)}/><path d="M-1,17V${len + 6}" ${ink(1.2, 0.6, '#fff4d2')}/>`, DEFS)
}

// ------------------------------------------------------------------ pedestal

export const PEDESTAL_BOX: Box = { x: -150, y: -34, w: 300, h: 232 }

/** Origin is the centre of its top; it stands 168 units tall. */
export function pedestalArt(): string {
  let s = shadow(6, 168, 118, 17, 0.4)
  for (const d of [-1, 1]) s += `<path d="M${d * 12},118C${d * 40},122 ${d * 62},140 ${d * 84},164Q${d * 90},172 ${d * 76},171C${d * 56},154 ${d * 34},146 ${d * 8},146Z" fill="url(#f-wood)" ${ink(2, 0.5)}/>`
  s += `<path d="M-10,120C-14,140 -12,160 -14,176Q0,182 14,176C12,160 14,140 10,120Z" fill="${WOOD.mid}" ${ink(2, 0.5)}/>`
  s += `<path d="M-24,10C-24,26 -12,32 -14,42C-32,56 -34,84 -18,98C-10,104 -22,108 -24,118C-24,130 24,130 24,118C22,108 10,104 18,98C34,84 32,56 14,42C12,32 24,26 24,10Z" fill="url(#f-woodv)" ${ink(2.2, 0.5)}/>`
  s += `<path d="M-15,42Q0,48 15,42M-19,98Q0,105 19,98M-24,117Q0,124 24,117" fill="none" ${ink(1.8, 0.45)}/>`
  s += `<path d="M-116,0V12C-116,24 -60,34 0,34C60,34 116,24 116,12V0Z" fill="url(#f-front)" ${ink(2.2, 0.5)}/><ellipse rx="116" ry="21" fill="${WOOD.light}" ${ink(2.2, 0.5)}/>`
  // Lace doily spilling over the front edge.
  let edge = 'M-92,3'
  const lace: string[] = []
  const steps = 12
  const rim = (t: number): Pt => [-92 + 184 * t, 6 + Math.sin(t * Math.PI) * 44]
  for (let i = 0; i < steps; i++) {
    const [x1, y1] = rim(i / steps)
    const [x2, y2] = rim((i + 1) / steps)
    edge += `Q${n((x1 + x2) / 2 + (x1 + x2) * 0.012)},${n((y1 + y2) / 2 + 15)} ${n(x2)},${n(y2)}`
    lace.push(`<circle cx="${n((x1 + x2) / 2)}" cy="${n((y1 + y2) / 2 + 1)}" r="3" fill="#c39a70" opacity=".55"/><circle cx="${n(x2)}" cy="${n(y2 - 9)}" r="2" fill="#c39a70" opacity=".5"/>`)
  }
  s += `<path d="${edge}C92,-16 -92,-16 -92,3Z" fill="url(#f-lace)" ${ink(1.6, 0.4)}/>${lace.join('')}<path d="M-74,8Q0,42 74,8" fill="none" ${ink(1.4, 0.35, '#a98a5f')} stroke-dasharray="3 4"/>`
  return svgDoc(PEDESTAL_BOX, rough(s), DEFS)
}

// ------------------------------------------------------------------ hanging baskets

export const basketBox = (drop: number): Box => ({ x: -130, y: -drop - 10, w: 260, h: drop + 290 })

/** Origin is the rim of the pot; `drop` is how far the macramé cords rise above it. */
export function basketArt(seed: number, drop: number): string {
  const rng = makeRng(seed)
  let s = ''
  const vines: { pts: Pt[]; front: boolean }[] = []
  for (let i = 0; i < 8; i++) {
    const t = (i / 7) * 2 - 1
    const len = range(rng, 100, 232) * (1 - Math.abs(t) * 0.25)
    const x0 = t * 46
    vines.push({ front: i % 2 === 0, pts: [[x0 * 0.6, -6], [x0 * 1.25, -8 + Math.abs(t) * 6], [x0 * 1.6 + t * 12, len * 0.35], [x0 * 1.5 + range(rng, -12, 12), len * 0.7], [x0 * 1.45 + range(rng, -18, 18), len]] })
  }
  const trail = (v: { pts: Pt[] }) => {
    let out = `<path d="${curve(v.pts)}" fill="none" ${ink(3, 0.9, '#78924f')}/>`
    for (let i = 1; i < v.pts.length; i++) {
      for (let k = 0; k < 3; k++) {
        const u = k / 3
        const x = v.pts[i - 1][0] + (v.pts[i][0] - v.pts[i - 1][0]) * u
        const y = v.pts[i - 1][1] + (v.pts[i][1] - v.pts[i - 1][1]) * u
        const side = (i + k) % 2 ? 1 : -1
        const tone = rng()
        const size = range(rng, 24, 33) * (1.1 - i * 0.1)
        out += leaf(x, y, size, size * 0.42, 90 - side * range(rng, 38, 68), mixHex('#8dbb70', '#c4d992', tone), mixHex('#5a8c50', '#8caf66', tone), { veins: false, line: 1.2, bend: side * 0.2 })
      }
    }
    return out
  }
  const cords = (w: number, o: number) => `<path d="M0,${n(-drop)}L-44,-4M0,${n(-drop)}L44,-4M0,${n(-drop)}L-14,4M0,${n(-drop)}L14,4" fill="none" ${ink(w, o, w > 4 ? '#6d5236' : '#ecdab4')}/>`
  s += vines.filter((v) => !v.front).map(trail).join('')
  s += `<path d="M-48,-6C-48,46 -24,64 0,64C24,64 48,46 48,-6Z" fill="url(#f-knit)" ${ink(2.2, 0.5)}/><path d="M-46,14Q0,30 46,14M-40,34Q0,48 40,34" fill="none" ${ink(4, 0.65, '#cf8a66')}/>`
  s += `<path d="M0,64v10m-6,-8l-6,26m12,-24v30m6,-32l6,26" ${ink(2.6, 0.95, '#ecdab4')}/><circle cx="0" cy="68" r="6" fill="#ecdab4" ${ink(1.5, 0.5)}/>`
  s += cords(4.6, 0.5) + cords(2.8, 1)
  s += [-160, -140, -118, -96, -72, -48, -24].map((a, i) => leaf(((a + 90) / 90) * -14, -6, 40, 15, a, i % 2 ? '#a9cc82' : '#8dbb70', '#5f9152', { line: 1.3 })).join('')
  s += vines.filter((v) => v.front).map(trail).join('')
  return svgDoc(basketBox(drop), rough(s), DEFS)
}

// ------------------------------------------------------------------ string lights

export const bulbsOf = (l: Layout) =>
  l.swags.flatMap((sw, i) => swagPoints(sw.pts, sw.sag, i ? 46 : 62).map(([x, y]) => ({ x, y: y + 13 * sw.size, size: sw.size, back: i === 1 })))

export function lightsArt(l: Layout, pxW: number, pxH: number): string {
  let s = ''
  for (const [i, sw] of l.swags.entries()) {
    const pts = swagPoints(sw.pts, sw.sag, i ? 46 : 62)
    s += `<path d="${curve(pts)}" fill="none" ${ink(2.6 * sw.size + 0.4, 0.85, '#3d4a3a')}/>`
    for (const [x, y] of pts) {
      const k = sw.size
      s += `<g transform="translate(${n(x)} ${n(y)}) scale(${k})"><rect x="-3.6" y="-1" width="7.2" height="8" rx="2" fill="#4c5a47"/><path d="M-3.4,6C-9,11 -7.6,22 0,23C7.6,22 9,11 3.4,6Z" fill="#fff2cf" ${ink(1.5, 0.45)}/><path d="M-3.4,11q-1.6,4 0,7" fill="none" ${ink(1.6, 0.9, '#ffffff')}/></g>`
    }
  }
  return svgDoc({ x: 0, y: 0, w: l.W, h: l.H }, s, '', pxW, pxH)
}

// ------------------------------------------------------------------ shelf decor (shown where no plant sits yet)

export const DECOR_BOX: Box = { x: -62, y: -112, w: 124, h: 118 }
export const DECOR_COUNT = 8

export function decorArt(kind: number): string {
  const base = `<ellipse cx="0" cy="0" rx="44" ry="5" fill="#33211a" opacity=".25" filter="url(#blur4)"/>`
  const book = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${c}" ${ink(1.7, 0.5)}/><path d="M${x + 7},${y + 2.5}V${y + h - 2.5}M${x + w - 9},${y + 2.5}V${y + h - 2.5}" ${ink(1.6, 0.8, '#f6e6c2')}/>`
  const items = [
    // Garden books with a teacup on top.
    () => book(-40, -15, 80, 15, '#7d9b8a') + book(-34, -29, 72, 14, '#c97f6b') + book(-37, -42, 70, 13, '#e0b25e')
      + `<path d="M-16,-62H14C14,-46 6,-43 -1,-43C-8,-43 -16,-46 -16,-62Z" fill="#fbf4e4" ${ink(1.8, 0.5)}/><path d="M13,-58q10,0 7,7q-3,5 -9,4" fill="none" ${ink(2.4, 0.6)}/><ellipse cx="-1" cy="-62" rx="15" ry="3.4" fill="#a8683c" ${ink(1.4, 0.5)}/><path d="M-14,-54q13,5 26,0" fill="none" ${ink(1.8, 0.9, '#8fb0b3')}/>`,
    // Fern under a glass cloche.
    () => `<rect x="-34" y="-9" width="68" height="9" rx="4" fill="url(#f-front)" ${ink(1.8, 0.5)}/>${[-155, -132, -110, -90, -70, -48, -25].map((a) => leaf(0, -10, 44 - Math.abs(a + 90) * 0.12, 7, a, '#9cc47e', '#5f9454', { veins: false, line: 1.1 })).join('')}<path d="M-29,-9V-58C-29,-92 29,-92 29,-58V-9Z" fill="#e4f3ee" opacity=".36" ${ink(1.8, 0.55)}/><circle cx="0" cy="-89" r="5" fill="#e4f3ee" opacity=".8" ${ink(1.6, 0.5)}/><path d="M-20,-22V-56q2,-14 10,-18" fill="none" ${ink(3.4, 0.75, '#ffffff')}/>`,
    // Round cactus.
    () => `<path d="M-22,-30L-17,0H17L22,-30Z" fill="url(#f-clay)" ${ink(1.8, 0.5)}/><rect x="-25" y="-37" width="50" height="9" rx="3" fill="url(#f-clay)" ${ink(1.8, 0.5)}/><path d="M-22,-38C-32,-76 32,-76 22,-38Z" fill="#86ad72" ${ink(1.8, 0.5)}/><path d="M0,-66V-38M-11,-64Q-16,-50 -12,-38M11,-64Q16,-50 12,-38" fill="none" ${ink(1.6, 0.5, '#4f7a49')}/>${[[-15, -52], [-5, -56], [6, -50], [15, -54], [-8, -44], [10, -43]].map(([x, y]) => `<path d="M${x - 3},${y}h6M${x},${y - 3}v6" ${ink(1.1, 0.9, '#fbf4dc')}/>`).join('')}${miniFace('grumpy', 'open', 0, -15, 0.42)}<g transform="translate(3 -68)">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse transform="rotate(${a})" cy="-6" rx="3.6" ry="6" fill="#ec93a7" ${ink(0.8, 0.4)}/>`).join('')}<circle r="3" fill="#f7d489"/></g>`,
    // Two empty pots waiting.
    () => `<g transform="translate(-16 0)"><path d="M-17,-28L-13,0H13L17,-28Z" fill="url(#f-clay)" ${ink(1.7, 0.5)}/><rect x="-20" y="-36" width="40" height="9" rx="3" fill="url(#f-clay)" ${ink(1.7, 0.5)}/>${miniFace('sunny', 'closed', 0, -14, 0.36)}</g><g transform="translate(22 0) scale(.78)"><path d="M-17,-28L-13,0H13L17,-28Z" fill="#a9c3b0" ${ink(1.9, 0.5)}/><rect x="-20" y="-36" width="40" height="9" rx="3" fill="#bfd4c1" ${ink(1.9, 0.5)}/>${miniFace('shy', 'open', 0, -14, 0.36)}</g>`,
    // Jar of dried stems.
    () => `<path d="M-6,-40C-12,-72 -22,-82 -28,-98M0,-40V-106M6,-40C10,-70 18,-84 26,-94" fill="none" ${ink(1.8, 0.9, '#b99a5e')}/>${[[-28, -98], [0, -106], [26, -94], [-16, -84], [14, -86]].map(([x, y], i) => `<path d="${blob(x, y, 7, 9, makeRng(i + 3), 0.2, 7)}" fill="${['#e7b7a0', '#ecd49a', '#d89a86', '#ecd49a', '#e7b7a0'][i]}" ${ink(1.1, 0.4)}/>`).join('')}<path d="M-19,0V-32Q-19,-39 -13,-41V-47H13V-41Q19,-39 19,-32V0Z" fill="#dcebe6" opacity=".7" ${ink(1.8, 0.5)}/><path d="M-13,-42H13" ${ink(4, 1, '#c9a56b')}/><path d="M-12,-8V-30" ${ink(3, 0.7, '#ffffff')}/>`,
    // String of pearls in a cup.
    () => { let p = ''; const rng = makeRng(5); for (let i = 0; i < 7; i++) { const x = -21 + i * 7; const len = range(rng, 10, 38); p += `<path d="M${n(x)},-30Q${n(x * 1.25)},-26 ${n(x * 1.25)},${n(-30 + len)}" fill="none" ${ink(1.2, 0.7, '#6f9358')}/>`; for (let k = 0; k <= len; k += 7) p += `<circle cx="${n(x * 1.22)}" cy="${n(-32 + k)}" r="3.6" fill="${k % 2 ? '#a8cc88' : '#8db974'}" ${ink(0.9, 0.4, '#3f6238')}/>` } return `<path d="M-24,-34C-24,-6 -15,0 0,0C15,0 24,-6 24,-34Z" fill="#fbf1dc" ${ink(1.8, 0.5)}/><path d="${blob(0, -36, 25, 8, makeRng(9), 0.08)}" fill="#8db974" ${ink(1.2, 0.4)}/>${p}` },
    // Snake plant.
    () => `<path d="M-19,-30L-15,0H15L19,-30Z" fill="#e8c9a6" ${ink(1.8, 0.5)}/><rect x="-22" y="-38" width="44" height="9" rx="3" fill="#f1dabd" ${ink(1.8, 0.5)}/>${miniFace('cheeky', 'open', 0, -15, 0.42)}${[[-9, -104, 62], [8, -76, 70], [-2, -90, 78], [2, -112, 50], [5, -64, 52]].map(([x, a, len]) => leaf(x, -36, len, 7, a, '#93b98a', '#54845d', { veins: false, line: 1.4 })).join('')}`,
    // Clay bird on a stack of tins.
    () => `<rect x="-24" y="-36" width="48" height="36" rx="3" fill="#8fb0a6" ${ink(1.8, 0.5)}/><rect x="-26" y="-42" width="52" height="9" rx="3" fill="#a9c6bc" ${ink(1.7, 0.5)}/><rect x="-15" y="-26" width="30" height="17" rx="2" fill="#fbf1dc" ${ink(1.2, 0.4)}/><path d="M-9,-14C-9,-22 0,-24 0,-13C0,-24 9,-22 9,-14C6,-11 -6,-11 -9,-14Z" fill="#7fa067"/><path d="M-18,-46C-22,-66 0,-72 8,-62C16,-70 22,-60 18,-54L24,-52L17,-49C12,-41 -10,-40 -18,-46Z" fill="#e9b9a2" ${ink(1.7, 0.5)}/><path d="M-14,-54C-6,-60 4,-54 2,-48C-4,-45 -12,-47 -14,-54Z" fill="#c97f6b" opacity=".8"/><circle cx="13" cy="-59" r="1.6" fill="#4b382b"/>`,
  ]
  return svgDoc(DECOR_BOX, rough(base + items[kind % items.length]()), DEFS)
}

// ------------------------------------------------------------------ foreground leaves

export const FRONT_BOX: Box = { x: 0, y: 0, w: 380, h: 420 }

/** Out-of-focus leaves close to the viewer, bottom-left. Mirrored for the right. */
export function foregroundArt(): string {
  let s = ''
  const stems: [number, number, number][] = [[-96, 330, 58], [-74, 372, 66], [-52, 300, 60], [-30, 250, 52], [-116, 240, 48]]
  for (const [a, len, w] of stems) s += leaf(4, 430, len, w, a, '#5f9159', '#3c6b49', { line: 2.4, bend: 0.2 })
  return svgDoc(FRONT_BOX, `<g filter="url(#blur4)">${s}</g>`)
}
