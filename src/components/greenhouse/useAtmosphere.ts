import { useEffect, useMemo, useState } from 'react'
import { useGreenhouse } from '../../store/useGreenhouse'
import type { Condition } from '../../types'
import { fetchWeather, REFRESH_MS, skyTime, sunTimes } from '../../utils/weather'
import { lightAt, lightKey, type Light } from './lighting'

/** Current time, refreshed on an interval and whenever the app wakes up. */
export function useNow(everyMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = window.setInterval(tick, everyMs)
    document.addEventListener('visibilitychange', tick)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [everyMs])
  return now
}

export interface Atmosphere { light: Light; condition: Condition; wind: number }

export function useAtmosphere(): Atmosphere {
  const now = useNow(30_000)
  const { time, weather } = useGreenhouse((s) => s.settings)
  const reading = useGreenhouse((s) => s.reading)
  const condition: Condition = weather === 'live' ? reading?.condition ?? 'clear' : weather
  const cover = weather === 'live' ? reading?.cloudCover ?? 0.2 : 0.55
  const sun = sunTimes(now, reading)
  const light = lightAt(skyTime(now, time, sun), sun, condition, cover)
  const key = lightKey(light) + condition
  const wind = reading && weather === 'live' ? reading.windKmh : 10
  // Repaint only when the light has visibly moved on.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => ({ light, condition, wind }), [key, Math.round(wind / 8)])
}

/** Keeps the weather fresh: on load, every 15 minutes, on wake and when back online. */
export function useWeatherSync() {
  const place = useGreenhouse((s) => s.place)
  const setReading = useGreenhouse((s) => s.setReading)
  useEffect(() => {
    if (!place) return
    const abort = new AbortController()
    let busy = false
    const refresh = async () => {
      const last = useGreenhouse.getState().reading?.fetchedAt ?? 0
      if (busy || Date.now() - last < REFRESH_MS - 5000 || document.hidden) return
      busy = true
      try {
        const reading = await fetchWeather(place, abort.signal)
        if (!abort.signal.aborted) setReading(reading)
      } catch {
        // Offline: the cached reading keeps the windows going until the next try.
      }
      busy = false
    }
    void refresh()
    const id = window.setInterval(() => void refresh(), 60_000)
    const wake = () => void refresh()
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      abort.abort()
      window.clearInterval(id)
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [place, setReading])
}
