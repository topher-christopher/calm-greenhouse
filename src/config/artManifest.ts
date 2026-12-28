/**
 * Every customisable picture in the greenhouse goes through this file.
 *
 * To use your own artwork, export it with the file name below into
 * `public/assets/greenhouse/`. If a file is missing, the built-in vector art is
 * used instead, so you can replace pictures one at a time.
 *
 * Paint everything in neutral DAYTIME light. Sunrise, sunset, night, rain and the
 * glow of the fairy lights are layered on in code (src/components/greenhouse/lighting.ts).
 */
import dropIns from 'virtual:drop-in-art'
import {
  BENCH_BOX, BOOK_BOX, CAN_BOX, CAN_REST, CAT_BOX, CHAIR_BOX, CLOUD_BOX, DECOR_BOX, FACE_BOX, FOLIAGE_BOX, LAMP_BOX, PEDESTAL_BOX, PLANT_BOX, POT_BOX,
  TABLE_BOX, TAIL_BOX, TUBE_BOX, TUBES, basketArt, basketBox, benchArt, bookArt, canArt, catParts, chairArt, chimeArt, chimeBox, cloudArt, crateArt, decorArt,
  faceArt, foliageArt, foregroundArt, lampArt, lightsArt, outsideArt, pedestalArt, pieceArt, plantArt, potArt, pressedArt, roomArt, shelvesArt, stageOf, svgUrl,
  tableArt, tileArt, tubeArt, type Box, type CatPart, type Eyes, type Look,
} from '../components/greenhouse/art'
import type { Layout } from '../components/greenhouse/layout'
import type { Kind } from '../games/pop-break/engine'
import type { Plant, SpeciesId, Temper } from '../types'
import { fadeLevel } from '../utils/bloom'
import { speciesById } from './species'
import { temperOf } from './tempers'

export const ART_SLOTS = {
  room: { file: 'room-bg.png', size: '2400×1700 landscape', note: 'Walls, ribs, floor and rug. Leave the window panes transparent: the live sky shows through.' },
  roomPortrait: { file: 'room-bg-portrait.png', size: '1400×2600 portrait', note: 'Same, for phones and upright iPads.' },
  outside: { file: 'outside-bg.png', size: '2400×1700', note: 'Mountains, lake and river. Leave the sky transparent, and keep it paler than the plants indoors.' },
  outsideSnow: { file: 'outside-snow-bg.png', size: '2400×1700', note: 'The same view under snow.' },
  shelves: { file: 'shelves.png', size: 'same canvas as room-bg', note: 'Shelving, drawn over the room.' },
  bench: { file: 'potting-bench.png', size: '740×524', note: 'Low bench with lantern and record player. Leave room for the watering can.' },
  wateringCan: { file: 'watering-can.png', size: '528×348', note: 'Spout on the right. Flies over to water the plant.' },
  chair: { file: 'chair.png', size: '760×804', note: 'Armchair without the cat.' },
  cat: { file: 'cat.png', size: '480×280', note: 'Sleeping cat, in one piece. Breathes gently; only the built-in cat moves its ears, eyes and tail.' },
  table: { file: 'side-table.png', size: '504×600', note: 'Side table with a cup of tea. The steam is added in code.' },
  book: { file: 'album-book.png', size: '264×270', note: 'The pressed-flower album standing on the side table.' },
  lamp: { file: 'floor-lamp.png', size: '432×1308', note: 'Floor lamp, switched off. Only shown in landscape.' },
  pedestal: { file: 'pedestal.png', size: '600×464', note: 'The table under the growing plant.' },
  basket: { file: 'hanging-basket.png', size: '520×900', note: 'Hanging plant with its cords reaching the top edge.' },
  hero1: { file: 'hero-plant-1.png', size: '660×910', note: 'Seed. Pot included, for all four stages.' },
  hero2: { file: 'hero-plant-2.png', size: '660×910', note: 'Sprout.' },
  hero3: { file: 'hero-plant-3.png', size: '660×910', note: 'Bud.' },
  hero4: { file: 'hero-plant-4.png', size: '660×910', note: 'Full bloom.' },
  shelf1: { file: 'shelf-plant-1.png', size: '660×910', note: 'Meadow Daisy, potted. Your own shelf plants keep the face you paint.' },
  shelf2: { file: 'shelf-plant-2.png', size: '660×910', note: 'Sleepy Lavender, potted.' },
  shelf3: { file: 'shelf-plant-3.png', size: '660×910', note: 'Blush Peony, potted.' },
  shelf4: { file: 'shelf-plant-4.png', size: '660×910', note: 'Apricot Tulip, potted.' },
  shelf5: { file: 'shelf-plant-5.png', size: '660×910', note: 'Cloud Hydrangea, potted.' },
  shelf6: { file: 'shelf-plant-6.png', size: '660×910', note: 'Moon Orchid, potted.' },
} as const

