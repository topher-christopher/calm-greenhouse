import { useEffect } from 'react'
import { setAmbient, setAudioOptions, sfx } from './audio/engine'
import { FocusDock } from './components/focus/FocusDock'
import { SoundPanel } from './components/focus/SoundPanel'
import { elapsedMs, formatClock, isPaused, remainingMs } from './components/focus/timerEngine'
import { Greenhouse } from './components/greenhouse/Greenhouse'
import { ClockSign, CornerControls } from './components/greenhouse/Hud'
import { useWeatherSync } from './components/greenhouse/useAtmosphere'
import { AlbumPanel } from './components/panels/AlbumPanel'
import { CratesPanel, HarvestDrawer } from './components/panels/HarvestDrawer'
import { InsightsPanel } from './components/panels/InsightsPanel'
import { Keepsake } from './components/panels/Keepsake'
import { PedestalPanel } from './components/panels/PedestalPanel'
import { Welcome } from './components/panels/PlaceSearch'
import { SettingsPanel } from './components/panels/SettingsPanel'
import { BreakView } from './games/BreakView'
import { RestCard } from './games/RestCard'
import { useGreenhouse, type EndReason } from './store/useGreenhouse'
import { useUi } from './store/useUi'
import { setWakeLock } from './utils/wakeLock'

/** Ends sessions on time, and notices when the app is left or returned to. */
function useSessionKeeper() {
  useEffect(() => {
    const ui = useUi.getState()
    let beside = false
    const watch = () => { beside = !!useGreenhouse.getState().session?.plantId }
    const announce = (reason: EndReason | null) => {
      if (reason === 'finished') sfx.complete()
      if (reason === 'withered') ui.say(beside ? 'Strict Mode: that crate was lost while you were away. Your plant is perfectly fine.' : 'Strict Mode: that seedling went to the compost while you were away. Your shelves are untouched.')
    }
    const tick = () => {
      const { session, settle, passDay } = useGreenhouse.getState()
      watch()
      // Days only pass for the plant on the pedestal, and only while someone is here.
      if (!document.hidden) passDay()
      if (!document.hidden || !session?.strict) announce(settle())
      const s = useGreenhouse.getState().session
      const now = Date.now()
      document.title = s ? `${isPaused(s) ? 'Paused' : formatClock(s.mode === 'flow' ? elapsedMs(s, now) : remainingMs(s, now), s.mode !== 'flow')} · Calm Greenhouse` : 'Calm Greenhouse'
    }
    let away = 0
    const onVisibility = () => {
      const { session, setHidden } = useGreenhouse.getState()
      watch()
      if (document.hidden) away = Date.now()
      announce(setHidden(document.hidden))
      // The plant waited in the shade; the light comes back a few seconds after you do.
      if (!document.hidden && session && useGreenhouse.getState().session && Date.now() - away > 1500) {
        ui.set({ returning: true })
        window.setTimeout(() => ui.set({ returning: false }), 2600)
      }
    }
    const onHide = () => useGreenhouse.getState().setHidden(true)
    watch()
    announce(useGreenhouse.getState().setHidden(false))
    const id = window.setInterval(tick, 500)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onHide)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', onHide) }
  }, [])
}

function useAudioSettings() {
  const mixer = useGreenhouse((s) => s.mixer)
  const muted = useGreenhouse((s) => s.muted)
  const { sfx: sfxOn, audioInBackground } = useGreenhouse((s) => s.settings)
  useEffect(() => setAmbient(mixer, muted), [mixer, muted])
  useEffect(() => setAudioOptions({ sfx: sfxOn, background: audioInBackground }), [sfxOn, audioInBackground])
}

export function App() {
  useSessionKeeper()
  useAudioSettings()
  useWeatherSync()
  const { deskStand, panel, stage, keepsake, toast, set } = useUi()
  const welcomed = useGreenhouse((s) => s.welcomed)
  const pending = useGreenhouse((s) => s.pending)
  useEffect(() => setWakeLock(deskStand), [deskStand])

  const quiet = stage === 'none' && !pending
  const controls = !deskStand && quiet
  return (
    <div className="app">
      <Greenhouse />
      <ClockSign />
      {controls && <div className="ui-in"><CornerControls />{welcomed ? <FocusDock /> : <Welcome />}</div>}
      {deskStand && quiet && <button type="button" className="absolute inset-0 z-20 cursor-default focus-visible:outline-none" aria-label="Show controls" onClick={(e) => {
        // The water drop can be tapped through this cover without waking the controls.
        const drop = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.closest('[data-reach]'))?.closest<HTMLElement>('[data-reach]')
        if (drop) drop.click()
        else set({ deskStand: false, toast: null })
      }} />}

      {panel === 'settings' && <SettingsPanel />}
      {panel === 'sound' && <SoundPanel />}
      {panel === 'insights' && <InsightsPanel />}
      {panel === 'crates' && <CratesPanel />}
      {panel === 'pedestal' && <PedestalPanel />}
      {panel === 'album' && <AlbumPanel />}
      {keepsake && <Keepsake id={keepsake} />}

      {pending && stage === 'none' && !panel && !keepsake && <HarvestDrawer pending={pending} />}
      {pending && stage === 'break' && <BreakView crate={pending.crate} />}
      {stage === 'rest' && <RestCard />}

      <div className="pointer-events-none absolute inset-x-0 z-50 flex justify-center px-4" style={{ top: 'calc(var(--safe-t) + 150px)' }} role="status">
        {toast && <p key={toast} className="toast paper max-w-[420px] rounded-2xl px-5 py-3 text-center text-[15px] font-semibold leading-snug">{toast}</p>}
      </div>
    </div>
  )
}

// Handy while testing from the browser console during development.
if (import.meta.env.DEV) Object.assign(window, { greenhouse: useGreenhouse, greenhouseUi: useUi })
