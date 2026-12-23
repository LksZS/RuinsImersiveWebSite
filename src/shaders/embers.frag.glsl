// Soft additive sprite with a hot core (shared by embers, dust, bursts, stream).
precision highp float;

uniform vec3 uColor;
uniform vec3 uCoreColor;
uniform float uIntensity;

varying float vAlpha;
varying float vHeat;

void main() {
  vec2 q = gl_PointCoord - 0.5;
  float r = length(q) * 2.0;
  float core = exp(-r * r * 9.0);
  float halo = exp(-r * r * 2.4) * 0.35;
  float a = (core + halo) * vAlpha;
  if (a < 0.004) discard;
  vec3 col = mix(uColor, uCoreColor, core * vHeat) * uIntensity;
  gl_FragColor = vec4(col * a, a);
}
