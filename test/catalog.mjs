import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { missions, products, productKey, age, status, sunset, wmo } from '../dist/missions.js'

import { aboard, alsoMeasures, otherSensors, sensorsAboard } from '../dist/aboard.js'
import { period, countries, fields, measures, select, sensorFound, sisters, rowName } from '../dist/catalog.js'

test('agency names lead to mission pages and remain searchable', () => {
  const [himawari] = select({agency:'JMA'},'JMA').list
  assert.equal(himawari.agencies.JMA, 'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html')
  assert.equal(select({agency:'NIES'},'JAXA').list[0].id, 'gosat_2')
})

test('the country filter lists a joint mission under each partner', () => {
  const names = country => select({country}).list.map(m => m.name)
  assert.deepEqual(names('India'),['NISAR'])
  assert.deepEqual(names('France').sort(),['CALIPSO','SPOT-4','SWOT','TOPEX/Poseidon'])
  assert.deepEqual(names('Japan').sort(),['ALOS','EarthCARE','GCOM-W','GOSAT-2','GOSAT-GW','GPM Core','Himawari-9','JERS-1','TRMM'])
  assert.ok(names('Europe').includes('EarthCARE') && !names('Europe').includes('NISAR'))
  assert.equal(select({},'india').list[0].id,'nisar')
  assert.deepEqual(select({},'USA').list, select({country:'United States'}).list)
  assert.deepEqual(select({country:'Japan', account:'None'}).list.map(m=>m.id), ['himawari_9'])
  // A new agency needs a home, or its satellites would drop out of the filter.
  for (const m of missions) for (const agency of Object.keys(m.agencies)) {
    assert.ok(countries({agencies:{[agency]:''}}).length, agency)
  }
})

test('every product has an identifier, use cases, artwork and source links', () => {
  const credits = readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8').split('\n')
  assert.equal(new Set(missions.map(m => m.id)).size, missions.length)
  assert.equal(new Set(products.map(productKey)).size, products.length)
  for (const m of products) {
    assert.ok(m.measures.length && m.measures.every(key => measures[key]))
    assert.equal(typeof m.sunlit,'boolean')
    if (!m.geo && !m.monthly) assert.ok(m.swath > 0)
    assert.ok(statSync(new URL('../dist/art/' + m.image, import.meta.url)).size > 1000)
    // The list shows a small copy of each picture.
    const small = statSync(new URL('../dist/art/small/' + m.image.replace(/\.\w+$/,'.webp'), import.meta.url)).size
    assert.ok(small > 500 && small < 15000, m.image)
    assert.ok(Object.keys(m.agencies).length)
    if (m.data.includes('/copernicus-sentinel-missions/')) assert.match(m.data, /\/sentinel-\d/)
    assert.ok(credits.some(row => row.startsWith('| ' + m.image + ' |') && row.includes(m.artSource)))
    for (const url of [wmo(m), m.source, m.reference, m.data, m.artSource, ...Object.values(m.agencies)]) {
      assert.equal(new URL(url).protocol, 'https:')
    }
    assert.ok((m.interval > 0 || m.frequency === 'Variable') && m.km > 0 && m.altitude > 0)
    assert.equal(Boolean(m.ended), !m.through)
    if (m.through) assert.match(sunset(m), m.until ? /^31 Dec 2027$/ : /or later$/)
  }
})

test('archived mission age stops at the instrument end date', () => {
  const archive = missions.filter(m => status(m) === 'Retired')
  assert.equal(archive[0].id, 'snpp')
  for (const m of archive) {
    assert.ok(m.ended > m.launch && (!m.reentered || m.reentered > m.ended), m.id)
    assert.ok(Number.isInteger(m.norad), m.id)
  }
  assert.equal(age(archive[0]), '15 years')
  const spent = ended => age({launch: '2024-04-25', ended})
  assert.deepEqual(['2025-04-24','2025-04-25','2026-07-25'].map(spent), ['11 months','1 year','2 yr 3 mo'])
})

test('combine topics and sensor characteristics on the same product', () => {
  const ids = f => select(f).list.map(m => m.id)
  assert.deepEqual(ids({measures:['methane']}).sort(), ['gosat_2','iss','sentinel_5p','tanager_1'])
  assert.deepEqual(ids({measures:['fire'],interval:'1'}), ['goes_19','meteosat_12'])
  assert.deepEqual(ids({measures:['flood'],tech:'Radar',km:'0.03'}), ['sentinel_1c','nisar','sentinel_1a','ers_2','alos','jers_1'])
  assert.deepEqual(ids({measures:['forest','crops'],all:true}).sort(), ['landsat_7','landsat_9','nisar','sentinel_2c'])
  assert.deepEqual(ids({measures:['lights'],interval:'12'}), [])
  assert.deepEqual(ids({measures:['aerosol']}).sort(), ['calipso','earthcare','geo_kompsat_2b','noaa_21','pace','sentinel_5p','terra'])
  assert.ok(select({measures:['aerosol']}).list.every(m => m.measures.includes('aerosol')))
  for (const m of select({measures:['aerosol']}).list) assert.ok(select({},'smoke').list.some(x => x.id === m.id),m.id)
  assert.equal(select({measures:['heat']}).list[0].sensor,'TIRS-2')
  assert.equal(select({measures:['air']}).list[0].km,5.5)
  assert.equal(select({},'noaa night lights').list[0].measures[0],'lights')
  assert.equal(select({},'S5P no₂').list[0].product,'L2__NO2___')
  assert.equal(select({sort:'fine'}).list[0].km,0.01)
})

