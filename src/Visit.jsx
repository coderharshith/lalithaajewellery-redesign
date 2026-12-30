import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  MapPin,
  Navigation,
  Play,
  X,
} from 'lucide-react'
import { stores, rates, href } from './collection'
import { SceneImage } from './Images'
import { describeDistance, storeTitle, useNearby } from './locations'
import './visit.css'

function Frontage() {
  const mount = useRef(null)
  useEffect(() => {
    const host = mount.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let gone = false,
      dispose
    // The storefront photo is already present. Start 3D after scrolling
    // settles, and skip it entirely when the visitor passes straight by.
    let timer
    function load() {
      clearTimeout(timer)
      timer = setTimeout(() => {
        observer.disconnect()
        window.removeEventListener('scroll', load)
        import('./Facade')
          .then(({ previewBuilding }) => {
            if (!gone) dispose = previewBuilding(host)
          })
          .catch(() => {
            /* The reference rendering remains available. */
          })
      }, 220)
    }
    const observer = new IntersectionObserver(([entry]) => {
      clearTimeout(timer)
      if (entry.isIntersecting) {
        window.addEventListener('scroll', load, { passive: true })
        load()
      } else window.removeEventListener('scroll', load)
    })
    observer.observe(host)
    return () => {
      gone = true
      clearTimeout(timer)
      window.removeEventListener('scroll', load)
      observer.disconnect()
      dispose?.()
    }
  }, [])
  return (
    <a href="#/showroom" className="frontage" aria-label="Enter the T. Nagar showroom in 3D">
      <SceneImage
        name="tnagar"
        alt="Evening rendering of Lalithaa Jewellery on Usman Road"
        loading="lazy"
      />
      <div className="frontage-model" ref={mount} aria-hidden="true" />
      <div className="frontage-caption">
        <div>
          <span className="caps">124 Usman Road</span>
          <h3>T. Nagar, Chennai</h3>
        </div>
        <span className="walk-link">
          <i>
            <Play fill="currentColor" />
          </i>
          3D tour
        </span>
      </div>
    </a>
  )
}
const chennai = [
  stores[1],
  stores[2],
  ...stores.filter((s) => s.name.startsWith('Chennai -') && !s.name.includes('T.Nagar')),
]
const regions = [
  { code: 'chennai', name: 'Chennai branches', list: chennai },
  ...rates.map(({ code, name }) => ({ code, name, list: stores.filter((s) => s.state === code) })),
]
export default function Visit() {
  const [value, setValue] = useState('')
  const [position, locate] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [area, browse] = useState(regions[0])
  const [page, showPage] = useState(0)
  const request = useRef(0),
    input = useRef(null)
  const pin = value.replace(/\s/g, '')
  const { loading, unknown, results, failure } = useNearby(pin, position)
  useEffect(
    () => () => {
      request.current++
    },
    [],
  )
  function edit(text) {
    request.current++
    showPage(0)
    setValue(text)
    locate(null)
    setBusy(false)
    setError('')
  }
  function submit(e) {
    e.preventDefault()
    if (position || busy) return
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      setError('Enter a six-digit Indian PIN code.')
      input.current.focus()
    } else if (results.length) {
      e.currentTarget.closest('section').querySelector('.branch-info')?.focus()
    }
  }
  function useLocation() {
    edit('')
    const token = request.current
    const fail = () => {
      if (token !== request.current) return
      setError('Location unavailable. Enter your PIN code instead.')
      setBusy(false)
    }
    if (!navigator.geolocation) return fail()
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (token !== request.current) return
        locate([coords.latitude, coords.longitude])
        setBusy(false)
      },
      fail,
      { timeout: 10000, maximumAge: 300000 },
    )
  }
  const message =
    error ||
    (pin && (!/^\d+$/.test(pin) || pin.length > 6 || pin[0] === '0')
      ? 'Enter a six-digit Indian PIN code.'
      : '') ||
    (busy
      ? 'Finding your location…'
      : loading
        ? 'Checking nearby branches…'
        : failure
          ? 'PIN lookup unavailable. Browse all branches below.'
          : unknown
            ? 'We couldn’t find this PIN. Check the number or browse all branches.'
            : '')
  const showResults = results.length > 0
  const branches = showResults ? results : area.list.map((store) => ({ store }))
  const list = branches.slice(page * 3, page * 3 + 3)
  const total = Math.ceil(branches.length / 3)
  return (
    <section className="branch-visit" aria-label="Visit a Lalithaa showroom">
      <Frontage />
      <div className="branch-finder">
        <div className="caps prelude">
          <i />
          Visit Lalithaa
        </div>
        <h2>
          Find a <em>showroom</em>
        </h2>
        <form className="pin-form" onSubmit={submit} noValidate>
          <MapPin />
          <input
            ref={input}
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="Enter your PIN code"
            aria-label="Your six-digit PIN code"
            value={value}
            onChange={(e) => edit(e.target.value)}
            aria-invalid={!!error || unknown}
            aria-describedby="visit-feedback"
          />
          {(value || position) && (
            <button
              type="button"
              aria-label="Clear location"
              onClick={() => {
                edit('')
                input.current.focus()
              }}
            >
              <X />
            </button>
          )}
          <button className="find-pin" type="submit" aria-label="Find nearest branches">
            <ArrowRight />
          </button>
        </form>
        <div className="branch-sub">
          {showResults ? (
            <span className="caps" aria-live="polite">
              {position ? 'Near you' : 'Near ' + pin}
            </span>
          ) : (
            <label className="region-label caps">
              {area.name} <ChevronDown />
              <select
                aria-label="Browse branches by region"
                value={area.code}
                onChange={(e) => {
                  edit('')
                  browse(regions.find((a) => a.code === e.target.value))
                }}
              >
                {regions.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.name} ({a.list.length})
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" disabled={busy} onClick={useLocation}>
            <LocateFixed />
            Use my location
          </button>
        </div>
        <div role="status" id="visit-feedback">
          {message}
        </div>
        <div className="visit-results" aria-live="polite">
          {list.map((row) => {
            const s = row.store
            return (
              <div className="branch-line" key={s.slug}>
                <a href={href('stores/' + s.slug)} className="branch-info">
                  <div>
                    <h3>{storeTitle(s)}</h3>
                    {row.km !== undefined && <span>{describeDistance(row)}</span>}
                  </div>
                  <p>
                    {s.address}
                    {s.slug === 'rajapalayam' ? ', Rajapalayam – 626117' : ''}
                  </p>
                </a>
                <a
                  className="direct-store"
                  href={s.map}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={'Directions to ' + s.name}
                  title="Directions"
                >
                  <Navigation />
                </a>
              </div>
            )
          })}
        </div>
        {results.length > 0 && (
          <p className="distance-note">
            Approximate straight-line distances from {position ? 'your location' : 'the PIN centre'}.
            {list.some((row) => row.postal) && ' Some branches use postal areas.'}
          </p>
        )}
        <div className="branch-bottom">
          <a className="all-branches" href="#/stores">
            View all {stores.length} branches <ArrowUpRight />
          </a>
          {total > 1 && (
            <div className="visit-pagination">
              <button aria-label="Previous branches" disabled={page === 0} onClick={() => showPage(page - 1)}>
                <ChevronLeft />
              </button>
              <span aria-label={'Page ' + (page + 1) + ' of ' + total}>
                {page + 1} / {total}
              </span>
              <button
                aria-label="Next branches"
                disabled={page + 1 === total}
                onClick={() => showPage(page + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
