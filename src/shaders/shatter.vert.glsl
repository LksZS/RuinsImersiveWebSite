// ---------------------------------------------------------------------------
// TITLE SHARDS — vertex stage.
// The title plane is pre-fractured into jittered triangles (see
// webgl/geometry/shards.ts). Every triangle knows its centroid (aCenter) and
// a random vec4 (aRand). uShatter (0..1, scrubbed by scroll) drives a simple
// analytic rigid-body flight: the crack front spreads from uOrigin (the
// eclipse), each shard then spins around a random axis, flies outwards /
// towards the camera and falls under gravity.
// ---------------------------------------------------------------------------
attribute vec3 aCenter;
attribute vec4 aRand;

uniform float uShatter;
uniform vec2 uOrigin;    // eclipse centre in plane-local units
uniform float uMaxDist;  // farthest shard distance from uOrigin
uniform float uForce;

varying vec2 vUv;
varying float vT;        // per-shard flight progress
varying float vFacing;   // |n.z| after rotation (cheap lighting for tumbling shards)
varying float vRand;

vec3 rotAxis(vec3 v, vec3 axis, float a) {
  float s = sin(a);
  float c = cos(a);
  return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1.0 - c);
}

void main() {
  vUv = uv;
  vRand = aRand.x;

  float dist = length(aCenter.xy - uOrigin) / uMaxDist;
  float delay = dist * 0.5 + aRand.x * 0.1;               // crack front + jitter
  float t = clamp((uShatter - delay) / 0.4, 0.0, 1.0);    // this shard's own clock

  vec3 local = position - aCenter;
  vec3 axis = normalize(aRand.yzw - 0.5 + vec3(0.0001));
  float ang = t * (1.5 + aRand.y * 7.0) * uForce;
  local = rotAxis(local, axis, ang) * (1.0 - 0.25 * t);

  vec2 dir = normalize(aCenter.xy - uOrigin + vec2(0.0001));
  vec3 off = vec3(dir * (1.2 + aRand.z * 3.6) * t, (0.3 + aRand.w * 6.0) * t) * uForce;
  off.y -= 6.5 * t * t;                                    // gravity

  // hairline shift while the crack front arrives: the stone "lets go"
  float pre = smoothstep(delay - 0.12, delay, uShatter) * (1.0 - step(0.0001, t));
  off.xy += (aRand.zw - 0.5) * 0.04 * pre;

  vT = t;
  vFacing = abs(rotAxis(vec3(0.0, 0.0, 1.0), axis, ang).z);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(aCenter + local + off, 1.0);
}
