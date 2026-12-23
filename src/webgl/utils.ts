import * as THREE from 'three'
import { PALETTE } from '@/config'

/** Palette as linear THREE.Colors (shared by every material's uniforms). */
export const C = {
  ink: new THREE.Color(PALETTE.ink),
  bone: new THREE.Color(PALETTE.bone),
  emberDeep: new THREE.Color(PALETTE.emberDeep),
  copper: new THREE.Color(PALETTE.emberCopper),
  ember: new THREE.Color(PALETTE.ember),
  emberCore: new THREE.Color(PALETTE.emberCore),
  violetDeep: new THREE.Color(PALETTE.violetDeep),
  violet: new THREE.Color(PALETTE.violet),
  neon: new THREE.Color(PALETTE.violetNeon),
  rim: new THREE.Color(PALETTE.rim),
  white: new THREE.Color(1, 1, 1),
  black: new THREE.Color(0, 0, 0),
}

/** One oversized triangle that covers the screen (cheaper than a quad). */
export const screenTriangle = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2))
  return g
})()

type ShaderOpts = THREE.ShaderMaterialParameters & { vertexShader: string; fragmentShader: string }

/** ShaderMaterial with the project defaults (never tone mapped: the film pass does it). */
export function shaderMat(opts: ShaderOpts): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ toneMapped: false, ...opts })
}

/** Premultiplied alpha layer (cut-outs, fog cards). */
export const LAYER: THREE.ShaderMaterialParameters = {
  transparent: true,
  premultipliedAlpha: true,
  depthWrite: false,
}

/** Premultiplied additive (glows, particles). */
export const ADD: THREE.ShaderMaterialParameters = {
  transparent: true,
  premultipliedAlpha: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  depthTest: false,
}

/** Visible width / height of a perspective frustum at a distance. */
export function viewSize(fovDeg: number, aspect: number, dist: number) {
  const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2)
  return { w: h * aspect, h }
}

/** World size → gl_PointSize factor (divide by view depth in the shader). */
export function pointScale(fovDeg: number, bufferHeightPx: number) {
  return (bufferHeightPx * 0.5) / Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2)
}

/** Anchor measured top-left on an image → uv (y up). */
export const anchorUv = (p: readonly [number, number]) => new THREE.Vector2(p[0], 1 - p[1])

/**
 * JS twin of coverUv / uncoverUv (shaders/lib/common.glsl).
 * `toSurface` maps a texture point to the surface uv, `toTexture` the inverse.
 */
export function cover(sa: number, ta: number, focus: THREE.Vector2, zoom = 1) {
  const sx = (sa > ta ? 1 : sa / ta) / zoom
  const sy = (sa > ta ? ta / sa : 1) / zoom
  const cx = THREE.MathUtils.clamp(focus.x, sx * 0.5, 1 - sx * 0.5)
  const cy = THREE.MathUtils.clamp(focus.y, sy * 0.5, 1 - sy * 0.5)
  return {
    sx,
    sy,
    cx,
    cy,
    toSurface: (p: THREE.Vector2, out = new THREE.Vector2()) => out.set((p.x - cx) / sx + 0.5, (p.y - cy) / sy + 0.5),
    toTexture: (uv: THREE.Vector2, out = new THREE.Vector2()) => out.set((uv.x - 0.5) * sx + cx, (uv.y - 0.5) * sy + cy),
  }
}

/** Random per-particle seeds + positions inside a box. */
export function particleGeometry(count: number, box: [number, number, number], rnd: () => number) {
  const position = new Float32Array(count * 3)
  const seed = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    position[i * 3] = (rnd() - 0.5) * box[0]
    position[i * 3 + 1] = (rnd() - 0.5) * box[1]
    position[i * 3 + 2] = (rnd() - 0.5) * box[2]
    seed[i * 4] = rnd()
    seed[i * 4 + 1] = rnd()
    seed[i * 4 + 2] = rnd()
    seed[i * 4 + 3] = rnd()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(position, 3))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
  return g
}
