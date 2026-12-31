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
  assert.deepEqual(names({ account: 'None', opens: 'Map software' }), ['Aqua', 'Landsat 7', 'Landsat 9', 'NOAA-21', 'Sentinel-2C', 'Tanager-1'])
  assert.deepEqual(names({ hours: '1' }), ['GOES-19', 'Himawari-9', 'Meteosat-12', 'Sentinel-5P'])
  assert.deepEqual(names({ opens: 'Spreadsheet' }), ['Aqua', 'NOAA-21', 'Suomi NPP', 'Tanager-1', 'Terra'])
  assert.deepEqual(names({ account: 'None', measures: ['methane'] }), ['Tanager-1'])
  for (const [key, , choices] of dataFields(productKey)) for (const [value] of choices) assert.ok(names({ [key]: String(value) }).length, key + ' ' + value)
})

test('each sister satellite searches its own files', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ features: [], value: [] }))
  const place = { lat: 43.06, lon: 141.35 }
  for (const [key, name] of [['sentinel_2a','sentinel-2a'],['sentinel_2c','sentinel-2c'],['landsat_8','landsat-8'],['landsat_9','landsat-9']]) {
    await newest(access[key], place)
    assert.equal(JSON.parse(request.mock.calls.at(-1).arguments[1].body).query.platform.eq, name)
  }
  await newest(access.sentinel_1d, place)
  assert.match(new URL(request.mock.calls.at(-1).arguments[0]).searchParams.get('$filter'), /S1D_IW_GRDH.*contains\(Name,'_COG'\)/)
  await newest(access['sentinel_1d:IW SLC'], place)
  assert.match(new URL(request.mock.calls.at(-1).arguments[0]).searchParams.get('$filter'), /S1D_IW_SLC'\) and ContentDate/)
  await newest(access.earthcare, place)
  assert.equal(new URL(request.mock.calls.at(-1).arguments[0]).searchParams.get('productType'), 'ATL_EBD_2A')
  await newest(access.biomass, place)
  assert.match(request.mock.calls.at(-1).arguments[0], /BiomassLevel1b\/items\?limit=3&bbox=/)
  for (const craft of ['a','b']) for (const product of ['SL_2_FRP','SL_2_LST']) {
    await newest(access['sentinel_3'+craft+':'+product], place)
    const filter = new URL(request.mock.calls.at(-1).arguments[0]).searchParams.get('$filter')
    assert.ok(filter.includes('S3' + craft.toUpperCase() + '_' + product))
  }
})

test('retired satellites are searched in their last months, narrow tracks by area', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [] }, value: [] }))
  const sent = () => new URL(request.mock.calls.at(-1).arguments[0]).searchParams
  const place = { lat: 43.06, lon: 141.35 }
  await newest(access.sentinel_1b, place)
  assert.match(sent().get('$filter'), /S1B_IW_GRDH.*gt 2021-08-26T/)
  await newest(access['sentinel_1b:IW SLC'], place)
  assert.match(sent().get('$filter'), /S1B_IW_SLC.*gt 2021-08-26T/)
  const tracks = {
    calipso:'CAL_LID_L2_05kmAPro-Standard-V4-51', icesat:'GLAH06', icesat_2:'ATL06',
    'iss:GEDI02_A':'GEDI02_A', 'iss:GEDI_L4A_AGB_Density_V3_2508':'GEDI_L4A_AGB_Density_V3_2508'
  }
  for (const [key,product] of Object.entries(tracks)) {
    await newest(access[key], place)
    assert.equal(sent().get('short_name'), product)
    assert.equal(sent().get('bounding_box'), '140.73,42.61,141.97,43.51', key)
    assert.equal(sent().get('point'), null)
  }
})

test('aerosol files come from the university archive, in one version for NOAA-20', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T09:00:00Z') })
  const file = 'https://sips-data.ssec.wisc.edu/nrt/1/AERDB_L2_VIIRS_NOAA20.A2026364.1236.021.nrt.nc'
  const entry = href => ({ links: [{ href, rel: 'http://esipfed.org/ns/fedsearch/1.1/data#' }] })
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [entry(file), entry(file.replace('wisc.edu','wisc.edu.example.org'))] } }))
  const sent = () => new URL(request.mock.calls.at(-1).arguments[0]).searchParams
  const place = { lat: 53.08, lon: 8.8 }
  assert.deepEqual((await newest(access['noaa_20:AERDB_L2_VIIRS_NOAA20_NRT'], place)).map(f => f.link), [file])
  assert.equal(sent().get('version'), '2.1')
  await newest(access['noaa_21:AERDB_L2_VIIRS_NOAA21_NRT'], place)
  assert.equal(sent().get('version'), null)
  assert.equal(access['noaa_20:AERDB_L2_VIIRS_NOAA20_NRT'].map({ lat: -1, lon: 36.8 }),
    'https://worldview.earthdata.nasa.gov/?l=VIIRS_NOAA20_AOD_Deep_Blue_Land_Ocean,Coastlines_15m,VIIRS_NOAA20_CorrectedReflectance_TrueColor&t=2026-12-30&v=21.80,-9.00,51.80,7.00')
})

test('the temperature layer is chosen from a file with several layers', async t => {
  const base = 'https://data.lpdaac.earthdatacloud.nasa.gov/ECOv003_L2T_LSTE_32UMV_01'
  const data = 'http://esipfed.org/ns/fedsearch/1.1/data#'
  t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [
    { links: ['_view_zenith.tif','_LST_err.tif','_LST.tif'].map(end => ({ href: base + end, rel: data })) }] } }))
  assert.equal((await newest(access['iss:ECO_L2T_LSTE'], { lat: 49, lon: 8.8 }))[0].link, base + '_LST.tif')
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
