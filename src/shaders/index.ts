/**
 * Shader registry.
 * Every .glsl file is imported as a raw string (Vite `?raw`) and run through a
 * tiny lygia-style resolver that expands `#include "chunk"` directives, so we
 * get modular GLSL without touching the Vite config.
 */
import noise from './lib/noise.glsl?raw'
import common from './lib/common.glsl?raw'

import screenVert from './screen.vert.glsl?raw'
import planeVert from './plane.vert.glsl?raw'
import meshVert from './mesh.vert.glsl?raw'
import skyFrag from './sky.frag.glsl?raw'
import titleVert from './shatter.vert.glsl?raw'
import titleFrag from './shatter.frag.glsl?raw'
import layerVert from './cape.vert.glsl?raw'
import layerFrag from './displacement.frag.glsl?raw'
import embersVert from './embers.vert.glsl?raw'
import embersFrag from './embers.frag.glsl?raw'
import fogFrag from './fog.frag.glsl?raw'
import rubbleFrag from './rubble.frag.glsl?raw'
import plateFrag from './plate.frag.glsl?raw'
import lettersFrag from './letters.frag.glsl?raw'
import crystalFrag from './crystal.frag.glsl?raw'
import glowFrag from './glow.frag.glsl?raw'
import burstVert from './burst.vert.glsl?raw'
import presenceFrag from './presence.frag.glsl?raw'
import streamVert from './stream.vert.glsl?raw'
import legionVert from './legion.vert.glsl?raw'
import legionFrag from './legion.frag.glsl?raw'
import hostSkyFrag from './hostsky.frag.glsl?raw'
import compositorFrag from './compositor.frag.glsl?raw'
import filmFrag from './film.frag.glsl?raw'

const chunks: Record<string, string> = { noise, common }

/** Expands `#include "name"` (quotes – three's own `<chunk>` includes are left alone). */
export function glsl(src: string): string {
  return src.replace(/^[ \t]*#include\s+"([\w-]+)"[ \t]*$/gm, (_m, name: string) => {
    const chunk = chunks[name]
    if (!chunk) throw new Error(`[glsl] unknown chunk "${name}"`)
    return chunk
  })
}

export const shaders = {
  screenVert: glsl(screenVert),
  planeVert: glsl(planeVert),
  meshVert: glsl(meshVert),
  skyFrag: glsl(skyFrag),
  titleVert: glsl(titleVert),
  titleFrag: glsl(titleFrag),
  layerVert: glsl(layerVert),
  layerFrag: glsl(layerFrag),
  embersVert: glsl(embersVert),
  embersFrag: glsl(embersFrag),
  fogFrag: glsl(fogFrag),
  rubbleFrag: glsl(rubbleFrag),
  plateFrag: glsl(plateFrag),
  lettersFrag: glsl(lettersFrag),
  crystalFrag: glsl(crystalFrag),
  glowFrag: glsl(glowFrag),
  burstVert: glsl(burstVert),
  presenceFrag: glsl(presenceFrag),
  streamVert: glsl(streamVert),
  legionVert: glsl(legionVert),
  legionFrag: glsl(legionFrag),
  hostSkyFrag: glsl(hostSkyFrag),
  compositorFrag: glsl(compositorFrag),
  /** post-processing effect: NOT run through the resolver (postprocessing injects its own commons) */
  filmFrag,
}
