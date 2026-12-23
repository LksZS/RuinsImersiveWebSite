import { useEffect, useRef } from 'react'
import { CHAPTERS } from '@/config'
import { gsap } from '@/lib/gsap'
import { damp } from '@/lib/math'
import { runtime, useStore, type CursorMode } from '@/store/useStore'

const LABEL: Partial<Record<CursorMode, string>> = { drag: 'Scroll', hold: 'Hold' }

/** Base cursor state of each chapter (hover targets override it via data-cursor). */
function baseMode(chapter: number, progress: number): CursorMode {
  const id = CHAPTERS[chapter].id
  if (id === 'presence') return 'orb'
  if (id === 't2' && progress > 0.86) return 'orb'
  if (id === 't3' && progress < 0.25) return 'orb'
  if (id === 'arsenal') return 'drag'
  return 'default'
}

/**
 * Custom cursor (difference blend). States: default · link (magnetic) ·
 * drag · lens · hold · orb (in the presence chapter the ring follows the
 * light orb, which the hand attracts — not the raw pointer).
 */
export function Cursor() {
  const touch = useStore((s) => s.touch)
  const ref = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (touch) return
    const el = ref.current!
    document.documentElement.classList.add('has-cursor')
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    let hover: CursorMode | null = null
    let magnet: HTMLElement | null = null
    let mode: CursorMode = 'default'

    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.1)
      const menu = useStore.getState().menuOpen
      const next = hover ?? (menu ? 'default' : baseMode(runtime.chapter, runtime.progress[runtime.chapter]))
      if (next !== mode) {
        mode = next
        el.dataset.mode = mode
        if (labelRef.current) labelRef.current.textContent = LABEL[mode] ?? ''
        useStore.getState().set({ cursor: mode })
      }
      const m = runtime.mouse
      const orb = mode === 'orb'
      const tx = (orb ? runtime.orb.x : m.x) * window.innerWidth
      const ty = (orb ? runtime.orb.y : m.y) * window.innerHeight
      pos.x = damp(pos.x, tx, orb ? 40 : 22, dt)
      pos.y = damp(pos.y, ty, orb ? 40 : 22, dt)
      el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`
      el.classList.toggle('is-on', m.active)
    }

    const release = () => {
      if (magnet) gsap.to(magnet, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' })
      magnet = null
    }
    const onOver = (e: MouseEvent) => {
      const t = e.target as Element | null
      const c = t?.closest?.('[data-cursor]') as HTMLElement | null
      hover = (c?.dataset.cursor as CursorMode | undefined) ?? null
      const mg = t?.closest?.('[data-magnetic]') as HTMLElement | null
      if (mg !== magnet) release()
      magnet = mg
    }
    const onMove = (e: MouseEvent) => {
      if (!magnet) return
      const r = magnet.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      gsap.to(magnet, { x: dx * 0.32, y: dy * 0.32, duration: 0.5, ease: 'power3.out', overwrite: 'auto' })
    }
    const onLeave = () => {
      hover = null
      release()
    }

    document.addEventListener('mouseover', onOver)
    document.addEventListener('mousemove', onMove)
    document.documentElement.addEventListener('mouseleave', onLeave)
    gsap.ticker.add(tick)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mousemove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      gsap.ticker.remove(tick)
    }
  }, [touch])

  if (touch) return null
  return (
    <div ref={ref} className="cursor" data-mode="default" aria-hidden="true">
      <div className="cursor__ring" />
      <div className="cursor__dot" />
      <span ref={labelRef} className="cursor__label" />
    </div>
  )
}
