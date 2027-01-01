import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { byKey } from '../dist/catalog.js'

test('the days of the newest files belong to active products', () => {
  const { checked, files } = JSON.parse(readFileSync(new URL('../dist/newest.json', import.meta.url), 'utf8'))
  assert.ok(Object.keys(files).length > 70)
  for (const [key, day] of Object.entries(files)) {
    assert.ok(byKey(key) && !byKey(key).ended, key)
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(day) && Date.parse(day) <= Date.parse(checked) + 864e5, key)
  }
})
