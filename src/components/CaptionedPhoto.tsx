import { useState } from 'react'
import { ComboCaption } from './ComboCaption'

/**
 * A photo with its phrase. The phrase waits for the photo, because until then the box has no
 * real size and the text would wrap and jump. The parent must be positioned; key by photo.
 */
export function CaptionedPhoto({
  src,
  text,
  imgClassName,
  captionClassName,
  lazy = false,
}: {
  src: string
  text: string
  imgClassName: string
  captionClassName: string
  lazy?: boolean
}) {
  const [loaded, setLoaded] = useState(false)
  return (
    <>
      <img
        src={src}
        alt=""
        loading={lazy ? 'lazy' : undefined}
        onLoad={() => setLoaded(true)}
        className={imgClassName}
      />
      {loaded && <ComboCaption text={text} className={captionClassName} />}
    </>
  )
}
