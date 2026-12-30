import { createContext, useContext, useRef, useEffect, useState } from 'react'
import { ArrowRight, Heart, X, ArrowUpRight, Plus, Minus, Search, MapPin, Gem, Phone } from 'lucide-react'
import {
  primary,
  photo,
  href,
  format,
  infoLinks,
  helpline,
  media,
  localItems,
  mediaRoot,
  inCategory,
  products,
  matches,
  go,
  categoryNames,
  portal,
} from './collection'

export const Shop = createContext(null)
export const useShop = () => useContext(Shop)

export function ItemPhoto({ p, index = 0, zoom = false, thumbnail = false, ...props }) {
  const src =
    thumbnail && localItems.has(p.id) && !globalThis.lalithaaPhotos
      ? './cards/' + p.id + '.webp'
      : zoom && !index && p.zoom && p.id !== 2003
        ? 'https://media.lalithaajewellery.com/uploads/products/' + p.zoom
        : media(p, index)
  const [attempt, retry] = useState(null)
  const fallback = attempt?.src === src ? attempt.index : 0
  const alt = media(p, index)
  const sources = [
    ...new Set([
      src,
      alt,
      mediaRoot + p.media[index],
      'https://lalithaa-media.s3.ap-south-1.amazonaws.com/uploads/products/' + p.media[index],
      ...(!index && p.media[1] ? [media(p, 1)] : []),
    ]),
  ]
  if (!sources[fallback])
    return (
      <span className="photo-missing">
        <Gem />
        Photo unavailable
      </span>
    )
  return (
    <img
      key={sources[fallback]}
      src={sources[fallback]}
      decoding="async"
      alt={p.name}
      onError={() => retry({ src, index: fallback + 1 })}
      {...props}
    />
  )
}

export function Save({ p, text }) {
  const { saved, toggle } = useShop()
  const active = saved.includes(p.id)
  return (
    <button
      className={'save ' + (active ? 'selected' : '') + (text ? ' text' : '')}
      aria-label={(active ? 'Remove ' : 'Save ') + p.name}
      aria-pressed={active}
      onClick={() => toggle(p.id)}
    >
      <Heart fill={active ? 'currentColor' : 'none'} />
      {text && (active ? 'Saved' : 'Save design')}
    </button>
  )
}
export function ProductCard({ p }) {
  return (
    <article className="product-card">
      <a href={href('product/' + p.id)}>
        <div className="product-image">
          <ItemPhoto p={p} thumbnail loading="lazy" />
          <span className="product-view">
            View details <ArrowUpRight />
          </span>
        </div>
        <div className="product-label">
          <span>{p.type}</span>
          <span>{p.gross || p.net || p.code?.split(' / ')[0]}</span>
        </div>
        <h3>{p.name}</h3>
      </a>
      <Save p={p} />
    </article>
  )
}
export function Heading({ small, children, desc }) {
  return (
    <div className="heading">
      {small && <div className="eyeline">{small}</div>}
      <h1>{children}</h1>
      {desc && <p>{desc}</p>}
    </div>
  )
}

