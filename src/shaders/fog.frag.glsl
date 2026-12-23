// Fake volumetrics: a card of domain-warped fbm, soft on every edge (premultiplied).
precision highp float;
#include "common"
#include "noise"

uniform float uTime;
uniform vec3 uColor;
uniform float uAlpha;
uniform vec2 uScale;
uniform vec2 uSpeed;
uniform float uSeed;

varying vec2 vUv;

void main() {
  vec2 p = vUv * uScale + uSeed;
  float warp = fbm3(p * 0.6 - uSpeed * uTime * 0.6);
  float n = fbm(p + uSpeed * uTime + warp * 0.8);
  float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x)
             * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
  // density must stay in 0..1: the targets are float buffers, nothing clamps it for us
  float a = clamp(smoothstep(0.3, 0.85, n) * edge * uAlpha, 0.0, 1.0);
  gl_FragColor = vec4(uColor * a, a);
}
