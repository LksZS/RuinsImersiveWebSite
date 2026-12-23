import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useGSAP } from '@gsap/react'
import { BRAND, COPY, chapterIndex } from '@/config'
import { revealBlur, revealChars, revealFade, useResizeKey } from '@/hooks/useBeat'
import { scrollToChapter } from '@/hooks/useLenis'
import { gsap } from '@/lib/gsap'
import { clamp } from '@/lib/math'
import { runtime, useStore } from '@/store/useStore'
import { SEAL_STAMP } from '@/webgl/timeline'
import { Countdown } from './Countdown'
import { HoldButton } from './HoldButton'
import { SoundToggle } from './Nav'
import { Sigil } from './Sigil'

/** The oath form that replaces the hold button once the user has knelt. */
function Pledge() {
  const [sent, setSent] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      gsap.from(ref.current, { opacity: 0, y: 18, filter: 'blur(8px)', duration: 1, delay: 0.5, ease: 'power3.out' })
    },
    { scope: ref },
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSent(true)
  }

  return (
    <div ref={ref} className="w-[min(86vw,380px)]" aria-live="polite">
      {sent ? (
        <p className="phrase text-center text-rim">{COPY.pledgeDone}</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label htmlFor="oath" className="phrase text-center text-[11px]!">
            {COPY.pledgeTitle}
          </label>
          <div className="flex items-end gap-4">
            <input id="oath" type="email" required autoComplete="email" placeholder="Email — for his ledger" className="field" />
            <button
              type="submit"
              className="meta shrink-0 border border-bone/50 px-5 py-3 text-bone! transition-colors hover:bg-bone hover:text-ink!"
              data-cursor="link"
              data-magnetic
            >
              Pledge
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

/**
 * VI — KNEEL. The poster lock-up over the final world: line on top, the
 * figure in the middle (WebGL), then title · release · live countdown ·
 * HOLD TO KNEEL → oath form, and the footer one last scroll below.
 * Revealed through the same circle as the seal (clip-path = runtime.sealR).
 */
export function Final({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const kneeled = useStore((s) => s.kneeled)
  const set = useStore((s) => s.set)
  const key = useResizeKey()

  useGSAP(
    () => {
      const root = ref.current
      if (!root || !on) return
      const t = gsap.timeline({ paused: true })
      revealBlur(t, root.querySelector('[data-phrase]'), 0.2, 0.035)
      revealChars(t, root.querySelector('[data-title]'), 0.5, 0.06)
      revealFade(t, gsap.utils.toArray<Element>('[data-in]', root), 1.0, 0.1)
      tl.current = t
    },
    { scope: ref, dependencies: [on, key], revertOnUpdate: true },
  )

  useEffect(() => {
    if (!on) return
    const el = ref.current!
    const i5 = chapterIndex('t5')
    const iF = chapterIndex('final')
    let shown = false
    const tick = () => {
      const p = runtime.progress[i5]
      const visible = (runtime.chapter === i5 && p >= SEAL_STAMP) || runtime.chapter === iF
      if (visible !== shown) {
        shown = visible
        el.style.visibility = visible ? 'visible' : 'hidden'
        el.style.opacity = visible ? '1' : '0'
        if (visible) tl.current?.timeScale(1).play()
        else tl.current?.timeScale(3).reverse()
      }
      if (!visible) return
      const full = runtime.chapter === iF || p > 0.975
      el.style.clipPath = full ? 'none' : `circle(${runtime.sealR.toFixed(1)}px at 50% 50%)`
      // the last stretch of scroll lifts the lock-up to reveal the footer
      if (inner.current) {
        const over = Math.max(0, inner.current.scrollHeight - window.innerHeight)
        const maxP = Math.max(0.001, (runtime.heights[iF] - runtime.vh) / runtime.heights[iF])
        const k = runtime.chapter === iF ? clamp(runtime.progress[iF] / maxP) : 0
        inner.current.style.transform = `translate3d(0, ${(-over * k).toFixed(1)}px, 0)`
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [on])

  return (
    <section ref={ref} className="layer final" aria-label="Chapter six: Kneel">
      <div ref={inner} className="flex min-h-full flex-col items-center will-change-transform">
        <div className="flex h-screen min-h-[560px] w-full flex-col items-center justify-between px-6 pt-[13vh] pb-[8vh]">
          <p data-phrase className="phrase max-w-[92vw] text-center">
            {BRAND.tagline}
          </p>

          <div className="flex w-full max-w-[1180px] flex-col items-center gap-[clamp(8px,1.6vh,18px)] text-center">
            <h2
              data-title
              className="font-serif text-[clamp(40px,7vw,116px)] leading-[0.9] font-extrabold tracking-[0.22em] text-bone [text-shadow:0_4px_60px_rgba(5,3,4,0.9)]"
              aria-label={`${BRAND.name} — ${BRAND.subtitle}`}
            >
              {BRAND.name}
            </h2>
            <p data-in className="flex items-center gap-4 font-sc text-[clamp(13px,1.4vw,21px)] tracking-[0.5em] text-rim uppercase">
              <span className="h-px w-8 bg-rim/60 sm:w-16" aria-hidden="true" />
              {BRAND.subtitle}
              <span className="h-px w-8 bg-rim/60 sm:w-16" aria-hidden="true" />
            </p>

            <div className="mt-1 grid w-full items-center gap-x-8 gap-y-3 md:grid-cols-[1fr_auto_1fr]">
              <p data-in className="flex flex-col items-center gap-1 md:items-end">
                <span className="meta text-bone!">Only in the dark</span>
                <span className="face-block block text-[clamp(26px,3.2vw,50px)] tracking-[0.1em] text-bone">{BRAND.releaseLabel}</span>
              </p>
              <div data-in className="order-last grid min-h-[112px] place-items-center md:order-none">
                {kneeled ? <Pledge /> : <HoldButton onDone={() => set({ kneeled: true })} />}
              </div>
              <div data-in className="flex justify-center md:justify-start">
                <Countdown />
              </div>
            </div>
          </div>
        </div>

        <footer className="pad w-full border-t border-bone/15 bg-ink/75 backdrop-blur-md">
          <div className="grid gap-8 md:grid-cols-[1.2fr_1fr_1fr_auto]">
            <div className="flex items-start gap-4">
              <Sigil size={34} className="shrink-0 text-ember" />
              <p className="meta max-w-[52ch] tracking-[0.08em]! normal-case!">{BRAND.disclaimer}</p>
            </div>
            <div className="meta">
              <b>Credits</b>
              <br />
              Direction · WebGL · Type
              <br />
              Built with R3F, GSAP &amp; Lenis
            </div>
            <nav className="meta flex flex-col gap-1" aria-label="Social">
              <b>Follow the decree</b>
              {['Instagram', 'YouTube', 'Letterboxd'].map((s) => (
                <a key={s} href="#top" className="glitch w-fit" data-text={s} data-cursor="link" onClick={(e) => e.preventDefault()}>
                  {s}
                </a>
              ))}
            </nav>
            <div className="flex flex-col items-start gap-3 md:items-end">
              <SoundToggle />
              <button type="button" className="meta text-bone!" data-cursor="link" data-magnetic onClick={() => scrollToChapter('hero', 0, 4)}>
                Rise ↑
              </button>
            </div>
          </div>
        </footer>
      </div>
    </section>
  )
}
