import test from 'node:test'
import assert from 'node:assert/strict'
import { products, productKey } from '../dist/missions.js'
import { access, dataFields, dois, identifiers, indexFor, since, years } from '../dist/access.js'
import { findFiles, radarLayer, signed } from '../dist/archives.js'
import { select } from '../dist/catalog.js'

const sapporo = { lat: 43.06, lon: 141.35 }
const rel = 'http://esipfed.org/ns/fedsearch/1.1/data#'
const granule = (href, more) => ({ title: href.split('/').pop(), time_start: '2026-12-30T01:00:00.000Z', links: [href].flat().map(href => ({ href, rel })), ...more })

test('every product says what the user gets and links to it', () => {
  assert.deepEqual(Object.keys(access).sort(), products.map(productKey).sort())
  for (const [key, a] of Object.entries(access)) {
    assert.ok(a.gives.endsWith('.') && a.files.length && a.opens.length, key)
    for (const [, address] of a.files) assert.equal(new URL(typeof address === 'function' ? address() : address).protocol, 'https:')
  }
})

test('every product has years, a level and names that a reader can cite', () => {
  const day = /^\d{4}-\d{2}(-\d{2})?$/
  for (const m of products) {
    const key = productKey(m), a = access[key]
    assert.match(String(a.level), /^[1-4][AB]?$/, key)
    for (const [doi] of dois(a)) assert.match(doi, /^10\.\d{4,}\/\S+$/, key)
    for (const [, url] of [a.terms || [], [, a.validation]]) if (url) assert.equal(new URL(url).protocol, 'https:')
    // The archive of GRACE-FO also holds the months of the first GRACE mission.
    // NOAA-19 stands for a series that began with NOAA-7.
    if (a.from && !['grace_fo','noaa_19'].includes(m.id)) assert.ok(day.test(a.from) && a.from >= m.launch.slice(0, a.from.length), key + ' starts before the launch')
    if (a.to) assert.ok(day.test(a.to) && a.to > a.from, key)
    if (a.gap) assert.ok(a.gap.every(d => day.test(d)) && a.gap[0] > a.from && a.gap[1] > a.gap[0] && !(a.gap[1] >= a.to), key)
    if (m.ended) assert.equal(a.to, m.ended, key)
    for (const [name, id] of identifiers(a)) assert.ok(name && id && !/undefined/.test(id), key)
  }
  assert.deepEqual(identifiers(access.grace_fo).at(-1), ['Google Earth Engine, until September 2024', 'NASA/GRACE/MASS_GRIDS_V04/MASCON_CRI'])
  assert.deepEqual(identifiers(access.terra).at(-1), ['Google Earth Engine', 'FIRMS'])
  // Only the two GEMS products come from a page that does not say when they begin.
  assert.deepEqual(products.filter(m => !years(access[productKey(m)])).map(m => m.sensor), ['GEMS', 'GEMS'])
  assert.equal(years(access.landsat_5), '5 Mar 1984 to 5 May 2012')
  assert.equal(years(access['iss:GEDI02_A']), '18 Apr 2019 to 11 Jun 2026, none from 17 Mar 2023 to 25 Apr 2024')
  assert.equal(since(access.landsat_5), 'Mar 1984 to May 2012')
  assert.equal(since(access.sentinel_1c), 'since Feb 2025')
  assert.equal(since(access['noaa_21:VJ246A1_NRT']), 'past week only')
})

test('data filters find open and fast products', () => {
  const names = filters => select(filters).list.map(m => m.name).sort()
  assert.deepEqual(names({ account: 'None', opens: 'Map software' }), ['Aqua', 'Landsat 1', 'Landsat 7', 'Landsat 9', 'NOAA-21', 'RADARSAT-1', 'Sentinel-2C', 'Tanager-1'])
  assert.deepEqual(names({ hours: '1' }), ['GOES-19', 'Himawari-9', 'Meteosat-12', 'Metop-C', 'Sentinel-3B', 'Sentinel-5P'])
  assert.deepEqual(names({ opens: 'Spreadsheet' }), ['Aqua', 'Meteosat-12', 'NOAA-21', 'Suomi NPP', 'Tanager-1', 'Terra'])
  assert.deepEqual(names({ account: 'None', measures: ['methane'] }), ['Tanager-1'])
  for (const [key, , choices] of dataFields(productKey)) for (const [value] of choices) assert.ok(names({ [key]: String(value) }).length, key + ' ' + value)
})

