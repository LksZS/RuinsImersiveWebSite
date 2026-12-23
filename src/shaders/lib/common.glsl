// ---------------------------------------------------------------------------
// common.glsl — tiny helpers shared by every material.
// ---------------------------------------------------------------------------
#ifndef PI
#define PI 3.141592653589793
#endif
#define TAU 6.283185307179586

float sat(float x) { return clamp(x, 0.0, 1.0); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float remap01(float x, float a, float b) { return clamp((x - a) / (b - a), 0.0, 1.0); }
mat2 rot2(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

// "object-fit: cover" for a texture of aspect `ta` on a surface of aspect `sa`.
// `focus` is the texture point kept in view, `zoom` (>= 1) magnifies around it.
vec2 coverUv(vec2 uv, float sa, float ta, vec2 focus, float zoom) {
  vec2 s = sa > ta ? vec2(1.0, ta / sa) : vec2(sa / ta, 1.0);
  s /= zoom;
  vec2 c = clamp(focus, s * 0.5, 1.0 - s * 0.5);
  return (uv - 0.5) * s + c;
}

// Inverse of coverUv: texture point -> surface uv.
vec2 uncoverUv(vec2 p, float sa, float ta, vec2 focus, float zoom) {
  vec2 s = sa > ta ? vec2(1.0, ta / sa) : vec2(sa / ta, 1.0);
  s /= zoom;
  vec2 c = clamp(focus, s * 0.5, 1.0 - s * 0.5);
  return (p - c) / s + 0.5;
}

// Interleaved gradient noise (Jimenez) – per-pixel dither for ray marches.
float ign(vec2 px) {
  return fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715))));
}
