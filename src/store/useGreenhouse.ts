import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { FLOW_CAP_MS, MINUTE, dropsFor, elapsedMs, isFinished, pause, resume, strictBroken, toRecord } from '../components/focus/timerEngine'
import { nextSpeciesAfter } from '../config/species'
import { anotherTemper, temperOf } from '../config/tempers'
import type {
  ActiveSession, BreakMode, Category, Crate, MixerLevels, Place, Plant, SessionMode, SessionRecord, SpeciesId,
  Temper, TimeOverride, WeatherOverride, WeatherReading,
} from '../types'
import { countDay, dayKey, freePlace, isThirsty } from '../utils/bloom'

export const BANK_LIMIT = 4

export interface Settings {
  units: 'F' | 'C'
  strict: boolean
  audioInBackground: boolean
  sfx: boolean
  time: TimeOverride
  weather: WeatherOverride
}

/** A crate waiting for a choice. `sessionId` is set when the Done / Continue check still applies. */
export interface Pending {
  crate: Crate
  sessionId: string | null
}

interface Data {
  settings: Settings
  place: Place | null
  welcomed: boolean
  reading: WeatherReading | null
  mixer: MixerLevels
  muted: boolean
  draft: { mode: SessionMode; minutes: number; category: Category | null; intent: string }
  nextSpecies: SpeciesId
  nextTemper: Temper
  /** The earned plant on the pedestal, or null while something new grows there. */
  company: string | null
  /** Day it was put there. That day only counts if you focus beside it. */
  companySince: string
  session: ActiveSession | null
  pending: Pending | null
  bank: Crate[]
  plants: Plant[]
  sessions: SessionRecord[]
  breakMode: BreakMode
  bestHarvest: number
}

export type EndReason = 'finished' | 'early' | 'too-short' | 'withered'

interface Actions {
  setSettings: (s: Partial<Settings>) => void
  setPlace: (p: Place | null) => void
  setWelcomed: () => void
  setReading: (r: WeatherReading) => void
  setMixer: (m: Partial<MixerLevels>) => void
  setMuted: (m: boolean) => void
  setDraft: (d: Partial<Data['draft']>) => void
  /** Puts an earned plant on the pedestal. */
  keepCompany: (plantId: string, now?: number) => void
  /** Clears the pedestal for a new plant. */
  growNew: (species: SpeciesId) => void
  /** Counts today for the plant on the pedestal. Safe to call at any rate. */
  passDay: (now?: number) => void
  /** Once a day. Returns false when there is nothing to water. */
  water: (now?: number) => boolean
  pressPlant: (plantId: string, now?: number) => void
  /** Test plants only: pretend a day on the pedestal has gone by. */
  skipDay: (plantId: string) => void
  startSession: (now?: number) => void
  togglePause: (now?: number) => void
  setHidden: (hidden: boolean, now?: number) => EndReason | null
  /** Ends a session whose time is up or whose strict promise broke. Safe to call at any rate. */
  settle: (now?: number) => EndReason | null
  endSession: (now?: number) => EndReason | null
  answerTask: (answer: 'done' | 'continue') => void
  testBreak: (now?: number) => void
  bankPending: () => void
  openBanked: (id: string) => void
  /** Turns the pending crate into a new plant, or adds its minutes to the plant that kept you company. */
  awardPlant: (plantId: string, via: Plant['via']) => void
  setBreakMode: (m: BreakMode) => void
  reportHarvest: (score: number) => void
  clearTestPlants: () => void
  resetAll: () => void
}

const initial: Data = {
  settings: { units: 'F', strict: false, audioInBackground: true, sfx: true, time: 'live', weather: 'live' },
  place: null,
  welcomed: false,
  reading: null,
  mixer: { rain: 0, brown: 0, breeze: 0, vinyl: 0 },
  muted: false,
  draft: { mode: 'countdown', minutes: 25, category: null, intent: '' },
  nextSpecies: 'peony',
  nextTemper: 'sunny',
  company: null,
  companySince: '',
  session: null,
  pending: null,
  bank: [],
  plants: [],
  sessions: [],
  breakMode: 'merge',
  bestHarvest: 0,
}

/** v0.1 plants gain a shelf place and a clock that starts now; old sessions are matched to the plant they grew. */
function upgrade(s: Partial<Data>): Partial<Data> {
  const plants = (s.plants ?? []).map((p, i) => ({ ...p, temper: temperOf(p), place: p.place ?? i, tended: p.tended ?? 0, days: p.days ?? 0, lastDay: p.lastDay ?? '', wateredOn: p.wateredOn ?? '', waterings: p.waterings ?? 0 }))
  const sessions = (s.sessions ?? []).map((r) => {
    const grown = r.species ? null : plants.find((p) => !p.isTest && Math.abs(p.earnedAt - r.endedAt) < 5 * MINUTE)
    return grown ? { ...r, species: grown.species } : r
  })
  return { ...s, plants, sessions }
}