test('each sister satellite searches its own files', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ features: [], value: [], feed: { entry: [] } }))
  const sent = () => new URL(request.mock.calls.at(-1).arguments[0]).searchParams
  for (const [key, name] of [['sentinel_2a','sentinel-2a'],['sentinel_2c','sentinel-2c'],['landsat_8','landsat-8'],['landsat_9','landsat-9']]) {
    await findFiles(access[key], sapporo)
    assert.deepEqual(JSON.parse(sent().get('query')), { platform: { eq: name } })
    assert.deepEqual(JSON.parse(sent().get('intersects')).coordinates, [141.35, 43.06])
  }
  await findFiles(access.sentinel_1d, sapporo)
  // Every mode of the ground range images, also the wide one for sea ice.
  assert.match(sent().get('$filter'), /startswith\(Name,'S1D_'\) and contains\(Name,'_GRD'\) and contains\(Name,'_COG'\)/)
  await findFiles(access['sentinel_1d:IW SLC'], sapporo)
  assert.match(sent().get('$filter'), /S1D_IW_SLC'\) and ContentDate/)
  // An altimeter measures a line, so its search needs a box, and the later files.
  await findFiles(access['sentinel_3a:SR_2_WAT'], sapporo)
  assert.match(sent().get('$filter'), /S3A_SR_2_WAT'\) and not contains\(Name,'_NR_'\).*POLYGON\(\(140\.73 42\.61,/)
  // One file holds the whole globe, so no place is sent.
  await findFiles(access['aura:ML2O3'], sapporo)
  assert.ok(!sent().has('point') && !sent().has('bounding_box'))
  await findFiles(access.earthcare, sapporo)
  assert.equal(sent().get('productType'), 'ATL_EBD_2A')
  await findFiles(access.biomass, sapporo)
  assert.match(request.mock.calls.at(-1).arguments[0], /BiomassLevel1b\/items\?limit=3&bbox=/)
  for (const craft of ['a','b']) for (const product of ['SL_2_FRP','SL_2_LST']) {
    await findFiles(access['sentinel_3'+craft+':'+product], sapporo)
    assert.ok(sent().get('$filter').includes('S3' + craft.toUpperCase() + '_' + product))
  }
})

test('retired satellites are searched in their last months, narrow tracks by area', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [] }, value: [] }))
  const sent = () => new URL(request.mock.calls.at(-1).arguments[0]).searchParams
  await findFiles(access.sentinel_1b, sapporo)
  assert.match(sent().get('$filter'), /'S1B_'.*_GRD.*gt 2021-08-26T/)
  await findFiles(access['sentinel_1b:IW SLC'], sapporo)
  assert.match(sent().get('$filter'), /S1B_IW_SLC.*gt 2021-08-26T/)
  const tracks = {
    calipso:'CAL_LID_L2_05kmAPro-Standard-V5-00', icesat:'GLAH06', icesat_2:'ATL06',
    'iss:GEDI02_A':'GEDI02_A', 'iss:GEDI_L4A_AGB_Density_V3_2508':'GEDI_L4A_AGB_Density_V3_2508'
  }
  for (const [key,product] of Object.entries(tracks)) {
    await findFiles(access[key], sapporo)
    assert.equal(sent().get('short_name'), product)
    assert.equal(sent().get('bounding_box'), '140.73,42.61,141.97,43.51', key)
    assert.equal(sent().get('point'), null)
  }
})

test('the archives of ESA, Terrascope and Canada look for images that show the place', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ features: [] }))
  const sent = async (key, start) => {
    await findFiles(access[key], sapporo, start)
    const url = new URL(request.mock.calls.at(-1).arguments[0])
    return { host: url.host, ...Object.fromEntries(url.searchParams) }
  }
  for (const [key, host] of [['ers_2','catalog.maap.eo.esa.int'],['proba_v','stac.terrascope.be'],['radarsat_1','www.eodms-sgdot.nrcan-rncan.gc.ca']]) {
    const query = await sent(key)
    assert.equal(query.host, host)
    assert.equal(query.bbox, '141.34,43.05,141.36,43.07', key)
    assert.equal((await sent(key, '2005-03-01')).datetime, '2005-03-01T00:00:00Z/2005-06-29T00:00:00Z', key)
  }
  // The first ERS satellites share one collection, and only the file type tells them apart.
  const file = name => ({ href: 'https://esar-ds.eo.esa.int/' + name, 'file:size': 125e6 })
  request.mock.mockImplementation(async () => Response.json({ features: [
    { properties: { datetime: '1999-05-02T01:00:00Z' }, assets: { enclosure_e2: file('two.E2') } },
    { properties: { datetime: '1999-05-01T01:00:00Z' }, assets: { enclosure_e1: file('one.E1') } }
  ] }))
  assert.deepEqual((await findFiles(access.ers_1, sapporo)).files.map(f => [f.name, f.size]), [['one.E1', '125 MB']])
  assert.deepEqual((await findFiles(access.ers_2, sapporo)).files.map(f => f.name), ['two.E2'])
  // A link that leaves the archive is never offered.
  request.mock.mockImplementation(async () => Response.json({ features: [{ properties: { datetime: '2012-05-02T01:00:00Z' }, assets: { cog: { href: 'https://example.com/a.tif' } } }] }))
  assert.deepEqual((await findFiles(access.radarsat_1, sapporo)).files, [])
})

