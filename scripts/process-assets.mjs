/**
 * ASSET PIPELINE  —  node scripts/process-assets.mjs
 * ---------------------------------------------------------------------------
 * Turns the raw source plates in /assets-src/raw into optimised WebP layers in
 * /src/assets/layers (imported by src/lib/assets.ts so the single-file build
 * can inline them).
 *
 *   mode "key"   : chroma-key a green-screen plate -> premultiplied RGBA WebP
 *                  + a pseudo depth map derived from the (blurred) matte.
 *   mode "plate" : resize/encode a full plate + pseudo depth from blurred luma.
 *
 * Swapping artwork: drop a new PNG with the same file name into
 * /assets-src/raw and re-run this script. If you have REAL depth maps
 * (Depth-Anything / MiDaS) just overwrite the generated *_depth.webp files —
 * the shaders only expect "white = near, black = far".
 */
import sharp from 'sharp'
import fs from 'node:fs/promises'
import path from 'node:path'

const RAW = 'assets-src/raw'
const OUT = 'src/assets/layers'

/** Edit this list when adding / replacing layers. */
const MANIFEST = [
  { src: 'hero-figure.png', out: 'hero-figure', mode: 'key', width: 1280, quality: 84 },
  { src: 'sentinel.png', out: 'sentinel', mode: 'key', width: 640, quality: 82 },
  { src: 'back-figure.png', out: 'back-figure', mode: 'key', width: 720, quality: 84 },
  { src: 'presence.png', out: 'presence', mode: 'plate', width: 1280, quality: 80, depth: true },
  { src: 'monolith-land.png', out: 'monolith-land', mode: 'plate', width: 1280, quality: 78, depth: true },
  { src: 'stone-glyphs.png', out: 'stone', mode: 'plate', width: 768, quality: 70, depth: false },
  { src: 'detail-mask.png', out: 'detail-mask', mode: 'plate', width: 900, quality: 78, depth: false },
  { src: 'detail-gauntlet.png', out: 'detail-gauntlet', mode: 'plate', width: 900, quality: 78, depth: false },
  { src: 'detail-halo.png', out: 'detail-halo', mode: 'plate', width: 760, quality: 76, depth: false },
  { src: 'hero-sky.png', out: 'hero-sky', mode: 'plate', width: 1400, quality: 76, depth: false },
]

const clamp = (v, a = 0, b = 255) => Math.min(b, Math.max(a, v))
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const exists = (p) => fs.access(p).then(() => true, () => false)
const kb = async (p) => `${((await fs.stat(p)).size / 1024).toFixed(0)}KB`

