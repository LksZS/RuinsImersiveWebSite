import { useEffect } from 'react'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { CHAPTERS } from '@/config'
import { clamp, damp } from '@/lib/math'
import { runtime, useStore } from '@/store/useStore'

/**
 * Measures the chapter spacers (`[data-chapter]`) and, every tick, converts
 * the scroll position into:
 *   runtime.chapter      – index of the chapter under the top of the viewport
 *   runtime.progress[i]  – 0..1 progress of every chapter
 * The WebGL director and the DOM overlay both read from here, so the canvas
 * and the text can never drift apart.
 */
export function useScrollProgress() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'))

    const measure = () => {
      runtime.vw = window.innerWidth
      runtime.vh = window.innerHeight
      els.forEach((el, i) => {
        runtime.tops[i] = el.offsetTop
        runtime.heights[i] = Math.max(1, el.offsetHeight)
      })
      runtime.scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    }

    let lastY = window.scrollY
    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.1)
      const y = window.scrollY
      runtime.velocity = damp(runtime.velocity, (y - lastY) / Math.max(dt, 1e-3) / Math.max(1, runtime.vh), 8, dt)
      lastY = y
      runtime.scrollY = y

      let current = 0
      for (let i = 0; i < CHAPTERS.length; i++) {
        runtime.progress[i] = clamp((y - runtime.tops[i]) / runtime.heights[i])
        if (y >= runtime.tops[i] - 0.5) current = i
      }
      runtime.chapter = current

      const def = CHAPTERS[current]
      const section = def.transition && runtime.progress[current] > 0.5 ? def.section + 1 : def.section
      const s = useStore.getState()
      if (s.chapter !== current || s.section !== section) s.set({ chapter: current, section })
    }

    measure()
    const ro = new ResizeObserver(() => {
      measure()
      ScrollTrigger.refresh()
    })
    ro.observe(document.body)
    window.addEventListener('resize', measure)
    gsap.ticker.add(tick)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      gsap.ticker.remove(tick)
    }
  }, [])
}
