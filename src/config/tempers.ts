import type { Temper } from '../types'
import { hashString } from '../utils/rng'

/** Pot personalities. Faces are drawn in `art/faces.ts`. */
export const TEMPERS: Record<Temper, { name: string; note: string }> = {
  sunny: { name: 'Sunny', note: 'Thinks today is going very well.' },
  sleepy: { name: 'Sleepy', note: 'Five more minutes.' },
  grumpy: { name: 'Grumpy', note: 'Not a morning pot. Not an evening pot either.' },
  shy: { name: 'Shy', note: 'Looks away whenever you look over.' },
  dreamy: { name: 'Dreamy', note: 'Has been watching the clouds again.' },
  cheeky: { name: 'Cheeky', note: 'Knows who knocked over the watering can.' },
  curious: { name: 'Curious', note: 'Would like to know what you’re working on.' },
}
export const TEMPER_IDS = Object.keys(TEMPERS) as Temper[]

/** Plants saved before pots had personalities get one from their id, so it never changes. */
export const temperOf = (x: { id: string; temper?: Temper }): Temper => x.temper ?? TEMPER_IDS[hashString(x.id) % TEMPER_IDS.length]
export const anotherTemper = (last?: Temper): Temper => {
  const rest = TEMPER_IDS.filter((t) => t !== last)
  return rest[Math.floor(Math.random() * rest.length)]
}
