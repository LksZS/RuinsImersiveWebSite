import { CHAPTERS } from '@/config'
import { Arsenal } from '@/components/Arsenal'
import { Cursor } from '@/components/Cursor'
import { Fallback2D } from '@/components/Fallback2D'
import { Final } from '@/components/Final'
import { Menu } from '@/components/Menu'
import { Nav } from '@/components/Nav'
import { Overlay } from '@/components/Overlay'
import { Preloader } from '@/components/Preloader'
import { Seal } from '@/components/Seal'
import { useAudio } from '@/hooks/useAudio'
import { useLenis } from '@/hooks/useLenis'
import { useMouse } from '@/hooks/useMouse'
import { useScrollProgress } from '@/hooks/useScrollProgress'
import { useStore } from '@/store/useStore'
import Experience from '@/webgl/Experience'

/**
 * SOVRAN — The Ashen Crown.
 *
 *   <Experience>  one fixed <Canvas>; every world is a scene rendered to an FBO
 *   .track        empty spacers: one per chapter, they only create scroll length
 *   <main>        fixed DOM layers (real text) synced to the same scroll
 *
 * The page is never "scrolled" in the classic sense: scroll is the timeline.
 */
export default function App() {
  const webgl = useStore((s) => s.webgl)
  const reduced = useStore((s) => s.reducedMotion)
  const entered = useStore((s) => s.entered)

  useLenis(!reduced)
  useMouse()
  useScrollProgress()
  useAudio()

  return (
    <>
      <span id="top" />
      {webgl ? <Experience /> : <Fallback2D />}

      <div className="track" aria-hidden="true">
        {CHAPTERS.map((c) => (
          <div key={c.id} id={`ch-${c.id}`} data-chapter={c.id} style={{ height: `${c.vh}vh` }} />
        ))}
      </div>

      <main>
        <Overlay on={entered} />
        <Arsenal on={entered} />
        <Seal on={entered} />
        <Final on={entered} />
      </main>

      <Nav />
      <Menu />
      <Cursor />
      <Preloader />
    </>
  )
}
