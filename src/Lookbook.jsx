import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { byId, href } from './collection'
import { ImageAsset, SceneImage, sceneSources } from './Images'
import previews from './scene-previews.json'
import { looks } from './looks'
import { ItemPhoto, Save } from './Shared'
import { TryOn } from './ar/TryOn'
import Magnifier from './Magnifier'
import './lookbook.css'

const designLink = (id) => href('product/' + id)

function PieceLinks({ look, imageId, show, dismiss, close, active }) {
  const prefix = useId()
  return (
    <>
      <defs>
        <linearGradient id={prefix + 'beam'} x1="0" y1="1" x2="0.09" y2="0">
          <stop offset="0" stopColor="#fff1ac" stopOpacity="0" />
          <stop offset=".5" stopColor="#fffce4" stopOpacity=".95" />
          <stop offset="1" stopColor="#ffd878" stopOpacity="0" />
        </linearGradient>
        {look.pieces.map(({ id, paths }) => (
          <clipPath key={id} id={prefix + id}>
            {paths.map((d) => (
              <path key={d} d={d} />
            ))}
          </clipPath>
        ))}
      </defs>
      <g aria-hidden="true" clipPath={'url(#' + prefix + look.pieces[0].id + ')'}>
        <rect className="clasp-beam" width="1774" height="124" fill={'url(#' + prefix + 'beam)'} />
      </g>
      {look.pieces.map(({ id, paths }) => {
        const p = byId.get(id)
        return (
          <a
            key={id}
            className="worn-piece"
            href={designLink(id)}
            aria-label={p.name + ' · ' + p.code}
            onFocus={(e) => {
              if (e.currentTarget.matches(':focus-visible')) show(p, e.currentTarget.querySelector('path'))
            }}
            onBlur={close}
          >
            {active === id && (
              <g className="gold-light" aria-hidden="true">
                <g clipPath={'url(#' + prefix + id + ')'}>
                  <use href={'#' + imageId} />
                  <rect width="1774" height="130" fill={'url(#' + prefix + 'beam)'} />
                </g>
              </g>
            )}
            {paths.map((d) => (
              <path
                key={d}
                d={d}
                fill="transparent"
                stroke="transparent"
                onPointerEnter={(e) => show(p, e.currentTarget)}
                onPointerMove={(e) => {
                  // A new portrait can appear under a stationary pointer after navigation.
                  if (active !== id && e.pointerType === 'mouse') show(p, e.currentTarget)
                }}
                onPointerLeave={dismiss}
              />
            ))}
          </a>
        )
      })}
    </>
  )
}