export function Modal({ close, title, children, cls = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    document.body.classList.add('locked')
    el.showModal()
    return () => {
      el.close()
      document.body.classList.remove('locked')
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'modal ' + cls}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-content">
        <button className="icon close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}

function SearchPanel({ close }) {
  const [q, query] = useState('')
  const options = q.trim() ? products.filter((p) => matches(p, q)).slice(0, 6) : []
  return (
    <Modal title="Search" close={close} cls="search-modal">
      <h2>Find a design</h2>
      <form
        className="search-form"
        onSubmit={(e) => {
          e.preventDefault()
          go('search', { q: q.trim() })
          close()
        }}
      >
        <Search />
        <input
          type="search"
          autoFocus
          aria-label="Search jewellery"
          placeholder="Search for jewellery or a product code"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        <button aria-label="Submit search">
          <ArrowRight />
        </button>
      </form>
      {q.trim() ? (
        <>
          {options.map((p) => (
            <a className="suggestion" key={p.id} href={href('product/' + p.id)} onClick={close}>
              <ItemPhoto p={p} thumbnail />
              <span>
                {p.name}
                <small>{p.code || p.type}</small>
              </span>
              <ArrowUpRight />
            </a>
          ))}
          {options.length ? (
            <a className="inline" onClick={close} href={href('search', { q })}>
              All results <ArrowRight />
            </a>
          ) : (
            <p>We couldn’t find that design. Try a metal, a style or the product code.</p>
          )}
        </>
      ) : (
        <>
          <h4>Popular searches</h4>
          <div className="quick-tags">
            {['Necklaces', 'Haarams', 'Gold bangles', 'Diamond rings', 'Silver coins', 'Pendants'].map(
              (s) => (
                <button key={s} onClick={() => query(s)}>
                  {s}
                </button>
              ),
            )}
          </div>
        </>
      )}
    </Modal>
  )
}

const services = [
  'showroom',
  'stores',
  'schemes',
  'rates',
  'investor-corner',
  'craftmanship',
  'about-us',
  'contact-us',
  'careers',
  'faq',
]
const marks = {
  gold: (
    <>
      <ellipse cx="17" cy="17" rx="9.5" ry="14" transform="rotate(36 17 17)" />
      <ellipse cx="17" cy="17" rx="6.4" ry="11.4" transform="rotate(36 17 17)" />
      <path d="m11 8 2 2m-6 5 3 1m11 9 2 2m.5-9 3 1" />
    </>
  ),
  silver: (
    <>
      <circle cx="17" cy="5" r="2.2" />
      <path d="M17 8C15 13 8 17 8 22a9 9 0 0 0 18 0c0-5-7-9-9-14Zm0 6c-1 3-5 6-5 8a5 5 0 0 0 10 0c0-2-4-5-5-8Z" />
    </>
  ),
  diamond: <path d="M2 13 9 5h16l7 8-15 16L2 13h30M9 5l2.5 8L17 5l5.5 8L25 5M11.5 13 17 29l5.5-16" />,
  platinum: (
    <>
      <path d="M12 9a11 11 0 1 0 10 0M10 6l3-4h8l3 4-7 7-7-7h14M14 11a8.2 8.2 0 1 0 6 0M14 6l3 7 3-7" />
    </>
  ),
}
function Mark({ metal }) {
  return (
    <svg
      className="metal-mark"
      aria-hidden="true"
      viewBox="0 0 34 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
    >
      {marks[metal]}
    </svg>
  )
}
const menus = Object.fromEntries(
  primary.map(([slug]) => {
    const items = products.filter((p) => inCategory(p, slug))
    const styles = [...new Map(items.map((p) => [p.kind, p.type]))].sort((a, b) => a[1].localeCompare(b[1]))
    return [slug, { samples: items.slice(0, 3), styles }]
  }),
)
function MetalPanel({ metal, close }) {
  const { samples, styles } = menus[metal]
  return (
    <div className="metal-card" key={metal} role="region" aria-label={categoryNames[metal] + ' preview'}>
      <div>
        <h3>{categoryNames[metal]}</h3>
        <button aria-label="Close collection" onClick={close}>
          <X />
        </button>
      </div>
      <section>
        {samples.map((p) => (
          <a href={href('product/' + p.id)} key={p.id}>
            <ItemPhoto p={p} thumbnail />
          </a>
        ))}
      </section>
      <nav>
        {styles.map(([type, name]) => (
          <a key={type} href={href(metal, { type })}>
            {name}
          </a>
        ))}
      </nav>
      <a className="inline" href={href(metal)}>
        All {categoryNames[metal].toLowerCase()} jewellery <ArrowRight />
      </a>
    </div>
  )
}
function DepartmentMenu({ close }) {
  const { rate } = useShop()
  const [open, expand] = useState('')
  const [price, time] = rate.prices.gold_22kt
  return (
    <Modal title="Menu" close={close} cls="side-menu">
      <a href="#/" className="menu-brand" onClick={close}>
        <img src={photo('logo.svg')} alt="Lalithaa home" />
      </a>
      <a className="menu-rate" href="#/rates" onClick={close}>
        <span>
          22K gold ·{' '}
          {new Date(time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>{' '}
        {format(price)}/g <ArrowUpRight />
      </a>
      <nav aria-label="Jewellery collections">
        {[...primary, ['bridal', 'Bridal'], ['collection', 'All jewellery']].map(([slug, title]) => (
          <div key={slug}>
            <div className="dept">
              {marks[slug] && <Mark metal={slug} />}
              <a onClick={close} href={href(slug)}>
                {title}
              </a>
              {menus[slug] && (
                <button
                  aria-label={title + ' styles'}
                  aria-expanded={open === slug}
                  onClick={() => expand(open === slug ? '' : slug)}
                >
                  {open === slug ? <Minus /> : <Plus />}
                </button>
              )}
            </div>
            {open === slug && (
              <div className="subdept">
                <div className="small-samples">
                  {menus[slug].samples.map((p) => (
                    <a href={href('product/' + p.id)} key={p.id} onClick={close}>
                      <ItemPhoto p={p} thumbnail />
                    </a>
                  ))}
                </div>
                {menus[slug].styles.map(([type, name]) => (
                  <a key={type} href={href(slug, { type })} onClick={close}>
                    {name}
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
      <div className="more-links">
        {services.map((slug) => (
          <a key={slug} href={href(slug)} onClick={close}>
            {infoLinks[slug]}
          </a>
        ))}
      </div>
    </Modal>
  )
}
export function Header({ route }) {
  const { saved } = useShop()
  const [panel, setPanel] = useState('')
  const [metal, peek] = useState('')
  const [scrolled, change] = useState(false)
  const [rail, showRail] = useState(true)
  const close = () => {
    setPanel('')
    peek('')
  }
  const home = ['home', 'try-on'].includes(route.slug)
  useEffect(() => {
    close()
    let opaque, visible, boundary
    function measure() {
      const journey = document.querySelector('.journey')
      boundary = journey ? journey.offsetHeight - journey.querySelector('.campaign').offsetHeight : 0
    }
    measure()
    const scroll = () => {
      const nextOpaque = home && scrollY > boundary + 2
      const nextVisible = scrollY < innerHeight * 0.23
      if (opaque !== nextOpaque) change((opaque = nextOpaque))
      if (visible !== nextVisible) {
        showRail((visible = nextVisible))
        if (!visible) peek('')
      }
    }
    scroll()
    const exit = (e) => {
      if (e.key === 'Escape') peek('')
    }
    if (home) window.addEventListener('scroll', scroll, { passive: true })
    const resize = () => {
      measure()
      scroll()
    }
    if (home) window.addEventListener('resize', resize)
    document.addEventListener('keydown', exit)
    return () => {
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', resize)
      document.removeEventListener('keydown', exit)
    }
  }, [route])
  return (
    <>
      <header className={'masthead' + (home ? ' overlay' : '') + (scrolled ? ' opaque' : '')}>
        <button className="open-menu" aria-label="Menu" onClick={() => setPanel('menu')}>
          <span aria-hidden="true" />
          <b>Menu</b>
        </button>
        <a
          className="signature"
          href="#/"
          aria-label="Lalithaa Jewellery home"
          onClick={() => scrollTo(0, 0)}
        >
          <img src={photo('logo.svg')} alt="Lalithaa" />
        </a>
        <nav className="quick-nav" aria-label="Quick links">
          <button onClick={() => setPanel('search')} aria-label="Search">
            <Search />
          </button>
          <a href="#/stores" aria-label="Our stores">
            <MapPin />
          </a>
          <a href="#/saved" aria-label={'Saved designs, ' + saved.length}>
            <Heart />
            {saved.length > 0 && <small>{saved.length}</small>}
          </a>
        </nav>
      </header>
      {route.slug === 'home' && rail && (
        <aside
          aria-label="Shop by metal"
          className="metals"
          onMouseLeave={() => peek('')}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) peek('')
          }}
        >
          <div>
            {primary.slice(0, 4).map(([slug, name]) => (
              <button
                key={slug}
                aria-expanded={metal === slug}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') peek(slug)
                }}
                onClick={(e) => {
                  if (metal === slug && e.pointerType === 'touch') peek('')
                  else peek(slug)
                }}
              >
                <Mark metal={slug} />
                {name}
              </button>
            ))}
          </div>
          {metal && <MetalPanel metal={metal} close={() => peek('')} />}
        </aside>
      )}
      {panel === 'menu' && <DepartmentMenu close={close} />}
      {panel === 'search' && <SearchPanel close={close} />}
    </>
  )
}
export function Footer() {
  const groups = [
    ['Jewellery', 'gold', 'silver', 'diamond', 'platinum', 'coins', 'bridal'],
    ['Customer care', 'faq', 'contact-us', 'ring-size-guide', 'bangle-size-guide', 'schemes', 'rates'],
    ['Lalithaa', 'about-us', 'craftmanship', 'stores', 'showroom', 'careers', 'investor-corner'],
  ]
  return (
    <footer>
      <div className="wide">
        <div className="footer-grid">
          <div className="foot-intro">
            <a href="#/">
              <img src={photo('logo.svg')} alt="Lalithaa" />
            </a>
            <a href={helpline}>
              <Phone /> +91 90999 99916
            </a>
            <a href={portal}>
              Scheme payment <ArrowUpRight />
            </a>
          </div>
          {groups.map(([name, ...links]) => (
            <div key={name}>
              <h3>{name}</h3>
              {links.map((link) => (
                <a key={link} href={href(link)}>
                  {infoLinks[link] || categoryNames[link]}
                </a>
              ))}
            </div>
          ))}
          <div>
            <h3>Stay connected</h3>
            <a href="https://www.instagram.com/lalithaajewellery_/">
              Instagram <ArrowUpRight />
            </a>
            <a href="https://www.facebook.com/Lalithaajewellerymartltd/">
              Facebook <ArrowUpRight />
            </a>
            <a href="https://www.youtube.com/c/LalithaaJewelleryMartPvtLtd">
              YouTube <ArrowUpRight />
            </a>
            <a href="https://play.google.com/store/apps/details?id=com.jilaba.lalithaschemeapp">
              Google Play <ArrowUpRight />
            </a>
            <a href="https://apps.apple.com/us/app/lalithaa-jewellery/id1672922854">
              App Store <ArrowUpRight />
            </a>
          </div>
        </div>
        <div className="copyright">
          <span>Lalithaa Jewellery Mart Ltd. · Redesign concept</span>
          <a href="#/privacy-policy">Privacy policy</a>
          <a href="#/terms-of-use">Terms of use</a>
        </div>
      </div>
    </footer>
  )
}
