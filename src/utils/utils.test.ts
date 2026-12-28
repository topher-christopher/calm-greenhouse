import { describe, expect, it } from 'vitest'
import type { SessionRecord, WeatherReading } from '../types'
import { summarize } from './insights'
import { conditionFromCode, formatTemp, skyTime, sunTimes } from './weather'

const MIN = 60_000
const day = new Date(2026, 5, 10, 9, 45).getTime()
const rec = (over: Partial<SessionRecord>): SessionRecord => ({
  id: 'a', mode: 'countdown', startedAt: day, endedAt: day + 30 * MIN, focusedMs: 30 * MIN, completed: true, category: null, intent: '', task: null, stretches: [30 * MIN], ...over,
})

describe('insights', () => {
  it('splits focus across clock hours and finds the best one', () => {
    const r = summarize([rec({}), rec({ startedAt: day + 20 * MIN, endedAt: day + 50 * MIN })])
    expect(r.hours[9]).toBeCloseTo(15)
    expect(r.hours[10]).toBeCloseTo(45)
    expect(r.bestHour).toBe(10)
    expect(r.totalMs).toBe(60 * MIN)
  })
  it('only counts answered checks', () => {
    expect(summarize([rec({})]).taskRate).toBeNull()
    expect(summarize([rec({ task: 'done' }), rec({ task: 'continue' }), rec({})]).taskRate).toBe(0.5)
    expect(summarize([]).bestHour).toBeNull()
  })
})

describe('weather', () => {
  it('maps WMO codes to window moods', () => {
    const cases: [number, string][] = [[0, 'clear'], [2, 'cloudy'], [3, 'cloudy'], [45, 'fog'], [53, 'rain'], [65, 'rain'], [73, 'snow'], [81, 'rain'], [86, 'snow'], [95, 'storm'], [99, 'storm']]
    for (const [code, c] of cases) expect(conditionFromCode(code).condition).toBe(c)
  })
  it('rolls a stale sunrise forward to today', () => {
    const r = { sunrise: day - 4 * 3600_000, sunset: day + 8 * 3600_000 } as WeatherReading
    expect(sunTimes(day + 3 * 86_400_000, r).sunrise).toBe(r.sunrise + 3 * 86_400_000)
    expect(sunTimes(day, r)).toEqual({ sunrise: r.sunrise, sunset: r.sunset })
    expect(skyTime(day, 'night', r)).toBeGreaterThan(r.sunset)
  })
  it('formats both units', () => {
    expect(formatTemp(20, 'F')).toBe('68°')
    expect(formatTemp(-0.4, 'C')).toBe('0°')
  })
})
