/**
 * SOVRAN — global configuration.
 * ---------------------------------------------------------------------------
 * Everything an art director would want to touch lives here: copy, palette,
 * chapter lengths, asset anchor points and the main shader / fx dials.
 * (In dev, src/dev/DevPanel.tsx exposes the TUNE block through Leva.)
 */

/* ---------------------------------------------------------------- brand -- */
export const BRAND = {
  name: 'SOVRAN',
  subtitle: 'The Ashen Crown',
  tagline: 'Even shadow bends the knee.',
  /** Countdown target (local time). */
  releaseISO: '2027-12-21T00:00:00',
  releaseLabel: '21.12.2027',
  disclaimer:
    'Original concept. SOVRAN, its characters, names and artwork are fictional and were created for this demo. Not affiliated with any studio or franchise.',
}

/* -------------------------------------------------------------- palette -- */
export const PALETTE = {
  ink: '#050304',
  bone: '#e9e2d6',
  ash: '#8d857c',
  /** World I — ember */
  emberDeep: '#1a0806',
  emberCopper: '#8a3d1e',
  ember: '#ff6a2b',
  emberCore: '#ffe2c4',
  /** World II / III — amethyst */
  violetDeep: '#0c0820',
  violet: '#6b3dff',
  violetNeon: '#b89bff',
  rim: '#ffd2b0',
} as const

/* ------------------------------------------------------------- chapters -- */
export type ChapterId =
  | 'hero'
  | 't1'
  | 'monolith'
  | 't2'
  | 'presence'
  | 't3'
  | 'arsenal'
  | 't4'
  | 'legion'
  | 't5'
  | 'final'

export interface ChapterDef {
  id: ChapterId
  /** scroll length of the chapter, in viewport heights */
  vh: number
  /** nav section the chapter belongs to (transitions hand over halfway) */
  section: number
  transition?: boolean
}

/** Change `vh` to stretch / compress any world or transition. */
export const CHAPTERS: ChapterDef[] = [
  { id: 'hero', vh: 110, section: 0 },
  { id: 't1', vh: 180, section: 0, transition: true }, // eclipse + shatter
  { id: 'monolith', vh: 150, section: 1 },
  { id: 't2', vh: 200, section: 1, transition: true }, // through the portal
  { id: 'presence', vh: 170, section: 2 },
  { id: 't3', vh: 130, section: 2, transition: true }, // the hand closes
  { id: 'arsenal', vh: 380, section: 3 },
  { id: 't4', vh: 150, section: 3, transition: true }, // the host wakes
  { id: 'legion', vh: 170, section: 4 },
  { id: 't5', vh: 160, section: 4, transition: true }, // the seal / decree
  { id: 'final', vh: 140, section: 5 },
]

export const chapterIndex = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id)

/** Side navigation (roman numerals). `at` = where inside the chapter we land. */
export const SECTIONS: { roman: string; label: string; chapter: ChapterId; at: number }[] = [
  { roman: 'I', label: 'Ruin', chapter: 'hero', at: 0 },
  { roman: 'II', label: 'The Monolith', chapter: 'monolith', at: 0.3 },
  { roman: 'III', label: 'Presence', chapter: 'presence', at: 0.3 },
  { roman: 'IV', label: 'Regalia', chapter: 'arsenal', at: 0.03 },
  { roman: 'V', label: 'The Host', chapter: 'legion', at: 0.35 },
  { roman: 'VI', label: 'Kneel', chapter: 'final', at: 1 },
]

/* ----------------------------------------------------------------- copy -- */
export const COPY = {
  heroTitle: 'RUIN',
  heroSub: 'KNOWS ITS KING',
  heroLine: ['The world burned.', 'He stayed.'],
  scrollHint: 'Scroll to kneel',
  eclipse: 'The sun closes its eye.',
  monolith: ['He was not chosen.', 'He was inevitable.'],
  monolithNote: 'Five letters cut from a dead mountain. Read the name. Remember it.',
  portal: 'Follow.',
  presence: 'EVEN SHADOW BENDS THE KNEE.',
  presenceHint: 'Move. The dark moves with you.',
  grasp: 'Enough.',
  arsenalTitle: 'Regalia',
  arsenalLine: 'What he wears, the world obeys.',
  awaken: 'They wake.',
  legionTitle: 'The Hollow Host',
  legionLine: 'COUNTLESS BODIES. ONE WILL.',
  legionNote: 'They do not breathe. They do not doubt. They march.',
  decree: 'By his decree',
  final: 'KNEEL',
  hold: 'Hold to kneel',
  pledgeTitle: 'Swear your oath',
  pledgeDone: 'It is done. You are his.',
}

