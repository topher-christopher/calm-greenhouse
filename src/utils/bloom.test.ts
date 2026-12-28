import { describe, expect, it } from 'vitest'
import type { Plant } from '../types'
import { countDay, dayKey, daysLeft, fadeLevel, freePlace, isFinished, isThirsty } from './bloom'

const at = (d: number, h = 12) => new Date(2026, 2, d, h).getTime()
const tulip = (over: Partial<Plant> = {}): Plant => ({
  id: 'p', species: 'tulip', minutes: 25, category: null, intent: '', earnedAt: at(1), isTest: false, via: 'auto',
  place: 0, tended: 0, days: 0, lastDay: '', wateredOn: '', waterings: 0, ...over,
})

describe('bloom', () => {
  it('counts each day once and never counts days away', () => {
    let p = countDay(tulip(), at(1))
    expect(countDay(p, at(1, 23))).toBe(p)
    p = countDay(p, at(20))
    expect(p.days).toBe(2)
    expect(daysLeft(p)).toBe(8)
  })
  it('blooms through its whole last day, then waits', () => {
    let p = tulip()
    for (let d = 1; d <= 10; d++) p = countDay(p, at(d))
    expect(daysLeft(p)).toBe(0)
    expect(isFinished(p, at(10, 23))).toBe(false)
    expect(isFinished(p, at(11))).toBe(true)
    expect(countDay(p, at(25))).toBe(p)
    expect(isFinished({ ...p, pressedAt: at(11) }, at(12))).toBe(false)
  })
  it('fades gently towards the end', () => {
    const levels = Array.from({ length: 11 }, (_, days) => fadeLevel(tulip({ days, lastDay: dayKey(at(9)) }), at(9)))
    expect(levels).toEqual([0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2])
    expect(fadeLevel(tulip({ days: 10, lastDay: dayKey(at(9)) }), at(10))).toBe(3)
  })
  it('asks for water once a day, and not after the last bloom', () => {
    expect(isThirsty(tulip(), at(3))).toBe(true)
    expect(isThirsty(tulip({ wateredOn: dayKey(at(3)) }), at(3, 22))).toBe(false)
    expect(isThirsty(tulip({ wateredOn: dayKey(at(3)) }), at(4, 6))).toBe(true)
    expect(isThirsty(tulip({ days: 10 }), at(4))).toBe(false)
  })
  it('reuses the place a pressed plant leaves', () => {
    expect(freePlace([tulip({ place: 0 }), tulip({ place: 1 }), tulip({ place: 2 })])).toBe(3)
    expect(freePlace([tulip({ place: 0 }), tulip({ place: 1, pressedAt: 1 }), tulip({ place: 2 })])).toBe(1)
  })
})
