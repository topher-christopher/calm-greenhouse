import { useState } from 'react'
import { award, besideFor } from '../components/panels/HarvestDrawer'
import { Button, Sheet } from '../components/ui/Controls'
import { sfx } from '../audio/engine'
import { useGreenhouse } from '../store/useGreenhouse'
import type { BreakMode, Crate } from '../types'
import { MergeBreak } from './merge-break/MergeBreak'
import { PopBreak } from './pop-break/PopBreak'

const MODES: { value: BreakMode; label: string; tag: string }[] = [
  { value: 'merge', tag: 'A', label: 'Closed-Loop Merge' },
  { value: 'pop', tag: 'B', label: 'Cluster-Pop Harvest' },
]

export function BreakView({ crate }: { crate: Crate }) {
  const mode = useGreenhouse((s) => s.breakMode)
  const setMode = useGreenhouse((s) => s.setBreakMode)
  // Each switch deals the same crate afresh; the crate itself is only spent at the end.
  const [attempt, setAttempt] = useState(0)
  const beside = useGreenhouse((s) => !!besideFor(crate, s.plants))
  const Game = mode === 'merge' ? MergeBreak : PopBreak
  return (
    <Sheet title="Harvest break" modal wide header={<Button tone="quiet" className="-mr-2 !text-[14px]" onClick={() => award('auto')}>{beside ? 'Skip the game' : 'Auto-Pot instead'}</Button>}>
      <div role="group" aria-label="Break game" className="mx-auto mb-4 flex w-full max-w-[460px] rounded-2xl bg-paper-deep p-1">
        {MODES.map((m) => {
          const on = m.value === mode
          return (
            <button
              key={m.value} type="button" aria-pressed={on} onClick={() => { if (on) return; sfx.tap(); setMode(m.value); setAttempt((a) => a + 1) }}
              className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-2 text-[14.5px] font-bold leading-tight transition-colors ${on ? 'bg-[#fffaf0] text-ink shadow-[0_1px_4px_rgba(48,32,18,.22)]' : 'text-ink-soft hover:text-ink'}`}
            >
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[13px] ${on ? 'bg-moss-deep text-[#fbf6e6]' : 'bg-ink/10'}`}>{m.tag}</span>
              {m.label}
            </button>
          )
        })}
      </div>
      <Game key={`${crate.id}-${mode}-${attempt}`} crate={crate} attempt={attempt} onFinish={() => award(mode)} />
    </Sheet>
  )
}
