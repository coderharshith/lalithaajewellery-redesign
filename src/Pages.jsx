import { useState } from 'react'
import {
  ArrowUpRight,
  MapPin,
  Phone,
  Box,
  ChevronDown,
  FileText,
  ArrowRight,
  Navigation,
  Search,
} from 'lucide-react'
import {
  assets,
  stores,
  rates,
  format,
  photo,
  guides,
  infoLinks,
  documents,
  titleCase,
  href,
  site,
  helpline,
  portal,
} from './collection'
import { Heading, useShop } from './Shared'
import { useNearby, describeDistance, phoneLink, inArea } from './locations'

function StoreLocator({ id }) {
  const { rate } = useShop()
  const [region, choose] = useState('')
  const [query, search] = useState('')
  const store = stores.find((s) => s.slug === id)
  const pin = query.replace(/\s/g, '')
  const { results, loading, unknown } = useNearby(pin, null, region)
  const matching = stores.filter((s) => (!region || s.state === region) && inArea(s, query))
  const nearby = !store && !matching.length && results.length > 0
  const list = store ? [store] : nearby ? results.slice(0, 6).map((row) => row.store) : matching
  return (
    <>
      <Heading
        small="Visit Lalithaa"
        desc={
          store
            ? 'Plan your visit or speak with the showroom team.'
            : 'Search our showrooms by city, neighbourhood or PIN code.'
        }
      >
        {store?.name || 'Find a showroom'}
      </Heading>
      {store ? (
        <a className="inline" href="#/stores">
          All stores <ArrowRight />
        </a>
      ) : (
        <div className="filters store-search">
          <Search />
          <input
            type="search"
            aria-label="City or PIN code"
            value={query}
            placeholder="City, area or PIN code"
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label="Filter by state" value={region} onChange={(e) => choose(e.target.value)}>
            <option value="">All states</option>
            {rates.map((r) => (
              <option key={r.id} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              choose('')
              search('')
            }}
          >
            Reset
          </button>
        </div>
      )}
      <div className="result-count" aria-live="polite">
        {loading
          ? 'Checking PIN code…'
          : nearby
            ? 'Closest showrooms to ' + pin + ' · approximate straight-line distance from the PIN area centre'
            : list.length + (list.length === 1 ? ' showroom' : ' showrooms')}
      </div>
      <div className={store ? 'store-grid large' : 'store-grid'}>
        {list.map((s) => {
          const index = stores.indexOf(s)
          const state = rates.find((r) => r.code === s.state) || rate
          return (
            <article className="store-card" key={s.slug}>
              <a href={href('stores/' + s.slug)}>
                <img
                  src={index < 3 ? photo('store' + index + '.jpg') : s.image}
                  alt={s.name + ' showroom'}
                  loading="lazy"
                  onError={(e) => {
                    e.target.style.display = 'none'
                  }}
                />
              </a>
              <div>
                <span className="kicker">
                  {state.name}
                  {nearby && ' · ' + describeDistance(results.find((row) => row.store === s))}
                </span>
                <h3>
                  <a href={href('stores/' + s.slug)}>{s.name}</a>
                </h3>
                <p>{s.address}</p>
                <strong>
                  {s.hours[0]} · {s.hours[1]} – {s.hours[2]}
                </strong>
                <p>{s.phone}</p>
                <div className="actions links">
                  <a href={s.map} target="_blank" rel="noreferrer">
                    <Navigation />
                    Directions
                  </a>
                  <a href={phoneLink(s)}>
                    <Phone />
                    Call store
                  </a>
                  {index === 1 && (
                    <a href="#/showroom">
                      <Box />
                      3D tour
                    </a>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {!loading && !list.length && (
        <div className="empty">
          <p>
            {unknown
              ? 'PIN code not found. Check the number or try a nearby city.'
              : 'No matching showrooms. Try a nearby city or clear the state filter.'}
          </p>
        </div>
      )}
    </>
  )
}
const metals = { gold_22kt: '22K Gold', gold_24kt: '24K Gold', silver: 'Silver', platinum: 'Platinum' }
function RatePage() {
  const { rate, setRegion } = useShop()
  const [grams, set] = useState('1')
  return (
    <div className="readable">
      <Heading
        small="Lalithaa Jewellery"
        desc="Compare the published prices per gram. Each rate shows when the jeweller updated it."
      >
        Gold & metal rates
      </Heading>
      <div className="fields">
        <label>
          State
          <select value={rate.code} onChange={(e) => setRegion(rates.find((s) => s.code === e.target.value))}>
            {rates.map((r) => (
              <option key={r.id} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Weight in grams
          <input type="number" min=".01" step=".01" value={grams} onChange={(e) => set(e.target.value)} />
        </label>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Metal</th>
              <th>Updated</th>
              <th>Per gram</th>
              <th>Metal value</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(rate.prices).map(([key, [price, time]]) => (
              <tr key={key}>
                <td>{metals[key]}</td>
                <td>
                  {new Date(time).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </td>
                <td>{format(price)}</td>
                <td>{grams > 0 ? format(price * grams) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Indicative metal value only. Your final price may also include stones, value addition, making charges
        and applicable taxes. Confirm the rate for your purchase date with Lalithaa.
      </p>
      <div className="actions">
        <a href="#/stores" className="cta">
          Find a store <MapPin />
        </a>
        <a href={site} className="inline">
          Check official rate <ArrowUpRight />
        </a>
      </div>
    </div>
  )
}

const pdfBase = 'https://www.lalithaaschemes.com/lalithaa/pdf/'
function Schemes() {
  const [amount, pay] = useState(5000)
  return (
    <>
      <Heading small="Jewellery purchase plans" desc="Plan the piece you want to wear, one month at a time.">
        A little closer to gold
      </Heading>
      <div className="duo scheme-top">
        <img src={photo('2054.jpg')} alt="Gold necklace with matching earrings" />
        <div>
          <div className="kicker">11 monthly payments</div>
          <h2>Golden Gain</h2>
          <p>
            Each instalment is recorded as gold weight at the rate on your payment day. Complete all 11
            payments to qualify for a waiver of value addition and making charges on the accumulated gold
            weight.
          </p>
          <label>
            Monthly payment
            <select value={amount} onChange={(e) => pay(+e.target.value)}>
              {[1000, 1500, 2000, 2500, 5000, 10000, 15000, 20000, 25000, 50000, 100000, 200000].map((v) => (
                <option key={v} value={v}>
                  {format(v)}
                </option>
              ))}
            </select>
          </label>
          <div className="total" aria-live="polite">
            Total paid over 11 months <b>{format(amount * 11)}</b>
          </div>
          <small>
            This is the sum of your payments. Gold weight varies by rate. GST, stones and weight above the
            amount accumulated can cost extra.
          </small>
          <div className="actions">
            <a className="cta" href={portal + 'scheme/savingscheme'}>
              View plans <ArrowUpRight />
            </a>
            <a className="inline" href={portal + 'scheme/summary'}>
              Scheme payment <ArrowUpRight />
            </a>
          </div>
          <div className="actions links">
            {['English', 'Tamil', 'Telugu'].map((l) => (
              <a key={l} href={pdfBase + 'Lalithaa_Golden_Gain_Handbill_' + l + '.pdf'}>
                <FileText />
                {l}
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="duo scheme-extra">
        <div>
          <div className="kicker">One advance payment</div>
          <h2>Jewellery pre-booking</h2>
          <p>
            Your payment is converted to a weight of 22K gold on the date it is received. The value addition
            discount depends on how long you wait to collect the jewellery. The full waiver for the eligible
            weight applies after 330 days.
          </p>
          <p>
            These are purchase advances. Read the plan’s eligibility, redemption deadlines, taxes and early
            exit conditions before enrolling.
          </p>
          <a className="inline" href={pdfBase + 'lalithaa-prebooking-brochure.pdf'}>
            Pre-booking terms <ArrowUpRight />
          </a>
        </div>
        <img loading="lazy" src={photo('2064.jpg')} alt="Temple jewellery and gold bangles" />
      </div>
    </>
  )
}

function Investor({ id }) {
  const [q, search] = useState('')
  const items = Object.entries(documents)
  const active = items.find(([path]) => path === '/' + id) || items[0]
  const names = {
    '/ipo/drhp-disclaimer': 'IPO · DRHP disclaimer',
    '/av-film': 'Corporate films',
    '/investor-grievance-contact': 'Investor grievances & RTA contacts',
    '/disclosure-under-regulation-46-lodr': 'Regulation 46 disclosures',
  }
  const label = (s) =>
    names[s] ||
    titleCase(
      s
        .slice(1)
        .replace('disclosure-under-regulation-46-lodr', 'Regulation 46')
        .replace('financial-information/', '')
        .replace('corporate-governance/', '')
        .replaceAll('/', ' · '),
    )
  const filtered = q
    ? items.flatMap(([, list]) => list).filter(([n]) => n.toLowerCase().includes(q.toLowerCase()))
    : active[1]
  return (
    <>
      <Heading small="Lalithaa Jewellery Mart Limited">Investor Corner</Heading>
      <div className="investor">
        <nav>
          {items.map(([path]) => (
            <a
              key={path}
              className={active[0] === path ? 'active' : ''}
              href={'#/investor-corner' + path}
              onClick={() => search('')}
            >
              {label(path)}
            </a>
          ))}
        </nav>
        <div>
          <input
            type="search"
            value={q}
            aria-label="Search documents"
            placeholder="Search investor documents"
            onChange={(e) => search(e.target.value)}
          />
          <h3>{q ? 'Search results' : label(active[0])}</h3>
          {filtered.map(([name, url], i) => (
            <a className="doc" href={url} target="_blank" rel="noreferrer" key={i}>
              <FileText />
              {name}
              <ArrowUpRight />
            </a>
          ))}
          {!filtered.length && (
            <p>
              {q
                ? 'No matching documents.'
                : 'Visit the official investor page to review the latest materials and any required disclaimers.'}
            </p>
          )}
          <a className="inline" href={site + '/investor-corner' + active[0]}>
            Official investor page <ArrowUpRight />
          </a>
        </div>
      </div>
    </>
  )
}

function SizeGuide({ type }) {
  const [n, set] = useState('')
  const ring = type === 'ring',
    rows = guides[type]
  const mm = +n
  // The official chart lists size 30 out of order. Do not recommend it by interpolation.
  const best = rows
    .filter((r) => !ring || r[0] !== '30')
    .reduce((a, b) => (Math.abs(a[2] - mm) <= Math.abs(b[2] - mm) ? a : b))
  const valid = mm >= +rows[0][2] && mm <= Math.max(...rows.map((a) => +a[2]))
  return (
    <div className="readable">
      <Heading
        small="Lalithaa sizing"
        desc={
          ring
            ? 'Wrap a narrow paper strip around the base of your finger. Mark the overlap and measure the length in millimetres.'
            : 'Bring your thumb and little finger together. Measure around the widest part of your hand, keeping the tape snug.'
        }
      >
        {ring ? 'Ring' : 'Bangle'} size guide
      </Heading>
      <label>
        Circumference in millimetres
        <input
          type="number"
          min="1"
          step=".1"
          placeholder={ring ? 'e.g. 54.4' : 'e.g. 179.6'}
          value={n}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {n && (
        <p className="total" aria-live="polite">
          {valid ? 'Closest listed size ' + best[0] : 'Please confirm this size in a showroom.'}
        </p>
      )}
      <table>
        <thead>
          <tr>
            <th>Indian size</th>
            <th>Inches</th>
            <th>Millimetres</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr className={valid && row === best ? 'marked' : ''} key={row[0]}>
              {row.map((val, i) => (
                <td key={i}>{val}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {ring && (
        <p>
          Size 30 is shown as published. Its two measurements differ when converted, so check that size with
          the showroom.
        </p>
      )}
      <a className="inline" href={site + '/' + type + '-size-guide'}>
        Official guide <ArrowUpRight />
      </a>
    </div>
  )
}
const faq = [
  [
    'What does V.A. mean?',
    'Value addition is a charge associated with making a piece of jewellery. Ask for it separately when you compare two quotations.',
  ],
  [
    'How can I compare designs fairly?',
    'Check purity and net metal weight first, then compare stone costs, making charges, taxes and the total price. A percentage alone won’t show you the final cost.',
  ],
  [
    'How do I check gold purity?',
    'Ask the showroom to show you the BIS hallmark on the piece and check the purity on the invoice.',
  ],
  [
    'What should I check before choosing diamonds?',
    'Ask to see the certificate and confirm the carat weight, colour, clarity and cut for the specific stones.',
  ],
  [
    'Can I personalise a design?',
    'The personalised engraving collection includes gold and silver pendants. Your showroom can confirm the lettering, price and delivery date.',
  ],
  [
    'How do I check availability?',
    'Save the design, then call the branch you plan to visit with the product code. The online catalogue does not show stock by branch.',
  ],
  [
    'Can I exchange my jewellery?',
    'Bring the invoice and any certificates to the showroom. Ask for the current exchange and buyback terms for that item before you decide.',
  ],
  [
    'Can I pre-book with old gold?',
    'The pre-booking brochure describes an exchange option. Ask a showroom to confirm the purity, deductions and credited weight before proceeding.',
  ],
  [
    'Where can I pay my monthly instalment?',
    'Open Schemes and choose Scheme payment to continue on Lalithaa’s official portal.',
  ],
  [
    'How should I store my gold?',
    'After wearing it, wipe each piece with a clean, soft cloth. Store separately and keep away from perfume, chlorine and salt water.',
  ],
]
function Craft() {
  const names = [
    'Making a haaram',
    'Buffing and polishing',
    'Setting the mugappu',
    'Making a bangle',
    'Inside the workshop',
  ]
  const [clip, play] = useState(0)
  return (
    <>
      <Heading
        small="Craftsmanship"
        desc="Watch Lalithaa’s karigars shape, assemble and polish the details that give each piece its character."
      >
        From the workshop
      </Heading>
      <div className="films">
        <video
          key={clip}
          src={assets.process[clip]}
          poster={assets.craft[[1, 2, 3, 9, 10][clip]]}
          controls
          playsInline
          preload="none"
          aria-label={names[clip]}
        />
        <div>
          {names.map((title, i) => (
            <button key={i} className={clip === i ? 'playing' : ''} onClick={() => play(i)}>
              0{i + 1} &nbsp; {title}
              <ArrowRight />
            </button>
          ))}
          <a className="inline" href={site + '/craftmanship'}>
            Official films <ArrowUpRight />
          </a>
        </div>
      </div>
      <div className="section">
        <div className="heading">
          <h2>
            From drawing to <em>final polish</em>
          </h2>
        </div>
        <div className="product-grid">
          {['Design', 'Crafting', 'Stone setting', 'Finishing'].map((text, i) => (
            <article key={text}>
              <img src={assets.craft[10 + i]} loading="lazy" alt="" />
              <h3>{text}</h3>
            </article>
          ))}
        </div>
      </div>
    </>
  )
}
const pages = {
  'about-us': [
    'South Indian jewellery since 1985',
    'Lalithaa began in Chennai. Its collections reflect the jewellery traditions of South India, from temple-inspired haarams to the gold bangles passed between generations.',
    'Today the house works across gold, silver, diamonds and platinum. Its two manufacturing facilities are in Thirumudivakkam and Maraimalai Nagar, Tamil Nadu.',
    'Our company',
    'ethnic.jpeg',
  ],
  'contact-us': [
    'Talk to Lalithaa',
    'For an enquiry about a particular design, keep the product code handy. Your nearest showroom can check availability and explain the weight and charges.',
    'For a written request, use Lalithaa’s official contact form. Choose the enquiry type and location so the right team can respond.',
    'Open enquiry form',
    'store1.jpg',
  ],
  careers: [
    'Careers at Lalithaa',
    'Explore opportunities across Lalithaa Jewellery, from showroom service to the work behind each collection.',
    'Prepare a PDF résumé, your contact details and a short note about the role you’re interested in. Applications go directly to Lalithaa through its careers form.',
    'Apply on the official site',
    'store0.jpg',
  ],
  'terms-of-use': [
    'Terms of use',
    'This independent redesign is a browsing concept. Product photography, catalogue information and brand marks belong to their respective owners.',
    'Product imagery and visual try-ons are illustrative. Ask Lalithaa to confirm pricing, stock, weight, size and any applicable terms before purchasing. Read the current official terms below.',
    'Read official terms',
  ],
  'privacy-policy': [
    'Privacy policy',
    'Saved designs are kept in this browser. Remove them with the heart on each product. Search and engraving previews stay in the page.',
    'The catalogue loads photographs, videos and rates from external servers. Official enquiries, applications and payments take place on Lalithaa’s own websites, where their privacy policies apply.',
    'Read official privacy policy',
  ],
}
export default function Pages({ route }) {
  const { slug, id } = route
  const content = pages[slug]
  return (
    <section className="wide page">
      {slug === 'stores' ? (
        <StoreLocator id={id} />
      ) : slug === 'schemes' ? (
        <Schemes />
      ) : slug === 'investor-corner' ? (
        <Investor id={id} />
      ) : slug === 'rates' ? (
        <RatePage />
      ) : slug === 'craftmanship' ? (
        <Craft />
      ) : ['ring-size-guide', 'bangle-size-guide'].includes(slug) ? (
        <SizeGuide type={slug.split('-')[0]} />
      ) : slug === 'faq' ? (
        <div className="readable">
          <Heading small="Customer care">Frequently asked questions</Heading>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
          <a className="inline" href={site + '/faq'}>
            All official answers <ArrowUpRight />
          </a>
        </div>
      ) : content ? (
        <div className={content[4] ? 'duo info' : 'readable info'}>
          {content[4] && <img src={photo(content[4])} alt="Lalithaa Jewellery" />}
          <div>
            <div className="kicker">{infoLinks[slug]}</div>
            <h2>{content[0]}</h2>
            <p>{content[1]}</p>
            <p>{content[2]}</p>
            <div className="actions">
              <a href={site + '/' + slug} className="cta">
                {content[3]} <ArrowUpRight />
              </a>
              {slug === 'contact-us' && (
                <>
                  <a href={helpline} className="inline">
                    <Phone />
                    90999 99916
                  </a>
                  <a href="#/stores" className="inline">
                    <MapPin />
                    Stores
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="empty">
          <h2>Page not found</h2>
          <a className="inline" href="#/">
            Return home <ArrowRight />
          </a>
        </div>
      )}
    </section>
  )
}
