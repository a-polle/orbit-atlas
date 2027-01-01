import test from 'node:test'
import assert from 'node:assert/strict'
import { records, timeline } from '../dist/records.js'
import { measures, select } from '../dist/catalog.js'

const now = Date.UTC(2027,0,2)

test('the years of each measurement come from the archives', () => {
  const lines = key => timeline(key,now).rows.map(r => r.name + ' ' + r.years)
  assert.deepEqual(lines('sea'), ['NASA sea level record since 1992','TOPEX/Poseidon and Jason-1/2 1992 to 2019','Sentinel-3A/B since 2016','Sentinel-6A/B since 2020','SWOT since 2023'])
  // The file of GRACE-FO begins in 2002, its own measurements in 2018.
  assert.deepEqual(lines('storage'), ['GRACE 2002 to 2017','GRACE-FO since 2018'])
  const ozone = timeline('ozone',now)
  assert.equal(ozone.first,1978)
  // No satellite measured ozone for this row between November 1994 and July 1996.
  const [before,after,more] = ozone.rows[0].spans
  assert.ok(after[0] - before[1] > 500 * 864e5 && !more)
  for (const key of Object.keys(measures)) for (const row of timeline(key,now).rows) {
    for (const [from,to] of row.spans) assert.ok(from < to && to <= now + 864e5,key + ' ' + row.name)
  }
  for (const r of records) assert.ok(r.measures.every(key => measures[key]) && new URL(r.url).protocol === 'https:' && !r.name.includes('undefined'))
})

test('a year finds the products with data from then', () => {
  const ids = (data,measures = []) => select({data:String(data),measures}).list.map(m => m.id).sort()
  assert.deepEqual(ids(1972),['landsat_1'])
  assert.deepEqual(ids(1985,['ozone']),['nimbus_7'])
  assert.deepEqual(ids(1995,['ozone']),[])
  assert.deepEqual(ids(1995,['sea']),['topex_poseidon'])
  // GEDI was stored away for more than a year, but not for a whole calendar year.
  assert.ok(ids(2023,['biomass']).includes('iss'))
  assert.ok(ids(2026,['lights']).length)
})
