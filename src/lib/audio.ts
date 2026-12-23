/**
 * AUDIO — Howler.js on top of a tiny runtime synthesiser.
 * ---------------------------------------------------------------------------
 * The build is single-file, so instead of shipping megabytes of base64 audio
 * every sound is synthesised once (first time the user enables sound),
 * encoded as 16-bit WAV blobs and handed to Howler, which handles looping,
 * cross-fades and volume. To use real recordings, replace `sources()` with
 * imports of your own files — the rest of the manager stays the same.
 *
 * Muted by default; nothing is created until setEnabled(true).
 */
import { Howl, Howler } from 'howler'
import type { ChapterId } from '@/config'
import { seeded } from '@/lib/math'

export type SfxName = 'whoosh' | 'impact' | 'stamp' | 'riser' | 'whisper' | 'tick'
type BedName = 'ember' | 'violet' | 'host'

const SR = 22050
const TAU = Math.PI * 2

/* ------------------------------------------------------------- helpers -- */
function toWavUrl(samples: Float32Array): string {
  const buf = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + samples.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, SR, true)
  v.setUint32(28, SR * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true)
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

function white(n: number, seed: number): Float32Array {
  const r = seeded(seed)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = r() * 2 - 1
  return out
}

function lowpass(x: Float32Array, hz: number): Float32Array {
  const a = 1 - Math.exp((-TAU * hz) / SR)
  const out = new Float32Array(x.length)
  let y = 0
  for (let i = 0; i < x.length; i++) {
    y += a * (x[i] - y)
    out[i] = y
  }
  return out
}

/** Chamberlin state-variable band-pass with a moving centre frequency. */
function bandpass(x: Float32Array, hz: (t: number) => number, q = 2): Float32Array {
  const out = new Float32Array(x.length)
  let low = 0
  let band = 0
  for (let i = 0; i < x.length; i++) {
    const f = 2 * Math.sin((Math.PI * Math.min(hz(i / x.length), SR / 6)) / SR)
    low += f * band
    const high = x[i] - low - band / q
    band += f * high
    out[i] = band
  }
  return out
}

function normalize(x: Float32Array, peak = 0.9): Float32Array {
  let m = 0
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]))
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] = (x[i] / m) * peak
  return x
}

/* ---------------------------------------------------------------- beds -- */
/** 8 s seamless drone: every partial / LFO completes an integer number of cycles. */
function bed(kind: BedName): Float32Array {
  const dur = 8
  const n = dur * SR
  const out = new Float32Array(n)
  const partials: [number, number, number][] =
    kind === 'ember'
      ? [[36.75, 0.5, 1], [73.5, 0.32, 2], [110.25, 0.1, 3], [147, 0.05, 1]]
      : kind === 'violet'
        ? [[55, 0.42, 1], [82.5, 0.24, 2], [110, 0.18, 1], [164.75, 0.09, 3], [329.5, 0.035, 2], [440.25, 0.02, 5]]
        : [[32.75, 0.5, 1], [49, 0.3, 2], [65.5, 0.18, 1], [98, 0.07, 4]]
  partials.forEach(([freq, amp, lfo], k) => {
    const f = Math.round(freq * dur) / dur
    const l = lfo / dur
    for (let i = 0; i < n; i++) {
      const t = i / SR
      out[i] += Math.sin(TAU * f * t + k) * amp * (0.7 + 0.3 * Math.sin(TAU * l * t + k * 1.7))
    }
  })
  // rumble: low-passed noise, cross-faded over the loop seam
  const fade = SR
  const noise = lowpass(lowpass(white(n + fade, kind.length * 31), kind === 'violet' ? 420 : 180), 260)
  for (let i = 0; i < n; i++) {
    const s = i < fade ? noise[i] * (i / fade) + noise[n + i] * (1 - i / fade) : noise[i]
    out[i] += s * (kind === 'violet' ? 1.6 : 2.6)
  }
  if (kind === 'host') {
    // the march: one heavy footfall per second
    for (let b = 0; b < dur; b++) {
      for (let i = 0; i < SR * 0.6; i++) {
        const t = i / SR
        out[b * SR + i] += Math.sin(TAU * (58 - 26 * t) * t) * Math.exp(-t * 7) * 0.8
      }
    }
  }
  return normalize(out, 0.8)
}

