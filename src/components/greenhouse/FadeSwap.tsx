import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Crossfades between versions of a full-size child whenever `id` changes. */
export function FadeSwap({ id, children, ms = 2400 }: { id: string; children: ReactNode; ms?: number }) {
  const [stack, setStack] = useState([{ id, node: children }])
  const timer = useRef(0)
  useEffect(() => {
    setStack((s) => (s[s.length - 1].id === id ? s : [...s.slice(-2), { id, node: children }]))
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStack((s) => s.slice(-1)), ms + 100)
    return () => window.clearTimeout(timer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  return (
    <>
      {stack.map((s, i) => (
        <div key={s.id} className="absolute inset-0" style={i ? { animation: `fade-in ${ms}ms ease-in-out both` } : undefined}>{s.node}</div>
      ))}
    </>
  )
}
