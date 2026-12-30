import { useEffect, useState } from 'react'
import { stores, rates } from './collection'

// The addresses and map markers come from the jeweller's directory.
// One directory address is missing the postal code. See SHOWROOM.md for its source.
export const pinOf = (store) =>
  store.address.match(/\b\d{3}\s*\d{3}\b/)?.[0].replace(/\s/g, '') ||
  (store.slug === 'rajapalayam' ? '626117' : '')
export const phoneLink = (store) =>
  'tel:+91' + store.phone.split(/[,/]/)[0].replace(/\D/g, '').replace(/^0/, '')
export const storeTitle = (store) => store.name.replace(/^Chennai - /, '').replace('T.Nagar', 'T. Nagar')
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/bangalore/g, 'bengaluru')
    .replace(/[\s.,()-]/g, '')
export const inArea = (store, query) =>
  normalize(
    [
      store.name,
      store.address,
      pinOf(store),
      store.phone,
      rates.find((r) => r.code === store.state)?.name,
    ].join(' '),
  ).includes(normalize(query))
const radians = Math.PI / 180
function kilometres([lat, lng], [y, x]) {
  const h =
    Math.sin(((y - lat) * radians) / 2) ** 2 +
    Math.cos(lat * radians) * Math.cos(y * radians) * Math.sin(((x - lng) * radians) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)))
}
export function describeDistance(row) {
  if (row.same) return 'Same PIN'
  if (row.km === undefined) return ''
  if (row.km < 0.1) return 'Under 100 m'
  return (row.km < 10 ? row.km.toFixed(1) : Math.round(row.km)) + ' km'
}
export function nearby(centres, pin, position, region = '') {
  const start = position || centres[pin]
  if (!start) return []
  return stores
    .filter((store) => !region || store.state === region)
    .map((store) => {
      const marker = store.map.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
      const code = pinOf(store)
      const end = marker ? marker.slice(1).map(Number) : centres[code]
      if (!end) return null
      return { store, km: kilometres(start, end), same: pin === code, postal: !marker }
    })
    .filter(Boolean)
    .sort((a, b) => Number(b.same) - Number(a.same) || a.km - b.km)
}

// Only load the national index when a visitor actually starts a distance search.
export function useNearby(pin, position, region = '') {
  const [centres, setCentres] = useState(null)
  const [failed, setFailed] = useState(false)
  const active = !!position || /^[1-9][0-9]{5}$/.test(pin)
  useEffect(() => {
    if (!active || centres) return
    let live = true
    setFailed(false)
    import('./pin-centres.json')
      .then((module) => {
        if (live) setCentres(module.default)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [active, centres])
  return {
    loading: active && !centres && !failed,
    failure: active && failed,
    unknown: active && !!centres && !position && !centres[pin],
    results: active && centres ? nearby(centres, pin, position, region) : [],
  }
}
