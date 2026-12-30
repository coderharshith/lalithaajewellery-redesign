import records from './records.json' with { type: 'json' }
import moreDesigns from './more-designs.json' with { type: 'json' }
import cachedPhotos from './local.json' with { type: 'json' }

export const { stores, rates, guides, documents, assets } = records
export const products = [...records.products, ...moreDesigns]
export const site = 'https://www.lalithaajewellery.com'
export const portal = 'https://www.lalithaaschemes.com/#/'
export const helpline = 'tel:+919099999916'
export function photo(name) {
  const file = name.replace(/\.(?:jpe?g|png)$/i, '.webp')
  return globalThis.lalithaaPhotos?.[file] ?? './lalithaa/' + file
}
export const categoryNames = {
  gold: 'Gold',
  silver: 'Silver',
  diamond: 'Diamond',
  platinum: 'Platinum',
  coins: 'Coins',
  kids: 'Kids',
  men: 'Men',
  teenagers: 'Teenagers',
  engraving: 'Personalised Engraving',
  gifts: 'Gifts',
  bridal: 'Bridal',
  'ruby-emerald': 'Ruby & Emerald',
  idols: 'Divine Idols',
  collection: 'All jewellery',
  saved: 'Saved designs',
  search: 'Search jewellery',
}
export const primary = Object.entries(categoryNames).slice(0, 10)
export const featureIds = [2003, 2054, 2018, 2049, 2072, 2004, 2052, 2067]
export const byId = new Map(products.map((p) => [p.id, p]))
export const localItems = new Set([
  ...cachedPhotos,
  1996,
  2003,
  2004,
  2008,
  2010,
  2016,
  2018,
  2048,
  2049,
  2052,
  2053,
  2054,
  2064,
  2067,
  2072,
])
export const mediaRoot = 'https://media.lalithaajewellery.com/uploads/products/'
export function media(p, index = 0) {
  if (index === 0 && localItems.has(p.id)) return photo(p.id + '.jpg')
  if (index === 0) {
    const key = 'ar/' + p.id + '.webp'
    const stored = globalThis.lalithaaAR?.[key]
    return stored ? 'data:image/webp;base64,' + stored : './' + key
  }
  if (p.id === 2003 && index > 0 && index < 4) return photo('2003-' + index + '.webp')
  return mediaRoot + p.media[index]
}
export const official = (item) => site + '/' + item.cat + '/' + item.slug
export const format = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n)
export const titleCase = (s) => s.replaceAll('-', ' ').replace(/\b\w/g, (x) => x.toUpperCase())
export const searchKey = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const searchText = new Map(
  products.map((p) => [
    p.id,
    searchKey(
      [p.name, p.code, p.type, p.cat, p.metal, p.kind, p.gender, p.teen ? 'teenagers' : ''].join(' '),
    ),
  ]),
)
export function matches(p, query) {
  const key = searchText.get(p.id)
  return searchKey(query)
    .split(' ')
    .every((str) => key.includes(str))
}
export function inCategory(p, slug) {
  switch (slug) {
    case 'kids':
      return p.gender === 'KIDS'
    case 'men':
      return ['MEN', 'UNISEX'].includes(p.gender)
    case 'teenagers':
      return p.teen
    case 'gifts':
      return /gift|pendant|idol|coin|key chain|stud/i.test(p.type + ' ' + p.name)
    case 'engraving':
      return p.engrave
    case 'bridal':
      return /bridal|haaram|necklace set/i.test(p.type)
    case 'ruby-emerald':
      return /ruby|emerald/i.test(p.type + ' ' + p.name)
    case 'idols':
      return p.kind.includes('idol')
    case 'saved':
    case 'collection':
    case 'search':
      return true
    default:
      return p.cat === slug
  }
}

export function getRoute() {
  const [path, params] = location.hash.substring(1).replace(/^\//, '').split('?')
  const [slug, ...parts] = path.split('/')
  return { slug: slug || 'home', id: parts.join('/'), params: new URLSearchParams(params) }
}
export const href = (slug = '', data = {}) => {
  const q = new URLSearchParams(Object.entries(data).filter(([, v]) => v)).toString()
  return '#/' + slug + (q ? '?' + q : '')
}
export const go = (slug, params) => {
  location.hash = href(slug, params)
}
export const infoLinks = {
  'about-us': 'About us',
  craftmanship: 'Craftsmanship',
  'contact-us': 'Contact us',
  careers: 'Careers',
  stores: 'Stores',
  schemes: 'Schemes',
  'investor-corner': 'Investor Corner',
  rates: 'Gold rate',
  'ring-size-guide': 'Ring size guide',
  'bangle-size-guide': 'Bangle size guide',
  faq: 'Frequently asked questions',
  'terms-of-use': 'Terms of use',
  'privacy-policy': 'Privacy policy',
  showroom: '3D showroom',
  'try-on': 'Shop the look',
  product: 'Design details',
}
