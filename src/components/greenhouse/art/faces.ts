/** Pot faces: seven personalities, each with open, closed, peeking and happy eyes. */
import type { Temper } from '../../../types'
import { INK, ink, n, svgDoc, type Box } from './kit'

export type Eyes = 'open' | 'closed' | 'peek' | 'joy'

/** Same origin as the pot: (0, 0) is the middle of the soil. */
export const FACE_BOX: Box = { x: -62, y: 20, w: 124, h: 84 }
const MID = 56

const dot = (x: number, y: number, r = 4.6, gx = 1.4) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${INK}"/><circle cx="${n(x + gx)}" cy="${n(y - 1.6)}" r="${n(r * 0.36)}" fill="#fff"/>`
const lid = (x: number, y = 52) => `<path d="M${n(x - 7)},${y}q7,6.5 14,0" fill="none" ${ink(2.8, 0.88)}/>`
const arch = (x: number) => `<path d="M${n(x - 7)},55q7,-8.5 14,0" fill="none" ${ink(3, 0.9)}/>`
const line = (d: string, w = 2.5) => `<path d="${d}" fill="none" ${ink(w, 0.85)}/>`
const cheeks = (x = 31, y = 62, rx = 7.4, o = 0.42) => [-x, x].map((cx) => `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${n(rx * 0.62)}" fill="#e8796c" opacity="${o}"/>`).join('')

const X = 18
/** Open eyes, brows and mouth for each temper. Closed eyes keep the brows and mouth, so a grumpy pot sleeps grumpily. */
const LOOKS: Record<Temper, { eyes: string; extra?: string; mouth: string; blush: string }> = {
  sunny: { eyes: dot(-X, 51) + dot(X, 51), mouth: `<path d="M-7,59q7,10 14,0Z" fill="#a8473f" ${ink(2, 0.85)}/>`, blush: cheeks() },
  sleepy: { eyes: lid(-X) + lid(X), mouth: `<ellipse cx="0" cy="63" rx="3" ry="3.4" fill="#8a4038" ${ink(1.6, 0.7)}/>`, blush: cheeks() },
  grumpy: { eyes: dot(-X, 53, 4.2) + dot(X, 53, 4.2), extra: line('M-27,42L-12,47M27,42L12,47', 3.2), mouth: line('M-7,66q7,-7 14,0', 2.7), blush: cheeks(32, 63, 6, 0.3) },
  shy: { eyes: dot(-X + 4, 53, 4.2, 2) + dot(X + 4, 53, 4.2, 2), extra: line('M-22,43q5,-3 9,-1M16,42q5,-2 9,1', 1.9), mouth: line('M-1,63q3,2.6 6,0', 2.3), blush: `${cheeks(30, 63, 10, 0.55)}${line('M-34,61l-2,4M-29,61l-2,4M28,61l-2,4M33,61l-2,4', 1.2)}` },
  dreamy: { eyes: [-X, X].map((x) => `<ellipse cx="${x}" cy="50" rx="5.6" ry="6.6" fill="${INK}"/><circle cx="${x + 1.8}" cy="47" r="2.3" fill="#fff"/><circle cx="${x - 2}" cy="53" r="1.1" fill="#fff"/>`).join(''), mouth: line('M-5,62q5,4 10,0', 2.3), blush: cheeks() },
  cheeky: { eyes: dot(-X, 51) + line('M11,51l12,-3M11,51l11,4', 2.8), extra: line('M-25,41q7,-4 13,0', 2.2), mouth: `<path d="M1,64c0,8 9,8 8,-1Z" fill="#e58a86" ${ink(1.5, 0.7)}/>${line('M-8,61q9,6 18,-1', 2.5)}`, blush: cheeks() },
  curious: { eyes: dot(-X, 50, 5.4) + dot(X, 50, 5.4), extra: line('M-24,40q6,-4 11,-2M13,36q6,-3 11,1', 2.1), mouth: `<circle cx="0" cy="64" r="3.6" fill="#8a4038" ${ink(1.7, 0.75)}/>`, blush: cheeks(32, 62, 6.4, 0.36) },
}

export function face(temper: Temper, eyes: Eyes, scale = 1): string {
  const look = LOOKS[temper]
  const drawn = eyes === 'open' ? look.eyes
    : eyes === 'closed' ? lid(-X) + lid(X)
      : eyes === 'joy' ? arch(-X) + arch(X)
        : dot(-X, 52, 4) + `<path d="M${-X - 7},47h14" ${ink(2.8, 0.88)}/>` + lid(X)
  const mouth = eyes === 'joy' ? LOOKS.sunny.mouth : look.mouth
  return `<g transform="translate(0 ${MID}) scale(${scale}) translate(0 ${-MID})">${look.blush}${drawn}${eyes === 'joy' ? '' : look.extra ?? ''}${mouth}</g>`
}
export const faceArt = (temper: Temper, eyes: Eyes, scale: number) => svgDoc(FACE_BOX, face(temper, eyes, scale))

/** A little face for pots that were never sown, centred on (x, y). */
export const miniFace = (temper: Temper, eyes: Eyes, x: number, y: number, k: number) => `<g transform="translate(${n(x)} ${n(y - MID * k)}) scale(${k})">${face(temper, eyes)}</g>`
