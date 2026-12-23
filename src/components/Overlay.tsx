import { useRef } from 'react'
import { COPY } from '@/config'
import { revealBlur, revealChars, revealFade, revealLines, scramble, useBeat, type At } from '@/hooks/useBeat'
import { useStore } from '@/store/useStore'

/* -------------------------------------------------------------- I · RUIN -- */
function HeroLayer({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const webgl = useStore((s) => s.webgl)
  useBeat(ref, on, {
    from: ['hero', 0],
    to: ['t1', 0.06],
    fromTop: true,
    build: (tl, root) => {
      // the canvas leads (eclipse, cracks); the words arrive after
      scramble(tl, root.querySelector('[data-meta]'), 1.5)
      revealLines(tl, root.querySelector('[data-line]'), 1.7)
      revealFade(tl, root.querySelector('[data-hint]'), 2.6)
    },
  })
  return (
    <section ref={ref} className="layer" aria-label="Chapter one: Ruin">
      {/* the title is drawn in WebGL (stone shards) – this is its real-text twin */}
      <h1
        className={
          webgl
            ? 'sr-only'
            : 'absolute top-[12vh] left-1/2 w-[92vw] -translate-x-1/2 text-center font-display text-[clamp(72px,19vw,300px)] leading-[0.82] text-rim'
        }
      >
        {COPY.heroTitle}
        <span className={webgl ? '' : 'mt-3 block text-[0.2em] tracking-[0.14em] text-bone'}> {COPY.heroSub}</span>
      </h1>
      <div className="pad absolute bottom-[9vh] left-0 md:left-[7vw]">
        <p data-meta className="meta mb-4">
          Chapter I — The Ashen Reach
        </p>
        <p data-line className="statement text-[clamp(20px,2.3vw,38px)]!">
          {COPY.heroLine[0]}
          <br />
          {COPY.heroLine[1]}
        </p>
      </div>
      <div data-hint className="pad absolute right-0 bottom-[9vh] flex flex-col items-center gap-3 md:right-[7vw]">
        <span className="meta text-bone!">{COPY.scrollHint}</span>
        <span className="hint__line" aria-hidden="true" />
      </div>
    </section>
  )
}

/* ------------------------------------------- single words between worlds -- */
function Word({ on, from, to, text, className = 'place-items-center' }: { on: boolean; from: At; to: At; text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useBeat(ref, on, {
    from,
    to,
    build: (tl, root) => revealBlur(tl, root.querySelector('p'), 0.1, 0.05),
  })
  return (
    <div ref={ref} className={`layer grid ${className}`}>
      <p className="whisper px-6 text-center">{text}</p>
    </div>
  )
}

/* ------------------------------------------------------- II · MONOLITH -- */
function MonolithLayer({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useBeat(ref, on, {
    from: ['t1', 0.93],
    to: ['t2', 0.07],
    build: (tl, root) => {
      scramble(tl, root.querySelector('[data-meta]'), 0.2)
      revealLines(tl, root.querySelector('[data-lines]'), 0.35, 0.16)
      revealFade(tl, root.querySelector('[data-note]'), 1.1)
    },
  })
  return (
    <section ref={ref} className="layer" aria-label="Chapter two: The Monolith">
      <div className="pad absolute bottom-[10vh] left-0 md:left-[7vw]">
        <p data-meta className="meta mb-5">
          Chapter II — The Monolith
        </p>
        <h2 data-lines className="statement">
          {COPY.monolith[0]}
          <br />
          {COPY.monolith[1]}
        </h2>
      </div>
      <div data-note className="pad absolute right-0 bottom-[10vh] hidden max-w-[32ch] text-right md:block">
        <p className="note">{COPY.monolithNote}</p>
        <p className="meta mt-4 text-neon!">◆ Touch the spires</p>
      </div>
    </section>
  )
}

/* -------------------------------------------------------- III · PRESENCE -- */
function PresenceLayer({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const touch = useStore((s) => s.touch)
  useBeat(ref, on, {
    from: ['t2', 0.9],
    to: ['t3', 0.12],
    build: (tl, root) => {
      revealBlur(tl, root.querySelector('[data-phrase]'), 0.3, 0.04)
      scramble(tl, root.querySelector('[data-meta]'), 0.9)
      revealFade(tl, root.querySelector('[data-hint]'), 1.8)
    },
  })
  return (
    <section ref={ref} className="layer" aria-label="Chapter three: Presence">
      <h2 data-phrase className="phrase absolute top-[14vh] left-1/2 w-[90vw] -translate-x-1/2 text-center">
        {COPY.presence}
      </h2>
      <p data-meta className="meta pad absolute bottom-[10vh] left-0 md:left-[7vw]">
        Chapter III — Presence
      </p>
      <p data-hint className="note absolute bottom-[10vh] left-1/2 w-[80vw] -translate-x-1/2 text-center">
        {touch ? 'Touch. The dark moves with you.' : COPY.presenceHint}
      </p>
    </section>
  )
}

/* ----------------------------------------------------------- V · THE HOST -- */
function LegionLayer({ on }: { on: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useBeat(ref, on, {
    from: ['t4', 0.9],
    to: ['t5', 0.08],
    build: (tl, root) => {
      const num = root.querySelector<HTMLElement>('[data-count]')
      const o = { v: 0 }
      scramble(tl, root.querySelector('[data-meta]'), 0.1)
      if (num) {
        // the counter tries to keep up… then gives in to infinity
        tl.fromTo(
          o,
          { v: 0 },
          {
            v: 9_999_999,
            duration: 2.1,
            ease: 'power3.in',
            onUpdate: () => {
              num.textContent = Math.floor(o.v).toLocaleString('en-US')
            },
          },
          0.2,
        )
        tl.add(() => {
          num.textContent = tl.reversed() ? '9,999,999' : '∞'
        }, 2.35)
        tl.fromTo(num, { scale: 1.3, filter: 'blur(10px)' }, { scale: 1, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out', immediateRender: false }, 2.35)
      }
      revealChars(tl, root.querySelector('[data-line]'), 2.6, 0.018)
      revealFade(tl, root.querySelector('[data-note]'), 3.3)
    },
  })
  return (
    <section ref={ref} className="layer" aria-label="Chapter five: The Hollow Host">
      <div className="absolute bottom-[11vh] left-1/2 flex w-[92vw] -translate-x-1/2 flex-col items-center text-center">
        <p data-meta className="meta mb-3">
          Chapter V — {COPY.legionTitle}
        </p>
        <p className="face-block flex items-baseline gap-4 text-[clamp(96px,21vw,340px)] leading-[0.7]! text-bone" aria-label="Infinite units">
          <span data-count className="inline-block tabular-nums" aria-hidden="true">
            0
          </span>
          <span className="meta text-ember!" aria-hidden="true">
            Units
          </span>
        </p>
        <h2 data-line className="phrase mt-4">
          {COPY.legionLine}
        </h2>
        <p data-note className="note mt-3">
          {COPY.legionNote}
        </p>
      </div>
    </section>
  )
}

/** All chapter overlays: real DOM text over the canvas, driven by ScrollTrigger beats. */
export function Overlay({ on }: { on: boolean }) {
  return (
    <>
      <HeroLayer on={on} />
      <Word on={on} from={['t1', 0.32]} to={['t1', 0.8]} text={COPY.eclipse} className="items-end justify-items-center pb-[14vh]" />
      <MonolithLayer on={on} />
      <Word on={on} from={['t2', 0.13]} to={['t2', 0.4]} text={COPY.portal} className="items-end justify-items-center pb-[14vh]" />
      <PresenceLayer on={on} />
      <Word on={on} from={['t3', 0.4]} to={['t3', 0.86]} text={COPY.grasp} />
      <Word on={on} from={['t4', 0.3]} to={['t4', 0.8]} text={COPY.awaken} className="items-end justify-items-center pb-[14vh]" />
      <LegionLayer on={on} />
    </>
  )
}
