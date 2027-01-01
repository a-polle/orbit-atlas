import test from 'node:test'
import assert from 'node:assert/strict'
import { passes, fixedView, outOfReach, switchedOff, distance, viewZenith, sunElevation, sunPoint, parsePlace, usable } from '../dist/passes.js'
import { json2satrec, propagate, eciToGeodetic, gstime } from '../dist/lib/satellite.js'
import { readFileSync } from 'node:fs'
import { initPlanner } from '../dist/planner.js'
import { products } from '../dist/missions.js'

// Passes opens in the visitor's time zone.
process.env.TZ = 'UTC'

// Real acquisitions from the public archives, with orbit data of 30 December 2026.
const { elements, observed } = JSON.parse(readFileSync(new URL('./acquisitions.json', import.meta.url)))
const orbits = Object.fromEntries(Object.entries(elements).map(([id, e]) => [id, json2satrec(e)]))
const locate = (m, date) => {
  const at = eciToGeodetic(propagate(orbits[m.id], date).position, gstime(date))
  return { lat: at.latitude * 180 / Math.PI, lon: at.longitude * 180 / Math.PI, altitude: at.height }
}

for (const { mission, place, name, from, days, times, tolerance } of observed) {
  test(`${mission.id} passes over ${name} match the archive`, () => {
    const found = passes(mission, place, locate, { from: new Date(from), days }).passes.filter(usable)
    assert.equal(found.length, times.length)
    found.forEach((pass, i) => {
      const [start, end] = times[i].map(Date.parse)
      assert.ok(pass.time >= start - tolerance * 1000 && pass.time <= end + tolerance * 1000, pass.time.toISOString())
    })
  })
}

test('switching from fire to night lights skips the next daylight pass on the same satellite', t => {
  const when = new Date('2026-12-26T10:00:00Z')
  t.mock.timers.enable({ apis: ['Date'], now: +when })
  const [fire, lights] = products.filter(m => m.id === 'noaa_21')
  const place = { name: 'Nairobi', lat: -1.29, lon: 36.82 }
  const planner = initPlanner({ locate, epoch: () => when, initialPlace: place })
  assert.match(planner.next(fire), /26 Dec, 10:/)
  assert.match(planner.next(lights), /26 Dec, 23:/)
  assert.match(planner.next(fire), /26 Dec, 10:/)
  t.mock.timers.tick(3600000)
  assert.match(planner.next(fire), /26 Dec, 23:/)
})

test('a radar that looks to the right skips places on the left', () => {
  const orbit = (m, date) => ({ lat: (date - 1e12) / 60000 * 3.6 - 90, lon: 0, altitude: 700 })
  const radar = { strips: [[300, 600]] }, options = { from: new Date(1e12 + 20 * 60000), days: 10 / 1440 }
  assert.equal(passes(radar, { lat: 0, lon: 4 }, orbit, options).passes.length, 1)
  assert.equal(passes(radar, { lat: 0, lon: 4 }, orbit, options).passes[0].side, 'right')
  assert.equal(passes(radar, { lat: 0, lon: -4 }, orbit, options).passes.length, 0)
  assert.ok(Math.abs(passes(radar, { lat: 0, lon: 1 }, orbit, options).miss.missed - 188.8) < 0.2)
})

test('geometry and sun height agree with known values', () => {
  assert.ok(Math.abs(distance({ lat: 0, lon: 179.5 }, { lat: 0, lon: -179.5 }) - 111.195) < 0.01)
  assert.equal(viewZenith(0, 700), 0)
  assert.ok(Math.abs(viewZenith(distance({ lat: 0, lon: 0 }, { lat: 0, lon: 81.3 }), 35786) - 90) < 0.1)
  // Local noon at the December solstice: 90 - latitude - 23.44.
  assert.ok(Math.abs(sunElevation({ lat: 43.06, lon: 141.35 }, new Date('2026-12-21T02:33:00Z')) - 23.5) < 0.1)
  // At the June solstice the Sun is over the Tropic of Cancer, near 0° at noon UTC.
  const june = sunPoint(new Date('2026-06-21T12:00:00Z'))
  assert.ok(Math.abs(june.lat - 23.44) < 0.01 && Math.abs(june.lon) < 1)
  assert.ok(sunElevation({ lat: 43.06, lon: 141.35 }, new Date('2026-12-21T14:33:00Z')) < -60)
})