test('SWOT files are asked for by the scenes that cover the place', async t => {
  const tile = name => ({ title: `SWOT_L2_HR_PIXCVec_${name}_20261212T013401_20261212T013412_PID0_01` })
  const answers = [[tile('044_061_228R'), tile('044_061_227R'), tile('043_382_109L')], [granule('https://archive.swot.podaac.earthdata.nasa.gov/SWOT_L2_HR_Raster_100m.nc')]]
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: answers.shift() || [] } }))
  const { files, address } = await findFiles(access.swot, sapporo)
  const [first, second] = request.mock.calls.map(call => new URL(call.arguments[0]).searchParams)
  assert.equal(first.get('point'), '141.35,43.06')
  assert.deepEqual(second.getAll('readable_granule_name[]'), ['SWOT_L2_HR_Raster_100m_*_044_061_114F_*', 'SWOT_L2_HR_Raster_100m_*_043_382_055F_*'])
  assert.equal(second.get('point'), null)
  assert.equal(files.length, 1)
  assert.equal(address, request.mock.calls[1].arguments[0])
  // No tile nearby means no second search, which would return files from anywhere.
  assert.deepEqual((await findFiles(access.swot, { lat: 0, lon: -140 })).files, [])
  assert.equal(request.mock.callCount(), 3)
})

test('a start day lists the first files from that day on, in every archive', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [] }, features: [], value: [] }))
  const sent = async (key, start) => {
    await findFiles(access[key], sapporo, start)
    return new URL(request.mock.calls.at(-1).arguments[0]).searchParams
  }
  const nasa = await sent('gpm_core_observatory', '2024-05-05')
  assert.equal(nasa.get('temporal'), '2024-05-05T00:00:00Z,2024-09-02T00:00:00Z')
  assert.equal(nasa.get('sort_key'), 'start_date')
  for (const [key, field] of [['sentinel_2a', '+properties.datetime'], ['landsat_8', '+datetime'], ['earthcare', '+datetime']]) {
    const query = await sent(key, '2024-05-05')
    assert.equal(query.get('datetime'), '2024-05-05T00:00:00Z/2024-09-02T00:00:00Z', key)
    assert.equal(query.get('sortby'), field, key)
    assert.equal((await sent(key)).get('datetime'), null, key)
  }
  const radar = await sent('sentinel_1a', '2024-05-05')
  assert.match(radar.get('$filter'), /Start gt 2024-05-05T00:00:00.000Z and ContentDate\/Start lt 2024-09-02T/)
  assert.equal(radar.get('$orderby'), 'ContentDate/Start asc')
  // The reader learns which days were searched.
  const { files, since, until } = await findFiles(access.sentinel_1a, sapporo)
  assert.deepEqual([files.length, new Date(since).toISOString().slice(0, 10), new Date(until).toISOString().slice(0, 10)], [0, '2026-03-02', '2026-06-29'])
})

test('older days come from the final files, and recent ones from the early files', async t => {
  const file = day => granule('https://data.gesdisc.earthdata.nasa.gov/data/' + day + '.nc', { time_start: day + 'T01:00:00.000Z' })
  const stored = { S5P_L2__NO2____HiR: ['2024-05-07', '2024-05-06'], S5P_L2__NO2____HiR_NRT: ['2026-12-31'] }
  const request = t.mock.method(globalThis, 'fetch', async url => {
    const query = new URL(url).searchParams, [start = ''] = (query.get('temporal') || '').split(',')
    return Response.json({ feed: { entry: stored[query.get('short_name')].filter(day => day >= start.slice(0, 10)).map(file) } })
  })
  const find = async start => { const { files, early } = await findFiles(access['sentinel_5p:L2__NO2___'], sapporo, start); return [files.map(f => f.name.slice(0, 10)), early] }
  assert.deepEqual(await find(), [['2026-12-31'], true])
  assert.deepEqual(await find('2024-05-05'), [['2024-05-06', '2024-05-07'], false])
  assert.deepEqual(await find('2026-12-30'), [['2026-12-31'], true])
  assert.equal(request.mock.callCount(), 4)
})

