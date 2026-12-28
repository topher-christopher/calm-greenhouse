/** Small hand-drawn line icons, all on a 24px grid. */
const PATHS = {
  play: 'M8 5.5c0-.9 1-1.4 1.7-.9l8.8 6.4c.7.5.7 1.5 0 2l-8.8 6.4c-.7.5-1.7 0-1.7-.9Z',
  pause: 'M8.5 5v14M15.5 5v14',
  stop: 'M6.5 8a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5Z',
  stand: 'M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 14.5ZM9 16l-2 4M15 16l2 4M6 20h12',
  sound: 'M5 9.5v5h3l4 3.5V6L8 9.5ZM15.5 9.5c1.3 1.4 1.3 3.6 0 5M18 7c2.7 2.8 2.7 7.2 0 10',
  mute: 'M5 9.5v5h3l4 3.5V6L8 9.5ZM16 10l4 4M20 10l-4 4',
  chart: 'M5 19V11M10 19V6M15 19v-6M20 19V9',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M18 6l-1.8 1.8M7.8 16.2 6 18',
  crate: 'M4 9h16l-1.3 10H5.3ZM4.6 13.5h14.8M9 9c-1-3 0-5 3-5s4 2 3 5',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  undo: 'M8 6 4.5 9.5 8 13M5 9.5h9a5 5 0 0 1 0 10h-3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  loop: 'M5 12a7 7 0 0 1 12-4.9L19 9M19 5v4h-4M19 12a7 7 0 0 1-12 4.9L5 15M5 19v-4h4',
  pin: 'M12 20.5c-4-4.3-6-7.3-6-10a6 6 0 0 1 12 0c0 2.7-2 5.7-6 10ZM12 8.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  drop: 'M12 3.8c4 4.8 6 7.9 6 10.4a6 6 0 0 1-12 0c0-2.5 2-5.6 6-10.4ZM9 14.5a3 3 0 0 0 2.6 3',
  book: 'M12 7c-2-1.7-4.6-2.3-7.5-2v12.5c2.900-.3 5.5.3 7.5 2 2-1.7 4.6-2.3 7.5-2V5c-2.900-.3-5.5.3-7.5 2ZM12 7v12.5',
  back: 'M14.5 6 8.5 12l6 6',
  next: 'M9.5 6l6 6-6 6',
  leaf: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14ZM5 19c3-5 6-8 10-10',
  flask: 'M9.5 4h5M10.5 4v5.5L5.8 17.5A1.7 1.7 0 0 0 7.3 20h9.4a1.7 1.7 0 0 0 1.5-2.5L13.5 9.5V4M8 14.5h8',
  search: 'M10.5 5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM14.8 14.8 19 19',
  clear: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 3.5v1.8M12 18.7v1.8M3.5 12h1.8M18.7 12h1.8M6 6l1.2 1.2M16.8 16.8 18 18M18 6l-1.2 1.2M7.2 16.8 6 18',
  moon: 'M18.5 14.5A7.5 7.5 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9Z',
  cloudy: 'M7.5 18a4 4 0 0 1-.3-8 5.2 5.2 0 0 1 10-.4A4.2 4.2 0 0 1 17 18Z',
  rain: 'M7.5 14.5a3.7 3.7 0 0 1-.3-7.4 5 5 0 0 1 9.6-.3 3.9 3.9 0 0 1 .2 7.7M9 17l-1 3M13 17l-1 3M17 17l-1 3',
  snow: 'M7.5 14a3.7 3.7 0 0 1-.3-7.4 5 5 0 0 1 9.6-.3 3.9 3.9 0 0 1 .2 7.7M8 17.5v.1M12 17v.1M16 17.5v.1M10 20.5v.1M14 20.5v.1',
  fog: 'M7.5 12.5a3.7 3.7 0 0 1-.3-6.9 5 5 0 0 1 9.6-.3 3.9 3.9 0 0 1 .5 7.2M4 16h13M7 19.5h13',
  storm: 'M7.5 14a3.7 3.7 0 0 1-.3-7.4 5 5 0 0 1 9.6-.3 3.9 3.9 0 0 1 .2 7.7M13 11l-3 5h3.5L11 21',
} as const

export type IconName = keyof typeof PATHS
const FILLED = new Set<IconName>(['play', 'stop'])

export function Icon({ name, size = 22, className = '' }: { name: IconName; size?: number; className?: string }) {
  const thick = name === 'pause' || name === 'snow' ? 2.6 : 1.8
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={PATHS[name]} fill={FILLED.has(name) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={thick} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
