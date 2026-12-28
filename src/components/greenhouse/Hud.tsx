import { useGreenhouse } from '../../store/useGreenhouse'
import { useUi, type Panel } from '../../store/useUi'
import { sfx } from '../../audio/engine'
import type { Condition } from '../../types'
import { formatTemp } from '../../utils/weather'
import { elapsedMs, formatClock, isPaused, remainingMs } from '../focus/timerEngine'
import { Icon, type IconName } from '../ui/Icon'
import { useAtmosphere, useNow } from './useAtmosphere'

const CONDITION: Record<Condition, string> = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow', fog: 'Fog', storm: 'Storm' }

/** The slate sign hanging from the glass: time, temperature and weather. */
export function ClockSign() {
  const now = useNow(1000)
  const { light, condition } = useAtmosphere()
  const reading = useGreenhouse((s) => s.reading)
  const { units, weather } = useGreenhouse((s) => s.settings)
  const session = useGreenhouse((s) => s.session)
  const deskStand = useUi((s) => s.deskStand)
  const parts = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' }).formatToParts(now)
  const period = parts.find((p) => p.type === 'dayPeriod')?.value
  const time = parts.filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim()
  const label = weather === 'live' ? reading?.label ?? null : CONDITION[condition]
  const icon: IconName = condition === 'clear' ? (light.sunUp ? 'clear' : 'moon') : condition
  const showTimer = deskStand && session

  return (
    <div className="sign pointer-events-none absolute left-1/2 top-0 z-10" style={{ filter: `brightness(${1 - light.lamps * 0.1})` }}>
      <div className="sign-ropes" style={{ height: 'calc(var(--safe-t) + 22px)' }} />
      <div className="sign-board">
        <div className="flex items-baseline justify-center gap-1.5 leading-none" role="timer" aria-label="Local time">
          <span className="nums font-display text-[38px] font-bold tracking-[-.01em] sm:text-[44px]">{time}</span>
          {period && <span className="text-[13px] font-bold opacity-75">{period}</span>}
        </div>
        {(reading || label) && (
          <div className="mt-1.5 flex items-center justify-center gap-1.5 whitespace-nowrap text-[14px] font-semibold leading-none text-[#e9dfc4]">
            <Icon name={icon} size={17} className="text-[#f3cf7f]" />
            {reading && <span className="nums">{formatTemp(reading.tempC, units)}{units}</span>}
            {label && <span className="opacity-85">{label}</span>}
          </div>
        )}
        {showTimer && (
          <div className="nums mt-2 border-t border-white/15 pt-2 text-center text-[14px] font-bold leading-none text-[#f3cf7f]">
            {isPaused(session) ? 'Paused' : session.mode === 'flow' ? `${formatClock(elapsedMs(session, now))} in flow` : `${formatClock(remainingMs(session, now), true)} left`}
          </div>
        )}
      </div>
    </div>
  )
}

function RoundButton({ icon, label, onClick, badge, text }: { icon: IconName; label: string; onClick: () => void; badge?: number; text?: string }) {
  return (
    <button type="button" className="hud-button relative" aria-label={label} title={label} onClick={() => { sfx.tap(); onClick() }}>
      <Icon name={icon} />
      {text && <span className="hidden pr-1 text-[14px] font-bold lg:inline">{text}</span>}
      {!!badge && <span className="nums absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-clay px-1 text-[12px] font-extrabold text-[#fff8ec]">{badge}</span>}
    </button>
  )
}

export function CornerControls() {
  const set = useUi((s) => s.set)
  const say = useUi((s) => s.say)
  const bank = useGreenhouse((s) => s.bank.length)
  const muted = useGreenhouse((s) => s.muted)
  const open = (panel: Panel) => () => set({ panel })
  return (
    <>
      <div className="absolute z-20 flex flex-col gap-2.5 sm:flex-row" style={{ left: 'calc(var(--safe-l) + 14px)', top: 'calc(var(--safe-t) + 14px)' }}>
        <RoundButton icon={muted ? 'mute' : 'sound'} label="Ambient sound" onClick={open('sound')} />
        <RoundButton icon="chart" label="Insights and collection" onClick={open('insights')} />
        {bank > 0 && <RoundButton icon="crate" label={`Banked crates: ${bank}`} badge={bank} onClick={open('crates')} />}
      </div>
      <div className="absolute z-20 flex flex-col-reverse gap-2.5 sm:flex-row" style={{ right: 'calc(var(--safe-r) + 14px)', top: 'calc(var(--safe-t) + 14px)' }}>
        <RoundButton icon="stand" label="Desk Stand: hide the controls" text="Hide UI" onClick={() => { set({ deskStand: true, panel: null }); say('Tap anywhere to bring the controls back') }} />
        <RoundButton icon="gear" label="Settings" onClick={open('settings')} />
      </div>
    </>
  )
}
