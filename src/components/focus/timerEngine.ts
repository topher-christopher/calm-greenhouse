/**
 * Pure, timestamp-based timer maths. Nothing here counts ticks: elapsed time is
 * always (now − start − time spent paused), so a locked or sleeping iPad comes
 * back to exactly the right number.
 */
import type { ActiveSession, SessionRecord } from '../../types'

export const MINUTE = 60_000
export const PRESETS = [15, 25, 45, 60] as const
/** A forgotten stopwatch wraps up by itself after three hours. */
export const FLOW_CAP_MS = 180 * MINUTE
/** Flow visuals reach full bloom at 25 minutes and stay there. */
export const FLOW_BLOOM_MS = 25 * MINUTE
/** Strict Mode forgives short glances away. */
export const STRICT_GRACE_MS = 10_000

export const isPaused = (s: ActiveSession) => s.pauses.length > 0 && s.pauses[s.pauses.length - 1].end === null

export function pausedMs(s: ActiveSession, now: number): number {
  return s.pauses.reduce((sum, p) => sum + Math.max(0, (p.end ?? now) - p.at), 0)
}

export function elapsedMs(s: ActiveSession, now: number): number {
  return Math.min(s.targetMs, Math.max(0, now - s.startedAt - pausedMs(s, now)))
}

export const remainingMs = (s: ActiveSession, now: number) => s.targetMs - elapsedMs(s, now)
export const isFinished = (s: ActiveSession, now: number) => elapsedMs(s, now) >= s.targetMs

/** 0 → 1 growth for the hero plant. */
export function growth(s: ActiveSession, now: number): number {
  const full = s.mode === 'flow' ? FLOW_BLOOM_MS : s.targetMs
  return Math.min(1, elapsedMs(s, now) / full)
}

/** The wall-clock moment the target was reached, even if nobody was looking. */
export function finishTime(s: ActiveSession, now: number): number {
  return isFinished(s, now) ? s.startedAt + pausedMs(s, now) + s.targetMs : now
}

export function pause(s: ActiveSession, now: number): ActiveSession {
  return isPaused(s) ? s : { ...s, pauses: [...s.pauses, { at: now, end: null }] }
}

export function resume(s: ActiveSession, now: number): ActiveSession {
  if (!isPaused(s)) return s
  const pauses = s.pauses.slice(0, -1).concat({ ...s.pauses[s.pauses.length - 1], end: now })
  return { ...s, pauses }
}

export function stretches(s: ActiveSession, end: number): number[] {
  const out: number[] = []
  let from = s.startedAt
  for (const p of s.pauses) {
    if (p.at > from) out.push(p.at - from)
    from = p.end ?? end
  }
  if (end > from) out.push(end - from)
  return out
}

/** Strict Mode only: did an absence longer than the grace period interrupt an unfinished session? */
export function strictBroken(s: ActiveSession, now: number): boolean {
  if (!s.strict || s.hiddenAt === null) return false
  if (now - s.hiddenAt <= STRICT_GRACE_MS) return false
  return !isFinished(s, s.hiddenAt + STRICT_GRACE_MS)
}

/** Harvest drops: preset sessions are a touch richer; open-ended time earns 1 per 5 minutes. */
export function dropsFor(mode: SessionMode, focusedMs: number, completed: boolean): number {
  const minutes = focusedMs / MINUTE
  if (mode === 'countdown' && completed) return Math.min(10, Math.max(5, Math.round(minutes * 0.36)))
  return Math.min(10, Math.floor(minutes / 5))
}
type SessionMode = ActiveSession['mode']

export function toRecord(s: ActiveSession, now: number, completed: boolean): SessionRecord {
  const endedAt = finishTime(s, now)
  return {
    id: s.id,
    mode: s.mode,
    startedAt: s.startedAt,
    endedAt,
    focusedMs: elapsedMs(s, now),
    completed,
    category: s.category,
    intent: s.intent,
    task: null,
    species: s.species,
    stretches: stretches(s, endedAt),
  }
}

export function formatClock(ms: number, roundUp = false): string {
  const total = Math.max(0, roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${String(m).padStart(2, '0')}:${s}`
}