export type ArtSlot = keyof typeof ART_SLOTS

const dropIn = (slot: ArtSlot): string | null => {
  const { file } = ART_SLOTS[slot]
  return dropIns.includes(file) ? `${import.meta.env.BASE_URL}assets/greenhouse/${file}` : null
}

/** A picture and where it goes, in scene units. `key` identifies it for caching. */
export interface Source { key: string; url: () => string; box: Box; cover?: boolean }

const place = (box: Box, x: number, y: number, k = 1): Box => ({ x: x + box.x * k, y: y + box.y * k, w: box.w * k, h: box.h * k })
const source = (slot: ArtSlot, key: string, box: Box, svg: () => string, cover = false): Source => {
  const file = dropIn(slot)
  return file ? { key: file, url: () => file, box, cover } : { key, url: () => svgUrl(svg()), box }
}

export const art = {
  room(l: Layout, w: number, h: number): Source {
    return source(l.portrait ? 'roomPortrait' : 'room', `room-${w}x${h}-${Math.round(l.floor)}`, { x: 0, y: 0, w: l.W, h: l.H }, () => roomArt(l, w, h), true)
  },
  outside(l: Layout, snow: boolean, w: number, h: number): Source {
    return source(snow ? 'outsideSnow' : 'outside', `outside-${snow}-${w}x${h}-${Math.round(l.floor)}`, { x: 0, y: 0, w: l.W, h: l.H }, () => outsideArt(l, snow, w, h), true)
  },
  shelves(l: Layout, w: number, h: number): Source {
    return source('shelves', `shelves-${w}x${h}-${Math.round(l.floor)}`, { x: 0, y: 0, w: l.W, h: l.H }, () => shelvesArt(l, w, h), true)
  },
  lights(l: Layout, w: number, h: number): Source {
    return { key: `lights-${w}x${h}-${Math.round(l.floor)}`, url: () => svgUrl(lightsArt(l, w, h)), box: { x: 0, y: 0, w: l.W, h: l.H } }
  },
  bench: (l: Layout) => source('bench', 'bench', place(BENCH_BOX, l.bench.x, l.bench.y, l.bench.scale), benchArt),
  chair: (l: Layout) => source('chair', 'chair', place(CHAIR_BOX, l.chair.x, l.chair.y, l.chair.scale), chairArt),
  /** Your own cat as one picture, or null to use the built-in cat's moving parts. */
  cat(l: Layout): Source | null {
    const file = dropIn('cat')
    return file ? { key: file, url: () => file, box: art.catPart(l, 'body').box } : null
  },
  catPart: (l: Layout, part: CatPart): Source => ({ key: `cat-${part}`, url: () => svgUrl(catParts[part]()), box: place(part === 'tail' ? TAIL_BOX : CAT_BOX, l.chair.x, l.chair.y, l.chair.scale) }),
  can: (l: Layout) => source('wateringCan', 'can', place(CAN_BOX, l.bench.x + CAN_REST[0] * l.bench.scale, l.bench.y + CAN_REST[1] * l.bench.scale, l.bench.scale), canArt),
  table: (l: Layout) => source('table', 'table', place(TABLE_BOX, l.table.x, l.table.y, l.table.scale), tableArt),
  book: (l: Layout) => source('book', 'book', place(BOOK_BOX, l.table.x, l.table.y, l.table.scale), bookArt),
  lamp: (at: NonNullable<Layout['lamp']>) => source('lamp', 'lamp', place(LAMP_BOX, at.x, at.y, at.scale), lampArt),
  chime(at: NonNullable<Layout['chime']>): { ring: Source; tubes: Source[] } {
    const drop = Math.round(at.y / at.scale) + 10
    return {
      ring: { key: `chime-${drop}`, url: () => svgUrl(chimeArt(drop)), box: place(chimeBox(drop), at.x, at.y, at.scale) },
      tubes: TUBES.map((t, i) => ({ key: `tube-${i}`, url: () => svgUrl(tubeArt(i)), box: place(TUBE_BOX, at.x + t.x * at.scale, at.y + t.y * at.scale, at.scale) })),
    }
  },
  pedestal: (l: Layout) => source('pedestal', 'pedestal', place(PEDESTAL_BOX, l.cx, l.pedestalTop), pedestalArt),
  basket(l: Layout, i: number): Source {
    const b = l.baskets[i]
    const drop = Math.round(b.y / b.scale)
    return source('basket', `basket-${i}-${drop}`, place(basketBox(drop), b.x, b.y, b.scale), () => basketArt(i + 4, drop))
  },
  decor: (kind: number, x: number, y: number, k: number): Source => ({ key: `decor-${kind}`, url: () => svgUrl(decorArt(kind)), box: place(DECOR_BOX, x, y, k) }),
  /** The plant on the pedestal: one custom picture per stage, or pot and foliage drawn separately so the foliage can sway. */
  hero(l: Layout, species: SpeciesId, growth: number, { gilded = false, fade = 0 } = {}): { whole: Source | null; pot: Source; foliage: Source } {
    const k = l.heroScale
    const y = l.pedestalTop - 110 * k
    const stage = stageOf(growth)
    const file = dropIn(`hero${stage + 1}` as ArtSlot)
    const step = Math.round(growth * 160) / 160
    return {
      whole: file ? { key: file, url: () => file, box: place(PLANT_BOX, l.cx, y, k) } : null,
      pot: art.pot(species, l.cx, y, k, gilded, fade),
      foliage: step < 1 ? { key: `foliage-${species}-${step}`, url: () => svgUrl(foliageArt(species, step)), box: place(FOLIAGE_BOX, l.cx, y, k) } : art.leaves(species, l.cx, y, k, fade),
    }
  },
  /** Pot, full-grown foliage and face are separate so plants can sway and blink. (x, y) is the middle of the soil. */
  pot: (species: SpeciesId, x: number, y: number, k: number, gilded = false, fade = 0): Source => ({ key: `pot-${species}-${gilded}-${fade}`, url: () => svgUrl(potArt(species, gilded, fade)), box: place(POT_BOX, x, y, k) }),
  leaves: (species: SpeciesId, x: number, y: number, k: number, fade = 0): Source => ({ key: `leaves-${species}-${fade}`, url: () => svgUrl(foliageArt(species, 1, fade)), box: place(FOLIAGE_BOX, x, y, k) }),
  face: (temper: Temper, eyes: Eyes, x: number, y: number, k: number, faceScale: number): Source => ({ key: `face-${temper}-${eyes}-${faceScale}`, url: () => svgUrl(faceArt(temper, eyes, faceScale)), box: place(FACE_BOX, x, y, k) }),
  /** Your own picture of an earned plant, or null to use the moving parts. */
  shelfPlant(species: SpeciesId, x: number, y: number, k: number): Source | null {
    const file = dropIn(`shelf${speciesById(species).slot}` as ArtSlot)
    return file ? { key: file, url: () => file, box: place(PLANT_BOX, x, y, k) } : null
  },
  cloud: (seed: number): Source => ({ key: `cloud-${seed}`, url: () => svgUrl(cloudArt(seed)), box: CLOUD_BOX }),
  foreground: (box: Box): Source => ({ key: 'foreground', url: () => svgUrl(foregroundArt()), box }),
}

