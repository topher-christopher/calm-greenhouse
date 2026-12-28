import { useMemo, useState } from 'react'
import { portrait } from '../../config/artManifest'
import { speciesById } from '../../config/species'
import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi } from '../../store/useUi'
import { hourLabel, summarize } from '../../utils/insights'
import { sfx } from '../../audio/engine'
import { Button, Sheet } from '../ui/Controls'

export function InsightsPanel() {
  const sessions = useGreenhouse((s) => s.sessions)
  const everything = useGreenhouse((s) => s.plants)
  const plants = useMemo(() => everything.filter((p) => !p.pressedAt), [everything])
  const pressed = everything.length - plants.length
  const set = useUi((s) => s.set)
  const data = useMemo(() => summarize(sessions), [sessions])
  const hours = data.totalMs / 3_600_000

  return (
    <Sheet title="Insights" onClose={() => set({ panel: null })}>
      <div className="rounded-2xl bg-paper-deep/70 px-5 py-4">
        <p className="text-[14px] font-bold text-ink-soft">Total focus</p>
        <p className="font-display text-[42px] font-bold leading-tight">{hours >= 10 ? Math.round(hours) : hours.toFixed(1)}<span className="ml-1.5 text-[20px]">hours</span></p>
        <p className="text-[13.5px] text-ink-soft">{data.sessions ? `Across ${data.sessions} ${data.sessions === 1 ? 'session' : 'sessions'}` : 'Your first session will show up here.'}</p>
      </div>
      <dl className="grid grid-cols-3 gap-3 py-5 text-center">
        <Stat label="Tasks finished" value={data.taskRate === null ? 'None yet' : `${Math.round(data.taskRate * 100)}%`} />
        <Stat label="Best hour" value={data.bestHour === null ? 'None yet' : hourLabel(data.bestHour)} />
        <Stat label="Average stretch" value={data.avgStretchMs === null ? 'None yet' : `${Math.max(1, Math.round(data.avgStretchMs / 60_000))} min`} />
      </dl>
      {data.bestHour !== null && <HourChart hours={data.hours} best={data.bestHour} />}

      <h3 className="mb-1 mt-6 font-display text-[18px] font-bold">Collection</h3>
      {plants.length ? (
        <ul className="-mx-1 grid grid-cols-4 gap-1">
          {[...plants].reverse().map((p) => (
            <li key={p.id}>
              <button type="button" className="relative w-full rounded-2xl p-1 hover:bg-ink/5" aria-label={`${speciesById(p.species).name}, ${new Date(p.earnedAt).toLocaleDateString()}`} onClick={() => { sfx.tap(); set({ panel: null, keepsake: p.id }) }}>
                <img src={portrait(p)} alt="" className="w-full" loading="lazy" />
                {p.isTest && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[#dfeaec] px-2 text-[11px] font-bold text-[#2f5362]">Test</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="text-[14.5px] leading-relaxed text-ink-soft">Every plant you grow is kept here, even after the shelves fill up.</p>}
      <Button icon="book" className="mt-4 w-full" onClick={() => set({ panel: 'album', page: null })}>Open the album{pressed ? ` (${pressed} pressed)` : ''}</Button>
    </Sheet>
  )
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dd className={`font-display font-bold leading-tight ${value === 'None yet' ? 'py-1 text-[15px] text-ink-faint' : 'text-[23px]'}`}>{value}</dd>
    <dt className="mt-0.5 text-[12.5px] font-semibold leading-tight text-ink-soft">{label}</dt>
  </div>
)

/** Focused minutes by hour of day. One measure, one colour; the best hour is labelled. */
function HourChart({ hours, best }: { hours: number[]; best: number }) {
  const [active, setActive] = useState<number | null>(null)
  const top = Math.max(...hours)
  const W = 336
  const H = 96
  const step = W / 24
  const shown = active ?? best
  const mins = Math.round(hours[shown])
  return (
    <figure className="rounded-2xl border border-paper-edge/80 px-3 pb-2 pt-3">
      <figcaption className="mb-1 flex items-baseline justify-between px-1 text-[13.5px]">
        <span className="font-bold text-ink-soft">Focus by hour of day</span>
        <span className="nums font-bold text-ink">{hourLabel(shown)}: {mins} min</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full touch-pan-y" role="img" aria-label={`Focused minutes by hour. Most at ${hourLabel(best)}.`} onPointerLeave={() => setActive(null)}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="#dfcba6" />
        {hours.map((v, i) => {
          const h = v > 0 ? Math.max(4, (v / top) * (H - 8)) : 0
          return (
            <g key={i} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
              <rect x={i * step} y="0" width={step} height={H} fill="transparent" />
              {h > 0 && <path d={`M${i * step + 2},${H}V${H - h + 3}q0,-3 3,-3H${(i + 1) * step - 5}q3,0 3,3V${H}Z`} fill="#4f7259" opacity={i === shown ? 1 : 0.5} />}
            </g>
          )
        })}
        {[0, 6, 12, 18].map((i) => <text key={i} x={i * step + step / 2} y={H + 14} textAnchor={i ? 'middle' : 'start'} fontSize="11" fontWeight="600" fill="#6b5a49">{hourLabel(i)}</text>)}
      </svg>
      <table className="sr-only"><tbody>{hours.map((v, i) => v > 0 && <tr key={i}><th>{hourLabel(i)}</th><td>{Math.round(v)} minutes</td></tr>)}</tbody></table>
    </figure>
  )
}