export interface Relic {
  id: string
  no: string
  name: string
  line: string
  meta: [string, string][]
  /** key into IMG (src/lib/assets.ts) + object-position / zoom of the crop */
  image: 'detailMask' | 'detailGauntlet' | 'detailHalo' | 'heroFigureRaw' | 'backFigureRaw'
  pos: string
  zoom: number
  /** hotspot on the presence plate (0..1, origin top-left) */
  spot: [number, number]
}

export const RELICS: Relic[] = [
  {
    id: 'visage',
    no: '01',
    name: 'The Visage',
    line: 'Bone-white. Eyeless. One seam of light where a face should be.',
    meta: [
      ['Material', 'Fired bone porcelain'],
      ['Seam', '0.4 mm · never closes'],
      ['Status', 'It sees you'],
    ],
    image: 'detailMask',
    pos: '50% 46%',
    zoom: 1.25,
    spot: [0.531, 0.37],
  },
  {
    id: 'crown',
    no: '02',
    name: 'The Spire Crown',
    line: 'Nine blades of obsidian. None were given. All were taken.',
    meta: [
      ['Material', 'Volcanic glass'],
      ['Spires', 'IX'],
      ['Weight', 'Unbearable'],
    ],
    image: 'detailMask',
    pos: '52% 6%',
    zoom: 1.7,
    spot: [0.515, 0.2],
  },
  {
    id: 'halo',
    no: '03',
    name: 'The Thorned Halo',
    line: 'A broken ring that never touches him. It has not earned the right.',
    meta: [
      ['Material', 'Tarnished iron'],
      ['Fracture', 'One · deliberate'],
      ['Orbit', '11 cm behind the skull'],
    ],
    image: 'detailHalo',
    pos: '50% 30%',
    zoom: 1.1,
    spot: [0.6, 0.13],
  },
  {
    id: 'hands',
    no: '04',
    name: 'The Edict Hands',
    line: 'Etched iron. They do not strike. They point, and it is done.',
    meta: [
      ['Material', 'Gunmetal · thorn filigree'],
      ['Claws', 'X'],
      ['Reach', 'Further than you ran'],
    ],
    image: 'detailGauntlet',
    pos: '42% 50%',
    zoom: 1.15,
    spot: [0.44, 0.46],
  },
  {
    id: 'mantle',
    no: '05',
    name: 'The Mantle of Ash',
    line: 'Ten thousand feathers from the last birds to leave the sky.',
    meta: [
      ['Material', 'Raven feather · char-cloth'],
      ['Span', '4.2 m at rest'],
      ['Sound', 'None'],
    ],
    image: 'detailMask',
    pos: '50% 100%',
    zoom: 1.9,
    spot: [0.33, 0.66],
  },
]

/* ------------------------------------------------------- asset anchors -- */
/** Normalised image coordinates (origin TOP-left) measured on the plates.
 *  Update these when you swap artwork. */
export const ANCHORS = {
  presence: {
    face: [0.531, 0.352] as [number, number],
    hand: [0.445, 0.455] as [number, number],
    figure: [0.53, 0.55] as [number, number],
  },
  sentinel: { slit: [0.497, 0.158] as [number, number], feet: 0.93, head: 0.047 },
  heroFigure: { seam: [0.5, 0.19] as [number, number] },
  monolithLand: { glow: [0.523, 0.49] as [number, number] },
  heroSky: { sun: [0.542, 0.275] as [number, number] },
}

/* ---------------------------------------------------------------- dials -- */
/** Live-tweakable numbers for shaders / fx (mutated by the dev panel). */
export const TUNE = {
  bloom: 1.0,
  grain: 1.0,
  chroma: 1.0,
  vignette: 1.0,
  godRays: 1.0,
  parallax: 1.0,
  lens: 1.0,
  shatterForce: 1.0,
  windForce: 1.0,
  exposure: 1.0,
}

/** Particle budgets per quality tier. */
export const BUDGET = {
  high: { embers: 900, dust: 500, stream: 700, host: 20 * 16, godRayTaps: 26, dpr: 1.6, shardCols: 54, shardRows: 22 },
  low: { embers: 320, dust: 180, stream: 260, host: 14 * 12, godRayTaps: 12, dpr: 1.0, shardCols: 34, shardRows: 14 },
}

/* ------------------------------------------------------------- QA flags -- */
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
export const QA = {
  /** ?skip — no preloader choreography (used by automated screenshots) */
  skip: params.has('skip'),
  /** ?q=high|low — force a quality tier */
  quality: params.get('q') as 'high' | 'low' | null,
  /** ?nogl — force the 2D fallback */
  noGL: params.has('nogl'),
  /** ?reduce — force reduced motion */
  reduce: params.has('reduce'),
}
