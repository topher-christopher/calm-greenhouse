export type SpeciesId = 'daisy' | 'lavender' | 'peony' | 'tulip' | 'hydrangea' | 'orchid'
export type Temper = 'sunny' | 'sleepy' | 'grumpy' | 'shy' | 'dreamy' | 'cheeky' | 'curious'
export type Category = 'Work' | 'Study' | 'Creative' | 'Life'
export type SessionMode = 'countdown' | 'flow'
export type BreakMode = 'merge' | 'pop'
export type Condition = 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog' | 'storm'
export type TimeOverride = 'live' | 'dawn' | 'day' | 'golden' | 'dusk' | 'night'
export type WeatherOverride = 'live' | Condition

export interface Pause {
  at: number
  end: number | null
}

export interface ActiveSession {
  id: string
  mode: SessionMode
  /** Countdown target. Flow sessions use the soft cap instead. */
  targetMs: number
  startedAt: number
  pauses: Pause[]
  category: Category | null
  intent: string
  species: SpeciesId
  temper?: Temper
  /** An earned plant keeping you company. Without one, the session grows a new plant. */
  plantId?: string
  strict: boolean
  /** Set while the page is hidden, so Strict Mode can judge absences even after a reload. */
  hiddenAt: number | null
}

export interface SessionRecord {
  id: string
  mode: SessionMode
  startedAt: number
  endedAt: number
  focusedMs: number
  completed: boolean
  category: Category | null
  intent: string
  task: 'done' | 'continue' | null
  /** What stood on the pedestal. Missing on sessions saved before v0.2. */
  species?: SpeciesId
  /** Focused stretches between pauses, in ms. */
  stretches: number[]
}

export interface Crate {
  id: string
  minutes: number
  drops: number
  species: SpeciesId
  temper?: Temper
  /** Set when the focus belongs to a plant that is already grown. */
  plantId?: string
  category: Category | null
  intent: string
  earnedAt: number
  isTest: boolean
}

export interface Plant {
  id: string
  species: SpeciesId
  minutes: number
  category: Category | null
  intent: string
  earnedAt: number
  isTest: boolean
  via: BreakMode | 'auto'
  temper?: Temper
  /** Shelf place, kept while the plant visits the pedestal. */
  place: number
  /** Real focused minutes since it was grown, with this plant on the pedestal. */
  tended: number
  /** Days spent on the pedestal, and the last one counted (local YYYY-MM-DD). */
  days: number
  lastDay: string
  wateredOn: string
  waterings: number
  /** When it became an album page. Pressed plants have left the shelves. */
  pressedAt?: number
}

export interface Place {
  name: string
  lat: number
  lon: number
  source: 'device' | 'search'
}

export interface WeatherReading {
  condition: Condition
  label: string
  tempC: number
  cloudCover: number
  windKmh: number
  sunrise: number
  sunset: number
  fetchedAt: number
}

export interface MixerLevels {
  rain: number
  brown: number
  breeze: number
  vinyl: number
}
