// ---------------------------------------------------------------------------
// EMBERS / DUST — GPU particles (THREE.Points).
// Everything is analytic: particles rise and wrap inside a box, swirl on
// sine orbits, twinkle, and are pushed away from the pointer in screen space.
// ---------------------------------------------------------------------------
#include "common"

attribute vec4 aSeed;

uniform float uTime;
uniform vec3 uBox;      // spawn volume
uniform float uRise;    // upward speed (negative = falling ash)
uniform float uSwirl;
uniform float uSize;    // world size → px factor (set from JS)
uniform vec2 uMouse;    // pointer, NDC
uniform float uAspect;
uniform float uRepel;   // pointer force
uniform float uDrift;   // extra vertical push from scroll velocity

varying float vAlpha;
varying float vHeat;

void main() {
  float sp = 0.35 + aSeed.x * 0.9;
  float t = uTime * sp;
  vec3 p = position;

  p.y = mod(p.y + uBox.y * 0.5 + t * uRise + uDrift * (0.4 + aSeed.z), uBox.y) - uBox.y * 0.5;
  float ph = aSeed.y * TAU;
  p.x += sin(t * 0.9 + ph) * uSwirl * (0.4 + aSeed.z) + sin(t * 2.3 + ph * 1.7) * uSwirl * 0.2;
  p.z += cos(t * 0.7 + ph) * uSwirl * 0.6;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;

  // repulsion field around the pointer, applied in NDC
  vec2 ndc = clip.xy / max(clip.w, 0.0001);
  vec2 dd = (ndc - uMouse) * vec2(uAspect, 1.0);
  float f = exp(-dot(dd, dd) * 7.0) * uRepel;
  ndc += normalize(dd + vec2(0.00001)) / vec2(uAspect, 1.0) * f * 0.22;
  clip.xy = ndc * clip.w;
  gl_Position = clip;

  float life = (p.y + uBox.y * 0.5) / uBox.y;
  float tw = 0.55 + 0.45 * sin(uTime * (1.5 + aSeed.w * 6.0) + aSeed.x * 50.0);
  vAlpha = tw * smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.78, 1.0, life));
  vHeat = aSeed.w;
  gl_PointSize = uSize * (0.35 + aSeed.w * aSeed.w * 1.6) / max(-mv.z, 0.1);
}
