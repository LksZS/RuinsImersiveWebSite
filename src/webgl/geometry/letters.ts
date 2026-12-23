/**
 * MONOLITH LETTERS — a tiny hand-built display face.
 * Every glyph is a polygon on a 7-unit tall grid (stroke 1.3, chamfer 0.55),
 * extruded into stone. The counter of the "O" is the portal the camera flies
 * through in T2, so the word must contain an "O".
 * To spell something else, add glyph polygons to GLYPHS.
 */
import * as THREE from 'three'

type Pt = [number, number]
interface GlyphDef {
  w: number
  outer: Pt[]
  holes?: Pt[][]
}

const H = 7
const S = 1.3
const c = 0.55

const GLYPHS: Record<string, GlyphDef> = {
  C: {
    w: 4,
    outer: [
      [c, 0], [4 - c, 0], [4, c], [4, 2.2], [2.7, 2.2], [2.7, S], [S, S], [S, H - S],
      [2.7, H - S], [2.7, 4.8], [4, 4.8], [4, H - c], [4 - c, H], [c, H], [0, H - c], [0, c],
    ],
  },
  R: {
    w: 4,
    outer: [
      [0, 0], [S, 0], [S, 2.7], [2.7, 2.7], [2.7, 0], [4, 0], [4, 2.7], [3.5, 3.2],
      [4, 3.7], [4, H - c], [4 - c, H], [c, H], [0, H - c],
    ],
    holes: [[[S, 4.0], [2.7, 4.0], [2.7, H - S], [S, H - S]]],
  },
  O: {
    w: 4.4,
    outer: [[c, 0], [4.4 - c, 0], [4.4, c], [4.4, H - c], [4.4 - c, H], [c, H], [0, H - c], [0, c]],
    holes: [[[S, S], [3.1, S], [3.1, H - S], [S, H - S]]],
  },
  W: {
    w: 5.2,
    outer: [
      [c, 0], [5.2 - c, 0], [5.2, c], [5.2, H], [4.0, H], [4.0, S], [3.2, S], [3.2, 5.0],
      [2.6, 5.7], [2.0, 5.0], [2.0, S], [1.2, S], [1.2, H], [0, H], [0, c],
    ],
  },
  N: {
    w: 4,
    outer: [[0, 0], [S, 0], [S, 3.6], [2.7, 0], [4, 0], [4, H], [2.7, H], [2.7, 3.4], [S, H], [0, H]],
  },
}

export const LETTER = { height: H, depth: 1.6, gap: 0.6 }

export interface Letter {
  char: string
  geometry: THREE.ExtrudeGeometry
  /** left edge of the glyph inside the word */
  x: number
  w: number
}

export function buildWord(word = 'CROWN') {
  const letters: Letter[] = []
  let x = 0
  for (const char of word) {
    const def = GLYPHS[char]
    if (!def) continue
    const shape = new THREE.Shape(def.outer.map(([px, py]) => new THREE.Vector2(px, py)))
    def.holes?.forEach((h) => shape.holes.push(new THREE.Path(h.map(([px, py]) => new THREE.Vector2(px, py)))))
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: LETTER.depth,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.045,
      bevelSegments: 1,
      curveSegments: 1,
    })
    letters.push({ char, geometry, x, w: def.w })
    x += def.w + LETTER.gap
  }
  const total = x - LETTER.gap
  const o = letters.find((l) => l.char === 'O')
  return {
    letters,
    total,
    /** axis of the portal (centre of the O's counter), in word units */
    portalX: o ? o.x + o.w / 2 : total / 2,
    portalY: H / 2,
  }
}
