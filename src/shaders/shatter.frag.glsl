// ---------------------------------------------------------------------------
// TITLE SHARDS — fragment stage: eroded stone lettering.
//   uMask.r = crisp glyphs, uMask.g = blurred glyphs (pseudo distance field)
// Stone albedo + bevel light from the field gradient + voronoi cracks that
// spread from the eclipse at load (uCrack) + ember light leaking through.
// ---------------------------------------------------------------------------
precision highp float;
#include "common"
#include "noise"

uniform sampler2D uMask;
uniform sampler2D uStone;
uniform float uTime;
uniform float uAspect;   // title plane aspect
uniform float uIntro;    // line 1 forged in
uniform float uCrack;    // cracks spreading
uniform float uSub;      // line 2 mask reveal
uniform float uSplit;    // uv.y between line 1 / line 2
uniform vec2 uSunUv;     // eclipse in title uv
uniform float uDim;
uniform vec3 uEmber;
uniform vec3 uCore;
uniform float uShatter;

varying vec2 vUv;
varying float vT;
varying float vFacing;
varying float vRand;

void main() {
  vec4 m = texture2D(uMask, vUv);
  float sharp = m.r;
  float soft = m.g;
  vec2 p = vUv * vec2(uAspect, 1.0);

  // --- eroded silhouette ---------------------------------------------------
  float grit = fbm(p * 30.0);
  float er = (grit - 0.5) * 0.3 + (vnoise(p * 110.0) - 0.5) * 0.1;
  float chip = smoothstep(0.56, 0.64, soft + er);
  float shape = sharp * mix(1.0, chip, 0.85);

  // --- cracks: two voronoi scales, revealed radially from the eclipse ------
  vec2 toSun = (uSunUv - vUv) * vec2(uAspect, 1.0);
  float sd = length(toSun);
  vec3 v1 = voronoi(p * 4.2 + fbm3(p * 3.0) * 0.7);
  vec3 v2 = voronoi(p * 13.0 + 7.0);
  float reveal = smoothstep(sd * 0.9, sd * 0.9 + 0.3, uCrack * 1.7);
  float crackBig = (1.0 - smoothstep(0.0, 0.03, v1.y)) * reveal;
  float crackFine = (1.0 - smoothstep(0.0, 0.05, v2.y)) * reveal * 0.5;
  float gap = (1.0 - smoothstep(0.004, 0.012, v1.y)) * reveal;   // real openings
  shape *= 1.0 - gap * 0.9;

  // --- line 2: burnt in from left to right ---------------------------------
  float isSub = step(vUv.y, uSplit);
  float wipeX = vUv.x + (fbm(p * 9.0) - 0.5) * 0.09;
  float front = uSub * 1.2 - 0.1 - wipeX;
  float subMask = smoothstep(0.0, 0.03, front);
  float burn = exp(-abs(front) * 28.0) * isSub * step(0.001, uSub) * (1.0 - step(0.999, uSub));
  float fade = mix(smoothstep(0.0, 0.6, uIntro), subMask, isSub);

  if (shape < 0.5) {
    // outside the glyph: a soft contact shadow separates the stone from the sky
    float sh = smoothstep(0.06, 0.5, soft) * 0.6 * fade * (1.0 - smoothstep(0.0, 0.06, uShatter));
    if (sh < 0.01) discard;
    gl_FragColor = vec4(vec3(0.0), sh);
    return;
  }

  // --- stone ---------------------------------------------------------------
  vec3 stone = texture2D(uStone, p * 0.85).rgb;
  float detail = sat(luma(stone) * 7.0);
  vec3 albedo = mix(vec3(0.17, 0.14, 0.115), vec3(0.72, 0.62, 0.51), detail * 0.75 + grit * 0.25);
  albedo *= 1.0 - crackBig * 0.85 - crackFine * 0.5;
  albedo *= 0.75 + v1.z * 0.4;                               // every broken block has its own tone

  // bevel light from the gradient of the soft mask (points into the glyph)
  float e = 1.5 / 2048.0;
  vec2 grad = vec2(
    texture2D(uMask, vUv + vec2(e, 0.0)).g - texture2D(uMask, vUv - vec2(e, 0.0)).g,
    texture2D(uMask, vUv + vec2(0.0, e)).g - texture2D(uMask, vUv - vec2(0.0, e)).g
  );
  vec3 n = normalize(vec3(-grad * 14.0, 1.0));
  vec3 l = normalize(vec3(toSun * 1.4 + vec2(0.0, 0.25), 0.6));
  float diff = sat(dot(n, l));
  float sunFall = exp(-sd * 1.6);

  vec3 col = albedo * (0.2 + 0.85 * diff * (0.45 + sunFall)) * vec3(1.0, 0.86, 0.72);

  // rim: edges that face the eclipse catch white-hot light
  float edge = 1.0 - smoothstep(0.5, 0.92, soft);
  float facing = sat(dot(-normalize(grad + vec2(0.00001)), normalize(toSun + vec2(0.00001))));
  col += uCore * edge * facing * sunFall * 1.6;

  // ember light leaking through the cracks close to the sun
  col += uEmber * (crackBig * 1.6 + crackFine) * exp(-sd * 3.2) * 1.4 * (0.75 + 0.25 * sin(uTime * 2.0 + v1.z * 20.0));
  // burning front of the second line
  col += mix(uEmber, uCore, 0.5) * burn * 3.0;
  // the moment of forging: line 1 flashes hot, then cools
  col += uEmber * (1.0 - smoothstep(0.3, 1.0, uIntro)) * 0.9;

  // --- shards in flight ------------------------------------------------------
  col *= mix(1.0, 0.3 + 0.7 * vFacing, step(0.0001, vT));
  col += uEmber * edge * (1.0 - smoothstep(0.0, 0.35, vT)) * step(0.0001, vT) * 1.5;   // fresh fracture glows
  fade *= 1.0 - smoothstep(0.72, 1.0, vT);

  gl_FragColor = vec4(col * uDim, fade);
}