/* ----------------------------------------------------------------- sfx -- */
function sfx(name: SfxName): Float32Array {
  switch (name) {
    case 'whoosh': {
      const n = Math.floor(1.8 * SR)
      const x = bandpass(white(n, 11), (t) => 180 + 2600 * Math.sin(Math.PI * t) ** 2, 1.4)
      for (let i = 0; i < n; i++) x[i] *= Math.sin((Math.PI * i) / n) ** 2
      return normalize(x, 0.7)
    }
    case 'impact': {
      const n = Math.floor(2.6 * SR)
      const out = new Float32Array(n)
      const crack = lowpass(white(n, 5), 1100)
      const tail = lowpass(white(n, 6), 140)
      let ph = 0
      for (let i = 0; i < n; i++) {
        const t = i / SR
        ph += (TAU * (34 + 56 * Math.exp(-t * 9))) / SR
        out[i] = Math.sin(ph) * Math.exp(-t * 2.2) + crack[i] * Math.exp(-t * 16) * 1.6 + tail[i] * Math.exp(-t * 1.6) * 2.4
      }
      return normalize(out, 0.95)
    }
    case 'stamp': {
      const n = Math.floor(2.4 * SR)
      const out = new Float32Array(n)
      const bell = [180, 287, 431, 613, 890, 1213]
      let ph = 0
      for (let i = 0; i < n; i++) {
        const t = i / SR
        ph += (TAU * (40 + 30 * Math.exp(-t * 12))) / SR
        let s = Math.sin(ph) * Math.exp(-t * 3)
        bell.forEach((f, k) => {
          s += Math.sin(TAU * f * t) * Math.exp(-t * (2.5 + k * 1.3)) * (0.22 / (k + 1))
        })
        out[i] = s
      }
      return normalize(out, 0.9)
    }
    case 'riser': {
      const n = Math.floor(2.2 * SR)
      const x = bandpass(white(n, 21), (t) => 150 + 3000 * t * t, 2.5)
      let ph = 0
      for (let i = 0; i < n; i++) {
        const t = i / n
        ph += (TAU * (60 + 190 * t * t)) / SR
        x[i] = (x[i] * 0.8 + Math.sin(ph) * 0.5) * t * t * (1 - Math.max(0, (t - 0.96) / 0.04))
      }
      return normalize(x, 0.7)
    }
    case 'whisper': {
      const n = Math.floor(3.4 * SR)
      const a = bandpass(white(n, 41), () => 1300, 5)
      const b = bandpass(white(n, 42), (t) => 2600 + 500 * Math.sin(t * 40), 6)
      const r = seeded(77)
      let env = 0
      let target = 0
      for (let i = 0; i < n; i++) {
        if (i % 1800 === 0) target = r() > 0.4 ? r() : 0
        env += (target - env) * 0.002
        const t = i / SR
        const ring = 0.6 + 0.4 * Math.sin(TAU * 94 * t) // metallic
        a[i] = (a[i] + b[i] * 0.7) * env * ring * Math.sin((Math.PI * i) / n)
      }
      return normalize(a, 0.5)
    }
    case 'tick': {
      const n = Math.floor(0.07 * SR)
      const out = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const t = i / SR
        out[i] = Math.sin(TAU * 2100 * t) * Math.exp(-t * 90)
      }
      return normalize(out, 0.25)
    }
  }
}

/* ------------------------------------------------------------- manager -- */
const BED_FOR: Record<ChapterId, BedName> = {
  hero: 'ember',
  t1: 'ember',
  monolith: 'violet',
  t2: 'violet',
  presence: 'violet',
  t3: 'violet',
  arsenal: 'violet',
  t4: 'host',
  legion: 'host',
  t5: 'host',
  final: 'violet',
}
const BED_VOLUME: Record<BedName, number> = { ember: 0.5, violet: 0.42, host: 0.55 }

class AudioManager {
  private built = false
  private enabled = false
  private beds = {} as Record<BedName, Howl>
  private bedIds = {} as Record<BedName, number>
  private sounds = {} as Record<SfxName, Howl>
  private current: BedName = 'ember'

  private build() {
    const bedNames: BedName[] = ['ember', 'violet', 'host']
    bedNames.forEach((name) => {
      this.beds[name] = new Howl({ src: [toWavUrl(bed(name))], format: ['wav'], loop: true, volume: 0 })
    })
    const sfxNames: SfxName[] = ['whoosh', 'impact', 'stamp', 'riser', 'whisper', 'tick']
    sfxNames.forEach((name) => {
      this.sounds[name] = new Howl({ src: [toWavUrl(sfx(name))], format: ['wav'], volume: 0.8 })
    })
    this.built = true
  }

  setEnabled(on: boolean) {
    if (on && !this.built) this.build()
    this.enabled = on
    if (!this.built) return
    Howler.mute(!on)
    if (on) {
      ;(Object.keys(this.beds) as BedName[]).forEach((name) => {
        if (this.bedIds[name] === undefined) this.bedIds[name] = this.beds[name].play()
      })
      const b = this.beds[this.current]
      b.fade(b.volume(), BED_VOLUME[this.current], 1600)
    }
  }

  /** Cross-fade the ambient bed that belongs to a chapter. */
  setScene(chapter: ChapterId) {
    const next = BED_FOR[chapter]
    if (next === this.current) return
    const prev = this.current
    this.current = next
    if (!this.built || !this.enabled) return
    this.beds[prev].fade(this.beds[prev].volume(), 0, 2200)
    this.beds[next].fade(this.beds[next].volume(), BED_VOLUME[next], 2200)
  }

  play(name: SfxName, volume = 1) {
    if (!this.enabled || !this.built) return
    const s = this.sounds[name]
    const id = s.play()
    s.volume(0.8 * volume, id)
  }
}

export const audio = new AudioManager()
