import { create } from 'zustand'
import { CHAPTERS, QA } from '@/config'

export type CursorMode = 'default' | 'link' | 'drag' | 'lens' | 'hold' | 'orb'
export type Quality = 'high' | 'low'

function detectWebGL(): boolean {
  if (QA.noGL) return false
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2')
  } catch {
    return false
  }
}

function detectQuality(): Quality {
  if (QA.quality) return QA.quality
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.innerWidth, window.innerHeight) < 700
  const cores = navigator.hardwareConcurrency || 4
  let software = false
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    software = /swiftshader|llvmpipe|software/i.test(name)
  } catch {
    /* ignore */
  }
  return coarse || small || cores <= 4 || software ? 'low' : 'high'
}

interface AppState {
  /** all textures / fonts are in memory */
  ready: boolean
  /** the summoning finished – hero is live, scrolling unlocked */
  entered: boolean
  /** index into CHAPTERS */
  chapter: number
  /** 0..5 – roman numeral nav */
  section: number
  menuOpen: boolean
  soundOn: boolean
  cursor: CursorMode
  quality: Quality
  reducedMotion: boolean
  webgl: boolean
  touch: boolean
  kneeled: boolean
  set: (partial: Partial<Omit<AppState, 'set'>>) => void
}

export const useStore = create<AppState>((set) => ({
  ready: false,
  entered: false,
  chapter: 0,
  section: 0,
  menuOpen: false,
  soundOn: false,
  cursor: 'default',
  quality: detectQuality(),
  reducedMotion: QA.reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  webgl: detectWebGL(),
  touch: window.matchMedia('(pointer: coarse)').matches,
  kneeled: false,
  set: (partial) => set(partial),
}))

/**
 * Per-frame values. Deliberately NOT reactive: scroll progress, pointer and
 * tween targets are written here by hooks / GSAP and read inside useFrame,
 * so nothing re-renders at 60fps.
 */
export const runtime = {
  time: 0,
  /* scroll */
  scrollY: 0,
  scrollMax: 1,
  velocity: 0,
  vw: window.innerWidth,
  vh: window.innerHeight,
  chapter: 0,
  progress: CHAPTERS.map(() => 0),
  tops: CHAPTERS.map(() => 0),
  heights: CHAPTERS.map(() => 1),
  /* pointer: x/y in 0..1 (origin top-left), nx/ny in -1..1 (y up), s* smoothed */
  mouse: { x: 0.5, y: 0.5, nx: 0, ny: 0, sx: 0, sy: 0, speed: 0, active: false, lastMove: 0 },
  /* presence orb (0..1, origin top-left) after the hand's attraction */
  orb: { x: 0.62, y: 0.4 },
  /* hero intro, tweened by the preloader hand-off */
  intro: { sun: 0, crack: 0, sub: 0, figure: 0 },
  /* hold-to-kneel */
  hold: 0,
  shake: 0,
  flash: 0,
  /* seal radius in px (shared by the SVG seal and the compositor) */
  sealR: 0,
}

export type Runtime = typeof runtime
