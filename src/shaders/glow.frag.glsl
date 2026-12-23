// Radial HDR light card (additive, premultiplied): backlights, horizon glows.
precision highp float;

uniform vec3 uColorA;     // core
uniform vec3 uColorB;     // falloff
uniform float uIntensity;
uniform float uPower;
uniform vec2 uStretch;    // anisotropy of the falloff

varying vec2 vUv;

void main() {
  vec2 d = (vUv - 0.5) * 2.0 * uStretch;
  float r = length(d);
  float g = pow(clamp(1.0 - r, 0.0, 1.0), uPower);
  vec3 c = mix(uColorB, uColorA, g) * g * uIntensity;
  gl_FragColor = vec4(c, 0.0);
}
