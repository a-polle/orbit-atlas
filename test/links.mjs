import test from 'node:test'
import assert from 'node:assert/strict'
import { byKey } from '../dist/catalog.js'
import { products } from '../dist/missions.js'
import { readLink, viewLink } from '../dist/links.js'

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
  for (const name of ['My place', 'My location']) assert.equal(read(viewLink(page, { place: { name, lat: 53.0793, lon: 8.8017 } })).place.name, '')
})

test('unknown or broken links are ignored safely', () => {
  assert.equal(readLink(''), null)
  assert.equal(readLink('#at=95,10'), null)
  assert.equal(readLink('#at=abc'), null)
  assert.equal(readLink('#measures=toString&tech=Magic'), null)
  assert.equal(readLink('#satellite=nothing').unknown, true)
  assert.equal(readLink('#satellite=sentinel_1c:Old name').product.id, 'sentinel_1c')
  // NASA dropped the ending of the early files from these names.
  assert.equal(readLink('#satellite=noaa_21:AERDB_L2_VIIRS_NOAA21_NRT').product.product, 'AERDB_L2_VIIRS_NOAA21')
  assert.equal(readLink('#at=1,2&place=A%0AB%00').place.name, 'A B')
})
