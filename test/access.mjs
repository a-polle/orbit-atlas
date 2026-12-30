import test from 'node:test'
import assert from 'node:assert/strict'
import { products, productKey } from '../dist/missions.js'
import { access, dataFields, newest, signed } from '../dist/access.js'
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
  assert.deepEqual(names({ account: 'None', measures: ['methane'] }), [])
  for (const [key, , choices] of dataFields(productKey)) for (const [value] of choices) assert.ok(names({ [key]: String(value) }).length, key + ' ' + value)
})

test('archive queries round coordinates and use the returned data link', async t => {
  const file = 'https://data.gesdisc.earthdata.nasa.gov/data/example.nc'
  const entry = href => ({ links: [{ href, rel: 'https://esipfed.org/ns/fedsearch/1.1/data#' }] })
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: {
    entry: [entry('https://nasa.gov.example.org/file.nc'), entry('http://data.nasa.gov/file.nc'), entry(file)]
  } }))
  const files = await newest(access.sentinel_5p, { lat: 53.07754, lon: 8.80113 })
  const query = new URL(request.mock.calls[0].arguments[0]).searchParams
  assert.equal(query.get('point'), '8.8,53.08')
  assert.equal(query.get('short_name'), 'S5P_L2__CH4____HiR_NRT')
  assert.deepEqual(files.map(f => f.link), [file])
})

test('only signed Landsat downloads on the archive host are accepted', async t => {
  const endpoint = 'https://planetarycomputer.microsoft.com/api/sas/v1/sign'
  const file = 'https://landsateuwest.blob.core.windows.net/landsat/example.TIF'
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ href: file }))
  assert.equal(await signed(endpoint), file)
  request.mock.mockImplementation(async () => Response.json({ href: 'https://example.org/other' }))
  await assert.rejects(signed(endpoint))
})