test('a satellite whose final files begin later is searched for early files before that day', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [granule('https://archive.podaac.earthdata.nasa.gov/a.nc', { boxes: ['40 130 50 150'] })] } }))
  const asked = async start => { const { early } = await findFiles(access.sentinel_6b, sapporo, start); return [new URL(request.mock.calls.at(-1).arguments[0]).searchParams.get('short_name').slice(-5), early] }
  assert.deepEqual(await asked(), ['NRT_G', true])
  assert.deepEqual(await asked('2026-08-01'), ['NRT_G', true])
  assert.deepEqual(await asked('2026-10-01'), ['NTC_G', false])
})

test('each topic names the two bands for its index, with the numbers of that sensor', () => {
  const bands = (key, topic) => indexFor(access[key], topic)
  assert.equal(bands('sentinel_2c', 'snow').text, 'The snow index NDSI needs bands 3 (green) and 11 (shortwave infrared).')
  assert.deepEqual(bands('sentinel_2c', 'burn').bands.map(([asset]) => asset), ['visual', 'nir', 'swir22'])
  assert.equal(bands('landsat_8', 'crops').text, 'The vegetation index NDVI needs bands 4 (red) and 5 (near infrared).')
  assert.deepEqual(bands('landsat_5', 'water').bands, [['green', 'Band 2, green'], ['nir08', 'Band 4, near infrared']])
  assert.equal(indexFor(access['landsat_9:LC09 Level-2 ST'], 'heat'), undefined)
  assert.equal(indexFor(access.oco_2, 'carbon'), undefined)
})

test('the map of Copernicus opens with the product, at the place and on the day of a file', async t => {
  const parts = url => Object.fromEntries(new URL(url).searchParams)
  assert.deepEqual(parts(access['sentinel_5p:L2__NO2___'].map(sapporo)), { zoom: '6', lat: '43.06', lng: '141.35', datasetId: 'S5_NO2_CDAS', layerId: 'NO2_VISUALIZED' })
  assert.equal(parts(access.sentinel_2c.files[0][1](sapporo, undefined, 'snow')).layerId, '8-NDSI')
  assert.equal(parts(access.sentinel_2c.files[0][1]()).layerId, '1_TRUE_COLOR')
  t.mock.method(globalThis, 'fetch', async () => Response.json({ value: [{ Name: 'S1A_IW_GRDH_1SDV.SAFE', ContentLength: 1e9, ContentDate: { Start: '2024-05-08T22:07:51.000Z' } }] }))
  const [file] = (await findFiles(access.sentinel_1a, sapporo, '2024-05-05')).files
  const { datasetId, fromTime, toTime } = parts(file.page)
  assert.deepEqual([datasetId, fromTime, toTime], ['S1_CDAS_IW_VVVH', '2024-05-08T00:00:00.000Z', '2024-05-08T23:59:59.999Z'])
  // The layer follows the mode and polarization in the file name.
  assert.deepEqual(radarLayer('S1C_EW_GRDM_1SDH_20261228T050419_20261228T050523'), ['S1_CDAS_EW_HHHV', 'EW-DH-HH-DECIBEL-GAMMA0-ORTHORECTIFIED', 8])
  assert.deepEqual(radarLayer('S1C_S4_GRDH_1SSV_20261225T014617_20261225T014646'), ['S1_CDAS_SM_VV', 'SM-DV-VV-DECIBEL-GAMMA0-ORTHORECTIFIED', 10])
  assert.deepEqual(radarLayer('S1D_IW_SLC__1SDV_20261230T054102_20261230T054129'), radarLayer())
})

test('Sentinel-6B files whose outline is the whole globe are left out', async t => {
  const file = name => 'https://archive.podaac.earthdata.nasa.gov/' + name + '.nc'
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [
    granule(file('global'), { boxes: ['-66 -180 66 180'] }), granule(file('near'), { boxes: ['40 130 50 150'], time_start: '2026-12-29T01:00:00.000Z' })] } }))
  const { files } = await findFiles(access.sentinel_6b, sapporo)
  assert.deepEqual(files.map(f => f.name), ['near.nc'])
  assert.match(new URL(request.mock.calls[0].arguments[0]).searchParams.get('temporal'), /^\d{4}-\d{2}-\d{2}T.*Z,$/)
})

