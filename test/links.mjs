import test from 'node:test'
import assert from 'node:assert/strict'
import { byKey } from '../dist/catalog.js'
import { products } from '../dist/missions.js'
import { bibtex, citation, edition, readLink, released, viewLink } from '../dist/links.js'

const page = 'https://example.org/'
const read = link => readLink(new URL(link).hash)

test('a link brings back the satellite, product, place and filters', () => {
  const product = byKey('sentinel_1c:IW SLC')
  const filters = { measures: ['deformation'], tech: 'Radar', km: '0.03' }
  const link = viewLink(page, { product, place: { name: 'Sapporo', lat: 43.0621, lon: 141.3544 }, passes: true, search: 'sentinel', filters })
  assert.equal(new URL(link).search, '')
  assert.deepEqual(read(link), { product, unknown: false, place: { name: 'Sapporo', lat: 43.06, lon: 141.35 }, passes: true, search: 'sentinel', filters })
  for (const m of products) assert.equal(read(viewLink(page, { product: m })).product, m)
})

test('a satellite link carries no place, and a found location no name', () => {
  assert.equal(read(viewLink(page, { product: byKey('swot') })).place, undefined)
  assert.equal(read(viewLink(page, { place: { name: 'My location', lat: 53.0793, lon: 8.8017 } })).place.name, '')
})

test('unknown or broken links are ignored safely', () => {
  assert.equal(readLink(''), null)
  assert.equal(readLink('#at=95,10'), null)
  assert.equal(readLink('#at=abc'), null)
  assert.equal(readLink('#measures=toString&tech=Magic'), null)
  assert.equal(readLink('#satellite=nothing').unknown, true)
  assert.equal(readLink('#satellite=sentinel_1c:Old name').product.id, 'sentinel_1c')
  assert.equal(readLink('#at=1,2&place=A%0AB%00').place.name, 'A B')
})

test('the citation names the author, version, year and date of use', () => {
  const day = new Date(2027, 1, 3)
  const releaseDate = new Date(released).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' })
  assert.ok(edition.endsWith(releaseDate))
  assert.match(citation(day), /^Polle, A\. \(\d{4}\)\. Orbit Atlas \(version [\d.]+\) \[Web application\]\. Accessed 3 February 2027, https:/)
  assert.ok(citation(day).includes('(' + released.slice(0, 4) + ')'))
  assert.match(bibtex(day), /accessed 3 February 2027/)
})
