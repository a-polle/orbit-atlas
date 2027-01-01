import { products, productKey } from './missions.js'
import { byKey, currentKey, fieldsFor, keysFor } from './catalog.js'
import { launches } from './launches.js'

// Everything stands after the #, which browsers keep to themselves. A shared
// place therefore never reaches the web server.
export function viewLink(page, { product, launch, place, passes, search, filters = {}, collection = 'open' }) {
  const q = new URLSearchParams()
  if (launch || collection === 'upcoming') {
    q.set('collection','upcoming')
    if (launch) q.set('satellite',launch.id)
    return page + '#' + q
  }
  if (product?.commercial) collection = 'commercial'
  if (collection === 'commercial') q.set('collection',collection)
  if (product) q.set('satellite', productKey(product))
  if (place) {
    q.set('at', [place.lat, place.lon].map(v => Number(v.toFixed(2))).join())
    // Browsers still hold the older name of the visitor's own position.
    if (place.name && !['My place','My location'].includes(place.name) && !place.name.includes('°')) q.set('place', place.name)
  }
  if (passes) q.set('open', 'passes')
  if (search) q.set('search', search)
  if (filters.measures?.length) q.set('measures', filters.measures.join())
  if (filters.all) q.set('all', '1')
  for (const [key] of fieldsFor(collection)) if (filters[key]) q.set(key, filters[key])
  return page + '#' + q.toString().replaceAll('%2C', ',').replaceAll('%3A', ':')
}

// A link can come from anywhere, so keep only values the page knows.
export function readLink(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, '')), view = { filters: {}, search: (q.get('search') || '').slice(0, 80) }
  const wanted = q.get('satellite')
  if (q.get('collection') === 'upcoming') {
    const launch = launches.find(m => m.id === wanted)
    return {collection:'upcoming',launch,unknown:!!wanted && !launch,search:'',filters:{},passes:false}
  }
  if (wanted) {
    // A product can be renamed later, so fall back to the satellite.
    view.product = byKey(currentKey(wanted)) || products.find(m => m.id === wanted.split(':')[0])
    view.unknown = !view.product
  }
  const at = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(q.get('at') || '')
  if (at && Math.abs(at[1]) <= 90 && Math.abs(at[2]) <= 180) {
    view.place = { name: (q.get('place') || '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 60), lat: Number(at[1]), lon: Number(at[2]) }
  }
  view.passes = q.get('open') === 'passes'
  if (view.product ? view.product.commercial : q.get('collection') === 'commercial') view.collection = 'commercial'
  const valid = keysFor(view.collection)
  const keys = (q.get('measures') || '').split(',').filter(key => valid.includes(key))
  if (keys.length) view.filters.measures = keys
  if (keys.length && q.get('all')) view.filters.all = true
  for (const [key, , choices] of fieldsFor(view.collection)) if (choices.some(([v]) => String(v) === q.get(key))) view.filters[key] = q.get(key)
  return wanted || view.collection || view.place || view.passes || view.search || Object.keys(view.filters).length ? view : null
}
