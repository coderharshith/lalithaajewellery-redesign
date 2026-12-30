import { useState } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  Expand,
  MapPin,
  Phone,
  Box,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react'
import {
  products,
  inCategory,
  matches,
  href,
  categoryNames,
  photo,
  official,
  titleCase,
  helpline,
  featureIds,
  byId,
} from './collection'
import { wornWith } from './looks'
import Magnifier from './Magnifier'
import { TryOn } from './ar/TryOn'
import { ProductCard, Heading, Modal, ItemPhoto, Save, useShop } from './Shared'

const count = 16
export function Catalog({ route }) {
  const { slug, params } = route
  const { saved } = useShop()
  const [limit, more] = useState(count)
  const [type, choose] = useState(params.get('type') || '')
  const [metal, setMetal] = useState(params.get('metal') || '')
  const [sort, sortBy] = useState('new')
  const [purity, setPurity] = useState('')
  const [q, search] = useState(params.get('q') || '')
  const [weight, setWeight] = useState('')
  const items =
    slug === 'saved' ? saved.map((id) => byId.get(id)) : products.filter((p) => inCategory(p, slug))
  const types = [...new Map(items.map((p) => [p.kind, p.type]))].sort((a, b) => a[1].localeCompare(b[1]))
  const metals = [...new Set(items.map((p) => p.cat))]
  const purities = [...new Set(items.map((p) => p.purity?.trim()).filter(Boolean))]
  const results = items.filter(
    (p) =>
      (!q || matches(p, q)) &&
      (!metal || p.cat === metal) &&
      (!type || type === p.kind) &&
      (!purity || purity === p.purity?.trim()) &&
      (!weight || parseFloat(p.gross || p.net) <= +weight),
  )
  if (sort === 'light')
    results.sort((a, b) => (parseFloat(a.gross) || Infinity) - (parseFloat(b.gross) || Infinity))
  if (sort === 'heavy') results.sort((a, b) => (parseFloat(b.gross) || 0) - (parseFloat(a.gross) || 0))
  if (sort === 'new') results.sort((a, b) => b.id - a.id)
  const refresh = (fn) => (e) => {
    more(count)
    fn(e.target.value)
  }
  const reset = () => {
    more(count)
    choose('')
    setMetal('')
    search('')
    setWeight('')
    setPurity('')
    sortBy('new')
  }
  return (
    <div className="wide page">
      <Heading
        small="The collection"
        desc={
          slug === 'engraving'
            ? 'Choose a pendant to preview an inscription. Your showroom can confirm lettering and placement.'
            : slug === 'saved'
              ? 'Keep your favourites together on this device and bring them to a showroom.'
              : null
        }
      >
        {categoryNames[slug]}
      </Heading>
      {slug === 'bridal' && (
        <div className="bridal-banner">
          <img src={photo('bridal.png')} alt="Bridal collection" />
          <h2>
            For the day you say <em>yes.</em>
          </h2>
        </div>
      )}
      {items.length > 0 && (
        <div className="filters">
          <SlidersHorizontal />
          <input
            type="search"
            aria-label="Filter designs"
            value={q}
            placeholder="Name or product code"
            onChange={refresh(search)}
          />
          {types.length > 1 && (
            <select aria-label="Jewellery type" value={type} onChange={refresh(choose)}>
              <option value="">All styles</option>
              {types.map(([s, n]) => (
                <option key={s} value={s}>
                  {n}
                </option>
              ))}
            </select>
          )}
          {metals.length > 1 && (
            <select aria-label="Collection" value={metal} onChange={refresh(setMetal)}>
              <option value="">All collections</option>
              {metals.map((s) => (
                <option key={s} value={s}>
                  {titleCase(s)}
                </option>
              ))}
            </select>
          )}
          {purities.length > 1 && (
            <select aria-label="Purity" value={purity} onChange={refresh(setPurity)}>
              <option value="">Purity</option>
              {purities.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          <select aria-label="Weight" value={weight} onChange={refresh(setWeight)}>
            <option value="">Weight</option>
            {[5, 10, 20, 30, 50, 100, 200].map((n) => (
              <option key={n} value={n}>
                Up to {n} g
              </option>
            ))}
          </select>
          <select aria-label="Sort designs" onChange={refresh(sortBy)} value={sort}>
            <option value="new">Newest first</option>
            <option value="light">Lightest first</option>
            <option value="heavy">Heaviest first</option>
          </select>
          <button onClick={reset}>Clear</button>
        </div>
      )}
      <div className="result-count" aria-live="polite">
        {results.length} {results.length === 1 ? 'design' : 'designs'}
      </div>
      {results.length ? (
        <div className="product-grid">
          {results.slice(0, limit).map((p) => (
            <ProductCard p={p} key={p.id} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>{items.length ? 'No designs match your filters.' : 'Your shortlist is empty.'}</h3>
          {items.length ? (
            <button className="inline" onClick={reset}>
              Clear filters
            </button>
          ) : (
            <a className="inline" href="#/gold">
              Browse gold <ArrowRight />
            </a>
          )}
        </div>
      )}
      {results.length > limit && (
        <div className="center">
          <button className="cta outline" onClick={() => more(limit + count)}>
            Show more designs
          </button>
        </div>
      )}
    </div>
  )
}
export function Product({ p }) {
  const look = wornWith(p.id)
  const [i, pick] = useState(0)
  const [open, set] = useState(false)
  const [inscription, edit] = useState('')
  const related = products.filter((x) => x.id !== p.id && x.kind === p.kind && x.cat === p.cat).slice(0, 4)
  const details = [
    ['Metal', p.metal],
    ['Purity', p.purity],
    ['Net weight', p.net],
    ['Gross weight', p.gross],
    ['Stone weight', p.stone],
    ['Diamond weight', p.diamond],
  ].filter(([, v]) => v)
  return (
    <div className="wide product-page">
      <div className="crumbs">
        <a href="#/">Home</a>
        <ChevronRight />
        <a href={href(p.cat)}>{categoryNames[p.cat]}</a>
        <ChevronRight />
        <a href={href(p.cat, { type: p.kind })}>{p.type}</a>
      </div>
      <div className="detail">
        <div>
          <div className="photo-view">
            <button className="gallery" onClick={() => set(true)} aria-label="Enlarge product">
              <ItemPhoto p={p} index={i} fetchPriority="high" />
              <span className="enlarge">
                <Expand />
              </span>
            </button>
            <Magnifier kind={p.kind} key={p.id + '-' + i} />
          </div>
          <div className="thumbs">
            {p.media.map((url, index) => (
              <button
                key={url}
                className={i === index ? 'chosen' : ''}
                onClick={() => pick(index)}
                aria-label={'Photo ' + (index + 1)}
              >
                <ItemPhoto p={p} index={index} loading="lazy" fetchPriority="low" />
              </button>
            ))}
          </div>
        </div>
        <div className="description">
          <div className="kicker">
            {categoryNames[p.cat]} · {p.type}
          </div>
          <h1>{p.name}</h1>
          <p>{p.code || 'Lalithaa Jewellery'}</p>
          {p.id === 2003 && (
            <p>
              Look for the tiny Lakshmi figures on each link. A larger figure sits at the centre of the
              pendant, framed by red stones and a fringe of green drops.
            </p>
          )}
          <dl>
            {details.map(([tag, v]) => (
              <div key={tag}>
                <dt>{tag}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {p.engrave && (
            <label className="inscription">
              Personalise your pendant
              <input
                value={inscription}
                placeholder="Enter initials or a name"
                maxLength={12}
                onChange={(e) => edit(e.target.value)}
              />
              {inscription && <span>{inscription}</span>}
              <small>Lettering preview only. Confirm the final design in store.</small>
            </label>
          )}
          <div className="actions">
            <a className="cta" href={official(p)} target="_blank" rel="noreferrer">
              Enquire to buy <ArrowUpRight />
            </a>
            <TryOn p={p} />
            {look && (
              <a className="cta outline" href={href('try-on', { look: look.key })}>
                See it worn <ArrowRight />
              </a>
            )}
            <Save p={p} text />
          </div>
          <p className="small">
            Select “Inquiry Now” on Lalithaa’s product page for pricing, sizing and availability.
          </p>
          <div className="actions links">
            <a href="#/stores">
              <MapPin />
              Find a showroom
            </a>
            <a href={helpline}>
              <Phone />
              Call Lalithaa
            </a>
            {featureIds.slice(0, 5).includes(p.id) && (
              <a href={href('showroom', { piece: p.id })}>
                <Box />
                View in showroom
              </a>
            )}
          </div>
          {/\b(ring|bangle)/i.test(p.type) && (
            <a className="inline" href={/\bring/i.test(p.type) ? '#/ring-size-guide' : '#/bangle-size-guide'}>
              Find your size <ArrowRight />
            </a>
          )}
          {look && (
            <section className="matching-pieces">
              <h3>
                Complete the <em>{look.name}</em> look
              </h3>
              <TryOn p={p} combo />
              {look.pieces
                .filter((piece) => piece.id !== p.id)
                .map(({ id }) => {
                  const match = byId.get(id)
                  return (
                    <a href={href('product/' + id)} key={id}>
                      <ItemPhoto p={match} thumbnail loading="lazy" />
                      <span>
                        {match.name}
                        <small>{match.code}</small>
                      </span>
                      <ArrowUpRight />
                    </a>
                  )
                })}
            </section>
          )}
        </div>
      </div>
      {!!related.length && (
        <section className="section">
          <div className="section-head">
            <h2>
              You may also <em>like</em>
            </h2>
          </div>
          <div className="product-grid">
            {related.map((x) => (
              <ProductCard p={x} key={x.id} />
            ))}
          </div>
        </section>
      )}
      {open && (
        <Modal close={() => set(false)} cls="zoom" title={p.name}>
          <ItemPhoto p={p} index={i} zoom />
          <Magnifier kind={p.kind} />
        </Modal>
      )}
    </div>
  )
}
