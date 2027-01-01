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

  // Show nothing until every photo has arrived, so stepping through never waits on the network.
  const [settled, setSettled] = useState<ReadonlySet<string>>(new Set())
  const settle = (id: string) => setSettled((ids) => new Set(ids).add(id))
  const ready = count > 0 && settled.size >= count

  return (
    <div className="lowercase [&_button]:lowercase fixed inset-0 bg-black text-white flex items-center justify-center overflow-hidden">
      {/* All frames stay mounted and already laid out; only the current one is visible. */}
      {combos.map((combo, i) => (
        <div
          key={combo.id}
          className={`absolute inset-0 flex items-center justify-center ${
            ready && i === index ? '' : 'invisible'
          }`}
        >
          <div className="relative">
            <img
              src={combo.image_url}
              alt=""
              onLoad={() => settle(combo.id)}
              onError={() => settle(combo.id)}
              className="block max-w-[100vw] max-h-[100dvh] object-contain"
            />
            <ComboCaption fill="#FFD700" outlineWidth={2} text={combo.phrase_text} className="text-lg sm:text-2xl" />
          </div>
        </div>
      ))}
      {ready ? (
        <PreviewNavArrows onPrev={() => step(-1)} onNext={() => step(1)} wrap />
      ) : (
        <p className="text-gray-400" role="status">
          {count > 0
            ? `Loading ${settled.size} of ${count}…`
            : loading ? 'Loading…' : error ?? 'Nothing stitched here'}
        </p>
      )}
    </div>
  )
}