test('the instrument and its products stay together when switching satellites', () => {
  const {groups} = select()
  const twins = groups.get('Sentinel-3A/B')
  assert.equal(twins.length, 10)
  for (const m of twins) {
    const pair = sisters(m, twins)
    assert.deepEqual(pair.map(x => x.id), ['sentinel_3b','sentinel_3a'])
    assert.ok(pair.every(x => m.product === x.product && m.sensor === x.sensor))
  }
  for (const group of groups.values()) for (const m of group) {
    const ids = sisters(m, group).map(x => x.id)
    assert.ok(new Set(ids).size === ids.length && ids.includes(m.id), m.id + ' ' + m.product)
  }
  const one = (query, filters) => select(filters,query).list.map(m => m.product)
  assert.deepEqual(one('SLSTR',{measures:['fire']}), ['SL_2_FRP'])
  assert.deepEqual(one('Sentinel 3',{measures:['heat']}), ['SL_2_LST'])
  assert.deepEqual(one('GEDI',{measures:['canopy']}), ['GEDI02_A'])
  assert.deepEqual(one('GEDI',{measures:['biomass']}), ['GEDI_L4A_AGB_Density_V3_2508'])
  assert.deepEqual(one('ISS',{measures:['methane']}), ['EMITL2BCH4ENH'])
  assert.deepEqual(one('GEMS',{country:'South Korea',measures:['aerosol']}), ['GEMS L2 AOD'])
  assert.deepEqual(one('Tanager 2',{km:'0.03',measures:['carbon','methane'],all:true}), ['L3B plume images'])
  assert.deepEqual(one('Terra',{}), ['MCD14ML'])
  assert.ok(one('terrain',{}).includes('GEDI02_A'))
})

test('retired satellites follow the active ones in every order', () => {
  for (const sort of [undefined,'recent','old','fine','name']) {
    const ended = select({sort}).list.map(m => Boolean(m.ended))
    assert.ok(ended.indexOf(true) > 0 && !ended.slice(ended.indexOf(true)).includes(false), sort)
  }
})

test('sister satellites share a row and keep their own records', () => {
  const {list, groups, count} = select()
  assert.equal(count, missions.length)
  assert.equal(list.length, groups.size)
  assert.ok(list.length < missions.length)
  const group = groups.get('Sentinel-2A/B/C')
  assert.equal(rowName(group), 'Sentinel-2A/B/C')
  assert.equal(new Set(group.map(m => m.norad)).size, 3)
  assert.deepEqual(sisters(groups.get('Landsat 8/9').find(m => m.sensor === 'TIRS'),groups.get('Landsat 8/9')).map(m => m.sensor), ['TIRS-2','TIRS'])
  assert.equal(select({},'sentinel-2a').list[0].id, 'sentinel_2a')
  assert.equal(select({},'sentinel-2').list[0].id, 'sentinel_2c')
  for (const text of ['sentinel 2','sentinel-2','Sentinel2']) assert.equal(select({},text).list.length, 1)
  assert.equal(select({},'landsat 8').list.length, 1)
  assert.equal(select({},'iss').list[0].id, 'iss')
  assert.ok(select({},'iss').list.every(m => m.id === 'iss'))
  const {count: all, retired} = select()
  assert.equal(all - retired, missions.filter(m => !m.ended).length)
  const one = select({},'',new Set(['sentinel_2a']))
  assert.equal(rowName(one.groups.get('Sentinel-2A/B/C')), 'Sentinel-2A')
  const picked = select({},'',null,new Map([['Sentinel-2A/B/C','sentinel_2a']]))
  assert.ok(picked.list.some(m => m.id === 'sentinel_2a'))
})

test('each filter choice has at least one matching product', () => {
  for (const key of Object.keys(measures)) assert.ok(select({measures:[key]}).list.length,key)
  for (const [key,,choices] of fields) {
    for (const [value] of choices) assert.ok(select({[key]:String(value)}).list.length, key+' '+value)
  }
})

test('the list of sensors on board is complete and names what each one measures', () => {
  for (const id of Object.keys(aboard)) assert.ok(missions.some(m => m.id === id), id)
  for (const m of products) for (const {names,text,parts} of sensorsAboard(m)) {
    assert.ok(names.length && text && parts.length, m.id)
    assert.ok(names.every(name => name && !/[()]/.test(name)), m.id + ' ' + names)
  }
  // A sensor with a product here can measure more than that product.
  const viirs = products.find(m => m.id === 'noaa_20')
  assert.match(alsoMeasures(viirs), /albedo/)
  assert.ok(!otherSensors(viirs).flatMap(s => s.names).includes('VIIRS'))
  const aqua = select({},'AMSU-A').list.find(m => m.id === 'aqua')
  assert.deepEqual(sensorFound(aqua,'AMSU-A').names, ['AMSU-A'])
})