async function keyImage({ src, out, width, quality = 84 }) {
  const input = sharp(path.join(RAW, src)).removeAlpha()
  const meta = await input.metadata()
  const W = Math.min(width ?? meta.width, meta.width)
  const { data, info } = await input.resize({ width: W }).raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h, channels: ch } = info

  // Estimate the screen colour from the four corners.
  let bg = [0, 0, 0]
  let n = 0
  for (const [cx, cy] of [[0, 0], [w - 12, 0], [0, h - 12], [w - 12, h - 12]]) {
    for (let y = cy; y < cy + 12; y++) {
      for (let x = cx; x < cx + 12; x++) {
        const i = (y * w + x) * ch
        const k = data[i + 1] - Math.max(data[i], data[i + 2])
        if (k < 60) continue // corner is covered by the subject – skip
        bg[0] += data[i]; bg[1] += data[i + 1]; bg[2] += data[i + 2]; n++
      }
    }
  }
  bg = n ? bg.map((v) => v / n) : [20, 235, 20]

  const rgba = Buffer.alloc(w * h * 4)
  const matte = Buffer.alloc(w * h)
  let minX = w, minY = h, maxX = 0, maxY = 0

  for (let p = 0; p < w * h; p++) {
    const i = p * ch
    const r = data[i], g = data[i + 1], b = data[i + 2]
    // "greenness" – how much green dominates the other two channels
    const k = (g - Math.max(r, b)) / 255
    const a = 1 - smoothstep(0.1, 0.58, k)
    if (a < 0.004) continue
    // remove the screen contribution from semi-transparent edge pixels
    let fr = clamp((r - (1 - a) * bg[0]) / a)
    let fg = clamp((g - (1 - a) * bg[1]) / a)
    let fb = clamp((b - (1 - a) * bg[2]) / a)
    // despill: green may never exceed the stronger of red / blue
    fg = Math.min(fg, Math.max(fr, fb))
    // store PREMULTIPLIED colour so bilinear filtering never fringes
    const o = p * 4
    rgba[o] = fr * a; rgba[o + 1] = fg * a; rgba[o + 2] = fb * a; rgba[o + 3] = a * 255
    matte[p] = a * 255
    if (a > 0.5) {
      const x = p % w, y = (p / w) | 0
      if (x < minX) minX = x; if (x > maxX) maxX = x
      if (y < minY) minY = y; if (y > maxY) maxY = y
    }
  }

  const file = path.join(OUT, `${out}.webp`)
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality, alphaQuality: 92, effort: 6 })
    .toFile(file)

  // Pseudo depth: an "inflated" matte – thick in the middle, thin at the rim.
  const dfile = path.join(OUT, `${out}_depth.webp`)
  await sharp(matte, { raw: { width: w, height: h, channels: 1 } })
    .blur(Math.max(2, w * 0.03))
    .normalise()
    .resize({ width: 256 })
    .webp({ quality: 60 })
    .toFile(dfile)

  const bbox = [minX / w, minY / h, maxX / w, maxY / h].map((v) => +v.toFixed(3))
  console.log(`key   ${out.padEnd(16)} ${w}x${h}  ${await kb(file)} (+depth ${await kb(dfile)})  bbox[x0,y0,x1,y1]=${JSON.stringify(bbox)}`)
}

async function plateImage({ src, out, width, quality = 80, depth = true }) {
  const input = sharp(path.join(RAW, src)).removeAlpha()
  const meta = await input.metadata()
  const W = Math.min(width ?? meta.width, meta.width)
  const file = path.join(OUT, `${out}.webp`)
  const info = await input.clone().resize({ width: W }).webp({ quality, effort: 6 }).toFile(file)
  let extra = ''
  if (depth) {
    // Pseudo depth: heavily blurred luminance (bright = near). Replace with a
    // real depth estimate whenever you have one.
    const dfile = path.join(OUT, `${out}_depth.webp`)
    await input.clone().resize({ width: 320 }).greyscale().blur(9).normalise().webp({ quality: 60 }).toFile(dfile)
    extra = ` (+depth ${await kb(dfile)})`
  }
  console.log(`plate ${out.padEnd(16)} ${info.width}x${info.height}  ${await kb(file)}${extra}`)
}

await fs.mkdir(OUT, { recursive: true })
for (const item of MANIFEST) {
  if (!(await exists(path.join(RAW, item.src)))) {
    console.log(`skip  ${item.out} (no ${item.src})`)
    continue
  }
  if (item.mode === 'key') await keyImage(item)
  else await plateImage(item)
}

// Optional QA contact sheet (cut-outs over a loud background to spot fringes).
if (process.argv.includes('--sheet')) {
  const cut = MANIFEST.filter((m) => m.mode === 'key')
  const tiles = []
  let x = 0
  for (const c of cut) {
    const f = path.join(OUT, `${c.out}.webp`)
    if (!(await exists(f))) continue
    const buf = await sharp(f).resize({ height: 560 }).png().toBuffer()
    const m = await sharp(buf).metadata()
    tiles.push({ input: buf, left: x, top: 20, premultiplied: true })
    x += m.width + 10
  }
  await sharp({ create: { width: Math.max(x, 10), height: 600, channels: 3, background: { r: 150, g: 60, b: 140 } } })
    .composite(tiles)
    .jpeg({ quality: 80 })
    .toFile('assets-src/contact-sheet.jpg')
  console.log('sheet -> assets-src/contact-sheet.jpg')
}
