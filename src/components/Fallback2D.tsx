import { useEffect, useRef } from 'react'
import { IMG } from '@/lib/assets'
import { gsap } from '@/lib/gsap'
import { runtime, useStore } from '@/store/useStore'

const url = (u: string) => `url(${u})`

/**
 * No-WebGL fallback: the same layers as CSS backgrounds, cross-faded per
 * section, with a light pointer parallax. All DOM copy / interactions keep
 * working on top of it.
 */
export function Fallback2D() {
  const section = useStore((s) => s.section)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const layers = Array.from(el.querySelectorAll<HTMLElement>('[data-depth]'))
    const tick = () => {
      const m = runtime.mouse
      for (const l of layers) {
        const d = Number(l.dataset.depth)
        l.style.transform = `translate3d(${(-m.sx * d * 22).toFixed(1)}px, ${(m.sy * d * 12).toFixed(1)}px, 0)`
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  const on = (i: number) => `flat__scene ${section === i ? 'is-on' : ''}`

  return (
    <div ref={ref} className="flat" aria-hidden="true">
      <div className={on(0)}>
        <div data-depth="0.3" style={{ backgroundImage: url(IMG.heroSky), backgroundSize: 'cover', backgroundPosition: '50% 30%' }} />
        <div data-depth="1" style={{ backgroundImage: url(IMG.heroFigureRaw), backgroundSize: 'auto 74%', backgroundPosition: '50% 100%' }} />
      </div>
      <div className={on(1)}>
        <div data-depth="0.3" style={{ backgroundImage: url(IMG.monolithLand), backgroundSize: 'cover', backgroundPosition: '50% 50%' }} />
        <div data-depth="1" style={{ backgroundImage: url(IMG.backFigureRaw), backgroundSize: 'auto 70%', backgroundPosition: '50% 100%' }} />
      </div>
      <div className={on(2)}>
        <div data-depth="0.5" style={{ backgroundImage: url(IMG.presence), backgroundSize: 'cover', backgroundPosition: '50% 40%' }} />
      </div>
      <div className={on(3)}>
        <div style={{ backgroundImage: url(IMG.stone), backgroundSize: '520px', backgroundRepeat: 'repeat', opacity: 0.12 }} />
      </div>
      <div className={on(4)}>
        <div data-depth="0.3" style={{ backgroundImage: url(IMG.heroSky), backgroundSize: 'cover', backgroundPosition: '50% 60%', filter: 'brightness(0.6)' }} />
        <div data-depth="1" style={{ backgroundImage: url(IMG.sentinel), backgroundSize: 'auto 78%', backgroundRepeat: 'repeat-x', backgroundPosition: '50% 100%' }} />
      </div>
      <div className={on(5)}>
        <div data-depth="0.5" style={{ backgroundImage: url(IMG.presence), backgroundSize: 'cover', backgroundPosition: '50% 40%', filter: 'brightness(0.7)' }} />
      </div>
    </div>
  )
}
