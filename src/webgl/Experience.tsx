import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { BUDGET } from '@/config'
import { useStore } from '@/store/useStore'
import { Director } from './Director'

/**
 * The one and only <Canvas>: fixed, full-screen, behind the DOM overlay.
 * DPR is clamped per quality tier and adapts through drei's PerformanceMonitor.
 */
export default function Experience() {
  const quality = useStore((s) => s.quality)
  const ready = useStore((s) => s.ready)
  const max = Math.min(window.devicePixelRatio || 1, BUDGET[quality].dpr)
  const [dpr, setDpr] = useState(max)

  return (
    <div className="gl" aria-hidden="true">
      <Canvas
        flat
        dpr={dpr}
        gl={{ antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0, 5], fov: 40 }}
        style={{ pointerEvents: 'none' }}
      >
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setDpr((d) => Math.max(0.7, +(d - 0.2).toFixed(2)))}
          onIncline={() => setDpr((d) => Math.min(max, +(d + 0.2).toFixed(2)))}
          onFallback={() => setDpr(0.7)}
        />
        {ready && <Director />}
      </Canvas>
    </div>
  )
}
