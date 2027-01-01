/** Black outline, `width` px thick, built from shadows around a circle. */
function outline(width: number): string {
  return Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2
    const x = (Math.cos(angle) * width).toFixed(2)
    const y = (Math.sin(angle) * width).toFixed(2)
    return `${x}px ${y}px 0 rgba(0,0,0,0.85)`
  }).join(', ')
}

/** A workshop phrase laid over the bottom of its photo. The parent must be positioned. */
export function ComboCaption({
  text,
  className,
  fill = '#FFFFFF',
  outlineWidth = 1,
}: {
  text: string
  className: string
  fill?: string
  outlineWidth?: number
}) {
  return (
    <span
      className={`absolute inset-x-[5%] bottom-[6%] text-center font-bold whitespace-pre-wrap break-words text-pretty leading-snug pointer-events-none ${className}`}
      style={{ textShadow: outline(outlineWidth), color: fill }}
    >
      {text}
    </span>
  )
}
