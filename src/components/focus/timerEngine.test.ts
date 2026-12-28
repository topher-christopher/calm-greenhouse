import { describe, expect, it } from 'vitest'
import type { ActiveSession } from '../../types'
import { MINUTE, dropsFor, elapsedMs, finishTime, isFinished, pause, remainingMs, resume, strictBroken, stretches, toRecord } from './timerEngine'

const base = (over: Partial<ActiveSession> = {}): ActiveSession => ({
  id: 's', mode: 'countdown', targetMs: 25 * MINUTE, startedAt: 1_000_000, pauses: [], category: null, intent: '',
  species: 'peony', strict: false, hiddenAt: null, ...over,
})
const at = (min: number) => 1_000_000 + min * MINUTE

describe('timer engine', () => {
  it('is exact however rarely it is read', () => {
    expect(remainingMs(base(), at(10))).toBe(15 * MINUTE)
    expect(isFinished(base(), at(24.99))).toBe(false)
    expect(isFinished(base(), at(900))).toBe(true)
    expect(elapsedMs(base(), at(900))).toBe(25 * MINUTE)
  })
  it('leaves paused time out, across several pauses', () => {
    let s = pause(base(), at(5))
    expect(elapsedMs(s, at(50))).toBe(5 * MINUTE)
    s = resume(s, at(50))
    s = resume(pause(s, at(55)), at(60))
    expect(elapsedMs(s, at(65))).toBe(15 * MINUTE)
    expect(stretches(s, at(65))).toEqual([5 * MINUTE, 5 * MINUTE, 5 * MINUTE])
  })
  it('records when the session really ended, not when the iPad woke up', () => {
    const s = resume(pause(base(), at(5)), at(8))
    expect(finishTime(s, at(300))).toBe(at(28))
    const r = toRecord(s, at(300), true)
    expect(r.endedAt).toBe(at(28))
    expect(r.stretches.reduce((a, b) => a + b)).toBe(r.focusedMs)
  })
  it('only breaks strict sessions for real absences', () => {
    expect(strictBroken(base({ hiddenAt: at(5) }), at(9))).toBe(false)
    expect(strictBroken(base({ strict: true, hiddenAt: at(5) }), at(5) + 9000)).toBe(false)
    expect(strictBroken(base({ strict: true, hiddenAt: at(5) }), at(5) + 11000)).toBe(true)
    expect(strictBroken(base({ strict: true, hiddenAt: at(25) - 5000 }), at(40))).toBe(false)
  })
  it('awards drops as designed', () => {
    expect(dropsFor('countdown', 25 * MINUTE, true)).toBe(9)
    expect(dropsFor('flow', 25 * MINUTE, true)).toBe(5)
    expect(dropsFor('flow', 4.9 * MINUTE, false)).toBe(0)
    expect(dropsFor('countdown', 12 * MINUTE, false)).toBe(2)
  })
})
