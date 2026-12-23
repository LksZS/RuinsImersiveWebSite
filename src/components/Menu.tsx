import { useEffect, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { BRAND, SECTIONS } from '@/config'
import { lockScroll, scrollToChapter } from '@/hooks/useLenis'
import { IMG } from '@/lib/assets'
import { audio } from '@/lib/audio'
import { gsap } from '@/lib/gsap'
import { useStore } from '@/store/useStore'
import { SoundToggle } from './Nav'
import { SealArt, Sigil } from './Sigil'

/**
 * Full-screen menu. Opens with a jagged fracture (clip-path polygon driven by
 * one CSS variable), runes turning in the corner, entries rising from masks.
 */
export function Menu() {
  const open = useStore((s) => s.menuOpen)
  const section = useStore((s) => s.section)
  const entered = useStore((s) => s.entered)
  const set = useStore((s) => s.set)
  const ref = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      const t = gsap.timeline({ paused: true })
      t.set(el, { visibility: 'visible' }, 0)
      t.fromTo(el, { '--p': 0 }, { '--p': 1, duration: 1.1, ease: 'decree' }, 0)
      t.from(el.querySelectorAll('.menu__item > *'), { yPercent: 120, duration: 0.9, stagger: 0.035, ease: 'power4.out' }, 0.35)
      t.from(el.querySelectorAll('[data-fade]'), { opacity: 0, y: 10, duration: 0.7, stagger: 0.08 }, 0.7)
      t.eventCallback('onReverseComplete', () => gsap.set(el, { visibility: 'hidden' }))
      tl.current = t
    },
    { scope: ref },
  )

  useEffect(() => {
    if (!entered) return
    const t = tl.current
    if (!t) return
    if (open) {
      t.timeScale(1).play()
      lockScroll(true)
      ref.current?.querySelector<HTMLElement>('.menu__item')?.focus({ preventScroll: true })
    } else {
      t.timeScale(1.6).reverse()
      lockScroll(false)
    }
  }, [open, entered])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useStore.getState().menuOpen) set({ menuOpen: false })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [set])

  const go = (i: number) => {
    const s = SECTIONS[i]
    audio.play('whoosh', 0.5)
    set({ menuOpen: false })
    window.setTimeout(() => scrollToChapter(s.chapter, s.at, 3), 350)
  }

  return (
    <div
      ref={ref}
      id="menu"
      className="menu"
      role="dialog"
      aria-modal="true"
      aria-label="Chapters"
      aria-hidden={!open}
      inert={!open}
    >
      <div className="menu__stone" style={{ backgroundImage: `url(${IMG.stone})` }} aria-hidden="true" />
      <SealArt className="menu__seal text-rim" />
      <div className="pad absolute top-0 right-0 left-0 z-10 flex items-center justify-between">
        <span className="flex items-center gap-3 text-bone" data-fade>
          <Sigil size={30} className="text-ember" />
          <span className="font-serif text-[15px] font-semibold tracking-[0.42em]">{BRAND.name}</span>
        </span>
        <button
          type="button"
          className="burger"
          aria-expanded="true"
          aria-label="Close menu"
          data-cursor="link"
          data-magnetic
          onClick={() => {
            audio.play('tick')
            set({ menuOpen: false })
          }}
        >
          <i />
          <i />
        </button>
      </div>
      <div className="pad relative flex h-full flex-col justify-between pt-28!">
        <nav className="flex flex-col" aria-label="Chapters">
          {SECTIONS.map((s, i) => (
            <span key={s.roman} className="overflow-hidden">
              <button
                type="button"
                className="menu__item text-left"
                aria-current={i === section}
                data-cursor="link"
                onClick={() => go(i)}
              >
                <small>{s.roman}</small>
                <span className="glitch" data-text={s.label}>
                  {s.label}
                </span>
              </button>
            </span>
          ))}
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <p data-fade className="meta max-w-[46ch]">
            <b>
              {BRAND.name} — {BRAND.subtitle}
            </b>
            <br />
            Only in the dark · {BRAND.releaseLabel}
          </p>
          <div data-fade>
            <SoundToggle />
          </div>
        </div>
      </div>
    </div>
  )
}
