import type { SpeciesId } from '../types'

export interface Species {
  id: SpeciesId
  name: string
  note: string
  /** 1–6: the matching `shelf-plant-N.png` drop-in slot. */
  slot: number
  accent: string
  /** Days in bloom on the pedestal, close to the real plant's. */
  days: number
}

export const SPECIES: Species[] = [
  { id: 'daisy', name: 'Meadow Daisy', note: 'Opens a little wider every morning.', slot: 1, accent: '#f2c14e', days: 18 },
  { id: 'lavender', name: 'Sleepy Lavender', note: 'Smells like a slow afternoon.', slot: 2, accent: '#9a83c9', days: 30 },
  { id: 'peony', name: 'Blush Peony', note: 'All those petals took patience.', slot: 3, accent: '#e58fa0', days: 8 },
  { id: 'tulip', name: 'Apricot Tulip', note: 'Leans toward whoever is talking.', slot: 4, accent: '#ee8a5c', days: 10 },
  { id: 'hydrangea', name: 'Cloud Hydrangea', note: 'A small weather system of its own.', slot: 5, accent: '#7fa3d6', days: 40 },
  { id: 'orchid', name: 'Moon Orchid', note: 'In no hurry whatsoever.', slot: 6, accent: '#d79bcb', days: 75 },
]

export const speciesById = (id: SpeciesId): Species => SPECIES.find((s) => s.id === id) ?? SPECIES[0]
export const nextSpeciesAfter = (id: SpeciesId): SpeciesId =>
  SPECIES[(SPECIES.findIndex((s) => s.id === id) + 1) % SPECIES.length].id
