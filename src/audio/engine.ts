/**
 * Everything you hear, synthesized with the Web Audio API: four looping ambient
 * beds plus small chimes. No audio files, so it all works offline.
 * iOS only lets sound start inside a tap, so `unlock()` runs on the first gesture.
 */
import type { MixerLevels } from '../types'
import { makeRng, range } from '../utils/rng'

type Channel = keyof MixerLevels
const LOOP_SECONDS = 14
/** Per-channel trims so equal slider positions feel equally loud. */
const TRIM: Record<Channel, number> = { rain: 1.15, brown: 0.42, breeze: 0.75, vinyl: 2.4 }

let ctx: AudioContext | null = null
let ambientBus: GainNode
let sfxBus: GainNode
const channels: Partial<Record<Channel, GainNode>> = {}

let levels: MixerLevels = { rain: 0, brown: 0, breeze: 0, vinyl: 0 }
let muted = false
let sfxOn = true
let keepInBackground = true

type Fill = (left: Float32Array, right: Float32Array, rate: number) => void

/** Renders a buffer, then folds its tail into its head so the loop has no seam. */
function loopBuffer(ac: AudioContext, fill: Fill): AudioBuffer {
  const rate = ac.sampleRate
  const fade = Math.floor(rate * 1.2)
  const len = Math.floor(rate * LOOP_SECONDS)
  const raw = [new Float32Array(len + fade), new Float32Array(len + fade)]
  fill(raw[0], raw[1], rate)
  const buf = ac.createBuffer(2, len, rate)
  raw.forEach((src, c) => {
    const out = buf.getChannelData(c)
    out.set(src.subarray(0, len))
    for (let i = 0; i < fade; i++) {
      const t = (i / fade) * (Math.PI / 2)
      out[i] = src[i] * Math.sin(t) + src[len + i] * Math.cos(t)
    }
  })
  return buf
}

function pinkInto(out: Float32Array, rng: () => number, gain: number) {
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < out.length; i++) {
    const w = rng() * 2 - 1
    b0 = 0.99765 * b0 + w * 0.099046
    b1 = 0.963 * b1 + w * 0.2965164
    b2 = 0.57 * b2 + w * 1.0526913
    out[i] = (b0 + b1 + b2 + w * 0.1848) * gain
  }
}

const fillRain: Fill = (l, r, rate) => {
  const rng = makeRng(11)
  pinkInto(l, rng, 0.05)
  pinkInto(r, rng, 0.05)
  // Individual drops ticking on the panes: short, pitched, randomly panned.
  const drops = Math.floor((l.length / rate) * 26)
  for (let d = 0; d < drops; d++) {
    const at = Math.floor(rng() * (l.length - rate * 0.06))
    const freq = range(rng, 1500, 5200)
    const decay = range(rng, 0.003, 0.012)
    const amp = Math.pow(rng(), 3) * 0.34 + 0.02
    const pan = rng()
    const n = Math.floor(decay * 6 * rate)
    for (let i = 0; i < n; i++) {
      const v = Math.sin((2 * Math.PI * freq * i) / rate) * Math.exp(-i / (decay * rate)) * amp
      l[at + i] += v * (1 - pan)
      r[at + i] += v * pan
    }
  }
}

const fillBrown: Fill = (l, r) => {
  const rng = makeRng(23)
  for (const out of [l, r]) {
    let last = 0
    for (let i = 0; i < out.length; i++) {
      last = (last + 0.02 * (rng() * 2 - 1)) / 1.02
      out[i] = last * 3.4
    }
  }
}

const fillPink: Fill = (l, r) => {
  const rng = makeRng(37)
  pinkInto(l, rng, 0.14)
  pinkInto(r, rng, 0.14)
}

