import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ZoomIn, ZoomOut } from 'lucide-react'
import './magnifier.css'

const clamp = (n, min, max) => Math.max(min, Math.min(n, max))
const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }

// Sample the image that actually decoded, including local and offline fallbacks.
// The lens and its target share a parent. Pointer coordinates stay viewport-relative.
export default function Magnifier({ portrait = false, kind }) {
  const [active, setActive] = useState(false)
  const surface = useRef(null)
  const lens = useRef(null)
  const focus = useRef(null)

  function aim(point, touch = false) {
    const box = surface.current
    const image = box.parentElement.querySelector(portrait ? '.worn' : '.item-photo')
    if (image?.dataset.load !== 'ready') return setActive(false)
    const frame = box.getBoundingClientRect()
    const photo = image.getBoundingClientRect()
    // The product page fills a square while the expanded view fits inside it.
    if (!portrait && image.naturalWidth && image.naturalHeight) {
      const fit = getComputedStyle(image).objectFit === 'cover' ? Math.max : Math.min
      const scale = fit(photo.width / image.naturalWidth, photo.height / image.naturalHeight)
      const width = image.naturalWidth * scale
      const height = image.naturalHeight * scale
      photo.x += (photo.width - width) / 2
      photo.y += (photo.height - height) / 2
      photo.width = width
      photo.height = height
    }
    const glass = lens.current
    const r = glass.offsetWidth / 2
    const zoom = portrait ? 2.35 : 2.6
    const inset = Math.min(r / zoom, photo.width / 2, photo.height / 2)
    const x = clamp(
      point.x,
      Math.max(frame.left, photo.left + inset),
      Math.min(frame.right, photo.right - inset),
    )
    const y = clamp(
      point.y,
      Math.max(frame.top, photo.top + inset),
      Math.min(frame.bottom, photo.bottom - inset),
    )
    focus.current = { x, y }

    // Keep the subject centered even at a corner or under a fingertip.
    const cx = clamp(x - frame.left, r + 4, frame.width - r - 4)
    const cy = clamp(y - frame.top - (touch ? r + 24 : 0), r + 4, frame.height - r - 4)
    glass.style.transform = 'translate3d(' + (cx - r) + 'px,' + (cy - r) + 'px,0)'
    glass.style.backgroundSize = photo.width * zoom + 'px ' + photo.height * zoom + 'px'
    glass.style.backgroundPosition = r - (x - photo.left) * zoom + 'px ' + (r - (y - photo.top) * zoom) + 'px'
  }

  useLayoutEffect(() => {
    if (!active) return
    const parent = surface.current.parentElement
    const image = parent.querySelector(portrait ? '.worn' : '.item-photo')
    if (image?.dataset.load !== 'ready') return setActive(false)
    const src = portrait ? image.getAttribute('href') : image.currentSrc
    lens.current.style.backgroundImage = 'url("' + src + '")'
    const frame = image.getBoundingClientRect()
    // Start over the pendant or one of a pair, away from the empty centre.
    const pair = ['drops', 'bangles', 'earrings'].includes(kind)
    const neck = ['necklaces', 'haaram'].includes(kind)
    const x = portrait ? 0.668 : pair ? 0.33 : 0.5
    const y = portrait ? (kind === 'haaram' ? 0.86 : 0.73) : neck ? 0.68 : 0.5
    aim({ x: frame.left + frame.width * x, y: frame.top + frame.height * y })
  }, [active, portrait, kind])

  useEffect(() => {
    if (!active) return
    const stop = () => setActive(false)
    const escape = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        stop()
      }
    }
    window.addEventListener('keydown', escape)
    window.addEventListener('resize', stop)
    window.addEventListener('scroll', stop)
    return () => {
      window.removeEventListener('keydown', escape)
      window.removeEventListener('resize', stop)
      window.removeEventListener('scroll', stop)
    }
  }, [active])

  function move(e) {
    aim({ x: e.clientX, y: e.clientY }, e.pointerType === 'touch')
  }
  function nudge(e) {
    if (!active || !Object.hasOwn(arrows, e.key)) return
    e.preventDefault()
    const [dx, dy] = arrows[e.key]
    const step = e.shiftKey ? 36 : 12
    aim({ x: focus.current.x + dx * step, y: focus.current.y + dy * step })
  }
  return (
    <>
      <button
        className="magnify"
        type="button"
        aria-label="Magnify jewellery"
        title={active ? 'Close magnifier' : 'Magnify jewellery'}
        aria-description="Move the pointer, drag or use the arrow keys to inspect details. Escape closes the lens."
        aria-pressed={active}
        onKeyDown={nudge}
        onClick={() => setActive(!active)}
      >
        {active ? <ZoomOut /> : <ZoomIn />}
      </button>
      {active && (
        <div
          className="lens-surface"
          ref={surface}
          aria-hidden="true"
          onPointerDown={(e) => {
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
            move(e)
          }}
          onPointerMove={move}
        >
          <div className="detail-lens" ref={lens} />
        </div>
      )}
    </>
  )
}
