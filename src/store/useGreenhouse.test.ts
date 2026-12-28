import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

const saved = new Map<string, string>()
const storage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) }
const DAY = 86_400_000
const t0 = new Date(2026, 2, 1, 12).getTime()

let store: typeof import('./useGreenhouse').useGreenhouse
const get = () => store.getState()
const session = (now: number) => { get().startSession(now); get().endSession(now + 25 * 60_000) }

beforeAll(async () => {
  Object.assign(globalThis, { localStorage: storage })
  // A save from v0.1, before plants aged or had personalities.
  saved.set('calm-greenhouse', JSON.stringify({ version: 1, state: {
    welcomed: true,
    plants: [{ id: 'old', species: 'orchid', minutes: 25, category: 'Work', intent: '', earnedAt: t0, isTest: false, via: 'merge' }],
    sessions: [{ id: 's', mode: 'countdown', startedAt: t0 - 1_500_000, endedAt: t0, focusedMs: 1_500_000, completed: true, category: null, intent: '', task: null, stretches: [1_500_000] }],
  } }))
  store = (await import('./useGreenhouse')).useGreenhouse
})

describe('greenhouse store', () => {
  it('upgrades a v0.1 save without losing anything', () => {
    const s = get()
    expect(s.welcomed).toBe(true)
    expect(s.plants[0]).toMatchObject({ id: 'old', place: 0, days: 0, tended: 0, waterings: 0 })
    expect(s.plants[0].temper).toBeTruthy()
    expect(s.sessions[0].species).toBe('orchid')
  })

  describe('from a clean start', () => {
    beforeEach(() => {
      get().resetAll()
      session(t0)
      get().awardPlant('a', 'auto')
    })

    it('grows a new plant with the face it had while growing', () => {
      const temper = get().nextTemper
      session(t0)
      expect(get().pending?.crate.temper).toBe(temper)
      get().awardPlant('b', 'auto')
      expect(get().plants.map((p) => [p.id, p.place])).toEqual([['a', 0], ['b', 1]])
      expect(get().plants[1].temper).toBe(temper)
    })
    it('focusing beside a plant adds to it instead of growing another', () => {
      const next = get().nextSpecies
      get().keepCompany('a', t0)
      session(t0)
      get().awardPlant('x', 'merge')
      expect(get().plants).toHaveLength(1)
      expect(get().plants[0]).toMatchObject({ minutes: 25, tended: 25, days: 1 })
      expect(get().nextSpecies).toBe(next)
      expect(get().sessions).toHaveLength(2)
    })
    it('only ages the plant on the pedestal, and not for a quick visit', () => {
      session(t0); get().awardPlant('b', 'auto')
      get().keepCompany('a', t0)
      get().passDay(t0 + 1000)
      expect(get().plants[0].days).toBe(0)
      get().passDay(t0 + DAY); get().passDay(t0 + DAY + 1000)
      expect(get().plants.map((p) => p.days)).toEqual([1, 0])
    })
    it('waters once a day', () => {
      expect(get().water(t0)).toBe(false)
      get().keepCompany('a', t0)
      expect([get().water(t0), get().water(t0 + 1000), get().water(t0 + DAY)]).toEqual([true, false, true])
      expect(get().plants[0].waterings).toBe(2)
    })
    it('presses a plant for good, but never mid-session', () => {
      get().keepCompany('a', t0)
      get().startSession(t0)
      get().pressPlant('a', t0)
      expect(get().plants[0].pressedAt).toBeUndefined()
      get().endSession(t0 + 25 * 60_000)
      get().bankPending()
      get().pressPlant('a', t0 + DAY)
      expect(get().company).toBeNull()
      get().keepCompany('a')
      expect(get().company).toBeNull()
      // A crate earned beside it still counts towards its page.
      get().openBanked(get().bank[0].id)
      get().awardPlant('x', 'auto')
      expect(get().plants).toHaveLength(1)
      expect(get().plants[0].tended).toBe(25)
    })
    it('keeps a strict failure away from a grown plant', () => {
      get().setSettings({ strict: true })
      get().keepCompany('a', t0)
      get().startSession(t0)
      expect(get().endSession(t0 + 60_000 * 9)).toBe('withered')
      expect(get().pending).toBeNull()
      expect(get().plants[0].pressedAt).toBeUndefined()
      expect(get().company).toBe('a')
    })
    it('clears test plants from the pedestal and any running session', () => {
      get().testBreak(t0); get().awardPlant('t', 'auto')
      get().keepCompany('t', t0); get().startSession(t0)
      get().clearTestPlants()
      expect(get().plants.map((p) => p.id)).toEqual(['a'])
      expect(get().company).toBeNull()
      expect(get().session?.plantId).toBeUndefined()
    })
  })
})
