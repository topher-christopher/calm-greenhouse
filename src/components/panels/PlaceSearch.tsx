import { useEffect, useState } from 'react'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import { locateDevice, searchPlaces, type PlaceResult } from '../../utils/weather'
import { Button } from '../ui/Controls'
import { Icon } from '../ui/Icon'

export function PlaceSearch({ onPicked, autoFocus = false }: { onPicked?: () => void; autoFocus?: boolean }) {
  const setPlace = useGreenhouse((s) => s.setPlace)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<PlaceResult[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    if (q.trim().length < 2) { setResults(null); return }
    const abort = new AbortController()
    const id = window.setTimeout(() => {
      searchPlaces(q.trim(), abort.signal).then(setResults).catch(() => { if (!abort.signal.aborted) setError('Couldn’t reach the place search. Check your connection and try again.') })
    }, 350)
    return () => { window.clearTimeout(id); abort.abort() }
  }, [q])

  return (
    <div>
      <div className="relative">
        <Icon name="search" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input
          autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for a city" aria-label="Search for a city" autoComplete="off"
          className="h-12 w-full rounded-2xl border border-paper-edge bg-[#fffaf0] pl-10 pr-4 text-[16px] font-semibold placeholder:font-medium placeholder:text-ink-faint focus:border-moss focus:outline-none"
        />
      </div>
      {error && <p className="mt-2 text-[14px] font-semibold text-clay-deep">{error}</p>}
      {results && !error && (
        <ul className="mt-2 overflow-hidden rounded-2xl border border-paper-edge bg-[#fffaf0]">
          {results.map((r) => (
            <li key={r.id} className="border-b border-paper-edge/60 last:border-0">
              <button type="button" className="min-h-[46px] w-full px-4 py-2 text-left text-[15px] font-semibold hover:bg-paper-deep/60" onClick={() => { setPlace({ name: r.name, lat: r.lat, lon: r.lon, source: 'search' }); setQ(''); onPicked?.() }}>{r.name}</button>
            </li>
          ))}
          {!results.length && <li className="px-4 py-3 text-[14px] text-ink-soft">No places found. Try the nearest larger town.</li>}
        </ul>
      )}
    </div>
  )
}

export function LocateButton({ onDone, tone = 'paper', onFail }: { onDone?: () => void; tone?: 'paper' | 'clay'; onFail?: () => void }) {
  const setPlace = useGreenhouse((s) => s.setPlace)
  const say = useUi((s) => s.say)
  const [busy, setBusy] = useState(false)
  const go = () => {
    setBusy(true)
    locateDevice()
      .then((p) => { setPlace(p); onDone?.() })
      .catch(() => { say(window.isSecureContext ? 'Location isn’t available. Search for your city instead.' : 'Browsers only share location over HTTPS. Search for your city instead.'); onFail?.() })
      .finally(() => setBusy(false))
  }
  return <Button tone={tone} icon="pin" disabled={busy} onClick={go} className="w-full">{busy ? 'Looking outside…' : 'Use my location'}</Button>
}

/** First visit only: offers to match the windows to the real sky. */
export function Welcome() {
  const setWelcomed = useGreenhouse((s) => s.setWelcomed)
  const [searching, setSearching] = useState(false)
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 flex justify-center px-3" style={{ paddingBottom: 'calc(var(--safe-b) + 14px)' }}>
      <section className="paper sheet-up w-full max-w-[440px] rounded-[28px] p-6" aria-label="Welcome">
        <h1 className="font-display text-[27px] font-bold leading-tight">Welcome to your greenhouse</h1>
        <p className="mb-4 mt-2 text-[15px] leading-relaxed text-ink-soft">The windows can follow the real sky where you are: sunrise, rain, snow and starlight. Your location is rounded to about a kilometre, kept on this device, and sent only to the weather service.</p>
        {searching ? <PlaceSearch autoFocus /> : (
          <div className="space-y-2.5">
            <LocateButton tone="clay" onFail={() => setSearching(true)} />
            <div className="flex gap-2.5">
              <Button icon="search" className="flex-1" onClick={() => setSearching(true)}>Pick a city</Button>
              <Button tone="quiet" className="flex-1" onClick={setWelcomed}>Not now</Button>
            </div>
          </div>
        )}
        {searching && <Button tone="quiet" className="mt-2 w-full" onClick={setWelcomed}>Skip for now</Button>}
      </section>
    </div>
  )
}
