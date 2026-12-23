import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { COPY, chapterIndex } from '@/config'
import { scrollPos } from '@/hooks/useBeat'
import { gsap } from '@/lib/gsap'
import { smoothstep } from '@/lib/math'
import { runtime } from '@/store/useStore'
import { SEAL_STAMP } from '@/webgl/timeline'
import { SealArt } from './Sigil'

/**
 * T5 — THE SEAL / DECREE.
 * A rune seal draws itself (DrawSVG, scrubbed), turns, glows gold, then
 * stamps: its ring becomes the edge of the circle through which the final
 * world appears. The radius is shared with the compositor (runtime.sealR),
 * so SVG and shader stay pixel-locked.
 */
export function Seal({ on }: { on: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = ref.current
      const text = textRef.current
      if (!el || !text || !on) return

      gsap.fromTo(
        el.querySelectorAll('.seal-draw'),
        { drawSVG: '0%' },
        {
          drawSVG: '100%',
          ease: 'none',
          stagger: { each: 0.01, from: 'random' },
          scrollTrigger: { start: scrollPos(['t5', 0.03]), end: scrollPos(['t5', SEAL_STAMP - 0.07]), scrub: true },
        },
      )
      gsap.fromTo(
        text.querySelector('p'),
        { opacity: 0, letterSpacing: '1.4em' },
        {
          opacity: 1,
          letterSpacing: '0.5em',
          ease: 'none',
          scrollTrigger: { start: scrollPos(['t5', 0.24]), end: scrollPos(['t5', SEAL_STAMP - 0.04]), scrub: true },
        },
      )

      const i = chapterIndex('t5')
      const tick = () => {
        const p = runtime.progress[i]
        const active = runtime.chapter === i && p > 0.012 && p < 0.985
        el.style.visibility = active ? 'visible' : 'hidden'
        text.style.visibility = active && p < SEAL_STAMP ? 'visible' : 'hidden'
        if (!active) return
        const glow = smoothstep(SEAL_STAMP - 0.14, SEAL_STAMP, p)
        el.style.transform = `scale(${(runtime.sealR / 100).toFixed(4)}) rotate(${(p * 200 + runtime.time * 3).toFixed(2)}deg)`
        el.style.opacity = String((0.55 + 0.45 * glow) * (1 - smoothstep(0.84, 0.97, p)))
        el.style.filter = `drop-shadow(0 0 ${(1 + glow * 5).toFixed(1)}px rgba(255, 210, 176, ${(0.25 + glow * 0.6).toFixed(2)}))`
      }
      gsap.ticker.add(tick)
      return () => gsap.ticker.remove(tick)
    },
    { dependencies: [on] },
  )

  return (
    <>
      <div ref={ref} className="seal text-rim" aria-hidden="true">
        <SealArt className="h-full w-full overflow-visible" />
      </div>
      <div
        ref={textRef}
        className="pointer-events-none fixed inset-0 z-14 grid place-items-center"
        style={{ visibility: 'hidden' }}
        aria-hidden="true"
      >
        <p className="phrase text-rim" style={{ opacity: 0 }}>
          {COPY.decree}
        </p>
      </div>
    </>
  )
}
