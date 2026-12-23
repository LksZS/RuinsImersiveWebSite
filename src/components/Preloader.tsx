import { useEffect, useRef, useState } from 'react'
import { BRAND, QA } from '@/config'
import { lockScroll } from '@/hooks/useLenis'
import { loadAssets } from '@/lib/assets'
import { gsap } from '@/lib/gsap'
import { damp, pad, seeded } from '@/lib/math'
import { runtime, useStore } from '@/store/useStore'

/** Sample points on the sigil (drawn off-screen) – targets for the embers. */
function sigilPoints(count: number): [number, number][] {
  const S = 360
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')
  if (!ctx) return []
  ctx.strokeStyle = '#fff'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.translate(S / 2, S / 2)
  // broken halo
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 0, 128, Math.PI * 0.3, Math.PI * 2.12)
  ctx.stroke()
  // thorns
  ctx.lineWidth = 4
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 0.42 + (i / 12) * Math.PI * 1.7
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * 128, Math.sin(a) * 128)
    ctx.lineTo(Math.cos(a + 0.05) * 150, Math.sin(a + 0.05) * 150)
    ctx.stroke()
  }
  // the seam
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(0, -170)
  ctx.lineTo(0, 170)
  ctx.stroke()
  // spires
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-58, 6)
  ctx.lineTo(-40, -92)
  ctx.lineTo(-18, -6)
  ctx.moveTo(58, 6)
  ctx.lineTo(40, -92)
  ctx.lineTo(18, -6)
  ctx.moveTo(-84, 30)
  ctx.lineTo(-74, -42)
  ctx.moveTo(84, 30)
  ctx.lineTo(74, -42)
  ctx.stroke()

  const data = ctx.getImageData(0, 0, S, S).data
  const pts: [number, number][] = []
  for (let y = 0; y < S; y += 3) {
    for (let x = 0; x < S; x += 3) {
      if (data[(y * S + x) * 4 + 3] > 120) pts.push([x / S - 0.5, y / S - 0.5])
    }
  }
  const r = seeded(5)
  const out: [number, number][] = []
  for (let i = 0; i < count; i++) out.push(pts[Math.floor(r() * pts.length)] ?? [0, 0])
  return out
}

/** Hand-off to the hero: the eclipse ignites, the title cracks, the UI arrives. */
function startIntro(instant: boolean) {
  const intro = runtime.intro
  if (instant) {
    intro.sun = intro.figure = intro.crack = intro.sub = 1
    return
  }
  gsap.to(intro, { sun: 1, duration: 2.4, ease: 'power2.out' })
  gsap.to(intro, { figure: 1, duration: 2.8, delay: 0.6, ease: 'power2.inOut' })
  gsap.to(intro, { crack: 1, duration: 3, delay: 0.7, ease: 'power1.out' })
  gsap.to(intro, { sub: 1, duration: 2, delay: 1.5, ease: 'power2.inOut' })
}

