import { useEffect, useRef } from 'react'
import type { Source } from '../../config/artManifest'
import type { RGB } from '../../utils/color'
import { rgba } from '../../utils/color'
import type { Box } from './art'
import type { LightMap } from './lighting'

/**
 * Draws one or more pictures into a single bitmap and lights it. After that it is
 * a still image: nothing is recomputed until the light or the artwork changes,
 * which is what keeps an all-day display cool and quiet.
 */
interface Props {
  sources: Source[]
  /** Region of the scene covered, in scene units. */
  box: Box
  /** Bitmap pixels per scene unit. */
  density: number
  /** Indoor light… */
  map?: LightMap
  /** …or a flat tint, for the garden and clouds. */
  tint?: RGB
  fadeMs?: number
  /** Changes when the room itself is rearranged, so the old picture must not linger. */
  scene?: string
  className?: string
  style?: React.CSSProperties
  onReady?: () => void
}

const images = new Map<string, Promise<HTMLImageElement>>()

async function load(s: Source): Promise<HTMLImageElement> {
  // Growing foliage has a new key every few seconds, so it is not worth keeping.
  const keep = !s.key.startsWith('foliage')
  const cached = images.get(s.key)
  if (cached) return cached
  const p = (async () => {
    let url = s.url()
    let blobUrl = ''
    if (url.startsWith('data:image/svg+xml,')) {
      blobUrl = URL.createObjectURL(new Blob([decodeURIComponent(url.slice(19))], { type: 'image/svg+xml' }))
      url = blobUrl
    }
    const img = new Image()
    img.src = url
    await img.decode()
    if (blobUrl) window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000)
    return img
  })()
  if (keep) {
    images.set(s.key, p)
    if (images.size > 140) images.delete(images.keys().next().value!)
    p.catch(() => images.delete(s.key))
  }
  return p
}

function drawSource(g: CanvasRenderingContext2D, img: HTMLImageElement, s: Source, box: Box, d: number) {
  const x = (s.box.x - box.x) * d
  const y = (s.box.y - box.y) * d
  const w = s.box.w * d
  const h = s.box.h * d
  if (!s.cover || img.src.startsWith('blob:')) {
    // On ordinary-density screens, draw vector art at double size first: it smooths
    // the hand-drawn wobble filter, which otherwise leaves tiny steps on long edges.
    if (d < 1.5 && img.src.startsWith('blob:') && w * h < 2_600_000) {
      const big = document.createElement('canvas')
      big.width = Math.ceil(w * 2)
      big.height = Math.ceil(h * 2)
      big.getContext('2d')!.drawImage(img, 0, 0, big.width, big.height)
      g.imageSmoothingQuality = 'high'
      g.drawImage(big, x, y, w, h)
      big.width = 0
      return
    }
    return g.drawImage(img, x, y, w, h)
  }
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  g.drawImage(img, x + (w - img.naturalWidth * k) / 2, y + (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k)
}

let paper: HTMLCanvasElement | null = null
/** Soft paper tooth, so flat colour looks painted. */
function paperTexture(): HTMLCanvasElement {
  if (paper) return paper
  const size = 256
  paper = document.createElement('canvas')
  paper.width = paper.height = size
  const g = paper.getContext('2d')!
  const data = g.createImageData(size, size)
  let seed = 7
  for (let i = 0; i < size * size; i++) {
    seed = (seed * 16807) % 2147483647
    const v = 240 + (seed / 2147483647) * 15
    data.data.set([v, v * 0.995, v * 0.98, 255], i * 4)
  }
  g.putImageData(data, 0, 0)
  return paper
}

function grade(target: HTMLCanvasElement, base: HTMLCanvasElement, box: Box, map?: LightMap, tint?: RGB) {
  target.width = base.width
  target.height = base.height
  const g = target.getContext('2d')!
  g.drawImage(base, 0, 0)
  g.globalCompositeOperation = 'multiply'
  if (map) {
    g.fillStyle = g.createPattern(paperTexture(), 'repeat')!
    g.fillRect(0, 0, target.width, target.height)
    const k = 0.25
    g.drawImage(map.mul, box.x * k, box.y * k, box.w * k, box.h * k, 0, 0, target.width, target.height)
    // Parts of a layer that hang outside the scene fall outside the light map.
    g.globalCompositeOperation = 'source-atop'
    g.drawImage(map.haze, box.x * k, box.y * k, box.w * k, box.h * k, 0, 0, target.width, target.height)
  }
  if (tint) {
    g.fillStyle = rgba(tint)
    g.fillRect(0, 0, target.width, target.height)
  }
  g.globalCompositeOperation = 'destination-in'
  g.drawImage(base, 0, 0)
  g.globalCompositeOperation = 'source-over'
}

export function GradedLayer({ sources, box, density, map, tint, fadeMs = 1400, scene = '', className = '', style, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLCanvasElement | null>(null)
  const latest = useRef({ box, map, tint, fadeMs, scene, onReady })
  latest.current = { box, map, tint, fadeMs, scene, onReady }
  const shown = useRef(scene)
  /** The arrangement `base` was painted for. */
  const painted = useRef(scene)
  const signature = `${sources.map((s) => `${s.key}@${Math.round(s.box.x)},${Math.round(s.box.y)},${Math.round(s.box.w)}`).join('|')}#${Math.round(box.w * density)}x${Math.round(box.h * density)}`

  const present = () => {
    const el = host.current
    if (!el || !base.current) return
    const next = document.createElement('canvas')
    next.className = 'layer-canvas'
    const { box: b, map: m, tint: t, fadeMs: ms, scene: now } = latest.current
    const rearranged = shown.current !== now
    shown.current = now
    grade(next, base.current, b, m, t)
    const old = [...el.children] as HTMLCanvasElement[]
    el.appendChild(next)
    // The new picture fades in above the old one, which stays opaque underneath,
    // so the room never turns see-through halfway.
    const clear = () => old.forEach((c) => { c.width = 0; c.remove() })
    if (old.length && rearranged) {
      // Furniture has moved: the old room would show through the windows as a ghost.
      clear()
      next.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
    } else if (old.length && ms > 0) next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in-out' }).finished.then(clear, clear)
    else clear()
  }

  useEffect(() => {
    let live = true
    void Promise.all(sources.map((s) => load(s).catch(() => null))).then((loaded) => {
      if (!live) return
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(box.w * density))
      c.height = Math.max(1, Math.round(box.h * density))
      const g = c.getContext('2d')!
      loaded.forEach((img, i) => img && drawSource(g, img, sources[i], box, density))
      base.current = c
      painted.current = latest.current.scene
      present()
      latest.current.onReady?.()
    })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  useEffect(() => {
    // New light for a new arrangement waits for its artwork.
    if (painted.current === scene) present()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, tint && rgba(tint)])

  return <div ref={host} className={`absolute ${className}`} style={style} aria-hidden="true" />
}
