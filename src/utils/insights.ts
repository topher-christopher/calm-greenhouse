import type { SessionRecord, SpeciesId } from '../types'

export interface Insights {
  totalMs: number
  sessions: number
  /** Share of answered checks marked Done, or null before any answer. */
  taskRate: number | null
  answered: number
  bestHour: number | null
  /** Focused minutes for each hour of the day. */
  hours: number[]
  avgStretchMs: number | null
}

/** Test Break crates never create session records, so everything here is real focus. */
export function summarize(sessions: SessionRecord[]): Insights {
  const hours = Array<number>(24).fill(0)
  let totalMs = 0
  const stretches: number[] = []
  for (const s of sessions) {
    totalMs += s.focusedMs
    stretches.push(...s.stretches)
    // Share the focused time across the clock hours it touched.
    const span = Math.max(1, s.endedAt - s.startedAt)
    for (let t = s.startedAt; t < s.endedAt; ) {
      const next = new Date(t)
      next.setMinutes(60, 0, 0)
      const end = Math.min(next.getTime(), s.endedAt)
      hours[new Date(t).getHours()] += ((end - t) / span) * (s.focusedMs / 60_000)
      t = end
    }
  }
  const answers = sessions.filter((s) => s.task)
  const top = Math.max(...hours)
  return {
    totalMs,
    sessions: sessions.length,
    answered: answers.length,
    taskRate: answers.length ? answers.filter((s) => s.task === 'done').length / answers.length : null,
    bestHour: top > 0 ? hours.indexOf(top) : null,
    hours,
    avgStretchMs: stretches.length ? stretches.reduce((a, b) => a + b, 0) / stretches.length : null,
  }
}

export interface SpeciesFocus { species: SpeciesId; minutes: number; sessions: number }

/** Focus time by the plant on the pedestal, longest first. */
export function focusBySpecies(sessions: SessionRecord[]): SpeciesFocus[] {
  const rows = new Map<SpeciesId, SpeciesFocus>()
  for (const s of sessions) {
    if (!s.species) continue
    const row = rows.get(s.species) ?? { species: s.species, minutes: 0, sessions: 0 }
    row.minutes += s.focusedMs / 60_000
    row.sessions += 1
    rows.set(s.species, row)
  }
  return [...rows.values()].sort((a, b) => b.minutes - a.minutes)
}

export const formatMinutes = (minutes: number) => {
  const m = Math.max(1, Math.round(minutes))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`
}

export const hourLabel = (h: number) => new Date(2024, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' })
