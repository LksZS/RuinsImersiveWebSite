// ---------------------------------------------------------------------------
// PRESENCE — "even shadow bends the knee".
// One screen-space shader over the ruin plate:
//   · gravitational lens: light is deflected around the pointer orb (1/r),
//     with an Einstein ring and chromatic splitting of the bent rays
//   · lantern reveal (T2): a light sweeps the mural, carvings ignite
//   · animated light shafts that curve around the orb and yield around him
//   · the seam of the mask flares as the orb approaches (uEye)
//   · T3: the camera is pulled into the palm (zoom + zoom-blur + darkness)
//   · poster mode for the final chapter
// ---------------------------------------------------------------------------
precision highp float;
#include "common"
#include "noise"

uniform sampler2D uPlate;
uniform sampler2D uDepth;
uniform float uPlateAspect;
uniform float uAspect;
uniform float uTime;
uniform vec2 uFocus;     // plate point kept in view (uv, y up)
uniform vec2 uFace;      // plate uv
uniform vec2 uHand;      // plate uv
uniform vec2 uFigure;    // plate uv
uniform vec2 uOrb;       // screen uv (y up)
uniform vec2 uParallax;
uniform float uReveal;   // lantern sweep 0..1
uniform float uGrasp;    // 0..1
uniform float uPoster;   // 0..1
uniform float uLens;     // lens strength
uniform float uEye;      // seam flare from pointer proximity
uniform float uCharge;   // hold-to-kneel charge
uniform float uGain;
uniform vec3 uViolet;
uniform vec3 uNeon;

varying vec2 vUv;

vec3 plateAt(vec2 p) { return texture2D(uPlate, p).rgb; }

