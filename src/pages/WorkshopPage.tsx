import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CaptionedPhoto } from '../components/CaptionedPhoto'
import { PreviewNavArrows } from '../components/PreviewNavArrows'
import { StitchTimeline } from '../components/StitchTimeline'
import { useAuthModal } from '../contexts/AuthModalContext'
import { useAuth } from '../hooks/useAuth'
import { canStitch, createStitched, getWorkshopCombos, type WorkshopCombo } from '../lib/workshop'

// Keeps the picks through a refresh, until they're submitted.
const DRAFT_KEY = 'stitchDraft'

function loadDraft(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'America/New_York',
})

/** Every final photo + phrase combo, grouped by workshop. */
export function WorkshopPage() {
  const [combos, setCombos] = useState<WorkshopCombo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const { user } = useAuth()
  const { openAuthModal } = useAuthModal()
  const navigate = useNavigate()
  const [isOwner, setIsOwner] = useState(false)
  const [picked, setPicked] = useState<string[]>(loadDraft)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsOwner(false)
    if (user) canStitch().then((allowed) => { if (!cancelled) setIsOwner(allowed) })
    return () => { cancelled = true }
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(picked))
  }, [picked])

  const pickedCombos = useMemo(() => {
    const byId = new Map(combos.map((c) => [c.id, c]))
    return picked.flatMap((id) => byId.get(id) ?? [])
  }, [combos, picked])
  const pickedIds = pickedCombos.map((c) => c.id)

  const togglePick = (id: string) =>
    setPicked((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]))

  const handleSubmit = async () => {
    setSubmitting(true)
    setSubmitError(null)
    const result = await createStitched(pickedIds)
    setSubmitting(false)
    if ('error' in result) {
      setSubmitError(result.error)
      return
    }
    setPicked([])
    localStorage.removeItem(DRAFT_KEY)
    navigate('/stitched')
  }

  useEffect(() => {
    let cancelled = false
    getWorkshopCombos().then((result) => {
      if (cancelled) return
      if ('error' in result) setError(result.error)
      else setCombos(result.combos)
      setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  const workshops = useMemo(() => {
    const groups = new Map<string, { combo: WorkshopCombo; index: number }[]>()
    combos.forEach((combo, index) => {
      const group = groups.get(combo.workshop_at) ?? []
      group.push({ combo, index })
      groups.set(combo.workshop_at, group)
    })
    return Array.from(groups)
  }, [combos])

  const step = useCallback(
    (delta: number) =>
      setOpenIndex((i) => (i === null ? null : (i + delta + combos.length) % combos.length)),
    [combos.length]
  )

  const isOpen = openIndex !== null
  useEffect(() => {
    if (!isOpen) return
    dialogRef.current?.showModal()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, step])

  const open = openIndex === null ? null : combos[openIndex]

  return (
    <main className={`lowercase [&_button]:lowercase px-4 sm:px-8 pt-8 ${isOwner ? 'pb-64' : 'pb-8'}`}>
      <div className="flex items-center justify-between gap-3 mb-8">
        <h1 className="text-2xl font-semibold">Workshops</h1>
        {!isOwner && (
          <button
            type="button"
            onClick={() => openAuthModal('Log in to stitch combos together')}
            className="min-h-[44px] px-3 text-sm text-muted underline"
          >
            Log in to stitch
          </button>
        )}
      </div>

      {loading && <p className="text-muted">Loading…</p>}
      {error && <p className="text-red-600" role="alert">Couldn&apos;t load the workshops: {error}</p>}
      {!loading && !error && combos.length === 0 && <p className="text-muted">Nothing here yet.</p>}

      {workshops.map(([workshopAt, items]) => (
        <section key={workshopAt} className="mb-14">
          <h2 className="text-lg font-medium mb-4">
            {dateFormat.format(new Date(workshopAt))}
            <span className="text-muted font-normal ml-3">{items.length} combos</span>
          </h2>
          <div className="columns-2 md:columns-3 xl:columns-4 gap-3">
            {items.map(({ combo, index }) => {
              const position = pickedIds.indexOf(combo.id) + 1
              return (
                <div key={combo.id} className="relative mb-3 break-inside-avoid">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(index)}
                    className="relative block w-full min-h-[120px] bg-gray-200"
                  >
                    <CaptionedPhoto
                      src={combo.image_url}
                      text={combo.phrase_text}
                      imgClassName="block w-full"
                      captionClassName="text-sm sm:text-lg"
                      lazy
                    />
                  </button>
                  {isOwner && (
                    <>
                      {position > 0 && (
                        <span className="absolute inset-0 border-4 border-primary pointer-events-none" />
                      )}
                      <button
                        type="button"
                        onClick={() => togglePick(combo.id)}
                        aria-pressed={position > 0}
                        aria-label={`Pick "${combo.phrase_text}"`}
                        className={`absolute top-2 right-2 w-11 h-11 border-2 border-white text-lg font-bold text-white ${
                          position > 0 ? 'bg-primary' : 'bg-black/50'
                        }`}
                      >
                        {position > 0 ? position : '+'}
                      </button>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ))}

      {isOwner && (
        <StitchTimeline
          items={pickedCombos}
          onChange={setPicked}
          onSubmit={handleSubmit}
          submitting={submitting}
          error={submitError}
        />
      )}

      {open && (
        <dialog
          ref={dialogRef}
          aria-label="Enlarged combo"
          onClose={() => setOpenIndex(null)}
          className="fixed inset-0 m-0 w-screen h-[100dvh] max-w-none max-h-none bg-black text-white"
        >
          <div
            className="w-full h-full flex items-center justify-center"
            onClick={() => dialogRef.current?.close()}
          >
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <CaptionedPhoto
                key={open.id}
                src={open.image_url}
                text={open.phrase_text}
                imgClassName="block max-w-[100vw] max-h-[100dvh] object-contain"
                captionClassName="text-xl sm:text-3xl"
              />
            </div>
          </div>
          <PreviewNavArrows onPrev={() => step(-1)} onNext={() => step(1)} wrap />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="absolute top-3 right-3 z-20 w-11 h-11 bg-black/60 text-white text-2xl leading-none"
          >
            &times;
          </button>
        </dialog>
      )}
    </main>
  )
}