const pictures = new Map<string, string>()
/** Potted plant as an image URL for cards, drawers and games. */
export function plantPicture(species: SpeciesId, opts: { gilded?: boolean; growth?: number; look?: Look; fade?: number } = {}): string {
  const g = opts.growth ?? 1
  const file = g >= 1 ? dropIn(`shelf${speciesById(species).slot}` as ArtSlot) : null
  if (file) return file
  const look: Look = opts.look ?? { temper: 'sunny', eyes: g >= 1 ? 'open' : 'closed' }
  const key = `${species}-${!!opts.gilded}-${g}-${look.temper}-${look.eyes}-${opts.fade ?? 0}`
  if (!pictures.has(key)) pictures.set(key, svgUrl(plantArt({ species, gilded: opts.gilded, look, g, fade: opts.fade })))
  return pictures.get(key)!
}

const cachedUrl = (key: string, svg: () => string) => {
  if (!pictures.has(key)) pictures.set(key, svgUrl(svg()))
  return pictures.get(key)!
}
/** An earned plant with its own face, rim and age. */
export const portrait = (p: Plant, eyes?: Eyes) => {
  const temper = temperOf(p)
  return plantPicture(p.species, { gilded: p.minutes >= 45, look: { temper, eyes: eyes ?? (temper === 'sleepy' ? 'closed' : 'open') }, fade: fadeLevel(p, Date.now()) })
}
export const pressedPicture = (species: SpeciesId) => cachedUrl(`pressed-${species}`, () => pressedArt(species))
/** Break-game pictures. */
export const tilePicture = (kind: Kind) => cachedUrl(`tile-${kind}`, () => tileArt(kind))
export const cratePicture = (species: SpeciesId) => cachedUrl(`crate-${species}`, () => crateArt(speciesById(species).accent))
export const piecePicture = (tier: 0 | 1 | 2 | 3, species: SpeciesId) =>
  tier === 3 ? plantPicture(species) : cachedUrl(`piece-${tier}-${species}`, () => pieceArt(tier, speciesById(species).accent))
