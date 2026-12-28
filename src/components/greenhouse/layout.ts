/**
 * Composes the greenhouse for any screen. The scene has its own units (landscape
 * is always 1000 tall, portrait always 900 wide) and a one-point perspective, so
 * the room is re-staged per aspect ratio rather than cropped.
 */
import { clamp } from '../../utils/color'
import type { Box, Pt } from './art/kit'

export interface Slot { x: number; y: number; scale: number }
export interface Plank { x: number; y: number; w: number; hung: boolean }

export interface Layout {
  W: number
  H: number
  portrait: boolean
  cx: number
  /** Vanishing point height. */
  vp: number
  /** Back wall: half width, floor line, knee-wall top, arch spring line, arch apex. */
  hw: number
  floor: number
  knee: number
  spring: number
  apex: number
  /** Pedestal top (where the hero pot stands), its base, and the hero scale. */
  pedestalTop: number
  pedestalBase: number
  heroScale: number
  planks: Plank[]
  /** Shelf positions, in the order they fill up. */
  slots: Slot[]
  /** Bottom-centre anchors for floor furniture. */
  chair: { x: number; y: number; scale: number }
  bench: { x: number; y: number; scale: number }
  baskets: { x: number; y: number; scale: number }[]
  /** Side table with the tea and the album. */
  table: { x: number; y: number; scale: number }
  lamp: { x: number; y: number; scale: number } | null
  /** Hangs from the ceiling on a cord as long as its y. */
  chime: { x: number; y: number; scale: number } | null
  /** String-light swags: anchor points and how far each span droops. */
  swags: { pts: Pt[]; sag: number; size: number }[]
  lantern: Pt
}

export function makeLayout(vw: number, vh: number, dockPx: number): Layout {
  const aspect = clamp(vw / Math.max(1, vh), 0.4, 2.4)
  const portrait = aspect < 1
  const W = portrait ? 900 : 1000 * aspect
  const H = portrait ? 900 / aspect : 1000
  const cx = W / 2

  if (!portrait) {
    const hw = clamp(W * 0.255, 300, 400)
    const side = Math.min(cx - 176, 575)
    const L = cx - side
    const R = cx + side
    const wide = clamp(side * 0.54, 230, 306)
    const plank = (x: number, y: number, hung: boolean): Plank => ({ x: x - wide / 2, y, w: wide, hung })
    const planks = [plank(L, 352, false), plank(L, 520, false), plank(L, 690, false), plank(R, 312, true), plank(R, 478, true)]
    const slots: Slot[] = []
    const cols = wide > 265 ? 3 : 2
    // Nearest the middle of the room first, so early harvests are easy to see.
    const order = [1, 4, 3, 0, 2]
    for (let c = 0; c < cols; c++) {
      for (const i of order) {
        const p = planks[i]
        const inward = p.x + p.w / 2 < cx ? cols - 1 - c : c
        slots.push({ x: p.x + (p.w * (inward + 0.5)) / cols, y: p.y, scale: 0.33 })
      }
    }
    return {
      W, H, portrait, cx, vp: 430, hw, floor: 762, knee: 640, spring: 372, apex: 92,
      pedestalTop: 712, pedestalBase: 880, heroScale: 1.02, planks, slots,
      chair: { x: R + 4, y: 912, scale: 0.98 },
      bench: { x: L, y: 900, scale: wide / 306 },
      baskets: [{ x: cx - hw * 0.8, y: 168, scale: 0.9 }, { x: cx + hw * 0.8, y: 138, scale: 0.82 }],
      table: { x: (cx + 126 + R - 186) / 2, y: 918, scale: 1 },
      lamp: { x: R - 164, y: 886, scale: 0.92 },
      chime: { x: L + wide / 2 - 34, y: 104, scale: 0.92 },
      swags: [
        { pts: [[-30, 150], [cx - hw * 1.12, 44], [cx, 6], [cx + hw * 1.12, 44], [W + 30, 150]], sag: 74, size: 1 },
        { pts: [[cx - hw, 388], [cx, 356], [cx + hw, 388]], sag: 52, size: 0.66 },
      ],
      lantern: [L + wide * 0.3, 776],
    }
  }

  const dock = dockPx * (W / vw)
  const tall = clamp((H - 1200) / 750, 0, 1)
  const base = Math.min(H - dock - 26, H * 0.79)
  const top = base - 168
  const heroTop = top - 440
  const vp = heroTop + 230
  const hw = 306
  const floor = base - 104
  const spring = heroTop + 120 - tall * 40
  const apex = Math.max(96, spring - 250 - tall * 60)
  const wide = 232
  const gap = 176
  const planks: Plank[] = []
  const rows = tall > 0.4 ? 4 : 3
  for (let r = 0; r < rows; r++) {
    const y = top - 6 - r * gap
    planks.push({ x: 14, y, w: wide, hung: true })
    if (r > 0) planks.push({ x: W - 14 - wide, y: y + 34, w: wide, hung: true })
  }
  const slots: Slot[] = []
  for (const c of [1, 0]) {
    for (const p of [...planks].sort((a, b) => Math.abs(a.y - top + gap) - Math.abs(b.y - top + gap))) {
      const col = p.x < cx ? c : 1 - c
      slots.push({ x: p.x + (p.w * (col + 0.5)) / 2, y: p.y, scale: 0.345 })
    }
  }
  const topPlank = Math.min(...planks.map((p) => p.y))
  return {
    W, H, portrait, cx, vp, hw, floor, knee: floor - 118, spring, apex,
    pedestalTop: top, pedestalBase: base, heroScale: 0.98, planks, slots,
    chair: { x: W - 150, y: base + 58 + tall * 26, scale: 0.86 },
    bench: { x: 142, y: base + 34 + tall * 16, scale: 0.8 },
    baskets: tall > 0.4
      ? [{ x: 148, y: topPlank - 330, scale: 0.86 }, { x: W - 148, y: topPlank - 300, scale: 0.8 }]
      : [{ x: cx - 176, y: 74, scale: 0.62 }, { x: cx + 184, y: 56, scale: 0.58 }],
    table: { x: cx + 158, y: base + 74, scale: 0.86 },
    lamp: null,
    chime: tall > 0.4 ? null : { x: 120, y: 150, scale: 0.9 },
    swags: [
      { pts: [[-30, apex + 90], [cx - 40, Math.max(10, apex - 70)], [W + 30, apex + 90]], sag: 84, size: 1 },
      { pts: [[cx - hw, spring + 16], [cx, spring - 22], [cx + hw, spring + 16]], sag: 48, size: 0.72 },
    ],
    lantern: [70, base - 96],
  }
}

/** Evenly spaced points along a drooping string of lights. */
export function swagPoints(pts: Pt[], sag: number, spacing: number): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]]
    const count = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / spacing))
    for (let k = i === 0 ? 0 : 1; k <= count; k++) {
      const t = k / count
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)])
    }
  }
  return out
}

export const heroBoxes = (l: Layout): { foliage: Box; pot: Box; soil: Pt } => {
  const k = l.heroScale
  const soil: Pt = [l.cx, l.pedestalTop - 110 * k]
  return {
    soil,
    foliage: { x: soil[0] - 165 * k, y: soil[1] - 325 * k, w: 330 * k, h: 340 * k },
    pot: { x: soil[0] - 95 * k, y: soil[1] - 22 * k, w: 190 * k, h: 152 * k },
  }
}
