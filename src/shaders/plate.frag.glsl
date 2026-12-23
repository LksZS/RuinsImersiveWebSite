// ---------------------------------------------------------------------------
// MONOLITH BACKDROP (screen-space) — matte painting with pseudo-depth
// displacement (pointer parallax), drifting mist and an extra HDR glow on the
// horizon, right behind the stone letters.
// ---------------------------------------------------------------------------
precision highp float;
#include "common"
#include "noise"

uniform sampler2D uPlate;
uniform sampler2D uDepth;
uniform float uPlateAspect;
uniform float uAspect;
uniform vec2 uFocus;
uniform float uZoom;
uniform vec2 uParallax;
uniform float uTime;
uniform vec3 uTint;
uniform float uGain;
uniform vec4 uGlow;        // xy = plate uv (y up), z = radius, w = intensity
uniform vec3 uGlowColor;
varying vec2 vUv;

void main() {
  vec2 uv = coverUv(vUv, uAspect, uPlateAspect, uFocus, uZoom);
  float d = texture2D(uDepth, uv).r;
  uv += uParallax * (d - 0.5);

  vec2 q = uv * vec2(uPlateAspect, 1.0) * 3.0;
  vec2 flow = vec2(
    fbm3(q + vec2(uTime * 0.03, 0.0)),
    fbm3(q + vec2(5.2, -uTime * 0.025))
  ) - 0.5;
  vec3 c = texture2D(uPlate, uv + flow * 0.006).rgb;
  c = pow(c, vec3(1.08)) * uTint * uGain;

  vec2 gd = (uv - uGlow.xy) * vec2(uPlateAspect, 1.0);
  float g = exp(-dot(gd, gd) / (uGlow.z * uGlow.z));
  c += uGlowColor * g * uGlow.w;

  gl_FragColor = vec4(c, 1.0);
}