let counter = 0
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`

export const useGreenhouse = create<Data & Actions>()(
  persist(
    (set, get) => {
      const finish = (now: number, reason: 'finished' | 'early' | 'withered'): EndReason => {
        const { session: s, sessions, nextSpecies, nextTemper } = get()
        if (!s) return reason
        const focused = elapsedMs(s, now)
        const drops = reason === 'withered' ? 0 : dropsFor(s.mode, focused, reason === 'finished')
        const keep = focused >= MINUTE
        const crate: Crate | null = drops
          ? {
              id: newId('crate'), minutes: Math.round(focused / MINUTE), drops, species: s.species, temper: s.temper, plantId: s.plantId,
              category: s.category, intent: s.intent, earnedAt: now, isTest: false,
            }
          : null
        const completed = reason === 'finished' || (s.mode === 'flow' && drops > 0)
        set({
          session: null,
          sessions: keep ? [...sessions, toRecord(s, now, completed)] : sessions,
          pending: crate ? { crate, sessionId: s.id } : get().pending,
          // Focusing beside a grown plant leaves the next seed waiting.
          ...(crate && !s.plantId ? { nextSpecies: nextSpeciesAfter(nextSpecies), nextTemper: anotherTemper(nextTemper) } : {}),
        })
        return drops ? reason : reason === 'withered' ? 'withered' : 'too-short'
      }

      return {
        ...initial,
        setSettings: (s) => set({ settings: { ...get().settings, ...s } }),
        setPlace: (place) => set({ place, welcomed: true, reading: null }),
        setWelcomed: () => set({ welcomed: true }),
        setReading: (reading) => set({ reading }),
        setMixer: (m) => set({ mixer: { ...get().mixer, ...m }, muted: false }),
        setMuted: (muted) => set({ muted }),
        setDraft: (d) => set({ draft: { ...get().draft, ...d } }),

        keepCompany: (plantId, now = Date.now()) => {
          const { plants, session, company } = get()
          if (session || company === plantId || !plants.some((p) => p.id === plantId && !p.pressedAt)) return
          set({ company: plantId, companySince: dayKey(now) })
        },
        growNew: (species) => {
          const { session, nextSpecies, nextTemper } = get()
          if (session) return
          set({ company: null, nextSpecies: species, nextTemper: species === nextSpecies ? nextTemper : anotherTemper(nextTemper) })
        },
        passDay: (now = Date.now()) => {
          const { company, companySince, plants } = get()
          if (!company || companySince >= dayKey(now)) return
          const next = plants.map((p) => (p.id === company ? countDay(p, now) : p))
          if (next.some((p, i) => p !== plants[i])) set({ plants: next })
        },
        water: (now = Date.now()) => {
          const { company, plants } = get()
          const plant = plants.find((p) => p.id === company)
          if (!plant || !isThirsty(plant, now)) return false
          set({ plants: plants.map((p) => (p === plant ? { ...p, wateredOn: dayKey(now), waterings: p.waterings + 1 } : p)) })
          return true
        },
        pressPlant: (plantId, now = Date.now()) => {
          const { plants, company, session } = get()
          if (session?.plantId === plantId) return
          set({
            plants: plants.map((p) => (p.id === plantId && !p.pressedAt ? { ...p, pressedAt: now } : p)),
            company: company === plantId ? null : company,
          })
        },
        skipDay: (plantId) => set({
          plants: get().plants.map((p) => (p.id === plantId && p.isTest && !p.pressedAt ? { ...p, days: p.days + 1, lastDay: '', wateredOn: '' } : p)),
        }),

        startSession: (now = Date.now()) => {
          const { draft, nextSpecies, nextTemper, settings, session, company, plants } = get()
          if (session) return
          const beside = plants.find((p) => p.id === company)
          set({
            plants: beside ? plants.map((p) => (p === beside ? countDay(p, now) : p)) : plants,
            session: {
              id: newId('session'),
              mode: draft.mode,
              targetMs: draft.mode === 'flow' ? FLOW_CAP_MS : draft.minutes * MINUTE,
              startedAt: now,
              pauses: [],
              category: draft.category,
              intent: draft.intent.trim(),
              species: beside?.species ?? nextSpecies,
              temper: beside ? temperOf(beside) : nextTemper,
              ...(beside ? { plantId: beside.id } : {}),
              strict: settings.strict,
              hiddenAt: null,
            },
          })
        },
        togglePause: (now = Date.now()) => {
          const s = get().session
          if (!s || s.strict) return
          set({ session: s.pauses.length && s.pauses[s.pauses.length - 1].end === null ? resume(s, now) : pause(s, now) })
        },
        setHidden: (hidden, now = Date.now()) => {
          const s = get().session
          if (!s) return null
          if (hidden) {
            if (s.hiddenAt === null) set({ session: { ...s, hiddenAt: now } })
            return null
          }
          const result = get().settle(now)
          const after = get().session
          if (after) set({ session: { ...after, hiddenAt: null } })
          return result
        },
        settle: (now = Date.now()) => {
          const s = get().session
          if (!s) return null
          if (strictBroken(s, now)) return finish(s.hiddenAt!, 'withered')
          if (isFinished(s, now)) return finish(now, 'finished')
          return null
        },
        endSession: (now = Date.now()) => {
          const s = get().session
          if (!s) return null
          if (isFinished(s, now)) return finish(now, 'finished')
          return finish(now, s.strict && s.mode === 'countdown' ? 'withered' : 'early')
        },

        answerTask: (answer) => {
          const { pending, sessions, draft } = get()
          if (!pending?.sessionId) return
          set({
            sessions: sessions.map((r) => (r.id === pending.sessionId ? { ...r, task: answer } : r)),
            pending: { ...pending, sessionId: null },
            // "Continue" keeps the note pinned for the next session.
            draft: { ...draft, intent: answer === 'done' ? '' : draft.intent },
          })
        },

        testBreak: (now = Date.now()) => {
          const { pending, nextSpecies, nextTemper } = get()
          if (pending) return
          const crate: Crate = {
            id: newId('test'), minutes: 25, drops: dropsFor('countdown', 25 * MINUTE, true), species: nextSpecies, temper: nextTemper,
            category: null, intent: '', earnedAt: now, isTest: true,
          }
          set({ pending: { crate, sessionId: null }, nextSpecies: nextSpeciesAfter(nextSpecies), nextTemper: anotherTemper(nextTemper) })
        },
        bankPending: () => {
          const { pending, bank } = get()
          if (!pending || bank.length >= BANK_LIMIT) return
          set({ bank: [...bank, pending.crate], pending: null })
        },
        openBanked: (id) => {
          const { bank, pending } = get()
          const crate = bank.find((c) => c.id === id)
          if (!crate || pending) return
          set({ bank: bank.filter((c) => c.id !== id), pending: { crate, sessionId: null } })
        },
        awardPlant: (plantId, via) => {
          const { pending, plants } = get()
          if (!pending) return
          const { species, minutes, category, intent, earnedAt, isTest, plantId: beside } = pending.crate
          if (beside && plants.some((p) => p.id === beside)) {
            set({ pending: null, plants: plants.map((p) => (p.id === beside ? { ...p, tended: p.tended + minutes } : p)) })
            return
          }
          set({
            pending: null,
            plants: [...plants, {
              id: plantId, species, minutes, category, intent, earnedAt, isTest, via, temper: temperOf(pending.crate),
              place: freePlace(plants), tended: 0, days: 0, lastDay: '', wateredOn: '', waterings: 0,
            }],
          })
        },
        setBreakMode: (breakMode) => set({ breakMode }),
        reportHarvest: (score) => set({ bestHarvest: Math.max(get().bestHarvest, score) }),
        clearTestPlants: () => {
          const { plants, bank, pending, company, session } = get()
          const gone = new Set(plants.filter((p) => p.isTest).map((p) => p.id))
          set({
            company: company && gone.has(company) ? null : company,
            session: session?.plantId && gone.has(session.plantId) ? { ...session, plantId: undefined } : session,
            plants: plants.filter((p) => !p.isTest),
            bank: bank.filter((c) => !c.isTest),
            pending: pending?.crate.isTest ? null : pending,
          })
        },
        resetAll: () => set({ ...initial }),
      }
    },
    {
      name: 'calm-greenhouse',
      version: 2,
      migrate: (saved) => upgrade(saved as Partial<Data>),
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<Data>
        return {
          ...current,
          ...s,
          settings: { ...current.settings, ...s.settings },
          mixer: { ...current.mixer, ...s.mixer },
          draft: { ...current.draft, ...s.draft },
        }
      },
    },
  ),
)
