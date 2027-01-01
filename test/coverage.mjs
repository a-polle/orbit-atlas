import test from 'node:test'
import assert from 'node:assert/strict'
import { missions, products } from '../dist/missions.js'
import { diskAngle, distance, fullDiskLimit, scanAt, strips, sunElevation, viewZenith } from '../dist/passes.js'
import { groundDistance, heading, travel } from '../dist/geodesic.js'
import { diskRim, groundTrack, minutes, pastPath, pastSwath, pathHours, sweeps } from '../dist/coverage.js'
import { fleets } from '../dist/fleets.js'
import { epoch, install, locate } from '../dist/orbits.js'
import seed from '../dist/elements.json' with {type:'json'}

install(seed)

const when = new Date(seed.checked)
const find = id => missions.find(m => m.id === id)
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-6, x + ' vs ' + y)

test('swath edges follow each product along the ground track', () => {
  for (const m of products.filter(m => !m.ended && !m.geo && !m.monthly)) {
    const rows = groundTrack(m,when,locate)
    assert.equal(rows[0].seconds,-60*minutes)
    assert.equal(rows.at(-1).seconds,60*minutes)
    for (const {seconds,scans} of rows) {
      const p = locate(m,new Date(+when + seconds*1000))
      assert.equal(scans.length,strips(m,p.altitude).length)
      for (const [i,[a,b]] of strips(m,p.altitude).entries()) {
        const start = scans[i][0], end = scans[i].at(-1)
        close(groundDistance(p,start),Math.abs(a))
        close(groundDistance(p,end),Math.abs(b))
        close(groundDistance(start,end),b-a)
      }
    }
  }
})

test('pointing range follows altitude while the width of one observation stays fixed', () => {
  const gedi = products.find(m => m.sensor === 'GEDI')
  for (const [m, width, reach] of [[gedi,4.2,45],[find('gosat_2'),9.7,440],[find('tanager_1'),18.6,254],[find('tanager_2'),18.6,278]]) {
    const [[left,right]] = strips(m)
    assert.equal(m.swath,width)
    assert.equal(Math.round(right),reach)
    close(left,-right)
    assert.ok(strips(m, m.altitude + 10)[0][1] > right)
  }
})

test('Sentinel-1 points right on both legs and crosses the date line', () => {
  const here = {lat:0,lon:179}
  const scan = lat => scanAt(find('sentinel_1c'),here,{lat,lon:179})[0]
  assert.ok(scan(1).every(p => p.lon < -170))
  assert.ok(scan(-1).every(p => p.lon > 170 && p.lon < 179))
})

test('the two SWOT strips remain separate and Sentinel-3 reaches farther right', () => {
  const here = {lat:89.95,lon:0}, next = {lat:89.96,lon:0}
  const [left,right] = scanAt(find('swot'),here,next)
  close(groundDistance(left.at(-1),right[0]),20)
  const [camera] = scanAt(find('sentinel_3b'),here,next)
  assert.ok(camera[0].lon < 0 && camera.at(-1).lon > 0)
  close(groundDistance(here,camera[0]),327)
  close(groundDistance(here,camera.at(-1)),947)
})

test('geostationary coverage uses the pass limit and clips to the visible hemisphere', () => {
  for (const m of missions.filter(m => m.geo)) {
    const {altitude} = locate(m,when)
    const angle = diskAngle(altitude)
    const edge = distance({lat:0,lon:0},{lat:0,lon:angle * 180/Math.PI})
    close(viewZenith(edge,altitude),fullDiskLimit)
    assert.equal(diskRim(-1,angle),null)
    assert.equal(diskRim(1,angle).limb,0)
    for (const depth of [-0.7,0,0.8]) {
      const {rim,limb} = diskRim(depth,angle)
      assert.ok(limb > 0 && limb < Math.PI)
      close(Math.hypot(rim[0].x,rim[0].y),1)
      close(Math.hypot(rim.at(-1).x,rim.at(-1).y),1)
      assert.ok(rim.every(({x,y}) => Math.hypot(x,y) < 1 + 1e-10))
    }
  }
})

test('an archive or expired orbit produces no coverage', () => {
  const m = find('noaa_21')
  assert.deepEqual(groundTrack(find('snpp'),when,locate),[])
  assert.deepEqual(groundTrack(m,new Date(+epoch(m) + 15*86400000),locate),[])
})

