/**
 * One place that registers every GSAP plugin we use (all free since 3.13)
 * and defines the house easings.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { Flip } from 'gsap/Flip'
import { CustomEase } from 'gsap/CustomEase'
import { Observer } from 'gsap/Observer'

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, DrawSVGPlugin, Flip, CustomEase, Observer)

/** "decree": slow, heavy start – then it lands. Used for big reveals + nav jumps. */
CustomEase.create('decree', 'M0,0 C0.76,0 0.18,1 1,1')
/** "blade": instant attack, very long tail. Used for masks and flashes. */
CustomEase.create('blade', 'M0,0 C0.12,0.82 0.2,1 1,1')

gsap.defaults({ ease: 'power3.out', duration: 1 })
ScrollTrigger.config({ ignoreMobileResize: true })

/** numeric version of the "decree" ease (for lenis.scrollTo) */
export const decree = (t: number) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2)

export { gsap, ScrollTrigger, SplitText, Flip, CustomEase, Observer }
