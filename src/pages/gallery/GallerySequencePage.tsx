import { useCallback, useEffect, useState } from 'react'
import { PreviewNavArrows } from '../../components/PreviewNavArrows'
import { useGalleryImages } from '../../hooks/useGalleryImages'
import { FrameContent } from '../ComicViewerPage'

const SLIDE_INTERVAL_MS = 3000

/**
 * View-only playback of the gallery sequence. Unlike /gallery/display, it never writes
 * display state and doesn't pause for the upload queue.
 */
export function GallerySequencePage() {
  const { images, loading } = useGalleryImages()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const count = images.length
  const current = images[index] ?? images[0]

  const step = useCallback(
    (delta: number) => {
      if (count > 0) setIndex((i) => (i + delta + count) % count)
    },
    [count]
  )

  // Restarts whenever the index changes, so a manual step gets the full interval.
  useEffect(() => {
    if (paused || count <= 1) return
    const timer = window.setTimeout(() => step(1), SLIDE_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [index, paused, count, step])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === ' ') {
        e.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [step])

  // Preload the next photo so the change doesn't flash black.
  useEffect(() => {
    const next = images[(index + 1) % count]
    if (next) new Image().src = next.image_url
  }, [images, index, count])

  if (!current) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <p className="text-gray-400">{loading ? 'Loading…' : 'No images yet'}</p>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black flex flex-col text-white overflow-hidden">
      {/* Tap the photo to pause or resume. */}
      <div className="flex-1 min-h-0 flex flex-col" onClick={() => setPaused((p) => !p)}>
        <FrameContent
          frame={{
            image_url: current.image_url,
            caption: current.caption,
            overlay_x: 50,
            overlay_y: 82,
            font_size: 22,
            font_color: '#ffffff',
            font_family: 'Arial',
          }}
          variant="preview"
          showCaption={false}
          solidCaptionBackground
        />
      </div>
      <PreviewNavArrows onPrev={() => step(-1)} onNext={() => step(1)} wrap />
    </div>
  )
}