test('a geostationary satellite sees its own disk only', () => {
  const east = () => ({ lat: 0, lon: -75.2, altitude: 35786 })
  assert.equal(fixedView({}, { lat: 40.7, lon: -74 }, east).visible, true)
  assert.equal(fixedView({}, { lat: 43.06, lon: 141.35 }, east).visible, false)
})

test('a sensor with a fixed scan area sees only that area', () => {
  const tempo = products.find(m => m.id === 'tempo')
  const host = () => ({ lat: 0, lon: -91, altitude: 35786 })
  for (const [lat, lon] of [[40.7,-74],[34.05,-118.2],[19.4,-99.1],[53.5,-113.5]]) assert.equal(fixedView(tempo, { lat, lon }, host).visible, true, lat + ', ' + lon)
  for (const [lat, lon] of [[4.7,-74.1],[43.06,141.35],[64.1,-21.9],[-33.4,-70.7]]) assert.equal(fixedView(tempo, { lat, lon }, host).visible, false, lat + ', ' + lon)
})

test('the western lightning camera sees places on both sides of the date line', () => {
  const glm = products.find(m => m.id === 'goes_18' && m.sensor === 'GLM')
  const host = () => ({ lat: 0, lon: -137, altitude: 35786 })
  for (const [lat, lon] of [[21.3,-157.9],[-18.14,178.44],[-18.14,-181.56],[37.8,-122.4]]) assert.equal(fixedView(glm, { lat, lon }, host).visible, true, lat + ', ' + lon)
  for (const [lat, lon] of [[43.06,141.35],[53.08,8.8],[64.2,-149.5]]) assert.equal(fixedView(glm, { lat, lon }, host).visible, false, lat + ', ' + lon)
})

test('GEMS covers East Asia in daylight within the instrument limits', () => {
  const host = () => ({ lat:0, lon:128.2, altitude:35786 })
  const scans = products.filter(m => m.sensor === 'GEMS')
  assert.equal(scans.length, 2)
  for (const m of scans) {
    assert.equal(m.sunlit, true)
    assert.equal(fixedView(m, {lat:37.57,lon:126.98}, host).visible, true)
    assert.equal(fixedView(m, {lat:-33.86,lon:151.2}, host).visible, false)
    assert.equal(fixedView(m, {lat:51,lon:128.2}, host).visible, false)
  }
})

test('a monthly gravity map has no viewing swath or next observation time', () => {
  const grace = products.find(m => m.id === 'grace_fo')
  assert.equal(grace.swath, null)
  const planner = initPlanner({ initialPlace: { lat: 53, lon: 9 } })
  assert.equal(planner.next(grace), '')
})

test('Biomass has no passes where its radar stays off', () => {
  const biomass = products.find(m => m.id === 'biomass')
  const off = { Bremen: [53.08, 8.8], Chicago: [41.88, -87.63], Managua: [12.11, -86.24], Reykjavik: [64.15, -21.94], Tunis: [36.8, 10.18] }
  const on = { Nairobi: [-1.29, 36.82], Sapporo: [43.06, 141.35], Manaus: [-3.1, -60.02], Dakar: [14.69, -17.45], Yakutsk: [62.03, 129.73] }
  for (const [name, [lat, lon]] of Object.entries(off)) {
    assert.ok(switchedOff(biomass, { lat, lon }), name)
    assert.match(initPlanner({ epoch: () => new Date(), initialPlace: { name, lat, lon } }).next(biomass), /Radar off here/)
  }
  for (const [name, [lat, lon]] of Object.entries(on)) assert.ok(!switchedOff(biomass, { lat, lon }), name)
  assert.ok(!switchedOff(products.find(m => m.id === 'nisar'), { lat: 53.08, lon: 8.8 }))
})

test('places beyond the turning point of an orbit are out of view', () => {
  // A round orbit that turns back at 51.6°, like the one of the Space Station.
  const turn = 51.6 * Math.PI / 180
  const orbit = (m, date) => ({ lat: Math.asin(Math.sin(turn) * Math.sin(date / 60000 / 93 * 2 * Math.PI)) * 180 / Math.PI, lon: 0, altitude: 420 })
  const [emit, heat] = products.filter(m => m.id === 'iss')
  const out = (m, lat) => outOfReach(m, { lat, lon: 9 }, orbit, 0)
  assert.deepEqual([50.1, 52, 53.08, -53.08, 69.6].map(lat => out(emit, lat)), [false, false, true, true, true])
  // ECOSTRESS looks farther to the side.
  assert.ok(!out(heat, 53.08) && out(heat, 55))
  assert.ok(!outOfReach(products.find(m => m.id === 'sentinel_2c'), { lat: 80, lon: 0 }, () => null))
})

