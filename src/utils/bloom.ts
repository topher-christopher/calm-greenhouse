/**
 * How plants age. A plant only ages on days it keeps you company on the pedestal:
 * shelf plants are paused, and days the greenhouse stays closed never count.
 * Nothing here can take a plant away. A finished plant waits to be pressed.
 */
import { speciesById } from '../config/species'
import type { Plant } from '../types'

/** Local calendar day, as a string that sorts by date. */
export function dayKey(t: number): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const lifeOf = (p: Plant) => speciesById(p.species).days
export const daysLeft = (p: Plant) => Math.max(0, lifeOf(p) - p.days)
export const isFinished = (p: Plant, now: number) => !p.pressedAt && p.days >= lifeOf(p) && p.lastDay !== dayKey(now)
export const isThirsty = (p: Plant, now: number) => !p.pressedAt && !isFinished(p, now) && p.wateredOn !== dayKey(now)

/** Counts today once, however often the greenhouse is opened. */
export function countDay(p: Plant, now: number): Plant {
  const today = dayKey(now)
  if (p.pressedAt || p.days >= lifeOf(p) || p.lastDay >= today) return p
  return { ...p, days: p.days + 1, lastDay: today }
}

/** 0 = fresh, 3 = ready for the album. */
export function fadeLevel(p: Plant, now: number): 0 | 1 | 2 | 3 {
  if (isFinished(p, now)) return 3
  const left = daysLeft(p) / lifeOf(p)
  return left > 0.3 ? 0 : left > 0.15 ? 1 : 2
}

/** The lowest free place, so moving one plant never shuffles the others. */
export function freePlace(plants: Plant[]): number {
  const taken = new Set(plants.filter((p) => !p.pressedAt).map((p) => p.place))
  let i = 0
  while (taken.has(i)) i++
  return i
}
