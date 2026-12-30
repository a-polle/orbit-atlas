import test from 'node:test'
import assert from 'node:assert/strict'
import { products, productKey } from '../dist/missions.js'
import { access, dataFields } from '../dist/access.js'
import { select } from '../dist/catalog.js'

test('every product says what the user gets and links to it', () => {
  assert.deepEqual(Object.keys(access).sort(), products.map(productKey).sort())
  for (const [key, a] of Object.entries(access)) {
    assert.ok(a.gives.endsWith('.') && a.files.length && a.opens.length, key)
    for (const [, address] of a.files) assert.equal(new URL(typeof address === 'function' ? address() : address).protocol, 'https:')
  }
})

test('data filters find open and fast products', () => {
  const names = filters => select(filters).list.map(m => m.name).sort()
  assert.deepEqual(names({ account: 'None', opens: 'Map software' }), ['Aqua', 'Landsat 9', 'NOAA-21', 'Sentinel-2C'])
  assert.deepEqual(names({ hours: '1' }), ['GOES-19', 'Himawari-9', 'Sentinel-5P'])
  assert.deepEqual(names({ opens: 'Spreadsheet' }), ['Aqua', 'NOAA-21', 'Suomi NPP'])
  for (const [key, , choices] of dataFields(productKey)) for (const [value] of choices) assert.ok(names({ [key]: String(value) }).length, key + ' ' + value)
})
