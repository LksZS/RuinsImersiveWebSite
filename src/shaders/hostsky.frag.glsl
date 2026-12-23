// THE HOST backdrop (screen-space): black sky, an ember back-light on the
// horizon, drifting smoke and a polished ground whose streaks are mapped in
// perspective (x/g, 1/g) and scroll with the march.
precision highp float;
#include "common"
#include "noise"

uniform float uTime;
uniform float uAspect;
uniform float uAwaken;
uniform float uHorizon;   // horizon line in screen uv.y
uniform float uMarch;
uniform vec3 uEmber;
uniform vec3 uCore;
uniform vec3 uViolet;

varying vec2 vUv;

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);
  float h = vUv.y - uHorizon;
  float rise = smoothstep(0.38, 1.0, uAwaken);

  // sky
  float smoke = fbm(p * vec2(1.3, 2.6) + vec2(uTime * 0.012, 0.0) + fbm3(p * 2.0) * 0.5);
  float band = exp(-abs(h) * 8.0) + exp(-max(h, 0.0) * 2.4) * 0.45;
  float side = exp(-p.x * p.x * 0.9);
  vec3 sky = vec3(0.004, 0.003, 0.006);
  sky += mix(uEmber * 0.55, uCore, exp(-abs(h) * 34.0) * side) * band * (0.3 + smoke) * (0.35 + 0.65 * side) * 1.5;
  sky += uViolet * 0.03 * smoke * smoothstep(0.1, 0.6, h);

  // ground (below the horizon)
  float g = max(-h, 0.0005);
  vec2 gp = vec2(p.x / g * 0.12, 0.45 / g + uMarch * 0.35);
  float streak = fbm(gp * vec2(1.0, 0.35));
  vec3 ground = vec3(0.006, 0.004, 0.006);
  ground += mix(uEmber, uCore, 0.3) * exp(-g * 10.0) * side * (0.25 + streak * 0.9) * 0.9;
  ground += uEmber * 0.05 * streak * exp(-g * 3.0);

  vec3 c = mix(ground, sky, smoothstep(-0.003, 0.003, h)) * rise;
  gl_FragColor = vec4(c, 1.0);
}
