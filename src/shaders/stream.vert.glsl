// ---------------------------------------------------------------------------
// MAGIC STREAM (presence) — screen-space particles that leak from the hand.
// Half of them drip like liquid light, half are pulled to the pointer orb.
// Mid-flight they are stirred by curl noise (divergence-free → smoke-like).
// ---------------------------------------------------------------------------
#include "common"
#include "noise"

attribute vec4 aSeed;

uniform float uTime;
uniform vec2 uHandS;    // hand in screen uv (y up)
uniform vec2 uOrbS;     // orb in screen uv
uniform float uAspect;
uniform float uSize;    // px
uniform float uAmount;
uniform float uPull;    // 0..1 how many are drawn to the orb

varying float vAlpha;
varying float vHeat;

void main() {
  float sp = 0.1 + aSeed.x * 0.17;
  float t = fract(uTime * sp + aSeed.y);

  vec2 a = uHandS + (aSeed.zw - 0.5) * vec2(0.07 / uAspect, 0.08);
  vec2 drip = a + vec2((aSeed.z - 0.5) * 0.1, -0.3 - aSeed.x * 0.3);
  float toOrb = step(0.45, aSeed.w) * uPull;
  vec2 b = mix(drip, uOrbS, toOrb);

  float k = t * t * (3.0 - 2.0 * t);
  vec2 p = mix(a, b, k);
  vec2 cn = curl2(p * vec2(uAspect, 1.0) * 3.0 + aSeed.xy * 10.0 + uTime * 0.1);
  p += cn * vec2(1.0 / uAspect, 1.0) * 0.03 * sin(t * PI);

  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  vAlpha = sin(t * PI) * uAmount * (0.35 + aSeed.x * 0.65);
  vHeat = aSeed.y;
  gl_PointSize = uSize * (0.5 + aSeed.z * 1.6) * (1.0 - t * 0.5);
}
