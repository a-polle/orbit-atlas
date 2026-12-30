import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { missions, age, status, sunset, wmo } from '../dist/missions.js'

test('each product has a unique platform, artwork and source links', () => {
  assert.equal(new Set(missions.map(m => m.id)).size, missions.length)
  for (const m of missions) {
    assert.ok(statSync(new URL('../dist/art/' + m.image, import.meta.url)).size > 1000)
    for (const url of [wmo(m), m.source, m.reference, m.data]) {
      assert.equal(new URL(url).protocol, 'https:')
    }
    assert.ok(m.interval > 0 && m.km > 0 && m.altitude > 0)
    assert.equal(Boolean(m.ended), !m.through)
    if (m.through) assert.match(sunset(m), /or later$/)
  }
})

test('archived mission age stops at the instrument end date', () => {
  const archive = missions.filter(m => status(m) === 'Archive')
  assert.deepEqual(archive.map(m => m.id), ['snpp'])
  assert.equal(age(archive[0]), '15 yr 0 mo')
  assert.equal(age({launch: '2024-04-25', ended: '2025-04-24'}), '0 yr 11 mo')
})

test('separate methane and rapid fire products', () => {
  const methane = missions.filter(m => m.gases.includes('CH₄'))
  assert.deepEqual(methane.map(m => m.name).sort(), ['GOSAT-2', 'Sentinel-5P'])
  const rapid = missions.filter(m => !m.gases.length && m.interval <= 1)
  assert.deepEqual(rapid.map(m => m.name), ['GOES-19'])
})
