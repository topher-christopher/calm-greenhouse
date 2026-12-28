import { plantPicture, portrait } from '../../config/artManifest'
import { SPECIES, speciesById } from '../../config/species'
import { TEMPERS, temperOf } from '../../config/tempers'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import { sfx } from '../../audio/engine'
import type { Plant } from '../../types'
import { daysLeft, isFinished, lifeOf } from '../../utils/bloom'
import { Sheet } from '../ui/Controls'

export const bloomNote = (p: Plant) => {
  if (isFinished(p, Date.now())) return 'Ready for the album'
  const left = daysLeft(p)
  return p.days === 0 ? `${lifeOf(p)} days of bloom` : left === 0 ? 'Its last day in bloom' : `${left} ${left === 1 ? 'day' : 'days'} of bloom left`
}

export function BloomBar({ plant }: { plant: Plant }) {
  return (
    <span className="block h-[7px] overflow-hidden rounded-full bg-[#ead9b8]" aria-hidden="true">
      <span className="block h-full rounded-full bg-moss" style={{ width: `${(daysLeft(plant) / lifeOf(plant)) * 100}%` }} />
    </span>
  )
}

/** Choose what stands in the middle of the room: a new seed, or a plant you already grew. */
export function PedestalPanel() {
  const plants = useGreenhouse((s) => s.plants)
  const company = useGreenhouse((s) => s.company)
  const next = useGreenhouse((s) => s.nextSpecies)
  const { growNew, keepCompany } = useGreenhouse.getState()
  const { set } = useUi.getState()
  const grown = plants.filter((p) => !p.pressedAt).reverse()
  const choose = (fn: () => void) => () => { sfx.drop(); fn(); set({ panel: null }) }
  const card = (on: boolean) => `w-full rounded-2xl border p-2 transition-colors ${on ? 'border-moss-deep bg-[#e6eedb]' : 'border-paper-edge bg-[#fffaf0] hover:border-ink-faint'}`

  return (
    <Sheet title="On the pedestal" onClose={() => set({ panel: null })}>
      <h3 className="font-display text-[18px] font-bold">Grow something new</h3>
      <p className="mb-3 mt-0.5 text-[14px] leading-snug text-ink-soft">It opens a little more with every minute you focus.</p>
      <ul className="grid grid-cols-3 gap-2">
        {SPECIES.map((sp) => {
          const on = !company && next === sp.id
          return (
            <li key={sp.id}>
              <button type="button" aria-pressed={on} className={`${card(on)} h-full text-center`} onClick={choose(() => growNew(sp.id))}>
                <img src={plantPicture(sp.id)} alt="" className="mx-auto w-[68px]" />
                <span className="block text-[13.5px] font-bold leading-tight">{sp.name}</span>
                <span className="block text-[12.5px] leading-tight text-ink-soft">{sp.days} days</span>
              </button>
            </li>
          )
        })}
      </ul>

      <h3 className="mt-6 font-display text-[18px] font-bold">Focus beside one you grew</h3>
      <p className="mb-3 mt-0.5 text-[14px] leading-snug text-ink-soft">
        {grown.length ? 'Your minutes are added to its story. A plant only ages on days it spends here, and can have one drink a day.' : 'Plants you grow can come back here to keep you company. You’ll find them in this list.'}
      </p>
      <ul className="space-y-2">
        {grown.map((p) => (
          <li key={p.id}>
            <button type="button" aria-pressed={company === p.id} className={`${card(company === p.id)} flex items-center gap-3 text-left`} onClick={choose(() => keepCompany(p.id))}>
              <img src={portrait(p)} alt="" className="w-[56px] shrink-0" loading="lazy" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15.5px] font-bold leading-tight">{speciesById(p.species).name}</span>
                <span className="mb-1.5 mt-0.5 block text-[13px] leading-tight text-ink-soft">{TEMPERS[temperOf(p)].name}. {bloomNote(p)}{p.isTest ? '. Test plant' : ''}</span>
                <BloomBar plant={p} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
