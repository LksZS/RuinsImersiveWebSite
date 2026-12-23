import * as THREE from 'three'
import { shaders } from '@/shaders'
import { LAYER, shaderMat } from '../utils'

/**
 * Material for the 2.5D cut-out layers (figure, sentinels, back figure).
 * cape.vert.glsl (wind) + displacement.frag.glsl (pseudo-depth parallax,
 * grading, fog, silhouette, seam light). All dials are uniforms.
 */
export function layerMaterial(map: THREE.Texture, depth: THREE.Texture): THREE.ShaderMaterial {
  return shaderMat({
    vertexShader: shaders.layerVert,
    fragmentShader: shaders.layerFrag,
    uniforms: {
      uMap: { value: map },
      uDepth: { value: depth },
      uParallax: { value: new THREE.Vector2() },
      uTint: { value: new THREE.Color(1, 1, 1) },
      uGain: { value: 1 },
      uRimColor: { value: new THREE.Color(1, 1, 1) },
      uRim: { value: 0 },
      uFogColor: { value: new THREE.Color(0, 0, 0) },
      uFog: { value: 0 },
      uSil: { value: 0 },
      uAlpha: { value: 1 },
      uGlow: { value: new THREE.Vector4(0.5, 0.5, 0.01, 0) },
      uGlowStretch: { value: 1 },
      uGlowColor: { value: new THREE.Color(1, 1, 1) },
      uFlip: { value: 0 },
      uTime: { value: 0 },
      uWind: { value: 0 },
      uWindShape: { value: new THREE.Vector3(0.5, 0.8, 0.7) },
      uScale: { value: 1 },
    },
    ...LAYER,
  })
}
