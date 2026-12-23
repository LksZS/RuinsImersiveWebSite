import * as THREE from 'three'
import { seeded } from '@/lib/math'

/**
 * Pre-fractured plane for the title.
 * A jittered lattice is split into triangles; every triangle is duplicated
 * (non-indexed) and carries its centroid + a random vec4, so the vertex
 * shader can fly each shard as a rigid body (shaders/shatter.vert.glsl).
 * At rest the triangles tile perfectly → the title looks solid.
 */
export function createShardGeometry(width: number, height: number, cols: number, rows: number, seed = 7) {
  const rnd = seeded(seed)
  const pts: [number, number][][] = []
  for (let j = 0; j <= rows; j++) {
    pts[j] = []
    for (let i = 0; i <= cols; i++) {
      const jx = i === 0 || i === cols ? 0 : (rnd() - 0.5) * 0.85
      const jy = j === 0 || j === rows ? 0 : (rnd() - 0.5) * 0.85
      pts[j][i] = [((i + jx) / cols - 0.5) * width, ((j + jy) / rows - 0.5) * height]
    }
  }

  const tris = cols * rows * 2
  const position = new Float32Array(tris * 9)
  const uv = new Float32Array(tris * 6)
  const center = new Float32Array(tris * 9)
  const rand = new Float32Array(tris * 12)
  let t = 0

  const push = (a: [number, number], b: [number, number], c: [number, number]) => {
    const cx = (a[0] + b[0] + c[0]) / 3
    const cy = (a[1] + b[1] + c[1]) / 3
    const r = [rnd(), rnd(), rnd(), rnd()]
    const v = [a, b, c]
    for (let k = 0; k < 3; k++) {
      const o = t * 3 + k
      position[o * 3] = v[k][0]
      position[o * 3 + 1] = v[k][1]
      position[o * 3 + 2] = 0
      uv[o * 2] = v[k][0] / width + 0.5
      uv[o * 2 + 1] = v[k][1] / height + 0.5
      center[o * 3] = cx
      center[o * 3 + 1] = cy
      center[o * 3 + 2] = 0
      rand.set(r, o * 4)
    }
    t++
  }

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const p00 = pts[j][i]
      const p10 = pts[j][i + 1]
      const p01 = pts[j + 1][i]
      const p11 = pts[j + 1][i + 1]
      if (rnd() > 0.5) {
        push(p00, p10, p11)
        push(p00, p11, p01)
      } else {
        push(p00, p10, p01)
        push(p10, p11, p01)
      }
    }
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(position, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('aCenter', new THREE.BufferAttribute(center, 3))
  g.setAttribute('aRand', new THREE.BufferAttribute(rand, 4))
  return g
}
