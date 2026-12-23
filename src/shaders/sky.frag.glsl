// ---------------------------------------------------------------------------
// HERO SKY (screen-space backdrop) — painted smoke plate, slowly churned by a
// flow field, with a procedural ECLIPSED SUN on top (HDR corona + limb).
// The corona is what the compositor's radial blur turns into god rays, and
// the dark moon disc is where the amethyst world breaks through in T1.
// ---------------------------------------------------------------------------
precision highp float;
#include "common"
#include "noise"

uniform sampler2D uPlate;
uniform float uPlateAspect;
uniform float uAspect;   // screen aspect
uniform vec2 uFocus;     // plate point kept in view
uniform float uZoom;
uniform vec2 uShift;     // pointer parallax (screen uv)
uniform float uTime;
uniform vec2 uSun;       // sun centre in screen uv (y up), before uShift
uniform float uSunR;     // moon radius, in screen-height units
uniform float uSunScale; // < 1 on portrait screens (shrinks the corona)
uniform float uIntro;    // 0..1 ignition of the sun
uniform float uDim;
uniform vec3 uEmber;
uniform vec3 uCore;
varying vec2 vUv;

void main() {
  vec2 suv = vUv + uShift;
  vec2 puv = coverUv(suv, uAspect, uPlateAspect, uFocus, uZoom);

  // --- churn the painted clouds (never the rubble horizon at the bottom) ---
  vec2 q = puv * vec2(uPlateAspect, 1.0) * 2.4;
  vec2 flow = vec2(
    fbm3(q + vec2(uTime * 0.021, 0.0)),
    fbm3(q + vec2(4.7, uTime * 0.017))
  ) - 0.5;
  float skyMask = smoothstep(0.2, 0.5, puv.y);
  vec3 plate = texture2D(uPlate, puv + flow * 0.014 * skyMask).rgb;

  // grade: crush the blacks, keep the oxblood mids
  plate = pow(plate, vec3(1.18)) * vec3(1.05, 0.9, 0.84);
  vec3 col = plate * (0.14 + 0.42 * uIntro);

  // --- eclipse ---------------------------------------------------------------
  vec2 d = (suv - uSun) * vec2(uAspect, 1.0);
  float r = length(d);
  vec2 dn = d / max(r, 0.0001);

  float o = max(r - uSunR, 0.0) / uSunScale;
  float corona = exp(-o * 17.0) * 3.4 + exp(-o * 4.5) * 0.5;
  // streamers: noise sampled on the unit circle (no seam), drifting outwards
  float streak = pow(fbm(dn * 2.6 + vec2(uTime * 0.05, r * 1.5 - uTime * 0.04)), 2.4) * exp(-r * 3.4 / uSunScale) * 2.2;
  float moon = 1.0 - smoothstep(uSunR - 0.004, uSunR + 0.002, r);
  float limb = exp(-abs(r - uSunR) * 85.0 / uSunScale) * 7.0 + exp(-abs(r - uSunR) * 16.0 / uSunScale) * 1.2;
  float bead = 0.75 + 0.25 * sin(uTime * 0.6 + atan(dn.y, dn.x) * 3.0);

  vec3 sun = mix(uEmber, uCore, sat(corona * 0.22 + 0.15)) * (corona + streak) * (1.0 - moon);
  sun += uCore * limb * bead;

  col = mix(col, vec3(0.004, 0.002, 0.002), moon * uIntro);
  col += sun * uIntro;

  gl_FragColor = vec4(col * uDim, 1.0);
}
