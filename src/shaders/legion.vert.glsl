// ---------------------------------------------------------------------------
// THE HOST — instanced billboards marching on a conveyor.
// All rows shift by (uMarch mod spacing); the identity of a row (its random
// seed) is offset by the number of completed cycles, so the loop is seamless
// while the draw order stays far → near (correct alpha blending, no sorting).
// ---------------------------------------------------------------------------
#include "noise"

attribute vec3 aOffset;   // x = column position, z = row position
attribute vec2 aCell;     // (column index, row index)

uniform float uMarch;     // world units travelled
uniform float uSpacing;   // distance between rows
uniform vec2 uSprite;     // sprite size in world units

varying vec2 vUv;
varying float vDepth;
varying float vRnd;

void main() {
  float cycles = floor(uMarch / uSpacing);
  float m = uMarch - cycles * uSpacing;
  float rowId = aCell.y - cycles;
  float rnd = hash21(vec2(aCell.x * 3.1 + 7.0, rowId * 1.7 + 3.0));

  vec3 p = position;                               // unit quad, x ∈ [-.5,.5], y ∈ [0,1]
  p.xy *= uSprite * (0.94 + rnd * 0.12);
  p.y += abs(sin(uMarch * 1.4 + rowId * 2.1 + aCell.x * 0.7)) * 0.05;   // footfall
  p += vec3(aOffset.x + (rnd - 0.5) * 0.3, aOffset.y, aOffset.z + m);

  vec4 mv = viewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  vRnd = rnd;
  vUv = vec2(mix(uv.x, 1.0 - uv.x, step(0.5, fract(aCell.x * 0.5 + rowId * 0.5))), uv.y);
  gl_Position = projectionMatrix * mv;
}
