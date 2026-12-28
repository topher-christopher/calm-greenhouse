/** Live weather from Open-Meteo (free, no key, CC BY 4.0). */
import type { Condition, Place, TimeOverride, WeatherReading } from '../types'

export const REFRESH_MS = 15 * 60_000
const DAY = 86_400_000

export function conditionFromCode(code: number): { condition: Condition; label: string } {
  if (code === 0) return { condition: 'clear', label: 'Clear' }
  if (code === 1) return { condition: 'clear', label: 'Mostly clear' }
  if (code === 2) return { condition: 'cloudy', label: 'Partly cloudy' }
  if (code === 3) return { condition: 'cloudy', label: 'Overcast' }
  if (code === 45 || code === 48) return { condition: 'fog', label: 'Foggy' }
  if (code >= 51 && code <= 57) return { condition: 'rain', label: 'Drizzle' }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { condition: 'rain', label: 'Rain' }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { condition: 'snow', label: 'Snow' }
  if (code >= 95) return { condition: 'storm', label: 'Thunderstorm' }
  return { condition: 'cloudy', label: 'Cloudy' }
}

export async function fetchWeather(place: Place, signal?: AbortSignal): Promise<WeatherReading> {
  const q = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current: 'temperature_2m,weather_code,cloud_cover,wind_speed_10m',
    daily: 'sunrise,sunset',
    timeformat: 'unixtime',
    timezone: 'auto',
    forecast_days: '1',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal })
  if (!res.ok) throw new Error(`Weather request failed (${res.status})`)
  const data = await res.json()
  const { condition, label } = conditionFromCode(data.current.weather_code)
  return {
    condition,
    label,
    tempC: data.current.temperature_2m,
    cloudCover: data.current.cloud_cover / 100,
    windKmh: data.current.wind_speed_10m,
    sunrise: data.daily.sunrise[0] * 1000,
    sunset: data.daily.sunset[0] * 1000,
    fetchedAt: Date.now(),
  }
}

export interface PlaceResult extends Place {
  id: number
}

export async function searchPlaces(name: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const q = new URLSearchParams({ name, count: '5', language: 'en', format: 'json' })
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${q}`, { signal })
  if (!res.ok) throw new Error(`Place search failed (${res.status})`)
  const data = await res.json()
  return (data.results ?? []).map((r: { id: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => ({
    id: r.id,
    name: [r.name, r.admin1 !== r.name ? r.admin1 : null, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
    source: 'search' as const,
  }))
}

/** Asks the browser where we are, rounded to about a kilometre before it is stored or sent anywhere. */
export function locateDevice(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unavailable'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          name: 'My location',
          lat: Math.round(coords.latitude * 100) / 100,
          lon: Math.round(coords.longitude * 100) / 100,
          source: 'device',
        }),
      reject,
      { maximumAge: 30 * 60_000, timeout: 15_000 },
    )
  })
}

/** Today's sunrise and sunset. A cached reading from an earlier day is rolled forward. */
export function sunTimes(now: number, reading: WeatherReading | null): { sunrise: number; sunset: number } {
  if (reading && reading.sunset > reading.sunrise) {
    const noon = (reading.sunrise + reading.sunset) / 2
    const shift = Math.round((now - noon) / DAY) * DAY
    return { sunrise: reading.sunrise + shift, sunset: reading.sunset + shift }
  }
  const at = (h: number, m: number) => new Date(now).setHours(h, m, 0, 0)
  return { sunrise: at(6, 30), sunset: at(18, 45) }
}

/** The moment the sky should show, honouring the preview override. */
export function skyTime(now: number, override: TimeOverride, sun: { sunrise: number; sunset: number }): number {
  const min = 60_000
  switch (override) {
    case 'dawn': return sun.sunrise + 8 * min
    case 'day': return sun.sunrise + (sun.sunset - sun.sunrise) * 0.46
    case 'golden': return sun.sunset - 42 * min
    case 'dusk': return sun.sunset + 24 * min
    case 'night': return sun.sunset + 170 * min
    default: return now
  }
}

export const formatTemp = (c: number, units: 'F' | 'C') => `${Math.round(units === 'F' ? c * 1.8 + 32 : c)}°`
