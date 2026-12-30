import { products, productKey } from './missions.js'
import { byKey, fields, measures } from './catalog.js'

export const home = 'https://orbit-atlas-eo.pages.dev'
// Raise the version and set the date with every public release that changes results or features.
export const version = '1.0', released = '2026-12-31'

const long = date => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
export const edition = `Version ${version}, ${long(released + 'T00:00:00')}`
export const citation = (today = new Date()) =>
  `Polle, A. (${released.slice(0, 4)}). Orbit Atlas (version ${version}) [Web application]. Accessed ${long(today)}, ${home}`
export const bibtex = (today = new Date()) => `@misc{orbitatlas,
  author = {Polle, Alexander},
  title = {{Orbit Atlas}},
  year = {${released.slice(0, 4)}},
  howpublished = {Web application},
  note = {Version ${version}, accessed ${long(today)}},
  url = {${home}}
}
`

// Everything stands after the #, which browsers keep to themselves. A shared
// place therefore never reaches the web server.
export function viewLink(page, { product, place, passes, search, filters = {} }) {
  const q = new URLSearchParams()
  if (product) q.set('satellite', productKey(product))
  if (place) {
    q.set('at', [place.lat, place.lon].map(v => Number(v.toFixed(2))).join())
    if (place.name && place.name !== 'My location' && !place.name.includes('°')) q.set('place', place.name)
  }
  if (passes) q.set('open', 'passes')
  if (search) q.set('search', search)
  if (filters.measures?.length) q.set('measures', filters.measures.join())
  if (filters.all) q.set('all', '1')
  for (const [key] of fields) if (filters[key]) q.set(key, filters[key])
  return page + '#' + q.toString().replaceAll('%2C', ',').replaceAll('%3A', ':')
}

// A link can come from anywhere, so keep only values the page knows.
export function readLink(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, '')), view = { filters: {}, search: (q.get('search') || '').slice(0, 80) }
  const wanted = q.get('satellite')
  if (wanted) {
    // A product can be renamed later, so fall back to the satellite.
    view.product = byKey(wanted) || products.find(m => m.id === wanted.split(':')[0])
    view.unknown = !view.product
  }
  const at = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(q.get('at') || '')
  if (at && Math.abs(at[1]) <= 90 && Math.abs(at[2]) <= 180) {
    view.place = { name: (q.get('place') || '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 60), lat: Number(at[1]), lon: Number(at[2]) }
  }
  view.passes = q.get('open') === 'passes'
  const keys = (q.get('measures') || '').split(',').filter(key => Object.hasOwn(measures, key))
  if (keys.length) view.filters.measures = keys
  if (keys.length && q.get('all')) view.filters.all = true
  for (const [key, , choices] of fields) if (choices.some(([v]) => String(v) === q.get(key))) view.filters[key] = q.get(key)
  return wanted || view.place || view.passes || view.search || Object.keys(view.filters).length ? view : null
}
