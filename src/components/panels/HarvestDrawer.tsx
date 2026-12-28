import type { ReactNode } from 'react'
import { cratePicture } from '../../config/artManifest'
import { speciesById } from '../../config/species'
import { sfx } from '../../audio/engine'
import { BANK_LIMIT, newId, useGreenhouse, type Pending } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import type { Crate, Plant } from '../../types'
import { Button, Sheet } from '../ui/Controls'
import { Icon, type IconName } from '../ui/Icon'

/** The plant that kept you company for this crate, if it is still around. */
export const besideFor = (crate: Crate, plants: Plant[]) => plants.find((p) => p.id === crate.plantId)

/** Turns the pending crate into a plant and sends it floating to its shelf, or thanks the plant you focused beside. */
export function award(via: Plant['via']) {
  const { pending, plants, awardPlant } = useGreenhouse.getState()
  if (pending && besideFor(pending.crate, plants)) {
    awardPlant('', via)
    sfx.bloom()
    useUi.getState().set({ stage: 'rest', panel: null })
    return
  }
  const id = newId('plant')
  // Mark it as travelling first, so it never flashes on the shelf before it lands.
  useUi.getState().set({ stage: 'floating', floating: id, floatFrom: 'pedestal', panel: null })
  awardPlant(id, via)
}

export function HarvestDrawer({ pending }: { pending: Pending }) {
  const { crate, sessionId } = pending
  const bank = useGreenhouse((s) => s.bank.length)
  const bankPending = useGreenhouse((s) => s.bankPending)
  const answer = useGreenhouse((s) => s.answerTask)
  const { set, say } = useUi.getState()
  const full = bank >= BANK_LIMIT
  const beside = useGreenhouse((s) => !!besideFor(crate, s.plants))
  const name = speciesById(crate.species).name
  const drops = `${crate.drops} harvest ${crate.drops === 1 ? 'drop' : 'drops'}`

  return (
    <Sheet title="Your harvest is ready" modal header={crate.isTest ? <span className="rounded-full bg-[#dfeaec] px-3 py-1 text-[13px] font-bold text-[#2f5362]">Test crate</span> : undefined}>
      <div className="mb-4 flex items-center gap-4">
        <img src={cratePicture(crate.species)} alt="" className="w-[128px] shrink-0" />
        <p className="text-[15.5px] leading-relaxed text-ink-soft">
          <b className="text-ink">{crate.minutes} focused minutes</b> {beside ? <>beside your <b className="text-ink">{name}</b> earned {drops}.</> : <>grew a <b className="text-ink">{name}</b> and {drops}.</>}
        </p>
      </div>
      {sessionId && (
        <div className="mb-4 rounded-2xl bg-paper-deep/80 p-4">
          <p className="mb-3 text-[15px] font-semibold leading-snug">{crate.intent ? <>Did you finish “{crate.intent}”?</> : 'Did you finish what you set out to do?'}</p>
          <div className="flex gap-2.5">
            <Button icon="check" className="flex-1" onClick={() => answer('done')}>Done</Button>
            <Button icon="loop" className="flex-1" onClick={() => answer('continue')}>Continue</Button>
          </div>
        </div>
      )}
      <div className="space-y-2.5">
        <Option icon="leaf" title="Open Break" note="A two-minute potting game with a real ending" primary onClick={() => set({ stage: 'break' })} />
        <Option icon="pin" title={beside ? 'Skip the game' : 'Auto-Pot'} note={beside ? `Add these minutes to your ${name} and rest your eyes` : 'Send the plant to its shelf and rest your eyes'} onClick={() => award('auto')} />
        <Option icon="crate" title="Bank Crate" note={full ? 'Your four crate spaces are full' : `Keep it for later. It never expires. ${bank} of ${BANK_LIMIT} stored`} disabled={full} onClick={() => { bankPending(); say('Crate banked. Open it any time from the top left.') }} />
      </div>
    </Sheet>
  )
}

function Option({ icon, title, note, onClick, primary, disabled }: { icon: IconName; title: ReactNode; note: string; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button" disabled={disabled} onClick={() => { sfx.tap(); onClick() }}
      className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition-transform active:translate-y-[2px] disabled:opacity-50 ${primary ? 'border-clay bg-clay text-[#fff8ec] shadow-[0_3px_0_#7d3622]' : 'border-paper-edge bg-[#fffaf0] shadow-[0_2px_0_#dfcba6]'}`}
    >
      <Icon name={icon} size={26} className={primary ? '' : 'text-moss'} />
      <span>
        <span className="block text-[17px] font-extrabold leading-tight">{title}</span>
        <span className={`mt-0.5 block text-[13.5px] leading-snug ${primary ? 'text-[#ffe9d8]' : 'text-ink-soft'}`}>{note}</span>
      </span>
    </button>
  )
}

export function CratesPanel() {
  const bank = useGreenhouse((s) => s.bank)
  const open = useGreenhouse((s) => s.openBanked)
  const { set } = useUi.getState()
  return (
    <Sheet title="Banked crates" onClose={() => set({ panel: null })}>
      <p className="mb-4 text-[14.5px] leading-relaxed text-ink-soft">Open one whenever you’d like a break. They keep for as long as you need.</p>
      {bank.length ? (
        <ul className="grid grid-cols-2 gap-3">
          {bank.map((c) => (
            <li key={c.id}>
              <button type="button" className="w-full rounded-2xl border border-paper-edge bg-[#fffaf0] p-3 text-center shadow-[0_2px_0_#dfcba6] active:translate-y-[2px]" onClick={() => { sfx.tap(); set({ panel: null }); open(c.id) }}>
                <img src={cratePicture(c.species)} alt="" className="mx-auto w-28" />
                <span className="block text-[15px] font-bold leading-tight">{speciesById(c.species).name}</span>
                <span className="text-[13px] text-ink-soft">{c.isTest ? 'Test crate' : `${c.minutes} min, ${new Date(c.earnedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}`}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="text-[14.5px] text-ink-soft">No crates stored right now.</p>}
    </Sheet>
  )
}