const fillVinyl: Fill = (l, r, rate) => {
  const rng = makeRng(51)
  const secs = l.length / rate
  for (let i = 0; i < l.length; i++) {
    const hiss = (rng() * 2 - 1) * 0.006
    l[i] = hiss
    r[i] = hiss
  }
  const click = (count: number, lo: number, hi: number, len: number) => {
    for (let c = 0; c < count; c++) {
      const at = Math.floor(rng() * (l.length - len * 4))
      const amp = range(rng, lo, hi) * (rng() < 0.5 ? -1 : 1)
      const pan = range(rng, 0.35, 0.65)
      for (let i = 0; i < len * 4; i++) {
        const v = amp * Math.exp(-i / len) * (rng() * 0.6 + 0.4)
        l[at + i] += v * (1 - pan)
        r[at + i] += v * pan
      }
    }
  }
  click(Math.floor(secs * 34), 0.02, 0.1, 5)
  click(Math.floor(secs * 3.2), 0.18, 0.5, 11)
}

function filter(ac: AudioContext, type: BiquadFilterType, freq: number, q = 0.7) {
  const f = ac.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  return f
}

function lfo(ac: AudioContext, target: AudioParam, hz: number, depth: number) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.frequency.value = hz
  gain.gain.value = depth
  osc.connect(gain).connect(target)
  osc.start()
}

/** Channels are built the first time their slider leaves zero. */
function buildChannel(ac: AudioContext, name: Channel): GainNode {
  const out = ac.createGain()
  out.gain.value = 0
  out.connect(ambientBus)
  const src = ac.createBufferSource()
  src.loop = true
  let chain: AudioNode[] = []
  if (name === 'rain') {
    src.buffer = loopBuffer(ac, fillRain)
    chain = [filter(ac, 'highpass', 320), filter(ac, 'lowpass', 7600)]
  } else if (name === 'brown') {
    src.buffer = loopBuffer(ac, fillBrown)
    chain = [filter(ac, 'lowpass', 620)]
  } else if (name === 'breeze') {
    src.buffer = loopBuffer(ac, fillPink)
    const band = filter(ac, 'bandpass', 520, 0.8)
    const swell = ac.createGain()
    swell.gain.value = 0.62
    lfo(ac, band.frequency, 0.061, 210)
    lfo(ac, band.frequency, 0.023, 120)
    lfo(ac, swell.gain, 0.083, 0.24)
    lfo(ac, swell.gain, 0.031, 0.14)
    chain = [band, swell]
  } else {
    src.buffer = loopBuffer(ac, fillVinyl)
    chain = [filter(ac, 'highpass', 500), filter(ac, 'lowpass', 6200)]
  }
  ;[src as AudioNode, ...chain, out].reduce((a, b) => a.connect(b))
  src.start()
  return out
}

const anyAmbient = () => !muted && Object.values(levels).some((v) => v > 0)

function applyLevels() {
  if (!ctx || ctx.state === 'closed') return
  const t = ctx.currentTime
  ambientBus.gain.setTargetAtTime(muted ? 0 : 1, t, 0.15)
  for (const name of Object.keys(levels) as Channel[]) {
    if (levels[name] > 0 && !channels[name]) channels[name] = buildChannel(ctx, name)
    // Squared for a natural-feeling fader.
    channels[name]?.gain.setTargetAtTime(levels[name] ** 2 * TRIM[name], t, 0.25)
  }
  // Lets ambience play on iPhone and iPad even with the ring switch on silent.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (session) session.type = anyAmbient() ? 'playback' : 'ambient'
}

function ensure(): AudioContext | null {
  if (ctx) return ctx
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ctx = new Ctor()
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 6
  limiter.connect(ctx.destination)
  ambientBus = ctx.createGain()
  ambientBus.connect(limiter)
  sfxBus = ctx.createGain()
  sfxBus.gain.value = 0.5
  sfxBus.connect(limiter)
  return ctx
}

/** Call from user gestures. iOS can also "interrupt" a context after a call or lock, so this keeps retrying. */
export function unlock() {
  const ac = ensure()
  if (!ac) return
  if (ac.state !== 'running') void ac.resume().then(applyLevels).catch(() => {})
  else applyLevels()
}

export function installAudioUnlock() {
  const onGesture = () => {
    if (!ctx || ctx.state !== 'running') unlock()
  }
  for (const type of ['pointerup', 'touchend', 'keydown']) window.addEventListener(type, onGesture, { passive: true })
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) {
      if (!keepInBackground || !anyAmbient()) void ctx.suspend().catch(() => {})
    } else void ctx.resume().then(applyLevels).catch(() => {})
  })
}

