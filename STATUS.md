# Status: v0.2.0

## Build & Stack
- React 19, TypeScript, Vite 4.5, Tailwind 3.4, Zustand, `vite-plugin-pwa` 0.20.5 (Workbox 7.3).
- Versions are pinned for Node 16. On Node 20.19+ you can move to Vite 7 and `vite-plugin-pwa` 2.x.
- Base path defaults to `/`. GitHub Pages: `BASE_PATH=/calm-greenhouse/ npm run build`.

## Latest Build
- Living room: cat with moving ears, tail and eyes, steaming tea, wind chime and leaves that follow the real wind, butterflies, fireflies, floor lamp, and a record player that turns with Vinyl Crackle.
- View outside: pale snowy mountains, a sparkling lake and river, few trees, and a lamplit cabin. Kept quieter than the plants indoors.
- Seven pot personalities. Pots blink, peek and sleep at night.
- Pedestal choice: grow something new, or focus beside a grown plant. Its minutes add up and no new plant is made.
- Real-length blooms (peony 8 days to orchid 75) that only pass on the pedestal, plus one optional watering a day.
- Pressed-flower album, opened from the book on the side table, with focus time by plant. Saves from v0.1 upgrade automatically.

## Key Registries / Asset Paths
- Art slots and file names: `src/config/artManifest.ts` (`ART_SLOTS`). Files go in `public/assets/greenhouse/`.
- Plants and bloom lengths: `src/config/species.ts`. Personalities: `src/config/tempers.ts`, faces in `art/faces.ts`.
- Moods and weather tints: `src/components/greenhouse/lighting.ts`. Scene positions: `layout.ts`.
- Saved data: `localStorage` key `calm-greenhouse` (version 2), defined in `src/store/useGreenhouse.ts`.
- Screenshots: `docs/screenshots/`.

## src/
```
App.tsx, main.tsx, index.css, types.ts
audio/engine.ts            ambient beds, chimes, purr
config/                    artManifest.ts, species.ts, tempers.ts
store/                     useGreenhouse.ts (saved), useUi.ts (screen state)
utils/                     bloom (ageing), weather, insights, wakeLock, color, rng, motion
components/greenhouse/     Greenhouse, Plants, Life, Sprite, GradedLayer, Sky, WeatherCanvas, Hud, layout, lighting
components/greenhouse/art/ kit, room, furniture, plants, faces, outside, games
components/focus/          timerEngine, FocusDock, SoundPanel
components/panels/         Settings, Insights, Harvest, Keepsake, Pedestal, Album, PlaceSearch
components/ui/             Controls, Icon
games/                     BreakView, RestCard, shared/Sparkles
games/merge-break/         engine, MergeBreak
games/pop-break/           engine, PopBreak
```