/**
 * 6.0 — THE SUMMONING
 * 0–100 counter over rising embers; at 100 the embers gather into the sigil,
 * which breaks in a flash and reveals the hero.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const uiRef = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const { quality, reducedMotion, webgl, set } = useStore.getState()
    const instant = QA.skip || reducedMotion
    history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    lockScroll(true)

    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let W = 0
    let H = 0
    const resize = () => {
      W = window.innerWidth
      H = window.innerHeight
      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const N = quality === 'high' ? 1100 : 520
    const rnd = seeded(17)
    const targets = sigilPoints(N)
    const parts = Array.from({ length: N }, (_, i) => ({
      x: rnd() * W,
      y: rnd() * H,
      vx: 0,
      vy: 0,
      s: 0.9 + rnd() * 2.3,
      ph: rnd() * 6.28,
      sp: 0.25 + rnd() * 0.9,
      tx: targets[i][0],
      ty: targets[i][1],
      d: rnd(),
    }))

    const st = { target: 0, shown: 0, form: 0, burst: 0, phase: 'load' as 'load' | 'form' | 'burst' | 'done' }
    let loaded = false

    const finish = () => {
      st.phase = 'done'
      setGone(true)
    }

    const enter = () => {
      set({ entered: true })
      lockScroll(false)
      startIntro(instant)
      runtime.flash = instant ? 0 : 1
    }

    const summon = () => {
      if (instant) {
        enter()
        gsap.to(root.current, { autoAlpha: 0, duration: 0.3, onComplete: finish })
        return
      }
      st.phase = 'form'
      const tl = gsap.timeline()
      tl.to(uiRef.current, { autoAlpha: 0, y: -12, duration: 0.6, ease: 'power2.in' }, 0)
      tl.to(st, { form: 1, duration: 1.5, ease: 'power3.inOut' }, 0.1)
      tl.add(() => {
        st.phase = 'burst'
        enter()
      }, 1.95)
      tl.fromTo(
        flashRef.current,
        { opacity: 0, scale: 0.08 },
        { opacity: 1, scale: 1.4, duration: 0.35, ease: 'power2.out' },
        1.9,
      )
      tl.to(flashRef.current, { opacity: 0, scale: 5, duration: 1.3, ease: 'power2.out' }, 2.25)
      tl.to(st, { burst: 1, duration: 1.5, ease: 'power2.out' }, 1.95)
      tl.to(root.current, { backgroundColor: 'rgba(5,3,4,0)', duration: 1.1, ease: 'power2.out' }, 2.0)
      tl.to(canvas, { opacity: 0, duration: 1.0 }, 2.5)
      tl.add(finish, 3.6)
    }

    const assets = webgl ? loadAssets((p) => (st.target = p), quality === 'low') : document.fonts.ready.then(() => undefined)
    assets.then(() => {
      st.target = 1
      loaded = true
      set({ ready: true })
    })

    const tick = (_t: number, deltaMs: number) => {
      if (st.phase === 'done') return
      const dt = Math.min(deltaMs / 1000, 0.05)
      const time = performance.now() / 1000

      if (st.phase === 'load') {
        // never faster than ~1.6 s, always eased
        const speed = instant ? 10 : 0.62
        st.shown = Math.min(st.target, st.shown + dt * speed)
        st.shown = damp(st.shown, Math.max(st.shown, st.target * 0.999), 2, dt)
        if (countRef.current) countRef.current.textContent = pad(st.shown * 100, 3)
        if (loaded && st.shown >= 0.995) {
          if (countRef.current) countRef.current.textContent = '100'
          summon()
        }
      }

      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'
      const scale = Math.min(W, H) * 0.56
      const cx = W / 2
      const cy = H / 2
      for (const p of parts) {
        // free flight: embers rise and sway
        p.y -= p.sp * 46 * dt * (1 + st.shown)
        p.x += Math.sin(time * 0.9 + p.ph) * 14 * dt
        if (p.y < -10) {
          p.y = H + 10
          p.x = Math.random() * W
        }
        let x = p.x
        let y = p.y
        if (st.form > 0) {
          const k = Math.min(1, Math.max(0, (st.form - p.d * 0.35) / 0.65))
          const e = k * k * (3 - 2 * k)
          const jitter = (1 - st.burst) * Math.sin(time * 6 + p.ph) * 1.2
          x = p.x + (cx + p.tx * scale + jitter - p.x) * e
          y = p.y + (cy + p.ty * scale + jitter - p.y) * e
        }
        if (st.burst > 0) {
          const ang = Math.atan2(y - cy, x - cx) + (p.d - 0.5) * 0.8
          const dist = st.burst * (240 + p.d * 900)
          x += Math.cos(ang) * dist
          y += Math.sin(ang) * dist
        }
        const tw = 0.55 + 0.45 * Math.sin(time * (2 + p.sp * 4) + p.ph)
        const a = tw * (0.55 + 0.45 * st.form) * (1 - st.burst)
        const r = p.s * (1 + st.form * 0.5)
        ctx.fillStyle = `rgba(255,${120 + Math.floor(p.d * 100)},${40 + Math.floor(p.d * 60)},${a.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(x, y, r, 0, 6.283)
        ctx.fill()
        ctx.fillStyle = `rgba(255,150,70,${(a * 0.2).toFixed(3)})`
        ctx.beginPath()
        ctx.arc(x, y, r * 3.6, 0, 6.283)
        ctx.fill()
      }
    }
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', resize)
    }
  }, [])

  if (gone) return null

  return (
    <div ref={root} className="preloader" role="status" aria-live="polite" aria-label="Loading the experience">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <div ref={flashRef} className="preloader__flash" />
      <div ref={uiRef} className="relative flex flex-col items-center gap-5 text-center">
        <span className="meta">The Summoning</span>
        <span ref={countRef} className="preloader__count">
          000
        </span>
        <span className="meta">Gathering embers</span>
      </div>
      <span className="meta pad absolute bottom-0 left-0">
        <b>{BRAND.name}</b> — {BRAND.subtitle}
      </span>
      <span className="meta pad absolute right-0 bottom-0">{BRAND.releaseLabel}</span>
    </div>
  )
}
