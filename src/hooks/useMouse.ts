import { useEffect } from 'react'
import { gsap } from '@/lib/gsap'
import { damp } from '@/lib/math'
import { runtime } from '@/store/useStore'

/**
 * Pointer tracking → runtime.mouse (non reactive).
 *   x / y   : 0..1, origin top-left (DOM space)
 *   nx / ny : -1..1, y up (GL space)
 *   sx / sy : smoothed nx / ny (camera parallax)
 *   speed   : smoothed pointer speed (drives particle repulsion)
 */
export function useMouse() {
  useEffect(() => {
    const m = runtime.mouse
    const onMove = (e: PointerEvent) => {
      m.x = e.clientX / window.innerWidth
      m.y = e.clientY / window.innerHeight
      m.nx = m.x * 2 - 1
      m.ny = -(m.y * 2 - 1)
      m.active = true
      m.lastMove = performance.now()
    }
    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.1)
      const px = m.sx
      const py = m.sy
      m.sx = damp(m.sx, m.nx, 4.5, dt)
      m.sy = damp(m.sy, m.ny, 4.5, dt)
      const v = Math.hypot(m.sx - px, m.sy - py) / Math.max(dt, 1e-3)
      m.speed = damp(m.speed, v, 6, dt)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      gsap.ticker.remove(tick)
    }
  }, [])
}
