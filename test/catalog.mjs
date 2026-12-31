import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { missions, products, productKey, age, status, sunset, wmo } from '../dist/missions.js'

import { aboard, otherSensors } from '../dist/aboard.js'
import { countries, fields, measures, select, sisters, rowName } from '../dist/catalog.js'

test('agency names lead to mission pages and remain searchable', () => {
  const [himawari] = select({agency:'JMA'},'JMA').list
  assert.equal(himawari.agencies.JMA, 'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html')
  assert.equal(select({agency:'NIES'},'JAXA').list[0].id, 'gosat_2')
})

test('the country filter lists a joint mission under each partner', () => {
  const names = country => select({country}).list.map(m => m.name)
  assert.deepEqual(names('India'),['NISAR'])
  assert.deepEqual(names('France').sort(),['CALIPSO','SWOT'])
  assert.deepEqual(names('Japan').sort(),['ALOS','EarthCARE','GOSAT-2','GOSAT-GW','GPM Core','Himawari-9','TRMM'])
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
    assert.ok(Object.keys(m.agencies).length)
    if (m.data.includes('/copernicus-sentinel-missions/')) assert.match(m.data, /\/sentinel-\d/)
    assert.ok(credits.some(row => row.startsWith('| ' + m.image + ' |') && row.includes(m.artSource)))
    for (const url of [wmo(m), m.source, m.reference, m.data, m.artSource, ...Object.values(m.agencies)]) {
      assert.equal(new URL(url).protocol, 'https:')
    }
    assert.ok((m.interval > 0 || m.frequency === 'Variable') && m.km > 0 && m.altitude > 0)
    assert.equal(Boolean(m.ended), !m.through)
    if (m.through) assert.match(sunset(m), /or later$/)
  }
})

test('archived mission age stops at the instrument end date', () => {
  const archive = missions.filter(m => status(m) === 'Archive')
  assert.equal(archive[0].id, 'snpp')
  for (const m of archive) {
    assert.ok(m.ended > m.launch && (!m.reentered || m.reentered > m.ended), m.id)
    assert.ok(Number.isInteger(m.norad), m.id)
  }
  assert.equal(age(archive[0]), '15 yr 0 mo')
  assert.equal(age({launch: '2024-04-25', ended: '2025-04-24'}), '0 yr 11 mo')
})

test('combine topics and sensor characteristics on the same product', () => {
  const ids = f => select(f).list.map(m => m.id)
  assert.deepEqual(ids({measures:['methane']}).sort(), ['gosat_2','iss','sentinel_5p','tanager_1'])
  assert.deepEqual(ids({measures:['fire'],interval:'1'}), ['goes_19','meteosat_12'])
  assert.deepEqual(ids({measures:['flood'],tech:'Radar',km:'0.03'}), ['sentinel_1c','nisar','sentinel_1a','alos'])
  assert.deepEqual(ids({measures:['forest','crops'],all:true}).sort(), ['landsat_7','landsat_9','nisar','sentinel_2c'])
  assert.deepEqual(ids({measures:['lights'],interval:'12'}), [])
  assert.deepEqual(ids({measures:['aerosol']}).sort(), ['calipso','earthcare','geo_kompsat_2b','noaa_21','pace','sentinel_5p'])
  assert.ok(select({measures:['aerosol']}).list.every(m => m.measures.includes('aerosol')))
  assert.equal(select({},'smoke').list.length, select({},'aerosols').list.length)
  assert.equal(select({measures:['heat']}).list[0].sensor,'TIRS-2')
  assert.equal(select({measures:['air']}).list[0].km,5.5)
  assert.equal(select({},'noaa night lights').list[0].product,'VJ246A1_NRT')
  assert.equal(select({},'S5P no₂').list[0].product,'L2__NO2___')
  assert.equal(select({sort:'fine'}).list[0].km,0.01)
})

test('the instrument and its products stay together when switching satellites', () => {
  const {groups} = select()
  const twins = groups.get('Sentinel-3A/B')
  assert.equal(twins.length, 6)
  for (const m of twins) {
    const pair = sisters(m, twins)
    assert.deepEqual(pair.map(x => x.id), ['sentinel_3b','sentinel_3a'])
    assert.ok(pair.every(x => m.product === x.product && m.sensor === x.sensor))
  }
  const one = (query, filters) => select(filters,query).list.map(m => m.product)
  assert.deepEqual(one('SLSTR',{measures:['fire']}), ['SL_2_FRP'])
  assert.deepEqual(one('Sentinel 3',{measures:['heat']}), ['SL_2_LST'])
  assert.deepEqual(one('GEDI',{measures:['canopy']}), ['GEDI02_A'])
  assert.deepEqual(one('GEDI',{measures:['biomass']}), ['GEDI_L4A_AGB_Density_V3_2508'])
  assert.deepEqual(one('ISS',{measures:['methane']}), ['EMITL2BCH4ENH'])
  assert.deepEqual(one('GEMS',{country:'South Korea',measures:['aerosol']}), ['GEMS L2 AOD'])
  assert.deepEqual(one('Tanager 2',{km:'0.03',measures:['carbon','methane'],all:true}), ['L3B plume images'])
  assert.deepEqual(one('Terra',{}), ['MOD14'])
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

test('other sensors belong to a listed satellite and have no product of their own', () => {
  for (const [id,sensors] of Object.entries(aboard)) {
    const own = products.filter(m => m.id === id).map(m => m.sensor)
    assert.ok(own.length && sensors.length, id)
    const names = sensors.flatMap(text => text.split(' (')[0].split(/, | and /))
    for (const name of names) assert.ok(!own.includes(name), id + ' ' + name)
  }
  assert.deepEqual(select({},'AMSU-A').list, [])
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
