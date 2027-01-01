import test from 'node:test'
import assert from 'node:assert/strict'
import { missions, products } from '../dist/missions.js'
import { epoch, equatorTimes, install, loadOrbits, locate, passTime, trajectory, freshness } from '../dist/orbits.js'
import { readGP, combine, epochMs, fetchGP, hour } from '../dist/orbit-data.js'
import seed from '../dist/elements.json' with {type:'json'}

const when = new Date(seed.checked)
const find = id => missions.find(m => m.id === id)

test('the page gets its orbit records from the shared file and opens without them', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => { throw Error('offline') })
  await loadOrbits()
  assert.equal(locate(find('noaa_21'),when),null)
  assert.equal(passTime(find('noaa_21')),'')
  request.mock.mockImplementation(async () => Response.json(seed))
  await loadOrbits()
  assert.equal(request.mock.calls.at(-1).arguments[0],'./elements.json')
  assert.ok(locate(find('noaa_21'),when))
  install(seed)
})

test('spacecraft still in orbit have recent elements and plausible positions', () => {
  for (const m of missions) {
    if (m.reentered) {
      assert.equal(locate(m,when),null)
      assert.equal(epoch(m),null)
      continue
    }
    assert.equal(freshness(m,when),'fresh',m.id)
    const p = locate(m,when)
    assert.ok(Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180, m.id)
    // Operators lower a retired satellite. Landsat 5 is now 99 to 192 km below its old orbit.
    assert.ok(Math.abs(p.altitude - m.altitude) < (m.ended ? 200 : 90), m.id)
    const [,,,mid] = trajectory(m,when,6)
    assert.deepEqual(mid,p)
  }
})

test('estimated longitudes agree with the WMO geostationary slots', () => {
  for (const [id,longitude] of [['goes_19',-75.2],['himawari_9',140.7],['meteosat_12',-0.3],['geo_kompsat_2b',128.2]]) {
    const p = locate(find(id),when)
    assert.ok(Math.abs(p.lat)<1 && Math.abs(p.lon-longitude)<1, id)
  }
})

test('a moving position is labeled stale after 72 hours and withheld after 14 days', () => {
  const m = find('noaa_21')
  const at = hours => new Date(+epoch(m) + hour*hours)
  assert.notDeepEqual(locate(m,at(0)),locate(m,at(0.01)))
  assert.equal(freshness(m,at(73)),'aging')
  assert.equal(locate(m,at(340)),null)
  assert.deepEqual(trajectory(m,at(340)),[])
})

test('usual pass times agree with the published equator crossings', () => {
  // Sentinel-2 at 10:30, Landsat near 10:12, Sentinel-3 at 10:00 and Sentinel-1
  // at 06:00 southbound, NOAA-21 at 13:25 northbound.
  for (const [id,hour] of [['sentinel_2c',10.5],['landsat_9',10.2],['sentinel_3b',10],['sentinel_1c',6],['noaa_21',13.42]]) {
    assert.ok(equatorTimes(find(id)).some(h => Math.abs(h - hour) < 0.25),id + ' ' + equatorTimes(find(id)))
  }
  assert.match(passTime(find('sentinel_2c')),/^About 10:\d\d solar time$/)
  assert.match(passTime(find('noaa_21')),/^About 01:\d\d and 13:\d\d solar time$/)
  assert.match(passTime(products.find(m => m.nightOnly)),/^About 01:\d\d solar time$/)
  for (const id of ['goes_19','iss','envisat']) assert.equal(passTime(find(id)),'',id)
})

test('GP reader keeps the last verified elements when the feed is incomplete or invalid', () => {
  const r = seed.records[0]
  const ids = [r.NORAD_CAT_ID]
  const csv = Object.keys(r).join(',') + '\r\n' + Object.values(r).join(',') + '\r\n'
  assert.deepEqual(readGP(csv,ids),[r])
  assert.deepEqual(readGP(csv,[]),[])
  assert.throws(()=>readGP('Server busy',ids))
  const newer = {...r,EPOCH:new Date(+when + hour).toISOString()}
  assert.equal(combine([r],[newer],+when)[0],newer)
  for (const bad of [{OBJECT_ID:'unknown'},{ECCENTRICITY:9},{MEAN_MOTION:NaN},
    {EPOCH:'invalid'},{EPOCH:'2001-04-01T00:00:00Z'},{EPOCH:'2999-01-01T00:00:00Z'}]) {
    assert.equal(combine([r],[{...newer,...bad}],+when)[0],r)
  }
})

test('retired satellites missing from a group get individual orbit checks', async t => {
  const pair = seed.records.filter(r => [39634,41456].includes(r.NORAD_CAT_ID))
  const calls = []
  const updated = pair.map(r => ({...r, EPOCH:new Date(epochMs(r) + 48 * hour).toISOString()}))
  let now = +when + 72 * hour, status = 200
  t.mock.method(Date, 'now', () => now)
  t.mock.method(globalThis, 'fetch', async url => {
    const query = new URL(url).searchParams
    const id = Number(query.get('CATNR'))
    if (id) calls.push(id)
    if (id && status !== 200) return new Response('',{status})
    const rows = updated.filter(r => r.NORAD_CAT_ID === (query.get('GROUP') === 'resource' ? 39634 : id))
    return new Response([Object.keys(pair[0]), ...rows.map(Object.values)].join('\n'))
  })
  const result = await fetchGP(pair)
  assert.deepEqual(calls,[41456])
  assert.deepEqual(result.records,updated)
  // One that CelesTrak no longer lists keeps its old record. Any other error stops the update.
  status = 404
  assert.deepEqual((await fetchGP(pair)).records,[updated[0],pair[1]])
  status = 403
  await assert.rejects(fetchGP(pair),/403/)
  // A record from the last day and a half is new enough.
  now = epochMs(pair[1]) + 30 * hour
  calls.length = 0
  await fetchGP(pair)
  now += 300 * hour
  await fetchGP(pair,false)
  assert.deepEqual(calls,[])
})
