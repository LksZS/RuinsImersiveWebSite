// ---------------------------------------------------------------------------
// LAYER — fragment stage: premultiplied cut-out with pseudo-depth displacement.
// The depth map (white = near) shifts the lookup with the pointer, so a flat
// plate gets a subtle 2.5D "turn". Also handles grading, atmospheric fade,
// silhouette mode and an HDR seam / slit light.
// ---------------------------------------------------------------------------
precision highp float;
#include "common"

uniform sampler2D uMap;     // premultiplied RGBA
uniform sampler2D uDepth;
uniform vec2 uParallax;     // pointer-driven uv shift
uniform vec3 uTint;
uniform float uGain;
uniform vec3 uRimColor;
uniform float uRim;         // boosts the highlights that are baked in the plate
uniform vec3 uFogColor;
uniform float uFog;         // 0..1 atmospheric fade
uniform float uSil;         // 0..1 pure silhouette
uniform float uAlpha;
uniform vec4 uGlow;         // xy = uv (y up), z = radius, w = intensity
uniform float uGlowStretch; // vertical stretch (seams are tall and thin)
uniform vec3 uGlowColor;
uniform float uFlip;        // 1 = mirror horizontally

varying vec2 vUv;
varying float vWave;

void main() {
  vec2 base = vec2(mix(vUv.x, 1.0 - vUv.x, uFlip), vUv.y);
  float d = texture2D(uDepth, base).r;
  vec2 uv = base + uParallax * (d - 0.5);
  vec4 t = texture2D(uMap, uv);

  vec3 c = t.rgb;
  float l = luma(c);
  c = c * uTint * uGain;
  c += uRimColor * pow(l, 1.6) * uRim;
  c *= 1.0 + vWave * 1.6;                  // folds catch light as the cloth moves
  c = mix(c, vec3(0.0), uSil);
  c = mix(c, uFogColor * t.a, uFog);

  // seam light: tight HDR core + wide soft halo (additive, may leave the matte)
  vec2 gd = (base - uGlow.xy) / vec2(uGlow.z, uGlow.z * uGlowStretch);
  float g2 = dot(gd, gd);
  vec3 e = uGlowColor * (exp(-g2) + exp(-g2 * 0.04) * 0.07) * uGlow.w;

  gl_FragColor = vec4(c + e, t.a) * uAlpha;
}