test('the newest files come first and only the latest edition of each', async t => {
  const file = name => 'https://data.gesdisc.earthdata.nasa.gov/data/' + name + '.nc'
  t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [
    granule(file('old'), { time_start: '2026-12-28T01:00:00.000Z' }), granule(file('a_V9')), granule(file('a_V10')),
    granule(file('b'), { time_start: '2026-12-31T01:00:00.000Z' }), granule(file('c'), { time_start: '2026-12-27T01:00:00.000Z' })] } }))
  assert.deepEqual((await findFiles(access.gpm_core_observatory, sapporo)).files.map(f => f.name), ['b.nc', 'a_V10.nc', 'old.nc'])
})

test('products with several versions under one name ask for the one on the page', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [] } }))
  for (const key of ['gpm_core_observatory', 'iss:GEDI02_A', 'iss', 'iss:ECO_L2T_LSTE', 'tempo']) {
    await findFiles(access[key], sapporo, '2024-05-01')
    const version = new URL(request.mock.calls.at(-1).arguments[0]).searchParams.get('version')
    assert.equal(Number(version?.replace(/\D/g, '')), Number(access[key].version), key)
  }
})

test('a Sentinel-3 pass appears once, with its final file if there is one', async t => {
  const file = (day, created, kind) => ({ Name: `S3B_OL_2_WFR____${day}_${created}_${kind}_004.SEN3`, ContentLength: 1e8, ContentDate: { Start: day.replace(/(....)(..)(..)T(..)(..)(..)/, '$1-$2-$3T$4:$5:$6.789612Z') } })
  t.mock.method(globalThis, 'fetch', async () => Response.json({ value: [
    file('20261231T100310', '20261231T115805', 'NR'), file('20261230T102922', '20261230T122437', 'NR'), file('20261230T102922', '20261231T161219', 'NT')] }))
  assert.deepEqual((await findFiles(access.sentinel_3b, sapporo)).files.map(f => f.name.slice(-11, -9)), ['NR', 'NT'])
})

test('aerosol files come from the university archive, in version 2.1', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T09:00:00Z') })
  const file = 'https://sips-data.ssec.wisc.edu/nrt/1/AERDB_L2_VIIRS_NOAA20.A2026364.1236.021.nrt.nc'
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [
    granule(file), granule(file.replace('wisc.edu','wisc.edu.example.org'), { time_start: '2026-12-29T01:00:00.000Z' })] } }))
  for (const [key, id] of [['noaa_20:AERDB_L2_VIIRS_NOAA20','AERDB_L2_VIIRS_NOAA20_NRT'],['noaa_21:AERDB_L2_VIIRS_NOAA21','AERDB_L2_VIIRS_NOAA21_NRT']]) {
    assert.deepEqual((await findFiles(access[key], { lat: 53.08, lon: 8.8 })).files.map(f => f.link), [file])
    const sent = new URL(request.mock.calls.at(-1).arguments[0]).searchParams
    assert.equal(sent.get('short_name'), id)
    assert.equal(sent.get('version'), '2.1')
  }
  assert.equal(access['noaa_20:AERDB_L2_VIIRS_NOAA20'].map({ lat: -1, lon: 36.8 }),
    'https://worldview.earthdata.nasa.gov/?l=VIIRS_NOAA20_AOD_Deep_Blue_Land_Ocean,Coastlines_15m,VIIRS_NOAA20_CorrectedReflectance_TrueColor&t=2026-12-30&v=21.80,-9.00,51.80,7.00')
})

test('the temperature layer is chosen from a file with several layers', async t => {
  const base = 'https://data.lpdaac.earthdatacloud.nasa.gov/ECOv003_L2T_LSTE_32UMV_01'
  t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [
    { ...granule(base), links: ['_view_zenith.tif','_LST_err.tif','_LST.tif'].map(end => ({ href: base + end, rel })) }] } }))
  assert.equal((await findFiles(access['iss:ECO_L2T_LSTE'], { lat: 49, lon: 8.8 })).files[0].link, base + '_LST.tif')
})

test('archive queries round coordinates and use the returned data link', async t => {
  const file = 'https://data.gesdisc.earthdata.nasa.gov/data/example.nc'
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ feed: { entry: [
    granule('https://nasa.gov.example.org/file.nc', { time_start: '2026-12-29T01:00:00.000Z' }), granule('http://data.nasa.gov/file.nc', { time_start: '2026-12-28T01:00:00.000Z' }), granule(file)] } }))
  const { files } = await findFiles(access.sentinel_5p, { lat: 53.07754, lon: 8.80113 })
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
