import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Prefs {
  reduceMotion: boolean
  effects: boolean
  sound: boolean
  set: (patch: Partial<Omit<Prefs, 'set'>>) => void
}

/** Local visual preferences. Never synced: each client decides how its own table looks. */
export const usePrefs = create<Prefs>()(
  persist((set) => ({ reduceMotion: false, effects: true, sound: true, set: (patch) => set(patch) }), {
    name: 'capicua-prefs',
    partialize: ({ reduceMotion, effects, sound }) => ({ reduceMotion, effects, sound }),
  }),
)

const media = window.matchMedia('(prefers-reduced-motion: reduce)')

export function motionReduced() {
  return usePrefs.getState().reduceMotion || media.matches
}

// Mirror the preference onto <html> so CSS tokens shorten durations.
const apply = () => document.documentElement.setAttribute('data-motion', motionReduced() ? 'reduced' : 'full')
usePrefs.subscribe(apply)
media.addEventListener('change', apply)
apply()
