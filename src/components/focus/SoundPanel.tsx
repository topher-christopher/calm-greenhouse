import { setAmbient, unlock } from '../../audio/engine'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import type { MixerLevels } from '../../types'
import { useAtmosphere } from '../greenhouse/useAtmosphere'
import { Button, Sheet, Toggle } from '../ui/Controls'

const CHANNELS: { key: keyof MixerLevels; name: string; note: string }[] = [
  { key: 'rain', name: 'Rain on Glass', note: 'Steady patter with drops on the panes' },
  { key: 'brown', name: 'Warm Brown Noise', note: 'Low and even, good for blocking chatter' },
  { key: 'breeze', name: 'Soft Breeze', note: 'Slow gusts through the vents' },
  { key: 'vinyl', name: 'Vinyl Crackle', note: 'An old record between songs' },
]
const RAIN_SUGGESTION = 0.65

export function SoundPanel() {
  const { mixer, muted, setMixer, setMuted, settings, setSettings } = useGreenhouse()
  const close = () => useUi.getState().set({ panel: null })
  const { condition } = useAtmosphere()
  const raining = condition === 'rain' || condition === 'storm'
  const change = (key: keyof MixerLevels, value: number) => {
    setMixer({ [key]: value })
    // Apply inside the gesture itself so iOS lets the audio start.
    setAmbient(useGreenhouse.getState().mixer, false)
    unlock()
  }
  return (
    <Sheet title="Greenhouse sounds" onClose={close}>
      {raining && mixer.rain < RAIN_SUGGESTION - 0.05 && (
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-[#dfeaec] px-4 py-3">
          <p className="flex-1 text-[14px] font-semibold leading-snug text-[#2f5362]">It’s raining outside the glass. Turn the rain up to match?</p>
          <Button onClick={() => change('rain', RAIN_SUGGESTION)}>Match it</Button>
        </div>
      )}
      <div className={`space-y-5 py-2 transition-opacity ${muted ? 'opacity-50' : ''}`}>
        {CHANNELS.map(({ key, name, note }) => (
          <label key={key} className="block">
            <span className="flex items-baseline justify-between">
              <span className="text-[16px] font-bold">{name}</span>
              <span className="nums text-[13px] font-bold text-ink-faint">{Math.round(mixer[key] * 100)}</span>
            </span>
            <span className="block text-[13px] text-ink-soft">{note}</span>
            <input
              type="range" min={0} max={1} step={0.01} value={mixer[key]} className="slider mt-1.5" aria-label={name}
              style={{ '--fill': `${mixer[key] * 100}%` } as React.CSSProperties}
              onChange={(e) => change(key, Number(e.target.value))}
            />
          </label>
        ))}
      </div>
      <div className="mt-3 divide-y divide-paper-edge/70 border-t border-paper-edge/70">
        <Toggle title="Mute all ambience" checked={muted} onChange={setMuted} />
        <Toggle title="Keep playing in the background" note="When you switch tabs or apps. iPhone and iPad may still pause it." checked={settings.audioInBackground} onChange={(audioInBackground) => setSettings({ audioInBackground })} />
        <Toggle title="Chimes and pops" note="Taps, blooms and the end-of-session bell. Separate from ambience." checked={settings.sfx} onChange={(v) => setSettings({ sfx: v })} />
      </div>
    </Sheet>
  )
}
