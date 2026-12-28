import { describe, expect, it } from 'vitest'
import { makeRng, pick } from '../utils/rng'
import * as merge from './merge-break/engine'
import * as popGame from './pop-break/engine'

describe('Closed-Loop Merge always closes', () => {
  it('reaches a Potted Bloom under 6,000 random playthroughs of every crate size', () => {
    for (let drops = 1; drops <= 10; drops++) {
      for (let seed = 0; seed < 600; seed++) {
        const rng = makeRng(seed * 31 + drops)
        let s = merge.createMerge(drops, rng)
        expect(s.queue.length).toBe(drops)
        const total = merge.worth(s)
        expect(total).toBeGreaterThanOrEqual(8)
        expect(merge.hasBloom(s)).toBe(false)
        let guard = 0
        while (!merge.isOver(s) && guard++ < 200) {
          const pair = merge.findPair(s)
          const empty = s.tray.flatMap((p, i) => (p ? [] : [i]))
          if (s.queue.length && (!pair || rng() < 0.6)) s = merge.plantDrop(s, pick(rng, empty))!
          else if (pair) s = merge.move(s, pair[0], pair[1])!.state
        }
        expect(merge.hasBloom(s)).toBe(true)
      }
    }
  })
  it('merges only matching pairs and stashes spares', () => {
    const s = { tray: [{ id: 1, tier: 0 as const }, { id: 2, tier: 0 as const }, { id: 3, tier: 1 as const }, ...Array(17).fill(null)], shelf: [null, null], queue: [], nextId: 4 }
    const at = (i: number) => ({ zone: 'tray' as const, i })
    expect(merge.move(s, at(0), at(2))).toBeNull()
    expect(merge.move(s, at(0), at(1))!.state.tray[1]).toMatchObject({ tier: 1 })
    const stash = merge.move(s, at(0), { zone: 'shelf', i: 1 })!.state
    expect(stash.shelf[1]).toMatchObject({ id: 1 })
    expect(merge.findPair(stash)).not.toBeNull()
  })
})

describe('Cluster-Pop Harvest never soft-locks', () => {
  it('always runs the crate dry and ends', () => {
    let pops = 0
    for (let seed = 0; seed < 1500; seed++) {
      const rng = makeRng(seed)
      const drops = 1 + (seed % 10)
      let s = popGame.createPop(drops, rng)
      expect(popGame.isOver(s)).toBe(false)
      for (const k of popGame.KINDS) expect(s.cols.flat().filter((t) => t.kind === k).length).toBeLessThanOrEqual(10)
      let guard = 0
      while (!popGame.isOver(s) && guard++ < 100) {
        const options: popGame.Cell[] = []
        s.cols.forEach((col, c) => col.forEach((_, r) => popGame.groupAt(s, c, r).length > 1 && options.push([c, r])))
        const before = popGame.tilesLeft(s) + s.reserve.length
        const res = popGame.pop(s, ...pick(rng, options))!
        s = res.state
        expect(popGame.tilesLeft(s) + s.reserve.length).toBe(before - res.count)
        expect(s.cols.every((c) => c.length <= popGame.ROWS)).toBe(true)
        pops++
      }
      expect(popGame.isOver(s)).toBe(true)
      expect(s.reserve.length).toBe(0)
    }
    expect(pops / 1500).toBeGreaterThan(8)
  })
  it('rewards saving a big cluster', () => {
    expect(popGame.scoreFor(8, 6)).toBeGreaterThan(popGame.scoreFor(4, 6) * 3)
    expect(popGame.multiplier(0)).toBe(1)
    expect(popGame.multiplier(50)).toBe(5)
  })
})
