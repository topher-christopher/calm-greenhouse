import { useState, type ReactNode } from 'react'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import type { TimeOverride, WeatherOverride } from '../../types'
import { formatTemp } from '../../utils/weather'
import { Button, Chips, Sheet, Toggle } from '../ui/Controls'
import type { IconName } from '../ui/Icon'
import { LocateButton, PlaceSearch } from './PlaceSearch'

const TIMES: { value: TimeOverride; label: string }[] = [
  { value: 'live', label: 'Live' }, { value: 'dawn', label: 'Dawn' }, { value: 'day', label: 'Day' },
  { value: 'golden', label: 'Golden Hour' }, { value: 'dusk', label: 'Dusk' }, { value: 'night', label: 'Night' },
]
const WEATHERS: { value: WeatherOverride; label: string; icon?: IconName }[] = [
  { value: 'live', label: 'Live' }, { value: 'clear', label: 'Clear', icon: 'clear' }, { value: 'cloudy', label: 'Cloudy', icon: 'cloudy' }, { value: 'rain', label: 'Rain', icon: 'rain' },
  { value: 'snow', label: 'Snow', icon: 'snow' }, { value: 'fog', label: 'Fog', icon: 'fog' }, { value: 'storm', label: 'Storm', icon: 'storm' },
]

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-paper-edge/70 py-5 first:border-0 first:pt-1">
    <h3 className="mb-3 font-display text-[18px] font-bold">{title}</h3>
    {children}
  </section>
)

export function SettingsPanel() {
  const s = useGreenhouse()
  const { settings, setSettings, place, reading } = s
  const close = () => useUi.getState().set({ panel: null })
  const say = useUi((u) => u.say)
  const [confirming, setConfirming] = useState(false)
  const tests = s.plants.filter((p) => p.isTest).length + s.bank.filter((c) => c.isTest).length
  const updated = reading && new Date(reading.fetchedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

  return (
    <Sheet title="Settings" onClose={close}>
      <Section title="Atmosphere preview">
        <p className="mb-3 text-[14px] leading-snug text-ink-soft">Try any mood on the windows. Choose Live to return to the real sky.</p>
        <p className="mb-1.5 text-[13px] font-bold text-ink-soft">Time of day</p>
        <Chips size="sm" label="Time of day" options={TIMES} value={settings.time} onChange={(time) => setSettings({ time })} />
        <p className="mb-1.5 mt-4 text-[13px] font-bold text-ink-soft">Weather</p>
        <Chips size="sm" label="Weather" options={WEATHERS} value={settings.weather} onChange={(weather) => setSettings({ weather })} />
      </Section>

      <Section title="Window weather">
        <div className="mb-3 flex items-center gap-3">
          <p className="min-w-0 flex-1 text-[14px] leading-snug text-ink-soft">
            {place ? <><b className="block truncate text-[15px] text-ink">{place.name}</b>{reading ? `${formatTemp(reading.tempC, settings.units)}${settings.units}, ${reading.label.toLowerCase()}. Updated ${updated}.` : 'Waiting for the first reading…'}</> : 'No place set. The windows follow this device’s clock with clear skies.'}
          </p>
          <Chips size="sm" label="Temperature units" options={[{ value: 'F', label: '°F' }, { value: 'C', label: '°C' }]} value={settings.units} onChange={(units) => setSettings({ units })} />
        </div>
        <div className="space-y-2.5">
          <PlaceSearch />
          <LocateButton />
        </div>
        <p className="mt-3 text-[12.5px] leading-snug text-ink-faint">
          Weather data by <a className="font-bold underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>, <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.
        </p>
      </Section>

      <Section title="Focus">
        <Toggle title="Strict Mode" note="Off by default. When on, sessions can’t be paused, and leaving the app or locking the screen for more than 10 seconds composts the growing plant. Plants on your shelves are always safe." checked={settings.strict} onChange={(strict) => setSettings({ strict })} />
      </Section>

      <Section title="Sound">
        <Toggle title="Chimes and pops" checked={settings.sfx} onChange={(sfx) => setSettings({ sfx })} />
        <Toggle title="Keep ambience in the background" checked={settings.audioInBackground} onChange={(audioInBackground) => setSettings({ audioInBackground })} />
      </Section>

      <Section title="Your data">
        <p className="mb-3 text-[14px] leading-snug text-ink-soft">Everything lives in this browser. Nothing is uploaded.</p>
        <Button className="w-full" icon="flask" disabled={!tests} onClick={() => { s.clearTestPlants(); say('Test plants and crates cleared') }}>Clear Test Plants{tests ? ` (${tests})` : ''}</Button>
        {confirming ? (
          <div className="mt-3 rounded-2xl bg-[#f8dfd2] p-4">
            <p className="mb-3 text-[14.5px] font-semibold leading-snug text-clay-deep">This removes every plant, crate, session and setting on this device. It can’t be undone.</p>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => setConfirming(false)}>Keep it</Button>
              <Button tone="clay" className="flex-1" onClick={() => { s.resetAll(); close() }}>Reset everything</Button>
            </div>
          </div>
        ) : <Button tone="danger" className="mt-2.5 w-full" onClick={() => setConfirming(true)}>Reset All Data</Button>}
      </Section>
    </Sheet>
  )
}
