import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { createPortal, useThree } from '@react-three/fiber'
import type { WorldId } from './timeline'

export interface WorldHandle {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
}

/** Registry read by the Director when it renders worlds into FBOs. */
export const worlds: Partial<Record<WorldId, WorldHandle>> = {}

const WorldContext = createContext<WorldHandle | null>(null)

export function useWorld(): WorldHandle {
  const w = useContext(WorldContext)
  if (!w) throw new Error('useWorld() must be used inside <World>')
  return w
}

interface Props {
  id: WorldId
  fov?: number
  near?: number
  far?: number
  children: ReactNode
}

/**
 * A "world" = its own THREE.Scene + camera, populated through an R3F portal.
 * Nothing here is drawn by R3F itself: the Director renders the scene into a
 * render target only while the timeline says the world is on screen.
 */
export function World({ id, fov = 40, near = 0.1, far = 400, children }: Props) {
  const handle = useMemo<WorldHandle>(
    () => ({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(fov, 1, near, far) }),
    [fov, near, far],
  )
  const size = useThree((s) => s.size)

  useEffect(() => {
    handle.camera.aspect = size.width / Math.max(1, size.height)
    handle.camera.updateProjectionMatrix()
  }, [handle, size])

  useEffect(() => {
    worlds[id] = handle
    return () => {
      delete worlds[id]
    }
  }, [id, handle])

  return createPortal(<WorldContext.Provider value={handle}>{children}</WorldContext.Provider>, handle.scene)
}
