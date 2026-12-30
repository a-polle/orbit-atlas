import test from 'node:test'
import assert from 'node:assert/strict'
import { missions } from '../dist/missions.js'
import { install, locate } from '../dist/orbits.js'
import cases from './precise.json' with {type:'json'}

// ESA's precise Sentinel-1 orbits (AUX_RESORB), Earth-fixed in km, compared
// with the CelesTrak records of 30 December 2026. Ellipsoid: WGS 84.
const rad = Math.PI / 180, a = 6378.137, e2 = 0.00669437999014
function fixed({ lat, lon, altitude }) {
  const s = Math.sin(lat*rad), c = Math.cos(lat*rad), n = a / Math.sqrt(1 - e2*s*s)
  return [(n+altitude)*c*Math.cos(lon*rad), (n+altitude)*c*Math.sin(lon*rad), (n*(1-e2)+altitude)*s]
}

test('positions stay within 1.5 km of precise orbits for three days', () => {
  install({ checked: '2026-12-30T12:09:00Z', records: cases.map(c => c.record) })
  for (const { record, positions } of cases) {
    const m = missions.find(m => m.norad === record.NORAD_CAT_ID)
    for (const [time, ...truth] of positions) {
      const p = fixed(locate(m,new Date(time)))
      const off = Math.hypot(...p.map((v,i) => v - truth[i]))
      assert.ok(off < 1.5, `${m.id} ${time} ${off.toFixed(2)} km`)
    }
  }
})
