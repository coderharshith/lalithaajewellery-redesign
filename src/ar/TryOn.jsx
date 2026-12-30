import { useState, useMemo, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Camera, SwitchCamera, ImagePlus, RotateCcw, ScanFace, Move, VideoOff } from 'lucide-react'
import { byId, media } from '../collection'
import { wornWith } from '../looks'
import { Modal } from '../Shared'
import { anchors, defaults, manualAnchors, transform, stabilize, hints } from './fit'
import { startCamera } from './camera'
import { startTracking } from './tracking'
import { prepare, drawPart } from './sprites'
import './try-on.css'

function useInput(video, photoInput, source, change) {
  const [feed, setFeed] = useState({})
  useEffect(() => {
    setFeed({})
    const fail = (message) => setFeed({ message })
    if (source.paused) return
    if (source.file) {
      const url = URL.createObjectURL(source.file)
      const img = photoInput.current
      let current = true
      img.src = url
      img
        .decode()
        .then(() => {
          if (current) setFeed({ node: img, still: true })
        })
        .catch(() => {
          if (current) fail('This photo could not be opened. Please choose a JPEG, PNG or WebP image.')
        })
      return () => {
        current = false
        URL.revokeObjectURL(url)
        img.removeAttribute('src')
      }
    }
    const stop = startCamera(
      video.current,
      source.facing,
      (actual) => setFeed({ node: video.current, mirror: actual === 'user' }),
      fail,
    )
    const pause = () => {
      stop()
      change({ paused: true })
    }
    const visibility = () => {
      if (document.hidden) pause()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', pause)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', pause)
      stop()
    }
  }, [source, change, video, photoInput])
  return feed
}
const label = {
  neck: 'Necklace',
  ear: 'Earrings',
  wrist: 'Wrist',
  nose: 'Nose pin',
  brow: 'Forehead',
  finger: 'Ring',
  arm: 'Arm',
  ankle: 'Anklet',
  toe: 'Toe ring',
  waist: 'Waist',
  pendant: 'Pendant',
  object: 'Object',
}
const messageFor = (kinds, found) => {
  const missing = kinds.filter((k) => !found.includes(k))
  if (!missing.length) return 'Following your movements'
  if (missing.length > 1) return 'Show your face, shoulders and wrists together.'
  return hints[missing[0]]
}
function Fitting({ feed, parts, selected, select, manual, setManual, adjustments, adjust, finger }) {
  const surface = useRef(null),
    drag = useRef(null),
    boxes = useRef([])
  const [scan, setScan] = useState('Preparing tracking…')
  const [failed, fail] = useState(false)
  const [fit, setFit] = useState({})
  const kinds = useMemo(() => [...new Set(parts.map((part) => part.tracker).filter(Boolean))], [parts])
  const movable = manual || !kinds.length || failed
  const node = feed.node
  const width = node.videoWidth || node.naturalWidth,
    height = node.videoHeight || node.naturalHeight
  const scale = Math.min(1, 1440 / Math.max(width, height))
  const w = Math.round(width * scale),
    h = Math.round(height * scale)
  const [points, setPoints] = useState({})
  useEffect(() => {
    if (movable) return
    setScan('Preparing tracking…')
    let last = {},
      misses = {}
    return startTracking(
      node,
      kinds,
      (groups) => {
        const found = []
        for (const [kind, landmarks] of Object.entries(groups)) {
          if (!landmarks.length && last[kind]?.length && (misses[kind] ?? 0) < 2) {
            misses[kind] = (misses[kind] || 0) + 1
            continue
          }
          last[kind] = landmarks
          misses[kind] = 0
        }
        for (const kind of kinds) if (last[kind]?.length) found.push(kind)
        setPoints({ ...last })
        setScan(feed.still && found.length === kinds.length ? 'Photo fitted' : messageFor(kinds, found))
      },
      () => {
        fail(true)
        setManual(true)
      },
      feed.still,
    )
  }, [node, kinds, movable, feed.still, setManual])
  useEffect(() => {
    if (!manual) fail(false)
  }, [manual])
  useEffect(() => {
    if (movable) {
      setFit(manualAnchors(w, h))
      return
    }
    const groups = Object.entries(points).map(([k, pts]) => anchors(pts, k, w, h, finger))
    setFit((before) => stabilize(before, Object.assign({}, ...groups)))
  }, [points, w, h, finger, movable])
  useEffect(() => {
    const canvas = surface.current
    const g = canvas.getContext('2d')
    g.clearRect(0, 0, w, h)
    const hit = []
    parts.forEach((part, index) => {
      const positions = fit[part.type] || []
      for (const [side, at] of positions.entries()) {
        const key = movable && side ? index + '-' + side : index
        const pair = adjustments[index] || defaults
        const offset = adjustments[key] || defaults
        const target = transform(at, { ...pair, dx: offset.dx, dy: offset.dy }, w, h)
        const box = drawPart(g, part, target)
        hit.push({ ...box, index, key })
      }
    })
    boxes.current = hit
    canvas.dataset.pieces = String(hit.length)
    canvas.dataset.tracked = parts
      .filter((part) => fit[part.type]?.length)
      .map((part) => part.type)
      .join(' ')
  }, [fit, parts, adjustments, w, h, movable])
  function locate(event) {
    const rect = surface.current.getBoundingClientRect()
    const factor = Math.min(rect.width / w, rect.height / h)
    const x = (event.clientX - rect.left - rect.width / 2) / factor
    return {
      x: w / 2 + (feed.mirror ? -x : x),
      y: h / 2 + (event.clientY - rect.top - rect.height / 2) / factor,
    }
  }
  function begin(event) {
    const cursor = locate(event)
    const item = boxes.current.findLast(
      (b) =>
        Math.abs(b.x - cursor.x) <= Math.max(24, b.w * 0.57) &&
        Math.abs(b.y - cursor.y) <= Math.max(24, b.h * 0.57),
    )
    const index = item?.index ?? selected
    select(index)
    const key = item?.key ?? index
    drag.current = { ...cursor, key, initial: adjustments[key] || defaults }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function move(event) {
    if (!drag.current) return
    const { x, y, key, initial } = drag.current,
      pos = locate(event)
    adjust(key, { dx: initial.dx + (pos.x - x) / w, dy: initial.dy + (pos.y - y) / h })
  }
  return (
    <>
      <canvas
        ref={surface}
        className={'ar-layers' + (feed.mirror ? ' selfie' : '')}
        width={w}
        height={h}
        onPointerDown={begin}
        onPointerMove={move}
        onLostPointerCapture={() => (drag.current = null)}
        aria-label="Jewellery preview. Drag to move the selected piece."
      />
      <div className="ar-hint" role="status">
        {movable ? <Move /> : <ScanFace />}
        {failed
          ? 'Tracking unavailable. Drag to position the jewellery.'
          : movable
            ? 'Drag to position the design.'
            : scan}
      </div>
    </>
  )
}

function Studio({ p, combo, close }) {
  const look = wornWith(p.id)
  const [all, setAll] = useState(combo)
  const [source, change] = useState({ facing: 'user' })
  const video = useRef(null),
    image = useRef(null),
    picker = useRef(null)
  const feed = useInput(video, image, source, change)
  const [manual, setManual] = useState(false)
  const [parts, setParts] = useState([])
  const [selected, select] = useState(0)
  const [adjustments, update] = useState({})
  const [finger, setFinger] = useState(13)
  const [loadError, report] = useState(false)
  const active = parts[selected]
  const setting = adjustments[selected] || defaults
  const products = useMemo(
    () => (all && look ? look.pieces.map(({ id }) => byId.get(id)) : [p]),
    [p, all, look],
  )
  useEffect(() => {
    let cancelled = false
    setParts([])
    report(false)
    select(0)
    update({})
    Promise.all(products.map(prepare))
      .then((group) => {
        if (!cancelled) setParts(group.flat())
      })
      .catch(() => {
        if (!cancelled) report(true)
      })
    return () => {
      cancelled = true
    }
  }, [products])
  function setSource(next) {
    change(next)
    update({})
  }
  function adjust(index, values) {
    update((old) => ({ ...old, [index]: { ...defaults, ...old[index], ...values } }))
  }
  const error = feed.message || (source.paused ? 'Camera off. Resume when you’re ready.' : '')
  const ready = feed.node && active
  return (
    <Modal close={close} title="AR try-on" cls="ar-modal">
      <div className="ar-studio">
        <div className="ar-screen">
          <video
            className={'ar-input' + (feed.mirror ? ' selfie' : '')}
            hidden={!feed.node || feed.still}
            playsInline
            muted
            ref={video}
          />
          <img ref={image} alt="Your selected photo" className="ar-input" hidden={!feed.still} />
          {ready && (
            <Fitting
              key={source.file?.name || source.facing}
              {...{ feed, parts, selected, select, manual, setManual, adjustments, adjust, finger }}
            />
          )}
          {(!ready || loadError) && (
            <div className="ar-empty" role="status">
              {error ? <VideoOff /> : <Camera />}
              <p>
                {loadError
                  ? 'This design could not load. Close and reopen the preview.'
                  : error ||
                    (!feed.node ? 'Allow camera access to try on this design.' : 'Preparing your jewellery…')}
              </p>
              {error && (
                <button className="ar-gold" onClick={() => setSource({ facing: source.facing || 'user' })}>
                  {source.paused ? 'Resume camera' : 'Retry camera'}
                </button>
              )}
              <button className="ar-alternative" onClick={() => picker.current.click()}>
                Choose a photo
              </button>
            </div>
          )}
          {feed.node && (
            <div className="ar-tools">
              {!feed.still && (
                <button
                  title="Switch camera"
                  aria-label="Switch camera"
                  onClick={() => setSource({ facing: feed.mirror ? 'environment' : 'user' })}
                >
                  <SwitchCamera />
                </button>
              )}
              <button
                title="Choose a photo"
                aria-label="Choose a photo"
                onClick={() => picker.current.click()}
              >
                <ImagePlus />
              </button>
              <button
                title={feed.still ? 'Use camera' : 'Stop camera'}
                aria-label={feed.still ? 'Use camera' : 'Stop camera'}
                onClick={() => setSource(feed.still ? { facing: 'user' } : { paused: true })}
              >
                {feed.still ? <Camera /> : <VideoOff />}
              </button>
            </div>
          )}
          <input
            ref={picker}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            aria-label="Select a local photo"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) setSource({ file })
              e.target.value = ''
            }}
          />
        </div>
        <div className="ar-panel">
          <div className="kicker">Lalithaa · AR try-on</div>
          <h2>{all && look ? 'The ' + look.name + ' set' : p.name}</h2>
          {look && (
            <div className="ar-mode">
              <button aria-pressed={!all} onClick={() => setAll(false)}>
                Single piece
              </button>
              <button aria-pressed={all} onClick={() => setAll(true)}>
                Full set
              </button>
            </div>
          )}
          {parts.length > 1 && (
            <div className="ar-parts" aria-label="Adjust a piece">
              {parts.map((part, i) => (
                <button key={i} onClick={() => select(i)} aria-pressed={selected === i}>
                  <img src={media(part.p)} alt="" />
                  {label[part.type]}
                </button>
              ))}
            </div>
          )}
          {active && (
            <div className="ar-controls">
              <div className="ar-row">
                {parts.some((x) => x.tracker) ? (
                  <button
                    className="ar-link"
                    aria-pressed={manual}
                    onClick={() => {
                      setManual(!manual)
                      update({})
                    }}
                  >
                    {manual ? 'Use tracking' : 'Place manually'}
                  </button>
                ) : (
                  <span>Free placement</span>
                )}
                <button
                  className="ar-link"
                  onClick={() => {
                    update({})
                    setFinger(13)
                  }}
                >
                  <RotateCcw />
                  Reset
                </button>
              </div>
              {active.type === 'finger' && !manual && (
                <label className="ar-row">
                  Finger
                  <select aria-label="Finger" value={finger} onChange={(e) => setFinger(+e.target.value)}>
                    {[5, 9, 13, 17].map((id, i) => (
                      <option value={id} key={id}>
                        {['Index', 'Middle', 'Ring', 'Little'][i]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Size
                <input
                  aria-label="Size"
                  type="range"
                  min="35"
                  max="220"
                  step="1"
                  value={Math.round(setting.scale * 100)}
                  onChange={(e) => adjust(selected, { scale: +e.target.value / 100 })}
                />
                <output>{Math.round(setting.scale * 100)}%</output>
              </label>
              <label>
                Angle
                <input
                  aria-label="Angle"
                  type="range"
                  min="-180"
                  max="180"
                  value={setting.angle}
                  onChange={(e) => adjust(selected, { angle: +e.target.value })}
                />
                <output>{setting.angle}°</output>
              </label>
            </div>
          )}
          <p>Drag to adjust placement. This is a visual preview. Confirm your size in store.</p>
          <p className="ar-privacy">
            Your camera and photos stay on this device.{' '}
            <a href="https://goo.gle/mediapipe-privacy" target="_blank" rel="noreferrer">
              MediaPipe usage metrics
            </a>{' '}
            may go to Google.
          </p>
        </div>
      </div>
    </Modal>
  )
}

export function TryOn({ p, combo = false, compact = false }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={compact ? 'ar-short' : combo ? 'inline ar-combo' : 'cta outline ar-open'}
        aria-label={combo ? 'Try full set in AR' : 'Try on in AR'}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Camera />
        {compact ? 'AR' : combo ? 'Try full set in AR' : 'Try on in AR'}
      </button>
      {open && createPortal(<Studio {...{ p, combo }} close={() => setOpen(false)} />, document.body)}
    </>
  )
}
