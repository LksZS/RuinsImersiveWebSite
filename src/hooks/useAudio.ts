import { useEffect } from 'react'
import { CHAPTERS } from '@/config'
import { audio } from '@/lib/audio'
import { useStore } from '@/store/useStore'

/** Binds the store to the audio manager: mute toggle + per-chapter bed cross-fades. */
export function useAudio() {
  const soundOn = useStore((s) => s.soundOn)
  const chapter = useStore((s) => s.chapter)

  useEffect(() => {
    audio.setEnabled(soundOn)
  }, [soundOn])

  useEffect(() => {
    audio.setScene(CHAPTERS[chapter].id)
  }, [chapter])
}
