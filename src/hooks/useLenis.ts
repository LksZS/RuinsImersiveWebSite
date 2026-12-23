import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger, decree } from '@/lib/gsap'
import { runtime } from '@/store/useStore'
import { CHAPTERS, type ChapterId } from '@/config'

/** The single Lenis instance (null when smooth scroll is disabled). */
export let lenis: Lenis | null = null

/**
 * Lenis <-> GSAP sync (the canonical recipe):
 *   lenis.on('scroll', ScrollTrigger.update) + gsap.ticker drives lenis.raf
 */
export function useLenis(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const instance = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.4,
      smoothWheel: true,
      autoRaf: false,
    })
    lenis = instance
    // the preloader may have locked scrolling before Lenis existed
    if (document.documentElement.classList.contains('is-locked')) instance.stop()
    instance.on('scroll', ScrollTrigger.update)
    const raf = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(raf)
      instance.destroy()
      lenis = null
    }
  }, [enabled])
}

export function lockScroll(locked: boolean) {
  document.documentElement.classList.toggle('is-locked', locked)
  if (lenis) {
    if (locked) lenis.stop()
    else lenis.start()
  }
}

/** Scroll to a point inside a chapter (0 = its start, 1 = its end). */
export function scrollToChapter(id: ChapterId, at = 0, duration = 2.6) {
  const i = CHAPTERS.findIndex((c) => c.id === id)
  if (i < 0) return
  const y = Math.min(runtime.scrollMax, Math.max(0, runtime.tops[i] + runtime.heights[i] * at))
  if (lenis) {
    lenis.scrollTo(y, { duration, easing: decree, lock: false, force: true })
  } else {
    window.scrollTo({ top: y, behavior: 'smooth' })
  }
}