void main() {
  // distances are measured in units of the shorter screen side (portrait-safe)
  vec2 asp = uAspect > 1.0 ? vec2(uAspect, 1.0) : vec2(1.0, 1.0 / uAspect);
  vec2 pasp = vec2(uPlateAspect, 1.0);
  vec2 uv = vUv;

  // --- T3: pulled into the palm -------------------------------------------
  float g = uGrasp;
  float zoom = 1.0 + g * g * 7.5 + uPoster * 0.06 * sin(uTime * 0.1);
  vec2 focus = mix(uFocus, uHand, smoothstep(0.0, 0.7, g));

  // --- gravitational lens around the orb ------------------------------------
  vec2 d = (uv - uOrb) * asp;
  float r = length(d);
  vec2 dn = d / max(r, 0.0001);
  float e2 = 0.0042 * uLens;                  // (Einstein radius)^2
  float defl = e2 / max(r, 0.03);
  vec2 uvL = uv - dn / asp * defl;

  // --- plate lookup: cover fit + pseudo-depth displacement ------------------
  vec2 puv = coverUv(uvL, uAspect, uPlateAspect, focus, zoom);
  float dep = texture2D(uDepth, puv).r;
  puv += uParallax * (dep - 0.5);
  vec2 ca = dn / asp * defl * 0.2;            // bent rays split chromatically
  vec3 col = vec3(plateAt(puv + ca).r, plateAt(puv).g, plateAt(puv - ca).b);

  if (g > 0.01) {                             // zoom blur towards the palm
    vec2 hv = puv - uHand;
    for (int i = 1; i < 6; i++) col += plateAt(puv - hv * float(i) * 0.035 * g);
    col /= 6.0;
  }
  col *= uGain;

  // --- carving detector: luminance edges of the plate -----------------------
  float e = 1.0 / 640.0;
  float lx = luma(plateAt(puv + vec2(e, 0.0))) - luma(plateAt(puv - vec2(e, 0.0)));
  float ly = luma(plateAt(puv + vec2(0.0, e))) - luma(plateAt(puv - vec2(0.0, e)));
  float rune = sat(length(vec2(lx, ly)) * 9.0);

  // --- lantern reveal ---------------------------------------------------------
  float s = uReveal;
  vec2 lp = vec2(mix(-0.3, 1.2, smoothstep(0.0, 0.78, s)), 0.5 + 0.2 * sin(s * 6.0 + 1.0));
  vec2 ld = (uv - lp) * asp;
  float lant = exp(-dot(ld, ld) * 5.0);
  float wake = smoothstep(lp.x + 0.02, lp.x - 0.55, uv.x) * 0.2;   // dim memory behind the light
  float all = smoothstep(0.6, 1.0, s);
  float light = mix(max(max(lant * 1.5, wake), all), 1.0, uPoster);

  vec3 lit = col * light;
  lit += uNeon * rune * lant * (1.0 - all) * 2.4;                    // carvings ignite as it passes
  lit += uViolet * rune * 0.3 * all * (0.6 + 0.4 * sin(uTime * 0.8 + puv.x * 24.0));

  // --- light shafts: live in lensed space → they curve around the orb -------
  vec2 fig = uncoverUv(uFigure, uAspect, uPlateAspect, focus, zoom);
  vec2 fd = (uvL - fig) * asp;
  float fr = length(fd);
  vec2 bu = uvL + fd / max(fr, 0.0001) / asp * 0.045 / (fr + 0.22);   // …and yield around him
  vec2 bv = (bu - vec2(0.0, 1.0)) * asp;
  vec2 dir = normalize(vec2(0.8, -0.6));
  float along = dot(bv, dir);
  float across = dot(bv, vec2(-dir.y, dir.x));
  float shaft = pow(sat(fbm3(vec2(across * 5.0 + 1.7, uTime * 0.04)) * 1.3), 4.0)
              + pow(vnoise(vec2(across * 15.0, uTime * 0.07)), 5.0) * 0.5;
  float fall = exp(-max(along, 0.0) * 0.95) * smoothstep(-0.15, 0.25, along);
  float umbra = smoothstep(0.06, 0.5, fr);
  lit += uNeon * shaft * fall * umbra * 0.5 * light;

  // --- the seam of the mask ---------------------------------------------------
  vec2 sd = (puv - uFace) * pasp;
  float seam = exp(-pow(sd.x / 0.0035, 2.0)) * exp(-pow(sd.y / 0.05, 2.0));
  float halo = exp(-dot(sd, sd) * 90.0);
  float flick = 0.85 + 0.15 * sin(uTime * 9.0) * sin(uTime * 2.3);
  float eye = (0.45 + 2.6 * uEye + 3.0 * uCharge) * flick;
  lit += (vec3(0.6) + uNeon) * seam * eye * 2.2 * max(light, 0.3);
  lit += uNeon * halo * eye * 0.5 * max(light, 0.15);

  // --- the hand gathers light -------------------------------------------------
  vec2 hd = (puv - uHand) * pasp;
  float hg = exp(-dot(hd, hd) * 55.0);
  lit += uViolet * hg * (0.3 + 0.6 * uEye + uCharge) * (0.8 + 0.2 * sin(uTime * 3.0)) * light;

  // --- the orb + Einstein ring -------------------------------------------------
  float core = exp(-r * r * 5200.0) * 4.0 + exp(-r * r * 520.0) * 0.5 + exp(-r * 14.0) * 0.12;
  float ring = exp(-pow((r - sqrt(max(e2, 0.000001))) / 0.006, 2.0)) * 0.8;
  lit += (uNeon * (core + ring) + vec3(core * 0.4)) * uLens * (1.0 - uPoster);

  // --- grasp darkness / poster grade -------------------------------------------
  lit *= 1.0 - smoothstep(0.15, 0.9, g) * 0.94;
  lit *= mix(1.0, 0.3 + 0.7 * smoothstep(-0.05, 0.55, vUv.y), uPoster);   // room for the lock-up
  lit *= mix(1.0, 0.55 + 0.45 * smoothstep(1.05, 0.7, vUv.y), uPoster);   // …and the top line

  gl_FragColor = vec4(lit, 1.0);
}
