# Calm Greenhouse: working rules

Cozy focus timer and anti-doomscroll break app, made to be left open on an iPad stand or phone. No backend, accounts, paywalls or ads; all state lives in `localStorage`.

## Permanent rules

1. **Artwork goes through `src/config/artManifest.ts`.** Every customizable picture has a slot there with a drop-in file name and a built-in vector fallback. Base art is painted in neutral daytime light; time of day, weather and lamp glow are always code-driven overlays (`src/components/greenhouse/lighting.ts`). Never bake mood lighting into artwork.
2. **Focus never punishes by default.** Gentle Mode pauses the light and shades the plant; it never kills or withers anything. Loss exists only in opt-in Strict Mode, and only for the plant currently growing.
   - Plants age only on the pedestal, one day per day the greenhouse is opened. Shelf plants are paused, and days away never count.
   - A finished plant waits until the user presses it into the album. Nothing earned is ever taken away.
   - Watering is optional, once a day, only for the pedestal plant, never offered during a session, and skipping it costs nothing.
3. **Break rewards are strictly finite.** Every break is fueled by a fixed crate, always ends, and hands over to the rest card. No refills, timers to wait out, streak pressure, currencies or endless modes.
4. **STATUS.md and archive maintenance.**
   - Always read `STATUS.md` first.
   - Overwrite it, never append. Keep it under 60 lines with only: Build & Stack, 4–6 Latest Build bullets, Key Registries/Asset Paths, and the `src/` tree.
   - When bumping the version, copy the outgoing `STATUS.md` to `archive/<prior-version>-STATUS.md` before overwriting.
   - Never read `archive/` unless explicitly asked.

## Working notes

- Commands: `npm run dev`, `npm test`, `npm run build`, `npm run ipad` (builds and serves on the local network).
- Timer maths stays pure and timestamp-based in `timerEngine.ts`. Never count ticks.
- Ageing and watering rules are pure functions in `src/utils/bloom.ts`, with tests.
- Game rules live in each game's `engine.ts` with tests. The merge closure guarantee is explained at the top of that file; keep it true.
- Greenhouse layers are still bitmaps, repainted only when art or light changes. Moving parts are separate small bitmaps animated with CSS transforms and opacity only. Don't add per-frame work or animated CSS filters over the scene.
- The view outside (`art/outside.ts`) stays paler, cooler and less detailed than the plants indoors, with no trees behind the pedestal.
- Check UI changes in landscape iPad (1180×820), upright iPad (820×1180) and phone (390×844), by day and by night, and with `prefers-reduced-motion`.
