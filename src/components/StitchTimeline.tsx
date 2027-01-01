import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { useState } from 'react'
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { WorkshopCombo } from '../lib/workshop'

function TimelineItem({
  combo,
  position,
  expanded,
  onToggle,
  onRemove,
}: {
  combo: WorkshopCombo
  position: number
  expanded: boolean
  onToggle: () => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: combo.id,
  })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative shrink-0 w-24 ${isDragging ? 'z-10 opacity-70' : ''}`}
    >
      <div
        {...attributes}
        {...listeners}
        // Only fires for a plain click: dnd-kit swallows the click that ends a drag.
        onClick={onToggle}
        aria-expanded={expanded}
        className="cursor-grab touch-none select-none"
        aria-label={`${position}: ${combo.phrase_text}`}
      >
        <img src={combo.image_url} alt="" draggable={false} className="block w-24 h-24 object-cover" />
        <p className="text-xs truncate mt-1">
          {position}. {combo.phrase_text}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${position}`}
        className="absolute top-0 right-0 w-7 h-7 bg-black/70 text-white leading-none"
      >
        &times;
      </button>
    </li>
  )
}

interface StitchTimelineProps {
  items: WorkshopCombo[]
  onChange: (ids: string[]) => void
  onSubmit: () => void
  submitting: boolean
  error: string | null
}

/** Bar pinned to the bottom of the screen: drag to reorder the picked combos, then submit. */
export function StitchTimeline({ items, onChange, onSubmit, submitting, error }: StitchTimelineProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const ids = items.map((c) => c.id)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const expandedIndex = expandedId === null ? -1 : ids.indexOf(expandedId)

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    onChange(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 bg-surface border-t border-border-strong px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-sm text-muted">
          {items.length === 0 ? 'Tap + on a photo to add it' : `${items.length} picked · drag to reorder`}
        </p>
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting || items.length === 0}
          className="min-h-[44px] px-6 bg-primary text-on-primary font-medium disabled:opacity-40"
        >
          {submitting ? 'Submitting…' : 'Submit'}
        </button>
      </div>
      {error && <p className="text-sm text-red-600 mb-2" role="alert">{error}</p>}
      {expandedIndex >= 0 && (
        <p className="mb-2 max-h-24 overflow-y-auto whitespace-pre-wrap break-words" role="status">
          {expandedIndex + 1}. {items[expandedIndex].phrase_text}
        </p>
      )}
      {items.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={ids} strategy={horizontalListSortingStrategy}>
            <ol className="flex gap-2 overflow-x-auto">
              {items.map((combo, i) => (
                <TimelineItem
                  key={combo.id}
                  combo={combo}
                  position={i + 1}
                  expanded={combo.id === expandedId}
                  onToggle={() => setExpandedId(combo.id === expandedId ? null : combo.id)}
                  onRemove={() => onChange(ids.filter((id) => id !== combo.id))}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}
    </div>
  )
}
