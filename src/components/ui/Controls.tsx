import { useEffect, useRef, type ReactNode } from 'react'
import { sfx } from '../../audio/engine'
import { Icon, type IconName } from './Icon'

type Tone = 'clay' | 'paper' | 'quiet' | 'danger'
const TONES: Record<Tone, string> = {
  clay: 'bg-clay text-[#fff8ec] shadow-[0_2px_0_#7d3622,0_8px_18px_-8px_rgba(80,34,18,.8)] active:translate-y-[2px] active:shadow-[0_0_0_#7d3622]',
  paper: 'bg-[#fffaf0] text-ink border border-paper-edge shadow-[0_2px_0_#dfcba6] active:translate-y-[2px] active:shadow-none',
  quiet: 'text-ink-soft hover:text-ink hover:bg-ink/5',
  danger: 'bg-[#fff3ee] text-clay-deep border border-clay-soft shadow-[0_2px_0_#e5b9a4] active:translate-y-[2px] active:shadow-none',
}

export function Button({ tone = 'paper', icon, children, className = '', onClick, disabled, label }: {
  tone?: Tone; icon?: IconName; children?: ReactNode; className?: string; onClick?: () => void; disabled?: boolean; label?: string
}) {
  return (
    <button
      type="button" disabled={disabled} aria-label={label}
      onClick={() => { sfx.tap(); onClick?.() }}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 py-2 text-[15px] font-bold leading-tight transition-[transform,box-shadow,background-color,color] duration-100 disabled:pointer-events-none disabled:opacity-45 ${TONES[tone]} ${className}`}
    >
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  )
}

export function Chips<T extends string | number>({ options, value, onChange, label, className = '', size = 'md' }: {
  options: { value: T; label: string; icon?: IconName }[]; value: T | null; onChange: (v: T) => void; label: string; className?: string; size?: 'md' | 'sm'
}) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-1.5 ${className}`}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value} type="button" aria-pressed={on}
            onClick={() => { sfx.tap(); onChange(o.value) }}
            className={`inline-flex items-center gap-1.5 rounded-full border font-bold transition-colors duration-150 ${size === 'sm' ? 'min-h-[36px] px-3 text-[13px]' : 'min-h-[40px] px-3.5 text-[14px]'} ${on ? 'border-moss-deep bg-moss-deep text-[#fbf6e6]' : 'border-paper-edge bg-[#fffaf0] text-ink-soft hover:border-ink-faint'}`}
          >
            {o.icon && <Icon name={o.icon} size={16} />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Toggle({ checked, onChange, title, note }: { checked: boolean; onChange: (v: boolean) => void; title: string; note?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => { sfx.tap(); onChange(!checked) }} className="flex w-full items-center gap-4 py-2.5 text-left">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-ink">{title}</span>
        {note && <span className="mt-0.5 block text-[13px] leading-snug text-ink-soft">{note}</span>}
      </span>
      <span className={`relative h-[30px] w-[52px] shrink-0 rounded-full border transition-colors duration-200 ${checked ? 'border-moss-deep bg-moss' : 'border-paper-edge bg-paper-deep'}`}>
        <span className={`absolute left-[3px] top-[3px] h-[22px] w-[22px] rounded-full bg-[#fffaf0] shadow-[0_1px_3px_rgba(48,32,18,.4)] transition-transform duration-200 ${checked ? 'translate-x-[22px]' : ''}`} />
      </span>
    </button>
  )
}

/**
 * A paper sheet: slides up from the bottom on phones, sits at the side on iPad.
 * `modal` centres it instead and keeps it open until a choice is made.
 */
export function Sheet({ title, onClose, children, modal = false, wide = false, header }: { title: string; onClose?: () => void; children: ReactNode; modal?: boolean; wide?: boolean; header?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href]')]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); before?.focus?.({ preventScroll: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className={`absolute inset-0 z-40 flex ${modal ? 'items-end justify-center sm:items-center' : 'items-end justify-center sm:items-stretch sm:justify-end'}`}>
      <div className="scrim absolute inset-0 bg-[#231a24]/35" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className={`sheet paper relative flex max-h-[88%] w-full flex-col overflow-hidden rounded-t-[28px] outline-none ${modal ? `sheet-up sm:max-h-[92%] sm:w-auto sm:rounded-[28px] ${wide ? 'sm:min-w-[620px] sm:max-w-[700px]' : 'sm:min-w-[440px] sm:max-w-[500px]'}` : 'sheet-side sm:m-4 sm:max-h-none sm:w-[400px] sm:rounded-[28px]'}`}
        style={{ paddingBottom: 'var(--safe-b)' }}
      >
        <header className="flex items-center gap-3 px-6 pb-2 pt-5">
          <h2 className="flex-1 font-display text-[25px] font-bold leading-tight text-ink">{title}</h2>
          {header}
          {onClose && (
            <button type="button" onClick={() => { sfx.tap(); onClose() }} aria-label="Close" className="-mr-2 grid h-11 w-11 place-items-center rounded-full text-ink-soft hover:bg-ink/5">
              <Icon name="close" />
            </button>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">{children}</div>
      </div>
    </div>
  )
}
