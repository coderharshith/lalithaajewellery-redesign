import { useEffect, useRef, useState } from 'react'
import { photo } from './collection'
import previews from './scene-previews.json'
import './images.css'

// Keep one request alive per slot. A new design or angle gets its own state,
// so a late decode from a previous selection cannot replace the current one.
export function ImageAsset({ sources, ...props }) {
  return <ImageRequest key={sources[0]} sources={sources} {...props} />
}

function ImageRequest({ sources, svg, onSettled, unavailable, ...props }) {
  const [index, setIndex] = useState(0)
  const [decoded, setDecoded] = useState(null)
  const ref = useRef(null)
  const src = sources[index]
  const failed = !src
  const state = failed ? 'failed' : decoded === src ? 'ready' : 'pending'

  useEffect(() => {
    if (state === 'failed') {
      const reconnect = () => setIndex(0)
      window.addEventListener('online', reconnect)
      return () => window.removeEventListener('online', reconnect)
    }
    if (state === 'ready') return
    // Never time out native lazy requests waiting below the viewport.
    let timer, observer
    const start = () => {
      observer?.disconnect()
      timer = setTimeout(() => setIndex(index + 1), 15000)
    }
    if (props.loading === 'lazy' && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) start()
      })
      observer.observe(ref.current)
    } else start()
    return () => {
      observer?.disconnect()
      clearTimeout(timer)
    }
  }, [index, state, props.loading])

  useEffect(() => {
    if (state !== 'pending') onSettled?.(state)
  }, [state, onSettled])

  async function loaded(event) {
    const node = event.currentTarget
    try {
      await node.decode?.()
      if (node === ref.current) setDecoded(src)
    } catch {
      if (node === ref.current) setIndex(index + 1)
    }
  }
  if (failed && unavailable) return unavailable
  const Tag = svg ? 'image' : 'img'
  return (
    <Tag
      {...props}
      ref={ref}
      key={index}
      decoding="async"
      data-load={state}
      aria-busy={state === 'pending'}
      onLoad={loaded}
      onError={() => setIndex(index + 1)}
      {...(svg ? { href: src } : { src })}
    />
  )
}

export function sceneSources(name, mobile = false) {
  const original = photo(name + '.webp')
  if (globalThis.lalithaaPhotos) return [original]
  return [photo(name + (mobile ? '-mobile' : '') + '.avif'), original]
}

export function SceneImage({ name, mobile, enabled = true, ...props }) {
  return (
    <>
      <span
        className="scene-preview"
        aria-hidden="true"
        style={{ backgroundImage: 'url(' + previews[name] + ')' }}
      />
      {enabled && <ImageAsset sources={sceneSources(name, mobile)} {...props} />}
    </>
  )
}
