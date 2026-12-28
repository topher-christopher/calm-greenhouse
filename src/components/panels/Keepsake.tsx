import { useEffect, useState } from 'react'
import { portrait } from '../../config/artManifest'
import { speciesById } from '../../config/species'
import { TEMPERS, temperOf } from '../../config/tempers'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import { isFinished } from '../../utils/bloom'
import { Button, Sheet } from '../ui/Controls'
import { BloomBar, bloomNote } from './PedestalPanel'

export function Keepsake({ id }: { id: string }) {
  const plant = useGreenhouse((s) => s.plants.find((p) => p.id === id))
  const company = useGreenhouse((s) => s.company)
  const busy = useGreenhouse((s) => !!s.session || !!s.pending)
  const { keepCompany, pressPlant, skipDay } = useGreenhouse.getState()
  const set = useUi((s) => s.set)
  const [confirming, setConfirming] = useState(false)
  const close = () => set({ keepsake: null })
  const gone = !plant || !!plant.pressedAt
  useEffect(() => { if (gone) set({ keepsake: null }) }, [gone, set])
  if (!plant || gone) return null
  const sp = speciesById(plant.species)
  const temper = TEMPERS[temperOf(plant)]
  const finished = isFinished(plant, Date.now())
  const here = company === id

  const press = () => {
    set({ keepsake: null, stage: 'floating', floating: id, floatFrom: here ? 'pedestal' : 'shelf' })
    pressPlant(id)
  }

  return (
    <Sheet title={sp.name} modal onClose={close}>
      <div className="flex items-center gap-5">
        <img src={portrait(plant)} alt="" className="w-[132px] shrink-0" />
        <div className="min-w-0 space-y-2 text-[15px]">
          <p className="font-display text-[17px] leading-snug text-ink-soft"><b className="text-ink">{temper.name}.</b> {temper.note}</p>
          <p className="font-bold">Grown {new Date(plant.earnedAt).toLocaleDateString([], { weekday: 'short', month: 'long', day: 'numeric' })}</p>
          <p className="flex flex-wrap items-center gap-1.5">
            <span>{plant.minutes + plant.tended} focused minutes</span>
            {plant.category && <span className="rounded-full bg-honey-soft px-2.5 py-0.5 text-[13px] font-bold">{plant.category}</span>}
            {plant.isTest && <span className="rounded-full bg-[#dfeaec] px-2.5 py-0.5 text-[13px] font-bold text-[#2f5362]">Test plant</span>}
          </p>
          {plant.intent && <p className="border-l-[3px] border-honey pl-3 font-semibold leading-snug">{plant.intent}</p>}
        </div>
      </div>
      <div className="mt-5">
        <p className="mb-1.5 text-[14px] font-bold">{bloomNote(plant)}</p>
        <BloomBar plant={plant} />
        <p className="mt-2 text-[13.5px] leading-snug text-ink-soft">{finished ? 'It has bloomed for as long as it could. There’s no hurry: it waits until you’re ready.' : here ? 'It ages one day at a time while it keeps you company, never while the greenhouse is closed.' : 'Resting on the shelf, where it never ages.'}</p>
      </div>
      {confirming ? (
        <div className="mt-4 rounded-2xl bg-paper-deep/80 p-4">
          <p className="mb-3 text-[14.5px] font-semibold leading-snug">Press it early? It leaves the room and becomes an album page for good.</p>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => setConfirming(false)}>Keep it here</Button>
            <Button tone="clay" className="flex-1" onClick={press}>Press it</Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {!here && <Button tone={finished ? 'paper' : 'clay'} className="flex-1" disabled={busy} onClick={() => { keepCompany(id); close() }}>Put on the pedestal</Button>}
          <Button icon="book" tone={finished ? 'clay' : 'paper'} className="flex-1" disabled={busy} onClick={() => (finished ? press() : setConfirming(true))}>Press into the album</Button>
          {plant.isTest && !finished && <Button icon="flask" tone="quiet" className="w-full !text-[14px]" onClick={() => skipDay(id)}>Test plant: skip a day ahead</Button>}
        </div>
      )}
    </Sheet>
  )
}
