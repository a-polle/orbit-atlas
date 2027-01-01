import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from '../ops/export.mjs'
import { missions, products } from '../dist/missions.js'
import { readLink } from '../dist/links.js'

const files = build()

test('the table for scripts and the plain page match the catalog', () => {
  for (const [name, text] of Object.entries(files)) {
    assert.ok(readFileSync(new URL('../dist/' + name, import.meta.url), 'utf8') === text, name + ' is out of date, run node ops/export.mjs')
  }
})

test('every product has one complete line', () => {
  const { products: rows } = JSON.parse(files['satellites.json'])
  assert.equal(rows.length, products.length)
  const lines = files['satellites.csv'].trim().split('\n'), columns = Object.keys(rows[0])
  assert.equal(lines.length, products.length + 1)
  assert.equal(lines[0], columns.join(','))
  for (const [i, line] of lines.slice(1).entries()) {
    // Quoted cells can hold commas.
    assert.equal(line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).length - (line.endsWith(',') ? 0 : 1), columns.length, line)
    const view = readLink(new URL(rows[i].page).hash)
    assert.equal(view.product, products[i])
  }
  assert.ok(lines.some(line => /Nitrogen dioxide \(NO2\)/.test(line)))
  assert.doesNotMatch(files['satellites.csv'] + files['satellites.html'], /undefined|\[object|NaN/)
  // Every link inside the plain page has a target.
  const targets = new Set([...files['satellites.html'].matchAll(/ id="([^"]+)"/g)].map(m => m[1]))
  assert.equal(targets.size, missions.length)
  for (const [, id] of files['satellites.html'].matchAll(/href="#([^"]+)"/g)) assert.ok(targets.has(id), id)
})
