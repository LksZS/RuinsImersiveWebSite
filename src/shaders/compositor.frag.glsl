// ---------------------------------------------------------------------------
// COMPOSITOR — every world is rendered to its own FBO; this pass decides how
// two of them meet. One branch per transition, none of them a plain fade:
//
//   1 ECLIPSE : the eclipsed sun opens into a hole (fbm-distorted rim, HDR
//               energy ring); the ember world is pulled into the rim and
//               drained to amethyst; the next world is seen through a lens.
//   2 PORTAL  : zoom blur + radial speed streaks + white-out while the
//               camera flies through the "O".
//   3 GRASP   : five hooked talons close over the lens (lobed iris).
//   5 SEAL    : hard circular stamp whose radius is shared with the SVG seal.
//   9 FADE    : accessible fallback (prefers-reduced-motion).
//
// Also: screen-space GOD RAYS (radial light scattering from uSun) and the
// procedural "void" backdrop used behind the Regalia chapter.
// ---------------------------------------------------------------------------
precision highp float;
#include "common"
#include "noise"

#ifndef TAPS
#define TAPS 20
#endif

uniform sampler2D tA;
uniform sampler2D tB;
uniform int uMode;
uniform float uT;
uniform float uTime;
uniform float uAspect;
uniform float uHasA;
uniform float uVoid;
uniform vec2 uCenter;     // transition centre (uv)
uniform vec2 uSun;        // god-ray light (uv)
uniform float uGodRays;
uniform float uDrain;
uniform float uWarp;
uniform float uWhite;
uniform float uSealR;     // in viewport heights
uniform float uMaxR;
uniform vec2 uMouse;      // uv
uniform vec3 uEmber;
uniform vec3 uCore;
uniform vec3 uViolet;
uniform vec3 uNeon;
uniform vec3 uRim;

varying vec2 vUv;

// Radial light scattering (after GPU Gems 3, ch. 13): march towards the light
// and accumulate only the HDR core of the sun, so letters and figures carve
// real shafts out of it instead of the whole frame hazing over.
vec3 godRays(vec2 uv) {
  if (uGodRays < 0.001) return vec3(0.0);
  vec2 toSun = uSun - uv;
  float dist = length(toSun * vec2(uAspect, 1.0));
  vec2 stepv = toSun / float(TAPS) * 0.94;
  vec2 p = uv + stepv * ign(gl_FragCoord.xy);
  float decay = 1.0;
  float k = pow(0.12, 1.0 / float(TAPS));
  vec3 acc = vec3(0.0);
  for (int i = 0; i < TAPS; i++) {
    vec3 s = texture2D(tA, p).rgb;
    acc += s * smoothstep(1.6, 4.5, luma(s)) * decay;
    decay *= k;
    p += stepv;
  }
  return acc / float(TAPS) * 0.6 * exp(-dist * 0.9) * uGodRays;
}

// Zoom blur towards c.
vec3 warpA(vec2 uv, vec2 c, float k) {
  if (k < 0.002) return texture2D(tA, uv).rgb;
  vec2 dir = uv - c;
  float j = ign(gl_FragCoord.xy);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 10; i++) {
    float s = (float(i) + j) / 10.0;
    acc += texture2D(tA, uv - dir * s * k * 0.4).rgb;
  }
  return acc / 10.0;
}

// Slow violet smoke with a breath of ember, lit faintly by the pointer.
vec3 voidColor(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
  float n = fbm(p * 1.6 + vec2(uTime * 0.02, -uTime * 0.015) + fbm3(p * 2.2 + uTime * 0.03) * 0.7);
  float n2 = fbm3(p * 3.5 - uTime * 0.02);
  vec3 c = vec3(0.003, 0.002, 0.005);
  c += uViolet * 0.075 * smoothstep(0.38, 0.9, n);
  c += uEmber * 0.022 * smoothstep(0.55, 0.95, n2);
  vec2 md = (uv - uMouse) * vec2(uAspect, 1.0);
  c += uNeon * 0.045 * exp(-dot(md, md) * 5.0) * n;
  return c;
}