export function Portrait({ look, prepared, mobile }) {
  const first = useRef(look)
  const [firstState, setFirstState] = useState('pending')
  const [tag, setTag] = useState(null)
  const prefix = useId()
  const timer = useRef()
  const cancel = () => clearTimeout(timer.current)
  const close = () => {
    cancel()
    setTag(null)
  }
  const dismiss = () => {
    cancel()
    timer.current = setTimeout(close, 230)
  }
  useEffect(() => {
    if (!tag) return
    const reset = () => setTag(null)
    const escape = (e) => {
      if (e.key === 'Escape') reset()
    }
    window.addEventListener('keydown', escape)
    window.addEventListener('resize', reset)
    window.addEventListener('scroll', reset)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('keydown', escape)
      window.removeEventListener('resize', reset)
      window.removeEventListener('scroll', reset)
    }
  }, [tag])
  function show(item, shape) {
    cancel()
    const target = shape.getBoundingClientRect()
    const stage = shape.closest('.campaign').getBoundingClientRect()
    // Keep the neck label beside the pendant, clear of both earrings.
    const neck = look.pieces[0].id === item.id
    const above = target.top - stage.top > 160
    let x = target.left - stage.left + target.width / 2
    let y = (above ? target.top : target.bottom) - stage.top
    let placement = above ? 'above' : 'below'
    if (neck && target.left - stage.left > 310) {
      placement = 'beside'
      x = target.left - stage.left - 156
      y = target.top - stage.top + target.height * 0.56
    } else if (neck) {
      placement = 'below'
      y = target.bottom - stage.top
    } else if (item.kind === 'drops') {
      x += shape === shape.parentNode.querySelector('path') ? -92 : 92
    }
    setTag({ item, x, y, placement })
  }
  const piece = look.pieces.find((piece) => piece.id === tag?.item.id)
  return (
    <>
      <div className="film-layer clasp">
        <div className="portrait-camera">
          <div className="portrait-edges">
            <SceneImage name="atelier" mobile={mobile} enabled={prepared > 0} fetchPriority="low" alt="" />
          </div>
          <svg
            className="look-frame"
            viewBox="0 0 1774 887"
            role="group"
            aria-label={look.name + ' set. Select the necklace, earrings or bangles to view a design.'}
          >
            <g className="portrait-preview" aria-hidden="true">
              <image href={previews[look.image.split('.')[0]]} width="1774" height="887" />
            </g>
            {prepared > 0 &&
              looks
                .filter(
                  (option) =>
                    option === first.current ||
                    option === look ||
                    (prepared === 2 && firstState !== 'pending'),
                )
                .map((option) => (
                  <ImageAsset
                    svg
                    key={option.key}
                    id={prefix + option.key}
                    aria-hidden="true"
                    sources={sceneSources(option.image.split('.')[0], mobile)}
                    onSettled={option === first.current ? setFirstState : undefined}
                    width="1774"
                    height="887"
                    className={look === option ? 'worn' : ''}
                  />
                ))}
            <PieceLinks
              look={look}
              imageId={prefix + look.key}
              active={piece?.id}
              show={show}
              dismiss={dismiss}
              close={close}
            />
          </svg>
        </div>
        <Magnifier key={look.key} portrait kind={byId.get(look.pieces[0].id).kind} />
      </div>
      {piece && (
        <a
          className={'piece-tag ' + tag.placement}
          href={designLink(piece.id)}
          tabIndex={-1}
          style={{ '--x': tag.x + 'px', top: tag.y }}
          onPointerEnter={cancel}
          onPointerLeave={dismiss}
        >
          <ItemPhoto p={tag.item} thumbnail alt="" />
          <span>
            {tag.item.name}
            <small>{tag.item.code} · View piece</small>
          </span>
          <ArrowUpRight />
        </a>
      )}
    </>
  )
}

export function LookPicker({ look, choose }) {
  const p = byId.get(look.pieces[0].id)
  const style = p.kind === 'haaram' ? 'haram' : 'necklace'
  return (
    <div className="end-copy film-copy">
      <div className="caps prelude">
        <i />
        Shop the look
      </div>
      <h2 aria-live="polite" aria-atomic="true">
        The {look.name} <br />
        <em>{style}</em>
      </h2>
      <div className="wear-actions">
        <a href={designLink(p.id)} className="hero-link">
          View {style} <ArrowUpRight />
        </a>
        <Save p={p} />
        <TryOn p={p} combo compact />
      </div>
      <div className="look-tray" role="group" aria-label="Try on a jewellery set">
        {looks.map((option, index) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={look === option}
            aria-label={'Try on the ' + option.name + ' set'}
            onClick={() => choose(option)}
          >
            <span style={{ '--left': -(index % 2) * 100 + '%', '--top': index < 2 ? '0%' : '-100%' }}>
              <SceneImage name="look-boxes-preview" alt="" fetchPriority="low" />
            </span>
            {option.name}
          </button>
        ))}
      </div>
      <div className="piece-list">
        {look.pieces.map(({ id }, i) => (
          <a key={id} href={designLink(id)}>
            {[style, 'earrings', 'bangles'][i]} <ArrowUpRight />
          </a>
        ))}
      </div>
    </div>
  )
}
