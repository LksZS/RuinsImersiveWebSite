import { useEffect, useRef } from 'react'
import { COPY } from '@/config'
import { audio } from '@/lib/audio'
import { gsap } from '@/lib/gsap'
import { runtime, useStore } from '@/store/useStore'

const R = 46
const LEN = 2 * Math.PI * R

/**
 * HOLD TO KNEEL — press and hold for 2 s (pointer, touch, Space or Enter).
 * The ring fills, the camera shakes harder and harder (runtime.shake), the
 * seam of the mask flares (runtime.hold → presence shader). On completion:
 * flash, haptic pulse, and the oath form is revealed.
 */
export function HoldButton({ onDone }: { onDone: () => void }) {
  const ring = useRef<SVGCircleElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const tween = useRef<gsap.core.Tween | null>(null)
  const done = useRef(false)

  const paint = () => {
    if (ring.current) ring.current.style.strokeDashoffset = String(LEN * (1 - runtime.hold))
    if (label.current) label.current.textContent = runtime.hold > 0.02 ? `${Math.round(runtime.hold * 100)}%` : COPY.hold
    if (!useStore.getState().reducedMotion) runtime.shake = Math.max(runtime.shake, runtime.hold * 0.7)
  }

  const start = () => {
    if (done.current) return
    audio.play('riser', 0.8)
    tween.current?.kill()
    tween.current = gsap.to(runtime, {
      hold: 1,
      duration: 2 * (1 - runtime.hold),
      ease: 'power1.in',
      onUpdate: paint,
      onComplete: () => {
        done.current = true
        runtime.flash = 1
        runtime.shake = 1
        navigator.vibrate?.([40, 50, 160])
        audio.play('stamp')
        gsap.to(runtime, { hold: 0, duration: 1.6, delay: 0.3, ease: 'power2.out' })
        onDone()
      },
    })
  }

  const cancel = () => {
    if (done.current) return
    tween.current?.kill()
    tween.current = gsap.to(runtime, { hold: 0, duration: 0.5, ease: 'power2.out', onUpdate: paint })
  }

  useEffect(
    () => () => {
      tween.current?.kill()
      runtime.hold = 0
    },
    [],
  )

  return (
    <button
      type="button"
      className="hold"
      aria-label={`${COPY.hold} — press and hold for two seconds`}
      data-cursor="hold"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        start()
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault()
          start()
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') cancel()
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <linearGradient id="hold-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#b89bff" />
            <stop offset="1" stopColor="#ffd2b0" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(233,226,214,0.22)" strokeWidth="0.6" />
        <circle
          ref={ring}
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke="url(#hold-grad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={LEN}
          strokeDashoffset={LEN}
        />
      </svg>
      <span className="hold__core" aria-hidden="true" />
      <span ref={label} className="meta relative max-w-[8ch] text-center text-bone!">
        {COPY.hold}
      </span>
    </button>
  )
}