void main() {
  vec2 uv = vUv;
  vec2 asp = vec2(uAspect, 1.0);
  vec3 col;

  if (uMode == 1) {
    // ------------------------------------------------------------ ECLIPSE --
    vec2 d = (uv - uCenter) * asp;
    float r = length(d);
    vec2 dn = d / max(r, 0.0001);
    float t = uT;
    float R = uMaxR * pow(t, 1.7);
    float wob = (fbm(dn * 2.4 + vec2(r * 3.0, -uTime * 0.25)) - 0.5) * 0.24 * smoothstep(0.0, 0.25, t) * (0.25 + R);
    float edge = r - R - wob;                                  // < 0 inside the hole
    float inside = 1.0 - smoothstep(-0.004, 0.004, edge);

    // A: pulled into the rim, drained of its fire
    float pull = exp(-max(edge, 0.0) * 6.0) * 0.05 * smoothstep(0.0, 0.1, t);
    vec2 uvA = uv - dn / asp * pull;
    vec3 a = texture2D(tA, uvA).rgb + godRays(uvA);
    float la = luma(a);
    float drain = uDrain * (0.35 + 0.65 * exp(-max(edge, 0.0) * 2.5));
    a = mix(a, la * mix(uViolet, uNeon, sat(la)) * 1.5, drain);

    // B: seen through the hole, magnified near the rim
    float lensB = exp(-abs(edge) * 9.0) * 0.045 * (1.0 - t);
    vec3 b = texture2D(tB, uv - dn / asp * lensB).rgb;

    col = mix(a, b, inside);

    float ring = exp(-abs(edge) * 90.0) * 1.9 + exp(-abs(edge) * 18.0) * 0.22;
    float flick = 0.75 + 0.5 * fbm(dn * 6.0 + uTime * 1.3);
    vec3 ringCol = mix(uRim, uNeon, smoothstep(-0.02, 0.03, edge));
    col += ringCol * ring * flick * smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.9, 1.0, t));
  } else if (uMode == 2) {
    // ------------------------------------------------------------- PORTAL --
    col = warpA(uv, uCenter, uWarp);
    vec2 d = (uv - uCenter) * asp;
    float r = length(d);
    vec2 dn = d / max(r, 0.0001);
    float streak = pow(vnoise(dn * 30.0 + 3.0), 6.0) * smoothstep(0.08, 0.9, r) * uWarp;
    col += mix(uNeon, uRim, 0.4) * streak * 1.6;
    col = mix(col, vec3(4.2, 3.7, 3.9), uWhite * uWhite);
  } else if (uMode == 3) {
    // -------------------------------------------------------------- GRASP --
    vec3 a = texture2D(tA, uv).rgb;
    vec2 d = (uv - uCenter) * asp;
    float r = length(d);
    vec2 dn = d / max(r, 0.0001);
    float ang = atan(d.y, d.x);
    float t = uT;
    // five tapered, hooked talons stab in from the rim and fatten until they
    // meet: four fingers fan from the upper right, the thumb from the lower left
    float tip = mix(1.3, -0.3, smoothstep(0.0, 0.85, t));
    float slope = mix(0.16, 1.7, t * t * t);
    float edge = 10.0;
    for (int i = 0; i < 5; i++) {
      float base = i == 4 ? -2.5 : 0.25 + float(i) * 0.62;
      float a = ang - base - (r - 0.3) * 0.4;                                // hooked
      a = abs(mod(a + PI, TAU) - PI);
      edge = min(edge, a * r - max(r - tip, 0.0) * slope);                   // < 0 inside a talon
    }
    float started = smoothstep(0.0, 0.12, t);
    edge += (fbm(dn * 3.0 + r * 4.0) - 0.5) * 0.05 * started + 0.04 * (1.0 - started);
    float open = smoothstep(0.0, 0.03, edge);
    col = mix(voidColor(uv) * uVoid, a, open);
    col += uNeon * exp(-abs(edge) * 30.0) * 0.4 * smoothstep(0.02, 0.2, t) * (1.0 - smoothstep(0.8, 1.0, t));
  } else if (uMode == 5) {
    // --------------------------------------------------------------- SEAL --
    vec2 d = (uv - 0.5) * asp;
    float edge = length(d) - uSealR;
    float inside = 1.0 - smoothstep(-0.002, 0.002, edge);
    vec3 a = texture2D(tA, uv).rgb * (1.0 - 0.65 * smoothstep(0.0, 0.5, uT));
    vec3 b = texture2D(tB, uv).rgb;
    col = mix(a, b, inside);
    float rim = exp(-abs(edge) * 130.0) * 2.0 + exp(-abs(edge) * 22.0) * 0.12;
    col += uRim * rim * step(0.0005, uSealR) * (1.0 - smoothstep(0.9, 1.0, uT));
  } else if (uMode == 9) {
    // --------------------------------------------------------------- FADE --
    vec3 a = mix(voidColor(uv), texture2D(tA, uv).rgb, uHasA);
    vec3 b = texture2D(tB, uv).rgb;
    col = mix(a, b, uT);
  } else {
    // --------------------------------------------------------------- NONE --
    col = warpA(uv, uCenter, uWarp) + godRays(uv);
    col = mix(col, voidColor(uv), max(uVoid, 1.0 - uHasA));
    col = mix(col, vec3(4.2, 3.7, 3.9), uWhite * uWhite);
  }

  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}
