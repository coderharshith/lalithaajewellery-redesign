import { useRef, useLayoutEffect, useState, useCallback } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Play, Pause, RotateCcw, ChevronDown } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { href, products, localItems, primary } from './collection'
import { SceneImage } from './Images'
import { ProductCard } from './Shared'
import { sceneAt, follow } from './story.js'
import { startRenderer } from './filmRenderer'
import './home.css'
import { Portrait, LookPicker } from './Lookbook'
import { looks } from './looks'
import Visit from './Visit'

gsap.registerPlugin(ScrollTrigger)
const phoneQuery = '(max-width: 740px)'
const chapters = ['The invitation', 'The unveiling', 'The first touch', 'The finishing touch']

function direct(stage, journey, tryOn, setPlaying, startWorn, restoreNagash, prepare) {
  const el = (s) => stage.querySelector(s)
  const opening = el('.opening'),
    film = el('.scene3d'),
    box = el('.case-still'),
    camera = el('.portrait-camera'),
    clasp = el('.clasp'),
    flare = el('.light-leak')
  const title = el('.intro-copy'),
    end = el('.end-copy'),
    base = el('.film-controls'),
    now = el('.current-shot'),
    line = el('.progress i')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const phone = matchMedia(phoneQuery)
  let render, destroy, playback, frame
  let progress = tryOn && (reduce || startWorn) ? 1 : 0
  let target = progress,
    previous = 0,
    prepared = tryOn ? 2 : 0
  let length = journey.clientHeight - stage.clientHeight
  const reveal = (node, t) => {
    node.style.opacity = t
    const inert = t < 0.55
    if (node.inert !== inert) node.inert = inert
  }
  function paint(p) {
    progress = p
    // A fast scroll can outrun the first photo. Start the next shots immediately
    // in that case, without waiting for the opening decode.
    const needed = p > 0.46 ? 2 : p > 0.012 ? 1 : 0
    if (needed > prepared) {
      prepared = needed
      prepare(needed)
    }
    const v = sceneAt(p, reduce)
    flare.classList.toggle('pendant-light', p > 0.5)
    flare.style.opacity = v.glint
    opening.style.opacity = v.opening
    film.style.opacity = render ? v.box : 0
    box.style.opacity = render ? 0 : v.box
    // Keep the last lift frame ready even after a jump straight to the portrait.
    if (render && (v.box > 0 || v.portrait)) render(v.time)
    // Keep the selected set through the entire reverse shot. Switch back
    // to the story necklace only once the portrait is completely hidden.
    if (!v.portrait && Number(clasp.style.opacity)) restoreNagash()
    clasp.style.opacity = v.portrait
    if (v.portrait) camera.style.setProperty('--near', 1 - v.finish)
    reveal(title, v.title)
    reveal(end, v.end)
    if (!reduce) {
      opening.style.transform = 'scale(' + (1 + v.intro * 0.135) + ')'
      title.style.transform = 'translate3d(0,' + -v.intro * 29 + 'px,0)'
      end.style.transform = 'translate3d(0,' + (1 - v.finish) * 24 + 'px,0)'
    }
    if (stage.dataset.worn !== String(v.worn)) {
      stage.dataset.worn = String(v.worn)
      clasp.inert = !v.worn
    }
    line.style.transform = 'scaleX(' + p + ')'
    base.classList.toggle('started', v.started)
    base.classList.toggle('finished', v.finished)
    if (now.textContent !== chapters[v.chapter]) now.textContent = chapters[v.chapter]
  }
  // Native scroll remains in charge of the page. Only the shot follows the
  // latest scroll position, with no animation loop once it has caught up.
  function step(time) {
    frame = null
    paint(follow(progress, target, Math.max(1, time - previous)))
    previous = time
    if (progress !== target) frame = requestAnimationFrame(step)
  }
  function cancelStep() {
    cancelAnimationFrame(frame)
    frame = null
  }
  function scrub(p) {
    if (playback || (phone.matches && p === progress && !frame)) return
    target = p
    if (reduce || p === 0 || p === 1 || Math.abs(p - progress) > 0.24) {
      cancelStep()
      paint(p)
    } else if (!frame && progress !== p) {
      previous = performance.now() - 8
      frame = requestAnimationFrame(step)
    }
  }
  function seek(p) {
    cancelStep()
    if (!tryOn) window.scrollTo({ top: length * p, behavior: 'instant' })
    paint(p)
  }
  function stop() {
    if (!playback) return
    playback.kill()
    playback = null
    setPlaying(false)
  }
  function startScene() {
    if (reduce || destroy) return
    destroy = startRenderer(film, camera, (seekFrame) => {
      // A visitor may scroll before WebGL is ready. Blend the model into
      // the fallback at the current position instead of snapping back to zero.
      const arriving = seekFrame && +box.style.opacity > 0
      render = seekFrame
      paint(progress)
      if (arriving && film.animate) {
        const options = { duration: 220, easing: 'ease-out' }
        box.animate([{ opacity: film.style.opacity }, { opacity: 0 }], options)
        film.animate([{ opacity: 0 }, { opacity: film.style.opacity }], options)
      }
      if (tryOn && !startWorn && !playback && progress === 0) toggle()
    })
  }
  function toggle() {
    if (playback) return stop()
    if (progress > 0.98) seek(0)
    if (reduce) return seek(1)
    cancelStep()
    startScene()
    const clock = { t: progress }
    setPlaying(true)
    playback = gsap.to(clock, {
      t: 1,
      duration: (tryOn ? 8 : 12) * (1 - progress),
      ease: 'none',
      onUpdate: () => seek(clock.t),
      onComplete: () => {
        playback = null
        setPlaying(false)
      },
    })
  }
  // The homepage starts at y=0. On narrow screens use the browser's native
  // scroll position without refreshing a ScrollTrigger as the toolbar moves.
  let trigger, width, height
  function readPhoneScroll() {
    scrub(Math.max(0, Math.min(1, window.scrollY / length)))
  }
  function measurePhone() {
    if (!phone.matches) return
    // Ignore small height-only changes. Rotation, split view and larger
    // resizes still remeasure the CSS small viewport before the next paint.
    if (width === innerWidth && Math.abs(innerHeight - height) <= Math.min(160, height * 0.22)) return
    width = innerWidth
    height = innerHeight
    journey.style.removeProperty('--phone-vh')
    journey.style.setProperty('--phone-vh', stage.clientHeight / 100 + 'px')
    length = journey.clientHeight - stage.clientHeight
    readPhoneScroll()
  }
  function unbindScroll() {
    trigger?.kill()
    trigger = null
    removeEventListener('scroll', readPhoneScroll)
    removeEventListener('resize', measurePhone)
    journey.style.removeProperty('--phone-vh')
    width = undefined
  }
  function bindScroll() {
    unbindScroll()
    if (phone.matches) {
      measurePhone()
      addEventListener('scroll', readPhoneScroll, { passive: true })
      addEventListener('resize', measurePhone)
    } else {
      trigger = ScrollTrigger.create({
        trigger: journey,
        start: 'top top',
        end: () => {
          length = journey.clientHeight - stage.clientHeight
          return '+=' + length
        },
        onUpdate: ({ progress: p }) => scrub(p),
        onRefresh: ({ progress: p }) => scrub(p),
      })
    }
  }
  if (!tryOn) {
    bindScroll()
    phone.addEventListener('change', bindScroll)
  }
  function interrupt(e) {
    if (!playback) return
    if (e.type === 'pointerdown' && stage.contains(e.target)) {
      // A tap on Pause must reach its click handler exactly once. Elsewhere
      // release autoplay before the first touchmove can compete with seek().
      if (tryOn || !phone.matches || e.pointerType !== 'touch' || e.target.closest('.play, .replay')) return
    }
    if (
      e.type !== 'keydown' ||
      ['ArrowDown', 'ArrowUp', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)
    )
      stop()
  }
  const events = ['wheel', 'touchmove', 'keydown', 'pointerdown']
  events.forEach((name) => addEventListener(name, interrupt, { passive: true }))
  paint(progress)
  // Yield the first paint to the hero photograph before starting WebGL.
  let load
  if (!reduce && !startWorn)
    load = requestAnimationFrame(() => {
      load = requestAnimationFrame(startScene)
    })
  return {
    toggle,
    skip() {
      stop()
      seek(progress > 0.93 ? 0 : 1)
    },
    reset() {
      stop()
      seek(0)
      toggle()
    },
    dispose() {
      cancelStep()
      cancelAnimationFrame(load)
      if (!tryOn) {
        phone.removeEventListener('change', bindScroll)
        unbindScroll()
      }
      playback?.kill()
      destroy?.()
      events.forEach((name) => removeEventListener(name, interrupt))
    },
  }
}

