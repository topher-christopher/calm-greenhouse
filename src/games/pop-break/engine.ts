/**
 * Cluster-Pop Harvest: tap connected groups, let the rest tumble down. The crate
 * holds a fixed number of extra tiles, so the tray always empties.
 */
import { pick, type Rng } from '../../utils/rng'

export const COLS = 6
export const ROWS = 5
export const KINDS = ['seed', 'petal', 'dew', 'leaf', 'sun'] as const
export type Kind = (typeof KINDS)[number]
export interface Tile { id: number; kind: Kind }
export type Cell = [col: number, row: number]

export interface PopState {
  /** Columns, each listed from the bottom up. */
  cols: Tile[][]
  reserve: Kind[]
  score: number
  pops: number
  nextId: number
}

export const MEGA = 7
export const LONE_BONUS = 15
/** ×1, ×1.5, ×2 … up to ×5: every pop raises it, so big clusters are worth saving. */
export const multiplier = (pops: number) => Math.min(5, 1 + pops * 0.5)
export const scoreFor = (count: number, pops: number) => Math.round(count * count * 5 * multiplier(pops))

/** No kind may take over the opening tray. */
const MAX_OF_KIND = 9

export function createPop(drops: number, rng: Rng): PopState {
  let nextId = 1
  const cols: Tile[][] = Array.from({ length: COLS }, () => [])
  const used: Record<Kind, number> = { seed: 0, petal: 0, dew: 0, leaf: 0, sun: 0 }
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const near = [cols[c][r - 1], cols[c - 1]?.[r]].filter(Boolean) as Tile[]
      const open = KINDS.filter((k) => used[k] < MAX_OF_KIND)
      const friend = near.length && rng() < 0.34 ? pick(rng, near).kind : null
      const kind = friend && used[friend] < MAX_OF_KIND ? friend : pick(rng, open)
      used[kind]++
      cols[c].push({ id: nextId++, kind })
    }
  }
  const reserve: Kind[] = []
  for (let i = 0; i < drops * 2; i++) reserve.push(i && rng() < 0.3 ? reserve[i - 1] : pick(rng, KINDS))
  const s: PopState = { cols, reserve, score: 0, pops: 0, nextId }
  if (!largestGroup(s).length) cols[0][1].kind = cols[0][0].kind
  return s
}

export function groupAt(s: PopState, col: number, row: number): Cell[] {
  const kind = s.cols[col]?.[row]?.kind
  if (!kind) return []
  const seen = new Set<string>()
  const out: Cell[] = []
  const stack: Cell[] = [[col, row]]
  while (stack.length) {
    const [c, r] = stack.pop()!
    const key = `${c},${r}`
    if (seen.has(key) || s.cols[c]?.[r]?.kind !== kind) continue
    seen.add(key)
    out.push([c, r])
    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1])
  }
  return out
}

export function largestGroup(s: PopState): Cell[] {
  let best: Cell[] = []
  s.cols.forEach((col, c) => col.forEach((_, r) => { const g = groupAt(s, c, r); if (g.length > best.length) best = g }))
  return best.length > 1 ? best : []
}
export const isOver = (s: PopState) => largestGroup(s).length === 0
export const tilesLeft = (s: PopState) => s.cols.reduce((t, c) => t + c.length, 0)

export function pop(s: PopState, col: number, row: number): { state: PopState; count: number; gained: number } | null {
  const group = groupAt(s, col, row)
  if (group.length < 2) return null
  const gone = new Set(group.map(([c, r]) => s.cols[c][r].id))
  let cols = s.cols.map((c) => c.filter((t) => !gone.has(t.id)))
  const reserve = [...s.reserve]
  let nextId = s.nextId
  let fresh: Cell | null = null
  for (let r = 0; r < ROWS && reserve.length; r++) {
    for (let c = 0; c < COLS && reserve.length; c++) {
      if (cols[c].length !== r) continue
      cols[c].push({ id: nextId++, kind: reserve.shift()! })
      fresh = [c, r]
    }
  }
  // Once the crate is empty, close gaps so separated tiles can still meet.
  if (!reserve.length) cols = [...cols.filter((c) => c.length), ...cols.filter((c) => !c.length)]
  const gained = scoreFor(group.length, s.pops)
  const state: PopState = { cols, reserve, score: s.score + gained, pops: s.pops + 1, nextId }
  // While the crate still has tiles, a dead tray is nudged back to life.
  if (reserve.length && fresh && isOver(state)) {
    const [c, r] = fresh
    const friend = cols[c][r - 1] ?? cols[c - 1]?.[r] ?? cols[c + 1]?.[r]
    if (friend) cols[c][r] = { ...cols[c][r], kind: friend.kind }
  }
  return { state, count: group.length, gained }
}
