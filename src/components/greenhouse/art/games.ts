/** Pieces, tiles and crates for the break games. All sit in a 100×100 box. */
import type { Kind } from '../../../games/pop-break/engine'
import { blob, ink, leaf, lin, n, rad, svgDoc, type Box } from './kit'
import { makeRng } from '../../../utils/rng'
import { mixHex } from '../../../utils/color'

const BOX: Box = { x: 0, y: 0, w: 100, h: 100 }
const face = (x: number, y: number, k = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-13,0q4,4 8,0M5,0q4,4 8,0" fill="none" ${ink(2.4, 0.8)}/><path d="M-3,5.5q3,3 6,0" fill="none" ${ink(2, 0.75)}/><ellipse cx="-17" cy="5" rx="4.5" ry="2.8" fill="#e8796c" opacity=".45"/><ellipse cx="17" cy="5" rx="4.5" ry="2.8" fill="#e8796c" opacity=".45"/></g>`
const shade = (y = 88, rx = 26) => `<ellipse cx="50" cy="${y}" rx="${rx}" ry="5" fill="#4a3322" opacity=".2"/>`

export function tileArt(kind: Kind): string {
  const defs = [
    rad('t-seed', [[0, '#e3b27d'], [0.7, '#c08a56'], [1, '#9a6739']], 0.38, 0.3, 0.8),
    rad('t-petal', [[0, '#fde3e4'], [0.6, '#f5acb8'], [1, '#e27f95']], 0.45, 0.25, 0.85),
    rad('t-dew', [[0, '#f0fbff'], [0.5, '#a9d8ee'], [1, '#6aaed3']], 0.4, 0.3, 0.8),
    lin('t-leaf', [[0, '#b6d68c'], [1, '#6fa05b']]),
    rad('t-sun', [[0, '#fff1b0'], [0.6, '#fbcf5a'], [1, '#eda93a']], 0.42, 0.32, 0.75),
  ].join('')
  let s = ''
  if (kind === 'seed') s = `<path d="M50,16C73,22 82,48 76,66C71,82 60,87 50,87C40,87 29,82 24,66C18,48 27,22 50,16Z" fill="url(#t-seed)" ${ink(2.6, 0.55)}/><path d="M50,18C44,34 43,42 45,48M37,28C32,38 31,46 32,52M63,28C68,38 69,46 68,52" fill="none" ${ink(2, 0.5, '#f4d9b0')}/>${face(50, 64)}`
  if (kind === 'petal') s = `${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a} 50 52)" d="M50,52C32,44 30,16 43,14Q50,20 57,14C70,16 68,44 50,52Z" fill="url(#t-petal)" ${ink(2.3, 0.45, '#8d3b52')}/>`).join('')}<circle cx="50" cy="52" r="19" fill="#fff0d2" ${ink(2, 0.4)}/>${face(50, 50, 0.86)}`
  if (kind === 'dew') s = `<path d="M50,11C60,31 79,45 79,63C79,79 66,89 50,89C34,89 21,79 21,63C21,45 40,31 50,11Z" fill="url(#t-dew)" ${ink(2.6, 0.5, '#2f5f7e')}/><path d="M34,56C35,46 41,39 46,32" fill="none" ${ink(5, 0.85, '#ffffff')}/>${face(50, 66)}`
  if (kind === 'leaf') s = `<path d="M20,80C12,40 36,14 82,16C88,62 62,90 24,78Z" fill="url(#t-leaf)" ${ink(2.6, 0.5, '#2f4a33')}/><path d="M16,86C32,66 52,44 74,26M40,60L38,40M52,48L52,30M42,60L60,64M54,46L72,48" fill="none" ${ink(2.2, 0.7, '#f1f6d6')}/>${face(51, 57, 0.92)}`
  if (kind === 'sun') s = `${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36} 50 50)" d="M44,22Q50,4 56,22Z" fill="#f6bd48" ${ink(2, 0.45)}/>`).join('')}<circle cx="50" cy="50" r="29" fill="url(#t-sun)" ${ink(2.5, 0.5)}/>${face(50, 49)}`
  return svgDoc(BOX, s, defs)
}

