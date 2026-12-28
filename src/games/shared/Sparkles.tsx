import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { reducedMotion } from '../../utils/motion'

export interface SparkleHandle { burst: (x: number, y: number, color: string, count?: number, power?: number) => void }
interface Bit { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number; color: string; spin: number; petal: boolean }

/** Petal-and-pollen particles drawn over a game tray. Idle when nothing is flying. */
export const Sparkles = forwardRef<SparkleHandle>(function Sparkles(_, ref) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const bits = useRef<Bit[]>([])
  const raf = useRef(0)

  useImperativeHandle(ref, () => ({
    burst(x, y, color, count = 10, power = 1) {
      if (reducedMotion()) return
      for (let i = 0; i < count && bits.current.length < 320; i++) {
        const a = Math.random() * Math.PI * 2
        const v = (50 + Math.random() * 170) * power
        const max = 0.55 + Math.random() * 0.6
        bits.current.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * power, r: 2.5 + Math.random() * 4.5, life: max, max, color: Math.random() < 0.3 ? '#fff1c4' : color, spin: Math.random() * 6, petal: Math.random() < 0.6 })
      }
      if (!raf.current) loop()
    },
  }))

  const loop = () => {
    const c = canvas.current
    if (!c) return
    const g = c.getContext('2d')!
    const px = Math.min(2, window.devicePixelRatio || 1)
    const { clientWidth: w, clientHeight: h } = c
    if (c.width !== Math.round(w * px)) { c.width = Math.round(w * px); c.height = Math.round(h * px) }
    let last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      g.setTransform(px, 0, 0, px, 0, 0)
      g.clearRect(0, 0, w, h)
      bits.current = bits.current.filter((b) => (b.life -= dt) > 0)
      for (const b of bits.current) {
        b.vy += 260 * dt
        b.vx *= 1 - 1.6 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        g.globalAlpha = Math.min(1, (b.life / b.max) * 1.6)
        g.fillStyle = b.color
        g.save()
        g.translate(b.x, b.y)
        g.rotate(b.spin + b.life * 5)
        g.beginPath()
        g.ellipse(0, 0, b.r, b.petal ? b.r * 0.55 : b.r, 0, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }
      raf.current = bits.current.length ? requestAnimationFrame(frame) : 0
    }
    raf.current = requestAnimationFrame(frame)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return <canvas ref={canvas} className="pointer-events-none absolute -inset-10 z-30 h-[calc(100%+80px)] w-[calc(100%+80px)]" aria-hidden="true" />
})
export const SPARKLE_MARGIN = 40