export function setAmbient(next: MixerLevels, isMuted: boolean) {
  levels = next
  muted = isMuted
  applyLevels()
}
export function setAudioOptions(o: { sfx: boolean; background: boolean }) {
  sfxOn = o.sfx
  keepInBackground = o.background
}

// ---------------------------------------------------------------- small sounds

function tone(freq: number, at: number, dur: number, gain: number, type: OscillatorType = 'sine', slideTo?: number) {
  if (!ctx) return
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur * 0.6)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(sfxBus)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

/** A soft kalimba-like note: fundamental plus a quick, quiet overtone. */
function pluck(freq: number, at = 0, gain = 0.3) {
  tone(freq, at, 0.9, gain)
  tone(freq * 3.01, at, 0.16, gain * 0.22)
}

/** A low, rumbling purr that swells and settles. */
function purr() {
  if (!ctx) return
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const wobble = ctx.createOscillator()
  const low = ctx.createBiquadFilter()
  const flutter = ctx.createGain()
  const depth = ctx.createGain()
  const swell = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.value = 58
  wobble.frequency.value = 23
  low.type = 'lowpass'
  low.frequency.value = 330
  flutter.gain.value = 0.5
  depth.gain.value = 0.45
  swell.gain.setValueAtTime(0.0001, t)
  for (const [at, v] of [[0.4, 0.3], [1.5, 0.12], [2.1, 0.32], [3.3, 0.0001]]) swell.gain.exponentialRampToValueAtTime(v, t + at)
  wobble.connect(depth).connect(flutter.gain)
  osc.connect(low).connect(flutter).connect(swell).connect(sfxBus)
  for (const o of [osc, wobble]) { o.start(t); o.stop(t + 3.4) }
}

const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5]
const note = (i: number) => SCALE[Math.max(0, Math.min(SCALE.length - 1, i))]
const play = (fn: () => void) => {
  if (sfxOn && ctx?.state === 'running') fn()
}

export const sfx = {
  tap: () => play(() => tone(520, 0, 0.09, 0.12, 'triangle', 380)),
  drop: () => play(() => { tone(300, 0, 0.14, 0.3, 'sine', 150); tone(900, 0.01, 0.05, 0.05, 'triangle') }),
  merge: (tier: number) => play(() => { pluck(note(tier), 0, 0.26); pluck(note(tier + 2), 0.08, 0.26) }),
  pop: (count: number, chain: number) =>
    play(() => {
      const n = Math.min(count, 9)
      for (let i = 0; i < n; i++) tone(note((i % 6) + Math.min(3, chain)), i * 0.032, 0.16, 0.17, 'sine', note(i % 6) * 0.7)
      if (count >= 7) [0, 2, 4, 6].forEach((k, i) => pluck(note(k), 0.16 + i * 0.06, 0.2))
    }),
  undo: () => play(() => tone(440, 0, 0.16, 0.14, 'triangle', 300)),
  bloom: () => play(() => [0, 2, 4, 5, 7].forEach((k, i) => pluck(note(k), i * 0.1, 0.26))),
  land: () => play(() => { tone(190, 0, 0.18, 0.28, 'sine', 110); pluck(note(5), 0.08, 0.16); pluck(note(7), 0.18, 0.14) }),
  water: () => play(() => { for (let i = 0; i < 16; i++) tone(520 + Math.random() * 760, i * 0.085 + Math.random() * 0.05, 0.11, 0.07, 'sine', 1500 + Math.random() * 500) }),
  purr: () => play(purr),
  page: () => play(() => { tone(240, 0, 0.12, 0.09, 'triangle', 420); tone(760, 0.05, 0.08, 0.03, 'triangle', 1200) }),
  start: () => play(() => { pluck(note(0), 0, 0.2); pluck(note(3), 0.14, 0.2) }),
  complete: () => play(() => [0, 2, 4, 7].forEach((k, i) => { tone(note(k), i * 0.32, 2.6, 0.24); tone(note(k) * 2.76, i * 0.32, 0.7, 0.04) })),
}
