// Obsidian spires: faceted (derivative normals), near-black body, violet
// fresnel, a hard rose-gold glint from the backlight and a hover pulse (uHit).
precision highp float;
#include "common"
#include "noise"

uniform vec3 uNeon;
uniform vec3 uRim;
uniform vec3 uLightDir;
uniform float uHit;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uReveal;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec3 vObjPos;

void main() {
  vec3 N = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
  vec3 V = normalize(cameraPosition - vWorldPos);
  if (dot(N, V) < 0.0) N = -N;

  float fr = pow(1.0 - sat(dot(N, V)), 2.5);
  vec3 L = normalize(uLightDir);
  vec3 H = normalize(L + V);
  float spec = pow(sat(dot(N, H)), 48.0);
  float facet = hash21(floor(N.xy * 7.0 + N.z * 3.0));

  vec3 col = vec3(0.012, 0.008, 0.022) * (0.5 + facet);
  col += uNeon * fr * 0.3;
  col += uRim * spec * 1.6;
  col += uRim * sat(dot(N, L)) * 0.1;
  col += uNeon * uHit * (fr * 2.2 + 0.18);

  float fog = smoothstep(uFogNear, uFogFar, length(cameraPosition - vWorldPos));
  col = mix(col, uFogColor, fog * 0.85);
  gl_FragColor = vec4(col * uReveal, 1.0);
}
