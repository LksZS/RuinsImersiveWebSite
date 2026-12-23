import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import { Uniform, Vector2, Vector3 } from 'three'
import { shaders } from '@/shaders'

/**
 * Final "film" pass as a pmndrs/postprocessing Effect.
 * CONVOLUTION attribute: it reads neighbouring texels (chromatic aberration,
 * halation), so the composer keeps it in its own pass after the bloom.
 */
export class FilmEffect extends Effect {
  constructor() {
    super('FilmEffect', shaders.filmFrag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ['uTime', new Uniform(0)],
        ['uCA', new Uniform(0.004)],
        ['uVignette', new Uniform(0.85)],
        ['uGrain', new Uniform(1)],
        ['uLetterbox', new Uniform(0)],
        ['uFlash', new Uniform(new Vector3())],
        ['uFade', new Uniform(0)],
        ['uExposure', new Uniform(1)],
        ['uShake', new Uniform(new Vector2())],
        ['uTint', new Uniform(new Vector3(1, 1, 1))],
        ['uHalation', new Uniform(0.35)],
      ]),
    })
  }

  /** typed-ish uniform accessor */
  u<T = number>(name: string): { value: T } {
    return this.uniforms.get(name) as unknown as { value: T }
  }
}
