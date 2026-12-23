// ---------------------------------------------------------------------------
// LAYER / CAPE — vertex stage for the 2.5D cut-out layers.
// With uWind = 0 the plane is rigid. With uWind > 0 the vertices are pushed
// by two octaves of travelling noise, weighted so the hem and the trailing
// side of the mantle move the most while the head / crown stay still.
// ---------------------------------------------------------------------------
#include "noise"

uniform float uTime;
uniform float uWind;      // 0 = rigid, 1 = full flutter
uniform vec3 uWindShape;  // x = spine (uv.x), y = uv.y where the cloth starts, z = trailing-side bias
uniform float uScale;     // plane height in world units (keeps the motion proportional)

varying vec2 vUv;
varying float vWave;

void main() {
  vUv = uv;
  vWave = 0.0;
  vec3 p = position;

  if (uWind > 0.0) {
    float down = smoothstep(uWindShape.y, 0.03, uv.y);
    float side = mix(1.0, smoothstep(uWindShape.x + 0.08, 0.02, uv.x), uWindShape.z);
    float w = down * (0.22 + 0.78 * side);
    float n1 = vnoise(vec2(uv.x * 3.0 + uTime * 0.55, uv.y * 2.2 - uTime * 0.22)) - 0.5;
    float n2 = vnoise(vec2(uv.x * 8.5 + uTime * 1.25, uv.y * 6.0 - uTime * 0.5)) - 0.5;
    float wave = (n1 + n2 * 0.35) * w * uWind;
    p.x += wave * 0.085 * uScale;
    p.y += n2 * 0.014 * w * uWind * uScale;
    p.z += wave * 0.12 * uScale;
    vWave = wave;
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
