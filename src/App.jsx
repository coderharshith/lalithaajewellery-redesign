import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Shop, Header, Footer } from './Shared'
import Home, { Campaign } from './Home'
import { categoryNames, infoLinks, getRoute, rates, byId } from './collection'
import { Catalog, Product } from './Catalog'
import Pages from './Pages'
import './pages.css'

const Showroom = lazy(() => import('./Showroom'))

function useRoute() {
  const [route, update] = useState(getRoute)
  useEffect(() => {
    history.scrollRestoration = 'manual'
    function change() {
      update(getRoute())
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    const design = route.slug === 'product' && byId.get(Number(route.id))
    document.title =
      (design?.name || categoryNames[route.slug] || infoLinks[route.slug] || 'A moment all her own') +
      ' · Lalithaa Jewellery'
  }, [route])
  return route
}
function Page({ route }) {
  const { slug, id } = route
  if (slug === 'home') return <Home />
  if (slug === 'product' && byId.has(Number(id))) return <Product p={byId.get(Number(id))} />
  if (Object.hasOwn(categoryNames, slug)) return <Catalog route={route} />
  if (slug === 'try-on') return <Campaign tryOn lookKey={route.params.get('look')} />
  if (slug === 'showroom')
    return (
      <Suspense fallback={<p className="section heading">Opening the showroom…</p>}>
        <Showroom route={route} />
      </Suspense>
    )
  return <Pages route={route} />
}

function initialSaved() {
  try {
    return JSON.parse(localStorage.getItem('lalithaa.saved')).filter((id) => byId.has(id))
  } catch {
    return []
  }
}

export default function App() {
  const route = useRoute()
  const [saved, setSaved] = useState(initialSaved)
  const [region, setRegion] = useState(rates[0])
  const [live, setLive] = useState(null)
  const rate = live?.id === region.id ? live : region
  const toggle = (id) =>
    setSaved((list) => (list.includes(id) ? list.filter((i) => i !== id) : [...list, id]))
  useEffect(() => {
    try {
      localStorage.setItem('lalithaa.saved', JSON.stringify(saved))
    } catch {
      /* browser storage disabled */
    }
  }, [saved])
  useEffect(() => {
    // Local concept builds show the dated sheet. The public feed accepts the jeweller's origin.
    if (!['www.lalithaajewellery.com', 'lalithaajewellery.com'].includes(location.hostname)) return
    const controller = new AbortController()
    fetch('https://api.lalithaajewellery.com/public/pricings/latest?state_id=' + region.id, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then(({ data }) => {
        if (data?.state_id !== region.id) return
        const prices = { ...region.prices }
        for (const key of Object.keys(prices)) {
          const item = data.prices[key]
          if (item?.price > 0 && item.rate_datetime >= prices[key][1])
            prices[key] = [item.price, item.rate_datetime]
        }
        setLive({ ...region, prices })
      })
      .catch(() => {
        /* Keep the dated rate sheet when the public feed is unavailable. */
      })
    return () => controller.abort()
  }, [region])
  return (
    <Shop.Provider value={{ saved, toggle, rate, setRegion }}>
      <Header route={route} />
      <main key={route.slug + route.id + route.params.toString()}>
        <Page route={route} />
      </main>
      {route.slug !== 'showroom' && <Footer />}
    </Shop.Provider>
  )
}
