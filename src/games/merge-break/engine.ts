/**
 * Closed-Loop Merge: a finite potting puzzle that always ends in a bloom.
 *
 * Why closure is guaranteed: a Seed is worth 1, a Sprout 2, a Bud 4, a Bloom 8,
 * and merging a pair never changes the total. If nothing can merge and no drops
 * remain, there is at most one Seed, one Sprout and one Bud left: 7 at most. So
 * any crate worth 8 or more must produce a Potted Bloom, whatever order is played.
 */
import { shuffle, type Rng } from '../../utils/rng'

export const COLS = 5
export const ROWS = 4
export const SHELF = 2
export const TIERS = ['Seed', 'Sprout', 'Bud', 'Potted Bloom'] as const
export type Tier = 0 | 1 | 2 | 3
const VALUE = [1, 2, 4, 8]
/** Short flow sessions earn few drops, so their tray starts part-grown. */
const MIN_PIECES = 5

export interface Piece { id: number; tier: Tier }
export interface Loc { zone: 'tray' | 'shelf'; i: number }
export interface MergeState { tray: (Piece | null)[]; shelf: (Piece | null)[]; queue: Tier[]; nextId: number }

export function createMerge(drops: number, rng: Rng): MergeState {
  const count = Math.max(drops, MIN_PIECES)
  // Split one whole bloom (8) into pieces until there is one per drop.
  const parts = [8]
  while (parts.length < Math.min(count, 8)) {
    const big = parts.map((v, i) => [v, i]).filter(([v]) => v > 1)
    const most = Math.max(...big.map(([v]) => v))
    const pool = rng() < 0.7 ? big.filter(([v]) => v === most) : big
    const [v, i] = pool[Math.floor(rng() * pool.length)]
    parts.splice(i, 1, v / 2, v / 2)
  }
  while (parts.length < count) parts.push(rng() < 0.4 ? 2 : 1)
  let pieces = shuffle(rng, parts.map((v) => VALUE.indexOf(v) as Tier))
  const starters = count - drops
  if (starters > 0) pieces = [...pieces].sort((a, b) => a - b)
  const state: MergeState = { tray: Array(COLS * ROWS).fill(null), shelf: Array(SHELF).fill(null), queue: pieces.slice(0, drops), nextId: 1 }
  const spots = shuffle(rng, [6, 7, 8, 11, 12, 13])
  pieces.slice(drops).forEach((tier, i) => { state.tray[spots[i]] = { id: state.nextId++, tier } })
  return state
}

const get = (s: MergeState, l: Loc) => s[l.zone][l.i]
const put = (s: MergeState, l: Loc, p: Piece | null): MergeState => ({ ...s, [l.zone]: s[l.zone].map((q, i) => (i === l.i ? p : q)) })
export const sameLoc = (a: Loc | null, b: Loc | null) => !!a && !!b && a.zone === b.zone && a.i === b.i

/** Plants the next drop in an empty cell. */
export function plantDrop(s: MergeState, cell: number): MergeState | null {
  if (!s.queue.length || s.tray[cell]) return null
  const [tier, ...queue] = s.queue
  return { ...put(s, { zone: 'tray', i: cell }, { id: s.nextId, tier }), queue, nextId: s.nextId + 1 }
}

export type Move = { state: MergeState; kind: 'merge' | 'move'; tier: Tier }

export function move(s: MergeState, from: Loc, to: Loc): Move | null {
  const a = get(s, from)
  const b = get(s, to)
  if (!a || sameLoc(from, to)) return null
  if (!b) return { state: put(put(s, from, null), to, a), kind: 'move', tier: a.tier }
  if (a.tier !== b.tier || a.tier === 3) return null
  const tier = (a.tier + 1) as Tier
  return { state: { ...put(put(s, from, null), to, { id: s.nextId, tier }), nextId: s.nextId + 1 }, kind: 'merge', tier }
}

const all = (s: MergeState): { loc: Loc; piece: Piece }[] =>
  (['tray', 'shelf'] as const).flatMap((zone) => s[zone].flatMap((piece, i) => (piece ? [{ loc: { zone, i }, piece }] : [])))

/** The best matching pair to hint at, highest tier first. */
export function findPair(s: MergeState): [Loc, Loc] | null {
  const pieces = all(s)
  for (const tier of [2, 1, 0]) {
    const match = pieces.filter((p) => p.piece.tier === tier)
    if (match.length > 1) return [match[0].loc, match[1].loc]
  }
  return null
}

export const hasBloom = (s: MergeState) => all(s).some((p) => p.piece.tier === 3)
export const isOver = (s: MergeState) => hasBloom(s) || (!s.queue.length && !findPair(s))
export const worth = (s: MergeState) => all(s).reduce((t, p) => t + VALUE[p.piece.tier], 0) + s.queue.reduce((t: number, q) => t + VALUE[q], 0)
