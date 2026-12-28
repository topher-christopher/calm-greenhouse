import type { CSSProperties } from 'react'
import type { Source } from '../../config/artManifest'
import { GradedLayer } from './GradedLayer'
import type { LightMap } from './lighting'

/** Everything a picture needs to know about the scene it stands in. */
export interface Stage { scale: number; density: number; map: LightMap }

/** One picture on its own layer, so CSS can move it without repainting anything. */
export function Sprite({ source, stage: { scale, density, map }, className, style, fadeMs }: { source: Source; stage: Stage; className?: string; style?: CSSProperties; fadeMs?: number }) {
  const { box } = source
  return (
    <GradedLayer
      sources={[source]} box={box} density={density} map={map} fadeMs={fadeMs} className={`pointer-events-none ${className ?? ''}`}
      style={{ left: box.x * scale, top: box.y * scale, width: box.w * scale, height: box.h * scale, ...style }}
    />
  )
}
