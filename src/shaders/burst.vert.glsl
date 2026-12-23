// Particle bursts (crystals hover): 8 pooled emitters, each with its own
// origin + start time. Flight is ballistic and fully analytic.
attribute vec3 aDir;
attribute float aSlot;
attribute float aSeedB;

uniform vec3 uOrigins[8];
uniform float uTimes[8];
uniform float uTime;
uniform float uSize;

varying float vAlpha;
varying float vHeat;

void main() {
  int s = int(aSlot + 0.5);
  float age = uTime - uTimes[s];
  float life = 1.0 + aSeedB * 0.9;
  float k = age / life;
  vec3 p = uOrigins[s] + aDir * age * (1.0 - 0.35 * clamp(k, 0.0, 1.0)) + vec3(0.0, -1.5, 0.0) * age * age;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float alive = step(0.0, age) * step(k, 1.0);
  vAlpha = alive * (1.0 - k) * (1.0 - k);
  vHeat = aSeedB;
  gl_PointSize = alive * uSize * (0.4 + aSeedB) / max(-mv.z, 0.1);
}