export function Campaign({ tryOn = false, lookKey }) {
  const film = useRef(null),
    section = useRef(null),
    stage = useRef(null)
  const [playing, play] = useState(false)
  const initial = looks.find((option) => option.key === lookKey)
  const [prepared, prepare] = useState(tryOn ? 2 : 0)
  const [mobile] = useState(() => matchMedia(phoneQuery).matches)
  const warmStory = useCallback(() => prepare((level) => Math.max(level, 1)), [])
  const [look, choose] = useState(initial ?? looks[0])
  useLayoutEffect(() => {
    film.current = direct(
      stage.current,
      section.current,
      tryOn,
      play,
      !!initial,
      () => choose(looks[0]),
      prepare,
    )
    return () => film.current.dispose()
  }, [tryOn, initial])
  return (
    <div ref={section} className={'journey' + (tryOn ? ' preview-on' : '')}>
      <section className="campaign" aria-label="The Nagash necklace story" ref={stage}>
        <div className="film-layer opening">
          <SceneImage
            name="palace"
            mobile={mobile}
            onSettled={warmStory}
            fetchPriority="high"
            alt="A woman rests her hand on a peacock velvet jewellery case."
          />
        </div>
        <div className="film-layer case-still">
          <SceneImage
            name="velvetcase-preview"
            fetchPriority="low"
            alt="She opens the case and takes the gold necklace in both hands."
          />
        </div>
        <div className="scene3d" aria-hidden="true" />
        <Portrait look={look} prepared={prepared} mobile={mobile} />
        <div className="film-shade" />
        <div className="light-leak" />
        <div className="intro-copy film-copy">
          <div className="caps prelude">
            <svg
              className="lotus"
              viewBox="0 0 54 30"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.15"
              aria-hidden="true"
            >
              <path d="M27 26 Q13 18 27 2 Q41 18 27 26Z M27 26 Q12 26 10 8 Q17 9 21 14 M27 26 Q42 26 44 8 Q37 9 33 14 M27 26 Q9 29 2 16 Q9 16 13 19 M27 26 Q45 29 52 16 Q45 16 41 19" />
              <path
                fill="currentColor"
                stroke="none"
                d="M27 12L29 17 27 22 25 17Z M16 2L17.5 4 16 6 14.5 4Z M38 2L39.5 4 38 6 36.5 4Z"
              />
            </svg>
            The Temple Collection
          </div>
          <h1>
            A moment <br />
            <em>all her own.</em>
          </h1>
          <a className="hero-link" href={href('gold', { type: 'necklaces' })}>
            Explore collection <ArrowUpRight />
          </a>
        </div>
        <LookPicker look={look} choose={choose} />
        <div className="film-controls">
          <button className="caps discover" onClick={() => film.current.skip()}>
            <ArrowDown />
            <span>Scroll to reveal</span>
          </button>
          <div className="progress">
            <span className="caps current-shot" />
            <i />
          </div>
          <button className="caps play" onClick={() => film.current.toggle()}>
            <span className="play-icon">{playing ? <Pause /> : <Play />}</span>
            {playing ? 'Pause' : 'Play story'}
          </button>
          <button className="caps replay" onClick={() => film.current.reset()}>
            <RotateCcw /> Replay
          </button>
        </div>
      </section>
    </div>
  )
}
const families = [
  ['necklaces', 'Necklaces'],
  ['bangles', 'Bangles'],
  ['rings', 'Rings'],
  ['drops', 'Drops'],
  ['haaram', 'Haarams'],
  ['chains', 'Chains'],
]
const types = [...new Map(products.map((p) => [p.kind, p.type]))].sort((a, b) => a[1].localeCompare(b[1]))
function Collection() {
  const [style, select] = useState('necklaces'),
    [count, limit] = useState(8)
  const results = products
    .filter((p) => p.kind === style)
    .sort((a, b) => Number(localItems.has(b.id)) - Number(localItems.has(a.id)))
  const grid = useRef(null)
  function change(s, scroll = true) {
    select(s)
    limit(8)
    if (scroll)
      grid.current.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
      })
  }
  return (
    <section className="selection">
      <div className="wide">
        <div className="styles-intro">
          <span className="caps prelude">
            <i />
            The collections
          </span>
          <h2>
            Jewellery by <em>style</em>
          </h2>
        </div>
        <div className="arches">
          {families.map(([key, label], i) => (
            <button key={key} aria-pressed={style === key} onClick={() => change(key)}>
              <span>
                <i style={{ '--left': -(i % 3) * 100 + '%', '--top': i < 3 ? '0%' : '-100%' }}>
                  <SceneImage name="edits" loading="lazy" alt="" />
                </i>
              </span>
              <h3>{label}</h3>
            </button>
          ))}
        </div>
        <nav className="metal-links">
          {primary.slice(0, 5).map(([slug, name]) => (
            <a key={slug} href={href(slug)} className="caps">
              {name}
            </a>
          ))}
        </nav>
      </div>
      <div className="style-gallery" ref={grid}>
        <div className="wide">
          <div className="section-head">
            <div>
              <span className="kicker">{results.length} designs</span>
              <h2>{results[0].type}</h2>
            </div>
            <label className="style-select">
              <select
                aria-label="Jewellery type"
                value={style}
                onChange={(e) => change(e.target.value, false)}
              >
                {types.map(([key, type]) => (
                  <option key={key} value={key}>
                    {type}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
          </div>
          <div className="product-grid" key={style}>
            {results.slice(0, count).map((p) => (
              <ProductCard p={p} key={p.id} />
            ))}
          </div>
          <div className="gallery-links">
            {count < results.length && (
              <button className="cta" onClick={() => limit(count + 12)}>
                Show more designs
              </button>
            )}
            <a className="inline" href="#/collection">
              All jewellery <ArrowRight />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
export default function Home() {
  return (
    <>
      <Campaign />
      <Collection />
      <Visit />
    </>
  )
}
