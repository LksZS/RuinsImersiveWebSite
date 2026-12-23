import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { COPY, RELICS, type Relic } from '@/config'
import { revealFade, revealLines, scramble, scrollPos, useBeat, useResizeKey } from '@/hooks/useBeat'
import { lenis, lockScroll, scrollToChapter } from '@/hooks/useLenis'
import { IMG } from '@/lib/assets'
import { audio } from '@/lib/audio'
import { Flip, gsap } from '@/lib/gsap'
import { clamp } from '@/lib/math'
import { runtime } from '@/store/useStore'
import { chapterIndex } from '@/config'

/** Where the horizontal travel starts / ends inside the chapter. */
const RANGE: [number, number] = [0.02, 0.96]

function Pic({ relic, full = false }: { relic: Relic; full?: boolean }) {
  return (
    <div className="relic__pic">
      <div
        style={{
          backgroundImage: `url(${IMG[relic.image]})`,
          backgroundPosition: full ? '50% 35%' : relic.pos,
          transform: full ? undefined : `scale(${relic.zoom})`,
          transformOrigin: relic.pos,
        }}
      />
    </div>
  )
}

/**
 * IV — REGALIA. Pinned horizontal scroll: the track's x is scrubbed by the
 * chapter, every card opens like a crack in stone (clip-path polygon driven
 * by --r through ScrollTrigger's containerAnimation). Hover = magnifier,
 * click = Flip zoom, hotspots on the plate jump to their relic.
 */
