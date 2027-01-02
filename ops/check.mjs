import { readFile, writeFile } from 'node:fs/promises'
import { argv } from 'node:process'
import { products, productKey, wmo } from '../dist/missions.js'
import { access, dois, indexFor } from '../dist/access.js'
import { findFiles } from '../dist/archives.js'
import { launches, needsReview } from '../dist/launches.js'
import { records } from '../dist/records.js'
import { request } from '../dist/request.js'

// A weekly look at what the catalog depends on: links, file searches, product
// versions, newest files, launch dates and planned end years. It changes
// nothing in the catalog. Run "node ops/check.mjs REPORT". The report names every
// finding, and the run counts as failed if something was also wrong last time,
// so a server that is down for a day raises no alarm.
const report = argv[2]
if (!report) { console.error('Name a file for the report'); process.exit(2) }
const day = 864e5, now = Date.now(), findings = []
const found = (kind, key, text) => findings.push({ kind, key, text })
async function all(list, workers, job) {
  const queue = [...list]
  await Promise.all(Array.from({ length: workers }, async () => { while (queue.length) await job(queue.shift()) }))
}

// Links. Some sites refuse scripts but work in a browser.
// The page says that these do not open.
const known = ['10.5067/FIRMS/MODIS/MCD14ML', '10.5067/BOAS71QCXZHD', '10.5067/FY448JEGNJBK'].map(doi => 'https://doi.org/' + doi)
const refuses = ['global.jaxa.jp', 'celestrak.org']
const links = new Set(records.map(r => r.url))
for (const m of products) {
  const a = access[productKey(m)]
  for (const url of [m.source, m.reference, m.swathSource, m.artSource, m.data, wmo(m), a.validation, a.terms?.[1], ...Object.values(m.agencies), ...a.files.map(([, url]) => typeof url === 'function' ? url() : url), ...dois(a).map(([doi]) => 'https://doi.org/' + doi)]) {
    if (url && !known.includes(url) && !refuses.includes(new URL(url).hostname)) links.add(url.split('#')[0])
  }
}
async function broken(url) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30_000)
  try {
    const r = await fetch(url, { signal: stop.signal, headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', accept: 'text/html,*/*' } })
    await r.body?.cancel()
    return r.status >= 400 && r.status
  } catch (error) { return error.cause?.code || error.name } finally { clearTimeout(timer) }
}
const again = []
await all(links, 10, async url => { if (await broken(url)) again.push(url) })
await all(again, 3, async url => { const why = await broken(url); if (why) found('link', url, String(why)) })
await all(known, 3, async url => { if (!await broken(url)) found('link', url, 'Opens again, so the remark on the page can go') })

// "Find files" at five places. A product may have no files at one of them, but not at all five.
const places = [[-1.29, 36.82], [43.06, 141.35], [53.08, 8.8], [39.9, -105.1], [-3.1, -60]]
await all(products.filter(m => access[productKey(m)].search), 5, async m => {
  const key = productKey(m), a = access[key], index = indexFor(a, m.measures[0])
  let files = 0, error
  for (const [lat, lon] of places) {
    try { files += (await findFiles(index ? { ...a, search: { ...a.search, bands: index.bands } } : a, { lat, lon })).files.length } catch (e) { error = e.message }
    if (files) return
  }
  found('files', key, error ? 'The search failed: ' + error : 'No files at five places')
})

// Versions at NASA that are newer than the one here. NASA writes version 6.1 as 61 or 061.
const number = text => parseFloat(String(text).replace(/^\D+/, '').replace(/^(?:0(\d)|([56]))1$/, '$1$2.1')) || 0
await all(products.filter(m => access[productKey(m)].search?.archive === 'nasa'), 5, async m => {
  const key = productKey(m), { search } = access[key]
  try {
    const { feed } = await request('https://cmr.earthdata.nasa.gov/search/collections.json?' + new URLSearchParams({ short_name: search.id }), 30, 'json')
    const versions = feed.entry.map(e => e.version_id)
    if (!versions.length) found('version', key, search.id + ' is gone from the NASA catalog')
    else if (versions.some(v => number(v) > (number(search.version) || number(access[key].version) || Infinity))) found('version', key, `Here ${search.version || access[key].version}, at NASA ${versions.join(', ')}`)
  } catch (e) { found('version', key, e.message) }
})

// A product whose newest file is a month older than its usual delay may have stopped.
// The page already gives this day as the last one.
const paused = { 'iss:ECO_L3T_JET': '2026-11-20' }
const newest = await readFile(new URL('../dist/newest.json', import.meta.url), 'utf8').then(JSON.parse, () => ({ files: {} }))
for (const m of products.filter(m => !m.ended)) {
  const last = newest.files[productKey(m)], a = access[productKey(m)]
  if (last && last > paused[productKey(m)]) found('newest', productKey(m), `New files again, from ${last}, so the remark on the page can go`)
  if (last && last !== paused[productKey(m)] && a.hours && now - Date.parse(last) > a.hours * 3_600_000 + Math.max(30, 2 * (m.interval || 0) / 24) * day) found('newest', productKey(m), 'Newest file from ' + last)
}
for (const m of launches) if (needsReview(m, now)) found('launch', m.id, 'The launch date has passed')
for (const m of products) if (!m.ended && m.through < new Date(now).getUTCFullYear()) found('end', m.id, 'The planned end was ' + m.through)

const before = await readFile(report, 'utf8').catch(() => '')
findings.sort((a, b) => a.kind.localeCompare(b.kind) || a.key.localeCompare(b.key))
const lines = findings.map(f => ({ ...f, repeated: before.includes(`${f.kind} ${f.key}:`) }))
await writeFile(report, `Orbit Atlas check of ${new Date(now).toISOString()}\n${links.size} links, ${products.length} products\n\n${lines.map(f => `${f.repeated ? 'AGAIN ' : 'new   '}${f.kind} ${f.key}: ${f.text}`).join('\n') || 'Nothing found'}\n`)
const open = lines.filter(f => f.repeated).length
console.log(lines.length, 'findings,', open, 'of them for the second time. See', report)
process.exitCode = open ? 1 : 0
