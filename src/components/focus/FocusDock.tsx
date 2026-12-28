import { useState } from 'react'
import { sfx } from '../../audio/engine'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import type { Category } from '../../types'
import { useNow } from '../greenhouse/useAtmosphere'
import { STAGES, stageOf } from '../greenhouse/art'
import { Button } from '../ui/Controls'
import { Icon } from '../ui/Icon'
import { PRESETS, dropsFor, elapsedMs, formatClock, growth, isPaused, remainingMs } from './timerEngine'

const CATEGORIES: Category[] = ['Work', 'Study', 'Creative', 'Life']

export function FocusDock() {
  const session = useGreenhouse((s) => s.session)
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-3" style={{ paddingBottom: 'calc(var(--safe-b) + 14px)' }}>
      {session ? <RunningDock /> : <SetupDock />}
    </div>
  )
}

function SetupDock() {
  const draft = useGreenhouse((s) => s.draft)
  const setDraft = useGreenhouse((s) => s.setDraft)
  const start = useGreenhouse((s) => s.startSession)
  const testBreak = useGreenhouse((s) => s.testBreak)
  const pick = (mode: 'countdown' | 'flow', minutes = draft.minutes) => { sfx.tap(); setDraft({ mode, minutes }) }
  const seg = (on: boolean) => `h-10 rounded-xl px-3 text-[15px] font-bold transition-colors ${on ? 'bg-moss-deep text-[#fbf6e6]' : 'text-ink-soft hover:text-ink'}`

  return (
    <form className="dock paper pointer-events-auto" onSubmit={(e) => { e.preventDefault(); sfx.start(); (document.activeElement as HTMLElement)?.blur(); start() }}>
      <div role="group" aria-label="Session length" className="dock-time nums flex items-center rounded-2xl bg-paper-deep p-1">
        {PRESETS.map((m) => {
          const on = draft.mode === 'countdown' && draft.minutes === m
          return <button key={m} type="button" aria-pressed={on} aria-label={`${m} minutes`} className={`${seg(on)} flex-1`} onClick={() => pick('countdown', m)}>{m}{on && <span className="ml-1 text-[12px] font-semibold opacity-80">min</span>}</button>
        })}
        <button type="button" aria-pressed={draft.mode === 'flow'} aria-label="Flow: open-ended stopwatch" className={`${seg(draft.mode === 'flow')} flex-1`} onClick={() => pick('flow')}>Flow</button>
      </div>
      <div className="dock-cats flex items-center gap-1" role="group" aria-label="Category (optional)">
        {CATEGORIES.map((c) => {
          const on = draft.category === c
          return (
            <button key={c} type="button" aria-pressed={on} onClick={() => { sfx.tap(); setDraft({ category: on ? null : c }) }} className={`h-9 rounded-full border px-2 text-[13px] sm:px-2.5 font-bold transition-colors ${on ? 'border-honey bg-honey-soft text-ink' : 'border-transparent text-ink-soft hover:bg-ink/5'}`}>{c}</button>
          )
        })}
        <button type="button" onClick={() => { sfx.tap(); testBreak() }} title="Test Break: get a simulated 25-minute crate" className="ml-auto inline-flex h-9 shrink-0 items-center whitespace-nowrap gap-1 rounded-full px-2 text-[12.5px] font-bold text-ink-faint hover:bg-ink/5 hover:text-ink">
          <Icon name="flask" size={16} />Test Break
        </button>
      </div>
      <div className="dock-go flex min-w-0 items-center gap-2">
        <input
          value={draft.intent} maxLength={60} onChange={(e) => setDraft({ intent: e.target.value })} aria-label="What are you working on? (optional)" placeholder="One small thing to do…" enterKeyHint="go" autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-2xl border border-paper-edge bg-[#fffaf0] px-3.5 text-[16px] font-semibold text-ink placeholder:font-medium placeholder:text-ink-faint focus:border-moss focus:outline-none"
        />
        <button type="submit" className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-clay pl-3.5 pr-4 text-[16px] font-extrabold text-[#fff8ec] shadow-[0_2px_0_#7d3622] transition-transform active:translate-y-[2px] active:shadow-none">
          <Icon name="play" size={18} />Start
        </button>
      </div>
    </form>
  )
}

function RunningDock() {
  const session = useGreenhouse((s) => s.session)!
  const togglePause = useGreenhouse((s) => s.togglePause)
  const end = useGreenhouse((s) => s.endSession)
  const say = useUi((s) => s.say)
  const [confirming, setConfirming] = useState(false)
  const now = useNow(500)
  const elapsed = elapsedMs(session, now)
  const paused = isPaused(session)
  const flow = session.mode === 'flow'
  const drops = dropsFor(session.mode, elapsed, false)
  const g = growth(session, now)

  const finish = () => {
    const reason = end()
    if (reason === 'too-short') say('Under five minutes, so no crate this time. The start still counts.')
    if (reason === 'withered') say(session.plantId ? 'No crate this time. Your plant is perfectly fine.' : 'That seedling went to the compost. Your shelves are untouched.')
  }

  if (confirming) {
    return (
      <div className="dock-run paper pointer-events-auto flex-wrap justify-center !gap-3">
        <p className="text-center text-[15px] font-semibold leading-snug text-ink">
          {session.strict && !flow ? session.plantId ? 'Strict Mode: stopping now gives up this crate. Your plant is safe.' : 'Strict Mode: stopping now composts this plant.' : drops ? `Wrap up now and keep ${drops} harvest ${drops === 1 ? 'drop' : 'drops'}?` : 'Stop here? Crates start at five minutes.'}
        </p>
        <div className="flex gap-2">
          <Button onClick={() => setConfirming(false)}>Keep going</Button>
          <Button tone="clay" onClick={finish}>{session.strict && !flow ? 'Give up' : 'Wrap up'}</Button>
        </div>
      </div>
    )
  }
  return (
    <div className="dock-run paper pointer-events-auto">
      <Ring value={flow ? (elapsed % 300_000) / 300_000 : elapsed / session.targetMs} paused={paused} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="nums font-display text-[32px] font-bold leading-none text-ink" role="timer">{flow ? formatClock(elapsed) : formatClock(remainingMs(session, now), true)}</span>
          <span className="truncate text-[13px] font-bold text-ink-faint">{paused ? 'Paused, resting in the shade' : flow ? `${drops} ${drops === 1 ? 'drop' : 'drops'}` : session.plantId ? 'In good company' : STAGES[stageOf(g)]}</span>
        </div>
        {(session.intent || session.category) && (
          <p className="mt-1 truncate text-[14px] font-semibold text-ink-soft">
            {session.category && <span className="mr-1.5 rounded-full bg-honey-soft px-2 py-0.5 text-[12px] font-bold text-ink">{session.category}</span>}
            {session.intent}
          </p>
        )}
      </div>
      {!session.strict && <Button icon={paused ? 'play' : 'pause'} tone={paused ? 'clay' : 'paper'} label={paused ? 'Resume' : 'Pause'} className="!px-3" onClick={() => togglePause()} />}
      <Button icon="stop" label={flow ? 'Finish' : 'End early'} className="!px-3" onClick={() => (flow && drops > 0 ? finish() : setConfirming(true))} />
    </div>
  )
}

function Ring({ value, paused }: { value: number; paused: boolean }) {
  const c = 2 * Math.PI * 19
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="none" stroke="#e6d6b6" strokeWidth="6" />
      <circle cx="24" cy="24" r="19" fill="none" stroke={paused ? '#b9a88c' : '#4f7259'} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} style={{ transition: 'stroke-dashoffset .6s linear, stroke .6s' }} />
    </svg>
  )
}