export function Arsenal({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef<HTMLDivElement>(null)
  const zoomWrap = useRef<HTMLDivElement>(null)
  const flipState = useRef<ReturnType<typeof Flip.getState> | null>(null)
  const drag = useRef({ down: false, moved: 0 })
  const [open, setOpen] = useState<Relic | null>(null)
  const key = useResizeKey()

  useBeat(ref, on, {
    from: ['t3', 0.94],
    to: ['t4', 0.05],
    build: (tl, root) => {
      scramble(tl, root.querySelector('[data-meta]'), 0.2)
      revealLines(tl, root.querySelector('[data-title]'), 0.3)
      revealFade(tl, root.querySelector('[data-plate]'), 0.6)
    },
  })

  useGSAP(
    () => {
      const track = trackRef.current
      if (!track || !on) return
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth)

      const move = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          start: scrollPos(['arsenal', RANGE[0]]),
          end: scrollPos(['arsenal', RANGE[1]]),
          scrub: true,
          invalidateOnRefresh: true,
        },
      })

      gsap.utils.toArray<HTMLElement>('.relic', track).forEach((card) => {
        gsap.fromTo(
          card,
          { '--r': 0 },
          {
            '--r': 1,
            ease: 'none',
            scrollTrigger: { trigger: card, containerAnimation: move, start: 'left 96%', end: 'left 54%', scrub: true },
          },
        )
        gsap.from(card.querySelectorAll('[data-in]'), {
          opacity: 0,
          y: 22,
          stagger: 0.07,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: card, containerAnimation: move, start: 'left 72%', toggleActions: 'play none none reverse' },
        })
      })
    },
    { scope: ref, dependencies: [on, key], revertOnUpdate: true },
  )

  /* ---- magnifier: the lens holds a 1.9× clone aligned under the pointer ---- */
  const onLens = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const lens = el.querySelector<HTMLElement>('.relic__lens')
    if (!lens) return
    lens.style.setProperty('--lx', `${e.clientX - r.left}px`)
    lens.style.setProperty('--ly', `${e.clientY - r.top}px`)
    lens.style.setProperty('--w', `${r.width}px`)
    lens.style.setProperty('--h', `${r.height}px`)
  }

  /* ---- drag to scroll -------------------------------------------------------- */
  const onDown = () => {
    drag.current.down = true
    drag.current.moved = 0
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d.down || e.pointerType === 'touch') return
    d.moved += Math.abs(e.movementX)
    const track = trackRef.current
    if (!track) return
    const i = chapterIndex('arsenal')
    const ratio = (runtime.heights[i] * (RANGE[1] - RANGE[0])) / Math.max(1, track.scrollWidth - window.innerWidth)
    const y = window.scrollY - e.movementX * ratio
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
    else window.scrollTo(0, y)
  }
  const onUp = () => {
    drag.current.down = false
  }

  /* ---- hotspots → jump to a relic ---------------------------------------------- */
  const goTo = (id: string) => {
    const track = trackRef.current
    const card = track?.querySelector<HTMLElement>(`[data-relic="${id}"]`)
    if (!track || !card) return
    const dist = Math.max(1, track.scrollWidth - window.innerWidth)
    const f = clamp((card.offsetLeft + card.offsetWidth / 2 - window.innerWidth / 2) / dist)
    audio.play('tick')
    scrollToChapter('arsenal', RANGE[0] + f * (RANGE[1] - RANGE[0]), 1.8)
  }

  /* ---- Flip zoom ------------------------------------------------------------------ */
  const zoom = (relic: Relic, el: HTMLElement) => {
    if (drag.current.moved > 8) return
    flipState.current = Flip.getState(el)
    audio.play('whoosh', 0.4)
    setOpen(relic)
  }
  const close = () => {
    gsap.to(zoomWrap.current, { autoAlpha: 0, duration: 0.4, ease: 'power2.in', onComplete: () => setOpen(null) })
  }

  useLayoutEffect(() => {
    if (!open) return
    lockScroll(true)
    if (flipState.current && zoomRef.current) {
      gsap.fromTo(zoomWrap.current, { backgroundColor: 'rgba(5,3,4,0)' }, { backgroundColor: 'rgba(5,3,4,0.9)', duration: 0.6 })
      Flip.from(flipState.current, { targets: zoomRef.current, duration: 0.9, ease: 'decree', scale: false })
      gsap.from(zoomWrap.current?.querySelectorAll('[data-zoom-in]') ?? [], { opacity: 0, y: 16, duration: 0.7, stagger: 0.08, delay: 0.45 })
      flipState.current = null
    }
    zoomWrap.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
    return () => lockScroll(false)
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && open && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <section ref={ref} className="layer regalia" aria-label="Chapter four: Regalia">
        <div
          ref={trackRef}
          className="regalia__track"
          data-interactive
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
        >
          {/* intro panel: the plate with hotspots */}
          <div className="relative w-[min(84vw,1040px)] flex-none">
            <p data-meta className="meta mb-4">
              Chapter IV — {COPY.arsenalTitle}
            </p>
            <h2 data-title className="statement text-[clamp(24px,3.6vw,60px)]!">
              {COPY.arsenalLine}
            </h2>
            <div data-plate className="relative mt-7 aspect-video max-h-[52vh] w-full overflow-hidden bg-ink">
              <img
                src={IMG.presence}
                alt="The sovereign seen from above, one clawed gauntlet reaching toward the viewer"
                className="absolute inset-0 h-full w-full object-cover opacity-90"
                draggable={false}
              />
              {RELICS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="spot"
                  style={{ left: `${r.spot[0] * 100}%`, top: `${r.spot[1] * 100}%` }}
                  aria-label={`Go to ${r.name}`}
                  data-cursor="link"
                  onClick={() => goTo(r.id)}
                >
                  {r.no}
                </button>
              ))}
              <span className="meta absolute right-3 bottom-3 text-bone!">Five relics · select or scroll →</span>
            </div>
          </div>

          {RELICS.map((r) => (
            <article key={r.id} className="relic" data-relic={r.id}>
              <div
                className="relic__img"
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${r.name}`}
                data-cursor="lens"
                data-flip-id={`relic-${r.id}`}
                onPointerMove={onLens}
                onClick={(e) => zoom(r, e.currentTarget)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    drag.current.moved = 0
                    zoom(r, e.currentTarget)
                  }
                }}
              >
                <Pic relic={r} />
                <div className="relic__lens" aria-hidden="true">
                  <Pic relic={r} />
                </div>
                <span className="relic__no" aria-hidden="true">
                  {r.no}
                </span>
              </div>
              <div className="mt-6 flex flex-col gap-3">
                <h3 data-in className="relic__name">
                  {r.name}
                </h3>
                <p data-in className="note">
                  {r.line}
                </p>
                <dl data-in className="meta">
                  {r.meta.map(([k, v]) => (
                    <Fragment key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </Fragment>
                  ))}
                </dl>
              </div>
            </article>
          ))}

          <div className="flex w-[40vw] flex-none flex-col items-start gap-4">
            <p className="whisper">All of it obeys.</p>
            <p className="meta">Keep scrolling ↓</p>
          </div>
        </div>
      </section>

      {open && (
        <div ref={zoomWrap} className="zoom" role="dialog" aria-modal="true" aria-label={open.name} onClick={close}>
          <div ref={zoomRef} className="zoom__img" data-flip-id={`relic-${open.id}`}>
            <Pic relic={open} full />
          </div>
          <div className="pad pointer-events-none absolute right-0 bottom-0 left-0 flex items-end justify-between gap-6">
            <div data-zoom-in>
              <p className="meta mb-2 text-ember!">Relic {open.no}</p>
              <p className="relic__name">{open.name}</p>
              <p className="note mt-2 max-w-[44ch]">{open.line}</p>
            </div>
            <button
              type="button"
              data-zoom-in
              className="meta pointer-events-auto text-bone!"
              data-cursor="link"
              data-magnetic
              onClick={(e) => {
                e.stopPropagation()
                close()
              }}
            >
              Close ✕
            </button>
          </div>
        </div>
      )}
    </>
  )
}
