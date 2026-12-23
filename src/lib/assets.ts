/**
 * Asset loader.
 * ---------------------------------------------------------------------------
 * All layers are imported through the module graph (not /public) because the
 * project's build is single-file: Vite inlines them into index.html. With a
 * regular multi-file build these imports become hashed, cacheable URLs.
 *
 * To swap artwork: replace the files in /assets-src/raw and run
 * `node scripts/process-assets.mjs` (see README).
 */
import * as THREE from 'three'
import { COPY } from '@/config'

import heroFigureUrl from '@/assets/layers/hero-figure.webp'
import heroFigureDepthUrl from '@/assets/layers/hero-figure_depth.webp'
import heroSkyUrl from '@/assets/layers/hero-sky.webp'
import sentinelUrl from '@/assets/layers/sentinel.webp'
import sentinelDepthUrl from '@/assets/layers/sentinel_depth.webp'
import backFigureUrl from '@/assets/layers/back-figure.webp'
import backFigureDepthUrl from '@/assets/layers/back-figure_depth.webp'
import presenceUrl from '@/assets/layers/presence.webp'
import presenceDepthUrl from '@/assets/layers/presence_depth.webp'
import monolithLandUrl from '@/assets/layers/monolith-land.webp'
import monolithLandDepthUrl from '@/assets/layers/monolith-land_depth.webp'
import stoneUrl from '@/assets/layers/stone.webp'
import detailMaskUrl from '@/assets/layers/detail-mask.webp'
import detailGauntletUrl from '@/assets/layers/detail-gauntlet.webp'
import detailHaloUrl from '@/assets/layers/detail-halo.webp'

/** URLs for DOM usage (cards, fallback, poster). */
export const IMG = {
  presence: presenceUrl,
  stone: stoneUrl,
  heroSky: heroSkyUrl,
  monolithLand: monolithLandUrl,
  heroFigureRaw: heroFigureUrl,
  backFigureRaw: backFigureUrl,
  sentinel: sentinelUrl,
  detailMask: detailMaskUrl,
  detailGauntlet: detailGauntletUrl,
  detailHalo: detailHaloUrl,
}

interface TexDef {
  url: string
  srgb?: boolean
  repeat?: boolean
}

const TEX_DEFS = {
  heroFigure: { url: heroFigureUrl, srgb: true },
  heroFigureDepth: { url: heroFigureDepthUrl },
  heroSky: { url: heroSkyUrl, srgb: true },
  sentinel: { url: sentinelUrl, srgb: true },
  sentinelDepth: { url: sentinelDepthUrl },
  backFigure: { url: backFigureUrl, srgb: true },
  backFigureDepth: { url: backFigureDepthUrl },
  presence: { url: presenceUrl, srgb: true },
  presenceDepth: { url: presenceDepthUrl },
  monolithLand: { url: monolithLandUrl, srgb: true },
  monolithLandDepth: { url: monolithLandDepthUrl },
  stone: { url: stoneUrl, srgb: true, repeat: true },
} satisfies Record<string, TexDef>

export type TexKey = keyof typeof TEX_DEFS

/** Loaded textures (filled by loadAssets). */
export const tex = {} as Record<TexKey | 'title', THREE.Texture>
/** width / height of every texture. */
export const texAspect = {} as Record<TexKey | 'title', number>

/** Layout of the generated title mask, in uv space (y up). */
export const titleLayout = {
  /** uv.y separating line 1 (above) from line 2 (below) */
  split: 0.3,
  /** vertical centre of line 1 */
  line1Y: 0.62,
  /** lowest / highest uv.y that contains ink */
  bottom: 0.1,
  top: 0.92,
}

function fallbackTexture(): THREE.Texture {
  const t = new THREE.DataTexture(new Uint8Array([8, 6, 10, 255]), 1, 1)
  t.needsUpdate = true
  return t
}

async function fontsReady(): Promise<void> {
  if (!('fonts' in document)) return
  const wanted = [
    '400 64px "Metal Mania"',
    '600 32px "Cinzel"',
    '400 32px "Anton"',
    '400 16px "JetBrains Mono"',
    '500 24px "Cormorant SC"',
  ]
  await Promise.race([
    Promise.all(wanted.map((f) => document.fonts.load(f).catch(() => []))),
    new Promise((r) => setTimeout(r, 3500)),
  ])
}

/**
 * Title mask, drawn at runtime so the copy stays editable (config.COPY):
 *   R = crisp glyphs · G = blurred glyphs (a cheap distance field used for the
 *   eroded edge, the bevel light and the rim).
 */
