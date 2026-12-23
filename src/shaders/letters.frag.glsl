// ---------------------------------------------------------------------------
// MONOLITH LETTERS — carved basalt with "portal" inner edges.
// No scene lights: a cool sky fill keeps the faces readable, and every side
// wall that faces INTO the glyph (counters, bays, notches) is treated as lit
// by the light pouring through from behind → HDR emission → selective bloom.
// ---------------------------------------------------------------------------
precision highp float;
#include "common"
#include "noise"

uniform sampler2D uStone;
uniform vec2 uSize;      // glyph bounding box (local units)
uniform float uDepthZ;   // extrusion depth
uniform float uGlow;     // inner-wall emission
uniform float uReveal;   // 0..1
uniform float uTime;
uniform vec3 uRim;
uniform vec3 uNeon;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec3 vObjPos;

void main() {
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorldPos);

  float wall = step(0.5, 1.0 - abs(N.z));                       // 1 on extrusion walls
  vec2 suv = mix(vObjPos.xy, vec2(vObjPos.x + vObjPos.y, vObjPos.z), wall) * 0.15;
  vec3 stone = texture2D(uStone, suv).rgb;
  float detail = sat(luma(stone) * 6.5);

  vec3 vor = voronoi(vObjPos.xy * 0.6 + 3.0);
  float crack = (1.0 - smoothstep(0.0, 0.02, vor.y)) * (1.0 - wall);

  vec3 albedo = mix(vec3(0.022, 0.019, 0.034), vec3(0.15, 0.13, 0.2), detail);
  albedo *= (0.85 + vor.z * 0.25) * (1.0 - crack * 0.55);

  // cool fill from the sky, slightly from the front so the faces read
  float fill = 0.3 + 0.7 * sat(dot(N, normalize(vec3(-0.25, 0.6, 0.75))));
  vec3 col = albedo * fill * vec3(0.8, 0.76, 1.0) * 0.95;

  // fresnel rim from the backlight
  float fr = pow(1.0 - sat(dot(N, V)), 3.0);
  col += uNeon * fr * 0.22;

  // inner walls: how far is this fragment from the glyph's bounding box?
  vec2 b = min(vObjPos.xy, uSize - vObjPos.xy);
  float inner = smoothstep(0.25, 0.8, min(b.x, b.y));
  float zf = sat(vObjPos.z / uDepthZ);                           // 0 = back (light side), 1 = front
  float breathe = 0.9 + 0.1 * sin(uTime * 1.7 + vObjPos.y * 0.8);
  vec3 emis = mix(uRim, vec3(1.0, 0.95, 0.9), 0.4) * wall * inner * mix(3.4, 1.0, zf) * breathe;
  // light bleeding through the hairline cracks of the faces
  emis += uRim * crack * 0.55 * smoothstep(0.85, 0.2, vor.z);

  col = (col + emis * uGlow) * uReveal;
  gl_FragColor = vec4(col, 1.0);
}