test('the next pass can come from a sister satellite', t => {
  const when = new Date('2026-12-26T10:00:00Z')
  t.mock.timers.enable({ apis: ['Date'], now: +when })
  const place = { name: 'Nairobi', lat: -1.29, lon: 36.82 }
  const twin = products.find(m => m.id === 'noaa_21'), other = { ...twin, id: 'other', name: 'Other', norad: 1 }
  // The second satellite flies the same path two hours earlier.
  const both = (m, date) => locate({ id: 'noaa_21' }, new Date(+date + (m === other ? 2 * 3600000 : 0)))
  const alone = initPlanner({ locate: both, epoch: () => when, initialPlace: place })
  const pair = initPlanner({ locate: both, epoch: () => when, initialPlace: place, sisters: () => [twin, other] })
  assert.doesNotMatch(alone.next(twin), /Other/)
  assert.match(pair.next(twin), /Next over Nairobi/)
})

test('places can be typed in several ways', () => {
  const sapporo = { lat: 43.06, lon: 141.35 }
  for (const text of ['43.06, 141.35', '43.06 141.35', '43.06°N 141.35°E', '141.35E, 43.06N', '(43.06, 141.35)', '43°03\'36"N 141°21\'00"E', '43° 3.6′ N, 141° 21′ E']) assert.deepEqual(parsePlace(text), sapporo)
  assert.deepEqual(parsePlace('53.16S 70.91W'), { lat: -53.16, lon: -70.91 })
  assert.equal(parsePlace('43°61′N, 141°21′E'), null)
  assert.equal(parsePlace('43°03′60″N, 141°21′E'), null)
  for (const text of ['Sapporo', '', '43.06', '95, 10', '10, 190', '1 2 3', '10E 20E', '10N 20N']) assert.equal(parsePlace(text), null, text)
})

test('the search finds countries by their first letters and cities by full name', async t => {
  const list = JSON.parse(readFileSync(new URL('../dist/places.json', import.meta.url), 'utf8'))
  t.mock.method(globalThis, 'fetch', async () => Response.json(list))
  const { find } = initPlanner({ initialPlace: null })
  const [japan] = await find('japa')
  assert.equal(japan.title, 'Japan')
  assert.equal(japan.place.name, 'Central Japan')
  assert.ok(Math.abs(japan.place.lat - 36) < 2 && Math.abs(japan.place.lon - 138) < 2)
  assert.equal((await find('USA'))[0].title, 'United States of America')
  assert.equal((await find('central african'))[0].place.name, 'Central African Republic')
  assert.equal((await find('Sapporo'))[0].place.name, 'Sapporo')
  for (const [query, name] of [['Hokkaido','Hokkaido'],['California','California'],['Scotland','Scotland'],['NYC','New York'],['Köln','Cologne'],
    ['München','Munich'],['Wien','Vienna'],['Türkiye','Central Turkey'],['Copenhagen','København'],['Deutschland','Central Germany']])
    assert.equal((await find(query))[0].place.name, name)
  // Ordinary satellite searches must not suggest a place.
  for (const text of ['no', 'sentinel', 'fire', 'aqua', 'methane', 'landsat', 'radar', 'sappor']) assert.deepEqual(await find(text), [], text)
  for (const [name, , lat, lon] of list) assert.ok(name && Math.abs(lat) <= 90 && Math.abs(lon) <= 180, name)
})

test('Explore and Passes agree on exact country names and aliases', async t => {
  const list = JSON.parse(readFileSync(new URL('../dist/places.json', import.meta.url), 'utf8'))
  t.mock.method(globalThis, 'fetch', async () => Response.json(list))
  const { find } = initPlanner({ initialPlace: null })
  for (const [query, name] of [['Niger','Niger'],['Dominica','Dominica'],['Bahamas','The Bahamas'],
    ['US','United States of America'],['UK','United Kingdom'],['Armenia','Armenia']]) {
    const [result] = await find(query)
    assert.equal(result.title, name)
    assert.equal(result.country, '')
    assert.equal(result.exact, true)
    assert.deepEqual((await find(query,true))[0], result)
  }
})
