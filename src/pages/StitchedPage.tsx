import { useCallback, useEffect, useState } from 'react'
import { ComboCaption } from '../components/ComboCaption'
import { PreviewNavArrows } from '../components/PreviewNavArrows'
import { getLatestStitched, type WorkshopCombo } from '../lib/workshop'

/** The latest stitched sequence, shown one combo at a time in its saved order. */
export function StitchedPage() {
  const [combos, setCombos] = useState<WorkshopCombo[]>([])
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getLatestStitched().then((result) => {
      if (cancelled) return
      if ('error' in result) setError(result.error)
      else setCombos(result.combos)
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  const count = combos.length
  const step = useCallback(
    (delta: number) => {
      if (count > 0) setIndex((i) => (i + delta + count) % count)
    },
    [count]
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [step])

  // Preload the next photo so the change doesn't flash black.
  useEffect(() => {
    const next = combos[(index + 1) % count]
    if (next) new Image().src = next.image_url
  }, [combos, index, count])

  const current = combos[index]

  return (
    <div className="lowercase [&_button]:lowercase fixed inset-0 bg-black text-white flex items-center justify-center overflow-hidden">
      {current ? (
        <>
          <div className="relative">
            <img
              key={current.id}
              src={current.image_url}
              alt=""
              className="block max-w-[100vw] max-h-[100dvh] object-contain"
            />
            <ComboCaption fill="#FFD700" outlineWidth={2} text={current.phrase_text} className="text-lg sm:text-2xl" />
          </div>
          <PreviewNavArrows onPrev={() => step(-1)} onNext={() => step(1)} wrap />
        </>
      ) : (
        <p className="text-gray-400">{loading ? 'Loading…' : error ?? 'Nothing stitched here'}</p>
      )}
    </div>
  )
}