test('the words that scientists type find a satellite that measures it', () => {
  // The first row, and the sensor named there if it is not the one on the card.
  const expected = {
    SST:['sentinel_3b'], 'sea surface temperature':['sentinel_3b'], ozone:['sentinel_5p'], 'snow depth':['gcom_w'], AMSR2:['gcom_w'], AMSR3:['gosat_gw'], Shizuku:['gcom_w'],
    temperature:['landsat_9'], NDVI:['sentinel_2c'], vegetation:['sentinel_2c'], 'sea level':['sentinel_6b'], snow:['sentinel_2c'], MODIS:['aqua'],
    hyperspectral:['iss'], CO:['sentinel_5p'], rain:['gpm_core_observatory'], 'water level':['swot'], dust:['noaa_21'], wind:['metop_c'], IASI:['metop_c'], GOSAT:['gosat_2'],
    salinity:['smap'], evapotranspiration:['aqua'], SIF:['oco_2'], minerals:['iss'], 'ozone hole':['aura'], humidity:['metop_c'], DEM:['iss'], Jason:['sentinel_6b'], IMERG:['gpm_core_observatory'],
    HLS:['sentinel_2c'], lightning:['goes_19'], albedo:['noaa_20','VIIRS'], LAI:['noaa_21'], permafrost:['sentinel_1c'], coral:['sentinel_2c'], AVHRR:['metop_c','AVHRR'], TOPEX:['topex_poseidon'], JERS:['jers_1'], RADARSAT:['radarsat_1'], QuikSCAT:['quikscat'], SeaWiFS:['orbview_2'], Aquarius:['sac_d'], TOMS:['nimbus_7'], ASTER:['terra'], 'PM2.5':['noaa_21']
  }
  for (const [word,[id,sensor]] of Object.entries(expected)) {
    const [first] = select({},word).list
    assert.equal(first?.id,id,word)
    assert.equal(sensorFound(first,word)?.names[0],sensor,word)
  }
  // Not in the catalog yet. The page then says that it is a selection.
  for (const word of ['ammonia']) assert.deepEqual(select({},word).list,[],word)
  // "CO" must not open every satellite from Copernicus.
  assert.deepEqual(select({},'CO').list.map(m => m.id),['sentinel_5p','metop_c','noaa_20','terra'])
})

test('Sentinel-1 opens with images for floods and offers phase files for ground movement', () => {
  const shown = (filters, query) => select(filters, query).list.filter(m => m.name.startsWith('Sentinel-1')).map(m => m.product)
  assert.deepEqual(shown({}, 'Sentinel-1'), ['IW GRDH','IW GRDH'])
  assert.deepEqual(shown({measures:['flood']}, ''), ['IW GRDH','IW GRDH'])
  assert.deepEqual(shown({measures:['deformation']}, ''), ['IW SLC','IW SLC'])
  assert.deepEqual(shown({}, 'InSAR'), ['IW SLC','IW SLC'])
})

test('the card counts every other sensor once and never its own', () => {
  const names = id => otherSensors(products.find(m => m.id === id)).flatMap(s => s.names)
  assert.deepEqual(names('nisar'),['S-SAR'])
  assert.deepEqual(names('sentinel_3b'),['SLSTR','SRAL'])
  assert.deepEqual(names('noaa_21'),['ATMS','CrIS','OMPS'])
  assert.deepEqual(names('sentinel_1c'),[])
  for (const m of products) {
    const others = otherSensors(m).flatMap(s => s.names)
    assert.equal(new Set(others).size,others.length,m.name)
    assert.ok(!others.includes(m.sensor),m.name)
  }
})

test('satellites that see a whole continent count as the widest', () => {
  const ids = f => select(f).list.filter(m => !m.ended).map(m => m.id)
  const fixed = ['goes_19','himawari_9','meteosat_12','tempo','geo_kompsat_2b']
  assert.deepEqual(ids({sort:'wide'}).slice(0,5).toSorted(),fixed.toSorted())
  for (const id of fixed) assert.ok(ids({swath:'3000'}).includes(id), id)
  assert.ok(!ids({swath:'100'}).includes('oco_2'))
})

test('a year in the search asks for data from that year', () => {
  assert.deepEqual(period('flood Porto Alegre May 2024'), { text: 'flood Porto Alegre', year: 2024 })
  assert.deepEqual(period('vegetation since 1985'), { text: 'vegetation', year: 1985 })
  assert.deepEqual(period('sentinel 2'), { text: 'sentinel 2', year: null })
  const names = query => select({}, query).list.map(m => m.name)
  assert.ok(names('vegetation since 1985').includes('Landsat 5'))
  assert.ok(!names('vegetation since 1985').includes('Sentinel-2C'))
  assert.ok(names('sea level since 1993').includes('TOPEX/Poseidon'))
  assert.ok(names('flood 2024').includes('Sentinel-1A') && !names('flood 2024').includes('Sentinel-1C'))
})