test('the past path follows the satellite back one day over the turning Earth', () => {
  const m = find('sentinel_1c'), path = pastPath(m,when,locate)
  assert.equal(path.length,pathHours*60+1)
  assert.ok(+when - path.at(-1).time < 60000 && path.at(-1).time <= +when)
  for (const [i,p] of path.entries()) {
    const here = locate(m,new Date(p.time))
    close(here.lat,p.lat)
    // 7.5 km a second is close to 400 km a minute on the ground.
    if (i) assert.ok(Math.abs(distance(path[i-1],p) - 400) < 25)
  }
  // Earth turns below the orbit, so each lap crosses the equator farther west.
  const north = path.filter((p,i) => i && path[i-1].lat < 0 && p.lat >= 0)
  assert.ok(north.length >= 14)
  const shift = ((north[1].lon - north[0].lon) % 360 + 540) % 360 - 180
  assert.ok(Math.abs(shift + 24.7) < 0.6, shift)
})

test('the past swath keeps its width and leaves out the wrong light', () => {
  const rows = m => pastSwath(m,pastPath(m,when,locate),locate)
  const crossings = new Set()
  for (const m of products.filter(m => !m.ended && !m.geo && !m.monthly)) {
    const all = rows(m), lit = all.filter(row => row.scans.some(scan => scan.length))
    assert.equal(all.length,pathHours*60+1)
    if (!m.sunlit && !m.nightOnly) assert.equal(lit.length,all.length)
    else assert.ok(lit.length > all.length * 0.25 && lit.length < all.length * 0.75, m.name)
    for (const {time,scans} of all) {
      const date = new Date(time), p = locate(m,date)
      const full = scanAt(m,p,locate(m,new Date(time+1000)))
      const suitable = q => m.nightOnly ? sunElevation(q,date) <= 0 : !m.sunlit || sunElevation(q,date) > 0
      assert.equal(scans.length,full.length)
      for (const [i,scan] of scans.entries()) {
        const left = suitable(full[i][0]), right = suitable(full[i].at(-1))
        if (!left && !right) { assert.equal(scan.length,0); continue }
        const [a,b] = strips(m,p.altitude)[i]
        if (left && right) close(groundDistance(scan[0],scan.at(-1)),b-a)
        else {
          crossings.add(m.nightOnly ? 'night' : 'day')
          close(sunElevation(left ? scan.at(-1) : scan[0],date),0)
          assert.ok(groundDistance(scan[0],scan.at(-1)) < b-a)
        }
        if (left) close(groundDistance(scan[0],full[i][0]),0)
        if (right) close(groundDistance(scan.at(-1),full[i].at(-1)),0)
        assert.ok(scan.slice(1,-1).every(suitable))
      }
    }
  }
  assert.deepEqual(crossings,new Set(['day','night']))
})

test('ground distances match GeographicLib on the WGS 84 ellipsoid', () => {
  // Start, direction in degrees, distance in km and the end point from GeographicLib.
  for (const [lat,lon,direction,km,toLat,toLon] of [
    [0,179,90,1530,0,-167.2557762], [45,10,0,1530,58.7511090,10], [43.06,141.35,102,617,41.6719931,148.6053973],
    [89.95,0,90,947,81.5207074,89.6645861], [-75,-60,250,1300,-74.5616570,-105.4243911]
  ]) {
    const from = {lat,lon}, to = travel(from,direction*Math.PI/180,km)
    close(to.lat,toLat)
    close(to.lon,toLon)
    close(groundDistance(from,to),km)
    close(Math.cos(heading(from,travel(from,direction*Math.PI/180,0.1)) - direction*Math.PI/180),1)
  }
  assert.equal(groundDistance({lat:5,lon:5},{lat:5,lon:5}),0)
  assert.equal(groundDistance({lat:0,lon:0},{lat:0.1,lon:179.9}),null)
})

test('only satellites with a moving swath are drawn beside the selected one', () => {
  const drawn = missions.filter(sweeps)
  assert.ok(drawn.length > 20)
  assert.ok(drawn.every(m => m.swath > 0 && !m.geo && !m.monthly && !m.ended))
  assert.ok(!fleets.some(sweeps))
  for (const id of ['goes_19','grace_fo','envisat']) assert.ok(!drawn.some(m => m.id === id))
  for (const id of ['noaa_21','sentinel_2c','oco_2']) assert.ok(drawn.some(m => m.id === id))
})

test('other swaths appear only where the light suits the sensor', () => {
  const count = (id,lit) => {
    let n = 0
    for (let k = 0; k < 20; k++) for (const row of groundTrack(find(id),new Date(+when + k * 300000),locate,lit)) n += row.scans.flat().length
    return n
  }
  const share = id => count(id,true) / count(id,false)
  assert.ok(share('sentinel_2c') > 0.2 && share('sentinel_2c') < 0.8, 'daylight only: ' + share('sentinel_2c'))
  assert.equal(share('sentinel_1c'),1)
})
