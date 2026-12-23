import { useEffect, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { BRAND, SECTIONS } from '@/config'
import { scrollToChapter } from '@/hooks/useLenis'
import { audio } from '@/lib/audio'
import { gsap } from '@/lib/gsap'
import { pad } from '@/lib/math'
import { runtime, useStore } from '@/store/useStore'
import { Sigil } from './Sigil'

export function SoundToggle({ className = '' }: { className?: string }) {
  const soundOn = useStore((s) => s.soundOn)
  const set = useStore((s) => s.set)
  return (
    <button
      type="button"
      className={`sound meta ${className}`}
      aria-pressed={soundOn}
      aria-label={soundOn ? 'Mute sound' : 'Enable sound'}
      data-cursor="link"
      data-magnetic
      onClick={() => set({ soundOn: !soundOn })}
    >
      <span className="sound__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <b>Sound {soundOn ? 'on' : 'off'}</b>
    </button>
  )
}

/**
 * HUD: brand · sound · menu · roman-numeral rail (I–VI) with progress ·
 * scrambled chapter metadata · frame corners.
 */
export function Nav() {
  const entered = useStore((s) => s.entered)
  const section = useStore((s) => s.section)
  const menuOpen = useStore((s) => s.menuOpen)
  const set = useStore((s) => s.set)
  const metaRef = useRef<HTMLSpanElement>(null)
  const pctRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const tick = () => {
      const p = Math.min(1, runtime.scrollY / Math.max(1, runtime.scrollMax))
      if (pctRef.current) pctRef.current.textContent = pad(p * 100, 3)
      if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  useGSAP(
    () => {
      if (!metaRef.current || !entered) return
      const s = SECTIONS[section]
      gsap.to(metaRef.current, {
        duration: 1,
        ease: 'none',
        scrambleText: { text: `${s.roman} / VI — ${s.label}`, chars: 'IVX/—·+', speed: 0.6 },
      })
    },
    { dependencies: [section, entered] },
  )

  const go = (i: number) => {
    const s = SECTIONS[i]
    audio.play('tick')
    scrollToChapter(s.chapter, s.at)
  }

  return (
    <header className={`hud ${entered ? 'is-in' : ''}`}>
      {/* frame corners */}
      <i className="hud__corner top-3 left-3 border-t! border-l!" aria-hidden="true" />
      <i className="hud__corner top-3 right-3 border-t! border-r!" aria-hidden="true" />
      <i className="hud__corner bottom-3 left-3 border-b! border-l!" aria-hidden="true" />
      <i className="hud__corner right-3 bottom-3 border-r! border-b!" aria-hidden="true" />

      <div className="pad absolute top-0 right-0 left-0 flex items-center justify-between">
        <a
          href="#top"
          className="flex items-center gap-3 text-bone"
          aria-label={`${BRAND.name} — back to the beginning`}
          data-cursor="link"
          onClick={(e) => {
            e.preventDefault()
            go(0)
          }}
        >
          <Sigil size={30} className="text-ember" />
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[15px] font-semibold tracking-[0.42em]">{BRAND.name}</span>
            <span className="meta mt-1.5 hidden sm:block">{BRAND.subtitle}</span>
          </span>
        </a>
        <div className="flex items-center gap-5 sm:gap-8">
          <SoundToggle className="hidden sm:inline-flex" />
          <button
            type="button"
            className="burger"
            aria-expanded={menuOpen}
            aria-controls="menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            data-cursor="link"
            data-magnetic
            onClick={() => {
              audio.play('tick')
              set({ menuOpen: !menuOpen })
            }}
          >
            <i />
            <i />
          </button>
        </div>
      </div>

      <nav className="rail hidden md:flex" aria-label="Chapters">
        {SECTIONS.map((s, i) => (
          <button
            key={s.roman}
            type="button"
            className="rail__item"
            aria-current={i === section}
            aria-label={`Chapter ${s.roman}: ${s.label}`}
            data-cursor="link"
            onClick={() => go(i)}
          >
            {s.roman}
            <span>{s.label}</span>
          </button>
        ))}
      </nav>

      <div className="pad absolute right-0 bottom-0 left-0 flex items-end justify-between gap-6">
        <span ref={metaRef} className="meta text-bone!" aria-live="polite">
          I / VI — Ruin
        </span>
        <span className="meta flex items-center gap-4">
          <span className="hidden sm:inline">{BRAND.releaseLabel}</span>
          <span className="relative hidden h-px w-24 bg-bone/20 sm:block" aria-hidden="true">
            <span ref={barRef} className="absolute inset-0 origin-left bg-ember" style={{ transform: 'scaleX(0)' }} />
          </span>
          <b>
            <span ref={pctRef}>000</span>%
          </b>
        </span>
      </div>
    </header>
  )
}