function buildTitleTexture(lowRes: boolean): THREE.CanvasTexture {
  const W = lowRes ? 1024 : 2048
  const H = W / 2
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, W, H)
  ctx.textBaseline = 'alphabetic'
  const family = '"Metal Mania", "Cinzel", Georgia, serif'

  interface Line {
    chars: string[]
    widths: number[]
    size: number
    gap: number
    total: number
    ascent: number
  }

  const measure = (text: string, targetW: number, maxSize: number, tracking: number): Line => {
    const chars = [...text]
    let size = maxSize
    let widths: number[] = []
    let total = 0
    for (let pass = 0; pass < 3; pass++) {
      ctx.font = `400 ${size}px ${family}`
      widths = chars.map((c) => ctx.measureText(c).width)
      total = widths.reduce((s, w) => s + w, 0) + tracking * size * (chars.length - 1)
      const next = Math.min(maxSize, (size * targetW) / total)
      if (Math.abs(next - size) < 0.5) break
      size = next
    }
    ctx.font = `400 ${size}px ${family}`
    widths = chars.map((c) => ctx.measureText(c).width)
    total = widths.reduce((s, w) => s + w, 0) + tracking * size * (chars.length - 1)
    const m = ctx.measureText(text.replace(/\s/g, '') || 'H')
    const ascent = m.actualBoundingBoxAscent || size * 0.72
    return { chars, widths, size, gap: tracking * size, total, ascent }
  }

  const draw = (line: Line, baseline: number, dx: number) => {
    ctx.font = `400 ${line.size}px ${family}`
    let x = (W - line.total) / 2 + dx
    line.chars.forEach((c, i) => {
      ctx.fillText(c, x, baseline)
      x += line.widths[i] + line.gap
    })
  }

  const l1 = measure(COPY.heroTitle, W * 0.84, H * 0.66, 0.035)
  const l2 = measure(COPY.heroSub, W * 0.7, H * 0.17, 0.12)
  const top1 = H * 0.07
  const base1 = top1 + l1.ascent
  const top2 = base1 + H * 0.075
  const base2 = top2 + l2.ascent

  ctx.globalCompositeOperation = 'lighter'
  // soft pass (green): draw the glyphs far off-canvas and keep only their blurred shadow
  ctx.save()
  const far = W * 2
  ctx.shadowColor = '#00ff00'
  ctx.shadowBlur = W * 0.011
  ctx.shadowOffsetX = far
  ctx.fillStyle = '#000'
  draw(l1, base1, -far)
  ctx.shadowBlur = W * 0.006
  draw(l2, base2, -far)
  ctx.restore()
  // crisp pass (red)
  ctx.fillStyle = '#ff0000'
  draw(l1, base1, 0)
  draw(l2, base2, 0)

  titleLayout.split = 1 - (base1 + top2) / 2 / H
  titleLayout.line1Y = 1 - (top1 + base1) / 2 / H
  titleLayout.top = 1 - top1 / H
  titleLayout.bottom = 1 - (base2 + l2.size * 0.08) / H

  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.NoColorSpace
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

let loading: Promise<void> | null = null

/** Loads every texture + fonts, reporting 0..1 progress. Safe to call twice. */
export function loadAssets(onProgress: (p: number) => void, lowRes = false): Promise<void> {
  if (loading) return loading
  const keys = Object.keys(TEX_DEFS) as TexKey[]
  const total = keys.length + 2
  let done = 0
  const bump = () => onProgress(Math.min(1, ++done / total))
  const loader = new THREE.TextureLoader()

  loading = (async () => {
    await Promise.all([
      ...keys.map(async (key) => {
        const def: TexDef = TEX_DEFS[key]
        try {
          const t = await loader.loadAsync(def.url)
          t.colorSpace = def.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
          t.wrapS = t.wrapT = def.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
          t.minFilter = THREE.LinearMipmapLinearFilter
          t.magFilter = THREE.LinearFilter
          t.anisotropy = 4
          tex[key] = t
          const img = t.image as { width: number; height: number }
          texAspect[key] = img.width / img.height
        } catch {
          tex[key] = fallbackTexture()
          texAspect[key] = 1
        }
        bump()
      }),
      fontsReady().then(bump),
    ])
    tex.title = buildTitleTexture(lowRes)
    texAspect.title = 2
    bump()
  })()
  return loading
}
