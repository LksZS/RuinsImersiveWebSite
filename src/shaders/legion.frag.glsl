// ---------------------------------------------------------------------------
// THE HOST — fragment stage.
// T4 "awakening" (uAwaken 0..1): first only the seams ignite, unit by unit,
// each with a strike flicker; then the ember back-light rises and the
// silhouettes emerge from the black.
// ---------------------------------------------------------------------------
precision highp float;
#include "common"

uniform sampler2D uMap;     // premultiplied RGBA sprite
uniform float uAwaken;
uniform float uTime;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uRimColor;
uniform vec3 uSeamColor;
uniform vec2 uSlit;         // slit centre in sprite uv (y up)

varying vec2 vUv;
varying float vDepth;
varying float vRnd;

void main() {
  vec4 t = texture2D(uMap, vUv);
  float l = luma(t.rgb);

  // body: near-black iron, the rim that is baked in the plate goes HDR
  vec3 body = t.rgb * vec3(0.5, 0.46, 0.56) * 0.8 + uRimColor * pow(l, 1.5) * 2.4;
  float vis = smoothstep(0.42, 1.0, uAwaken);
  float fog = smoothstep(uFogNear, uFogFar, vDepth);
  vec3 c = mix(body, uFogColor * t.a, fog) * vis;

  // seam ignition
  float th = vRnd * 0.55 + smoothstep(10.0, 70.0, vDepth) * 0.12 + (1.0 - smoothstep(6.0, 16.0, vDepth)) * 0.25;
  float lit = smoothstep(th, th + 0.03, uAwaken);
  float strike = 1.0 + 2.5 * exp(-max(uAwaken - th, 0.0) * 28.0);
  float flick = 0.85 + 0.15 * sin(uTime * (6.0 + vRnd * 9.0) + vRnd * 40.0);
  vec2 sd = (vUv - uSlit) / vec2(0.013, 0.045);
  float s2 = dot(sd, sd);
  float seam = exp(-s2) * 3.6 + exp(-s2 * 0.05) * 0.09;
  vec3 e = uSeamColor * seam * lit * strike * flick * (1.0 - fog * 0.5);

  // units that pass right by the lens dissolve instead of smearing across it
  float near = smoothstep(1.6, 6.0, vDepth);
  gl_FragColor = vec4(c + e, t.a) * near;
}
