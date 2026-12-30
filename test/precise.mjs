import test from 'node:test'
import assert from 'node:assert/strict'
import { missions } from '../dist/missions.js'
import { install, locate } from '../dist/orbits.js'
import seed from '../dist/elements.json' with {type:'json'}
import cases from './precise.json' with {type:'json'}

// ESA's AUX_RESORB files give Earth-fixed coordinates. Each sample stores UTC
// and X, Y, Z in km. Use the file's velocity to align each sample to the
// millisecond supported by Date. Convert the atlas estimate using WGS 84.
const rad = Math.PI / 180, a = 6378.137, e2 = 0.00669437999014
function fixed({ lat, lon, altitude }) {
  const s = Math.sin(lat*rad), c = Math.cos(lat*rad), n = a / Math.sqrt(1 - e2*s*s)
  return [(n+altitude)*c*Math.cos(lon*rad), (n+altitude)*c*Math.sin(lon*rad), (n*(1-e2)+altitude)*s]
}

test('Sentinel-1C and 1D estimates match ESA’s restituted orbit samples within 1.5 km', t => {
  t.after(() => install(seed))
  install({ checked: '2026-12-30T12:09:00Z', records: cases.map(c => c.record) })
  for (const { record, samples } of cases) {
    const m = missions.find(m => m.norad === record.NORAD_CAT_ID)
    for (const [time, ...truth] of Object.values(samples).flat()) {
      const p = fixed(locate(m,new Date(time)))
      const off = Math.hypot(...p.map((v,i) => v - truth[i]))
      assert.ok(off < 1.5, `${m.id} ${time} ${off.toFixed(2)} km`)
    }
  }
})
