// Foreground rubble: a procedural skyline of broken blocks with a hot rim.
precision highp float;
#include "common"
#include "noise"

uniform float uSeed;
uniform float uFreq;
uniform float uHeight;   // 0..1 of the card
uniform vec3 uBase;
uniform vec3 uRim;
uniform float uRimAmt;
uniform float uDim;

varying vec2 vUv;

void main() {
  float x = vUv.x * uFreq + uSeed;
  float ridge = vnoise(vec2(x, 0.0)) * 0.55
              + vnoise(vec2(x * 3.1, 3.0)) * 0.28
              + floor(vnoise(vec2(x * 7.0, 9.0)) * 4.0) / 4.0 * 0.17;   // hard block steps
  // lower in the centre so the figure stays clear
  float valley = mix(0.45, 1.0, smoothstep(0.0, 0.42, abs(vUv.x - 0.5)));
  float h = uHeight * (0.3 + ridge * 0.7) * valley;
  float edge = h - vUv.y;
  float a = smoothstep(0.0, 0.01, edge);
  float rim = exp(-max(edge, 0.0) * 60.0) * uRimAmt * (0.4 + vnoise(vec2(x * 9.0, 2.0)));
  vec3 c = (uBase + uRim * rim) * uDim;
  gl_FragColor = vec4(c * a, a);
}
