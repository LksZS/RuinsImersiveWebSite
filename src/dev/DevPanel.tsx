/**
 * DEV ONLY — Leva panel bound to config.TUNE.
 * main.tsx imports this file behind `import.meta.env.DEV`, so neither this
 * module nor Leva end up in the production bundle.
 */
import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Leva, useControls } from 'leva'
import { TUNE } from '@/config'

const dial = (value: number, max: number) => ({ value, min: 0, max, step: 0.01 })

function Panel() {
  const values = useControls('Shader / fx dials', {
    bloom: dial(TUNE.bloom, 3),
    grain: dial(TUNE.grain, 3),
    chroma: dial(TUNE.chroma, 4),
    vignette: dial(TUNE.vignette, 1.2),
    godRays: dial(TUNE.godRays, 3),
    parallax: dial(TUNE.parallax, 3),
    lens: dial(TUNE.lens, 3),
    shatterForce: dial(TUNE.shatterForce, 3),
    windForce: dial(TUNE.windForce, 3),
    exposure: dial(TUNE.exposure, 2),
  })

  useEffect(() => {
    Object.assign(TUNE, values)
  }, [values])

  return <Leva collapsed titleBar={{ title: 'SOVRAN · dev' }} />
}

export function mountDevPanel() {
  const style = document.createElement('style')
  // the site hides the native cursor; give it back inside the panel
  style.textContent = 'html.has-cursor [class*="leva-"], html.has-cursor [class*="leva-"] * { cursor: auto !important; }'
  document.head.appendChild(style)
  const el = document.createElement('div')
  document.body.appendChild(el)
  createRoot(el).render(<Panel />)
}