export function pieceArt(tier: 0 | 1 | 2, accent: string): string {
  const defs = lin('s-soil', [[0, '#8b6148'], [1, '#5e3f2d']]) + rad('s-seed', [[0, '#e3b27d'], [0.7, '#c08a56'], [1, '#94602f']], 0.38, 0.3, 0.8)
    + lin('s-pot', [[0, '#c0714c'], [0.28, '#e79c76'], [0.65, '#cb7a55'], [1, '#95522f']], 0, 0, 1, 0) + lin('s-bud', [[0, mixHex(accent, '#ffffff', 0.4)], [1, accent]])
  if (tier === 0) return svgDoc(BOX, `${shade()}<path d="M50,22C70,26 79,48 74,66C70,81 60,86 50,86C40,86 30,81 26,66C21,48 30,26 50,22Z" fill="url(#s-seed)" ${ink(2.6, 0.55)}/><path d="M50,24C45,38 44,44 46,50M38,33C34,42 33,48 34,54M62,33C66,42 67,48 66,54" fill="none" ${ink(2, 0.5, '#f4d9b0')}/>${face(50, 66)}`, defs)
  if (tier === 1) return svgDoc(BOX, `${shade(86, 32)}<path d="M50,72C49,56 50,48 50,38" fill="none" ${ink(7, 0.5, '#2f4a33')}/><path d="M50,72C49,56 50,48 50,38" fill="none" ${ink(4.6, 1, '#8fb566')}/>${leaf(50, 42, 34, 14, -152, '#a9cc7e', '#6f9e57', { line: 2 })}${leaf(50, 42, 34, 14, -28, '#b9d88b', '#7fae62', { line: 2 })}<path d="${blob(50, 76, 33, 12, makeRng(4), 0.06)}" fill="url(#s-soil)" ${ink(2.4, 0.5)}/><circle cx="36" cy="74" r="1.8" fill="#b58d6d"/><circle cx="62" cy="78" r="1.8" fill="#b58d6d"/><circle cx="52" cy="72" r="1.4" fill="#b58d6d"/>`, defs)
  return svgDoc(BOX, `${shade(92, 24)}<path d="M50,64C50,54 50,48 50,42" fill="none" ${ink(7, 0.5, '#2f4a33')}/><path d="M50,64C50,54 50,48 50,42" fill="none" ${ink(4.6, 1, '#8fb566')}/>${leaf(50, 60, 30, 11, -160, '#a9cc7e', '#6f9e57', { line: 1.8 })}${leaf(50, 60, 30, 11, -20, '#b9d88b', '#7fae62', { line: 1.8 })}
    <path d="M38,34C36,18 44,10 50,6C56,10 64,18 62,34C60,42 40,42 38,34Z" fill="url(#s-bud)" ${ink(2.3, 0.5)}/><path d="M50,8C46,18 46,26 50,34C54,26 54,18 50,8Z" fill="#fff" opacity=".35"/><path d="M50,46C36,45 34,34 38,27Q43,32 50,34Q57,32 62,27C66,34 64,45 50,46Z" fill="#86ad63" ${ink(2.2, 0.5, '#2f4a33')}/>
    <path d="M32,66L37,91Q50,95 63,91L68,66Z" fill="url(#s-pot)" ${ink(2.4, 0.5)}/><rect x="28" y="60" width="44" height="10" rx="3.5" fill="url(#s-pot)" ${ink(2.4, 0.5)}/>${face(50, 78, 0.66)}`, defs)
}

/** Harvest crate: apples-and-petals produce box with a gingham lining. */
export function crateArt(accent: string): string {
  const box: Box = { x: 0, y: 0, w: 200, h: 170 }
  const rng = makeRng(14)
  let top = ''
  for (const [x, y, r] of [[52, 66, 17], [84, 56, 20], [118, 55, 19], [148, 66, 17], [100, 70, 16], [68, 74, 14], [134, 74, 14]]) {
    top += `<g transform="translate(${x} ${y})">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse transform="rotate(${n(a + rng() * 20)})" cy="${n(-r * 0.55)}" rx="${n(r * 0.42)}" ry="${n(r * 0.6)}" fill="${mixHex(accent, '#ffffff', rng() * 0.55)}" ${ink(1.4, 0.35)}/>`).join('')}<circle r="${n(r * 0.28)}" fill="#fbdc8c" ${ink(1.2, 0.4)}/></g>`
  }
  const leaves = [[30, 72, -160], [40, 56, -130], [100, 40, -95], [160, 56, -50], [170, 72, -20], [72, 48, -115], [128, 44, -66]].map(([x, y, a]) => leaf(x, y, 34, 12, a, '#a3c67d', '#6b9a57', { line: 1.6 })).join('')
  const slat = (y: number) => `<rect x="24" y="${y}" width="152" height="24" rx="4" fill="url(#k-wood)" ${ink(2.4, 0.5)}/><path d="M36,${y + 9}q30,-3 58,0M104,${y + 15}q26,3 58,0" fill="none" ${ink(1.5, 0.3, '#7d4f2d')}/>`
  return svgDoc(box, `<ellipse cx="100" cy="154" rx="84" ry="9" fill="#4a3322" opacity=".24"/>${leaves}${top}<path d="M22,82Q100,98 178,82V92Q100,108 22,92Z" fill="#f6ead0" ${ink(1.8, 0.4)}/>${slat(90)}${slat(118)}<rect x="18" y="82" width="15" height="68" rx="4" fill="#cf9860" ${ink(2.4, 0.5)}/><rect x="167" y="82" width="15" height="68" rx="4" fill="#cf9860" ${ink(2.4, 0.5)}/><path d="M80,100h40a4,4 0 0 1 4,4v22a4,4 0 0 1 -4,4h-40a4,4 0 0 1 -4,-4v-22a4,4 0 0 1 4,-4Z" fill="#fbf3e2" ${ink(1.8, 0.45)}/>${face(100, 113, 0.95)}`, lin('k-wood', [[0, '#e3b47c'], [1, '#bb8450']]))
}
