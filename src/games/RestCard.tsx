import { useEffect, useState } from 'react'
import { sfx } from '../audio/engine'
import { Icon } from '../components/ui/Icon'
import { useGreenhouse } from '../store/useGreenhouse'
import { useUi } from '../store/useUi'

const IN = 4000
const OUT = 6000

/** Act II: nothing left to do here. Rest, then begin again when ready. */
export function RestCard() {
  const set = useUi((s) => s.set)
  const start = useGreenhouse((s) => s.startSession)
  const draft = useGreenhouse((s) => s.draft)
  const [breathing, setBreathing] = useState(false)
  const [phase, setPhase] = useState<'in' | 'out'>('in')
  useEffect(() => {
    if (!breathing) return
    const id = window.setTimeout(() => setPhase(phase === 'in' ? 'out' : 'in'), phase === 'in' ? IN : OUT)
    return () => window.clearTimeout(id)
  }, [breathing, phase])

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center px-3 sm:items-center" style={{ paddingBottom: 'calc(var(--safe-b) + 14px)' }}>
      <div className="scrim absolute inset-0 bg-[#231a24]/25" aria-hidden="true" />
      <section className="paper rest-in relative w-full max-w-[400px] rounded-[30px] px-7 pb-7 pt-8 text-center" role="dialog" aria-label="Rest">
        <button type="button" aria-label="Close and stay in the greenhouse" onClick={() => { sfx.tap(); set({ stage: 'none' }) }} className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-ink-faint hover:bg-ink/5"><Icon name="close" size={20} /></button>
        <button type="button" onClick={() => { setPhase('in'); setBreathing(!breathing) }} aria-pressed={breathing} className="relative mx-auto grid h-[168px] w-[168px] place-items-center rounded-full" aria-label={breathing ? 'Stop the breathing ring' : 'Start a slow breathing ring'}>
          <span className="absolute inset-0 rounded-full border-2 border-moss-soft" />
          <span className="breath-ring absolute inset-0 rounded-full" style={{ transform: `scale(${breathing ? (phase === 'in' ? 1 : 0.62) : 0.74})`, transitionDuration: `${breathing ? (phase === 'in' ? IN : OUT) : 800}ms` }} />
          <span className="relative font-display text-[17px] font-bold text-moss-deep">{breathing ? (phase === 'in' ? 'Breathe in' : 'Breathe out') : 'Breathe'}</span>
        </button>
        <h2 className="mt-5 font-display text-[24px] font-bold leading-snug">Soil is resting — back after your next session</h2>
        <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">Look 20 ft away &amp; grab water.</p>
        <button type="button" className="mt-6 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-clay text-[17px] font-extrabold text-[#fff8ec] shadow-[0_3px_0_#7d3622] active:translate-y-[3px] active:shadow-none" onClick={() => { sfx.start(); set({ stage: 'none' }); start() }}>
          Start Next Focus<span className="font-bold opacity-80">{draft.mode === 'flow' ? 'Flow' : `${draft.minutes} min`}</span>
        </button>
      </section>
    </div>
  )
}
