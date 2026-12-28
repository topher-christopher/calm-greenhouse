import { create } from 'zustand'

export type Panel = 'settings' | 'insights' | 'sound' | 'crates' | 'pedestal' | 'album' | null

interface Ui {
  deskStand: boolean
  panel: Panel
  /** The harvest flow shown over the greenhouse. */
  stage: 'none' | 'break' | 'floating' | 'rest'
  /** Plant currently travelling to its shelf; hidden from the shelf until it lands. */
  floating: string | null
  /** Where that journey starts. Pressed plants travel to the album instead of a shelf. */
  floatFrom: 'pedestal' | 'shelf'
  /** Album page to open at: a plant id, or null for the first spread. */
  page: string | null
  /** The watering can is on its way over, and then the plant is pleased about it. */
  watering: 'pouring' | 'pleased' | null
  keepsake: string | null
  /** Briefly true after returning to the tab: the plant wakes back up in the light. */
  returning: boolean
  toast: string | null
  set: (u: Partial<Omit<Ui, 'set' | 'say'>>) => void
  say: (message: string) => void
}

let toastTimer = 0

export const useUi = create<Ui>((set) => ({
  deskStand: false,
  panel: null,
  stage: 'none',
  floating: null,
  floatFrom: 'pedestal',
  page: null,
  watering: null,
  keepsake: null,
  returning: false,
  toast: null,
  set: (u) => set(u),
  say: (toast) => {
    set({ toast })
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => set({ toast: null }), 5200)
  },
}))
