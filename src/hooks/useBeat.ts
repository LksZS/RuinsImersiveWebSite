import { useEffect, useState, type RefObject } from 'react'
import { useGSAP } from '@gsap/react'
import type { ChapterId } from '@/config'
import { gsap, ScrollTrigger, SplitText } from '@/lib/gsap'

/** A scroll position expressed as (chapter, 0..1 inside it). */
export type At = [ChapterId, number]

/** → function returning the absolute scroll offset (re-evaluated on refresh). */
export const scrollPos =
  ([id, f]: At) =>
  () => {
    const el = document.getElementById(`ch-${id}`)
    return el ? el.offsetTop + el.offsetHeight * f : 0
  }

interface BeatOptions {
  from: At
  to: At
  /** the beat is already live at the very top of the page (scroll === 0) */
  fromTop?: boolean
  /** add tweens to the (paused) timeline; SplitText instances created here are auto-reverted */
  build?: (tl: gsap.core.Timeline, root: HTMLElement) => void
  onToggle?: (active: boolean) => void
}

/**
 * A "beat" = an overlay layer that lives between two scroll positions.
 * Entering plays its timeline, leaving reverses it (faster). Text therefore
 * animates in real time, while WHEN it appears is scrubbed by scroll.
 */
export function useBeat(ref: RefObject<HTMLElement | null>, enabled: boolean, opts: BeatOptions, deps: unknown[] = []) {
  const key = useResizeKey()
  useGSAP(
    () => {
      const root = ref.current
      if (!root || !enabled) return
      const tl = gsap.timeline({ paused: true })
      tl.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'none' }, 0)
      opts.build?.(tl, root)
      if (opts.fromTop) {
        // ScrollTrigger is only "active" once scroll > start, so the first
        // beat of the page is driven by onLeave / onEnterBack instead.
        const st = ScrollTrigger.create({
          start: 0,
          end: scrollPos(opts.to),
          invalidateOnRefresh: true,
          onLeave: () => tl.timeScale(2.6).reverse(),
          onEnterBack: () => tl.timeScale(1).play(),
        })
        if (window.scrollY < st.end) tl.play()
        return
      }
      ScrollTrigger.create({
        start: scrollPos(opts.from),
        end: scrollPos(opts.to),
        invalidateOnRefresh: true,
        onToggle: (self) => {
          opts.onToggle?.(self.isActive)
          if (self.isActive) tl.timeScale(1).play()
          else tl.timeScale(2.6).reverse()
        },
      })
    },
    { scope: ref, dependencies: [enabled, key, ...deps], revertOnUpdate: true },
  )
}

/** Changes when the viewport WIDTH settles on a new value (re-split text, rebuild beats). */
export function useResizeKey() {
  const [key, setKey] = useState(0)
  useEffect(() => {
    let w = window.innerWidth
    let timer = 0
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (window.innerWidth !== w) {
          w = window.innerWidth
          setKey((k) => k + 1)
        }
      }, 250)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      window.clearTimeout(timer)
    }
  }, [])
  return key
}

/* ------------------------------------------------------- reveal recipes -- */
type Target = Element | null | undefined

/** Lines rise out of a mask, one after the other. */
export function revealLines(tl: gsap.core.Timeline, el: Target, at: number | string = 0, stagger = 0.14) {
  if (!el) return
  const split = SplitText.create(el, { type: 'lines', mask: 'lines' })
  tl.from(split.lines, { yPercent: 115, duration: 1.2, stagger, ease: 'power4.out' }, at)
}

/** Characters rise out of a mask. */
export function revealChars(tl: gsap.core.Timeline, el: Target, at: number | string = 0, stagger = 0.03) {
  if (!el) return
  const split = SplitText.create(el, { type: 'words,chars', mask: 'chars' })
  tl.from(split.chars, { yPercent: 120, duration: 1, stagger, ease: 'power4.out' }, at)
}

/** Characters resolve from blur to sharp (the presence line). */
export function revealBlur(tl: gsap.core.Timeline, el: Target, at: number | string = 0, stagger = 0.035) {
  if (!el) return
  const split = SplitText.create(el, { type: 'words,chars' })
  tl.from(split.chars, { opacity: 0, filter: 'blur(14px)', y: 10, duration: 1.1, stagger, ease: 'power2.out' }, at)
}

/** Simple fade + rise. */
export function revealFade(tl: gsap.core.Timeline, el: Target | Element[], at: number | string = 0, stagger = 0.08) {
  if (!el) return
  tl.from(el, { opacity: 0, y: 14, duration: 0.9, stagger, ease: 'power2.out' }, at)
}

/** Mono metadata decodes itself (ScrambleText). */
export function scramble(tl: gsap.core.Timeline, el: Target, at: number | string = 0) {
  if (!el) return
  const text = el.textContent ?? ''
  tl.from(el, { opacity: 0, duration: 0.2 }, at)
  tl.to(el, { duration: 1.1, scrambleText: { text, chars: 'IVX/\\|—+·0', speed: 0.55 }, ease: 'none' }, at)
}
