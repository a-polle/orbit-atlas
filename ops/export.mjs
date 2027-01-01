import { writeFile } from 'node:fs/promises'
import { argv } from 'node:process'
import { pathToFileURL } from 'node:url'
import { missions, products, productKey, rowKey, date, frequency } from '../dist/missions.js'
import { access, accountText, dois, identifiers, years } from '../dist/access.js'
import { measures, measureName } from '../dist/catalog.js'
import { records } from '../dist/records.js'
import { checked } from '../dist/sources.js'
import { viewLink } from '../dist/links.js'

// The catalog as a table for scripts and as a page that works without
// JavaScript. Run "node ops/export.mjs" after every change of the catalog.
const site = 'https://orbit-atlas-eo.pages.dev/'
const page = m => viewLink(site, { product: m })
// Plain digits, so that a search for NO2 or CO2 finds its rows.
const plain = text => text.replace(/[₀-₉]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x2080 + 48))

const row = m => {
  const a = access[productKey(m)], names = identifiers(a), engine = names.find(([name]) => name.startsWith('Google'))
  return {
    satellite: m.name, norad_id: m.norad, status: m.ended ? 'retired' : 'active', agencies: Object.keys(m.agencies), sensor: m.sensor, sensor_type: m.tech,
    measures: m.measures.map(key => plain(measureName(key))), product: m.product, level: String(a.level), version: a.version || null, doi: dois(a).map(([doi]) => doi),
    available: years(a) || null, first_day: a.from || null, last_day: m.ended || null,
    resolution: m.pixel, resolution_km: m.km, swath_km: m.geo || m.monthly || m.nadir ? null : m.swath, frequency: frequency(m), interval_hours: m.interval && Number(m.interval.toFixed(2)),
    daylight_only: Boolean(m.sunlit), typical_delay: a.arrives || null, file_format: a.format, sign_up: accountText[a.account], terms: a.terms?.[0] || null, terms_url: a.terms?.[1] || null,
    archive_url: m.data, id_in_archive: names.find(pair => pair !== engine)?.[1] || null, earth_engine_id: engine?.[1] || null, page: page(m)
  }
}
const cell = value => {
  const text = value == null ? '' : Array.isArray(value) ? value.join('; ') : String(value)
  return /[",\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}

const html = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const link = (url, text) => `<a href="${html(url)}">${html(text)}</a>`
const lower = text => text && text[0].toLowerCase() + text.slice(1)
const sentence = parts => parts.filter(Boolean).join(', ')
function list() {
  const topics = Object.keys(measures).map(key => {
    const found = missions.filter(m => products.some(x => x.id === m.id && x.measures.includes(key)))
    return `<li><b>${html(measureName(key))}</b>: ${found.map(m => link('#' + m.id, m.name)).join(', ')}</li>`
  })
  const rows = [...new Set(missions.map(rowKey))].flatMap(key => missions.filter(m => rowKey(m) === key))
  const satellite = m => `<section id="${m.id}">
<h3>${link(page(m), m.name)}</h3>
<p>${html(Object.keys(m.agencies).join(', '))}. Launched ${date(m.launch)}${m.ended ? `, last data ${date(m.ended)}` : ''}.</p>
<ul>
${products.filter(x => x.id === m.id).map(x => {
    const a = access[productKey(x)]
    return `<li><b>${html(x.measures.map(measureName).join(', '))}</b>. ${link(x.data, x.product)} at ${html(x.provider)}${dois(a).length ? ', DOI ' + dois(a).map(([doi]) => link('https://doi.org/' + doi, doi)).join(' and ') : ''}<br>
${html(sentence([x.sensor, lower(years(a)), x.pixel, lower(frequency(x))]))}<br>
${html(x.note)}</li>`
  }).join('\n')}
</ul>
</section>`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Earth observation satellites with free data, Orbit Atlas</title>
<meta name="description" content="${missions.length} satellites with free data: what they measure, since when, how often and where to download it.">
<link rel="canonical" href="${site}satellites">
<link rel="icon" href="./logo.svg">
<style>
body{max-width:46rem;margin:0 auto;padding:24px 18px 60px;background:#04070e;color:#dbe4ef;font:1rem/1.55 system-ui,sans-serif}
h1,h2,h3{color:#f4f7fb;line-height:1.25}h2{margin-top:2.4rem}h3{margin:1.8rem 0 0}
a{color:#66dcff}ul{padding-left:1.1rem}li{margin:.5rem 0;overflow-wrap:anywhere}section p{margin:.2rem 0;color:#9fb0c4}
</style>
</head>
<body>
<h1>Earth observation satellites with free data</h1>
<p>This is the catalog of ${link('./', 'Orbit Atlas')} as a plain page. There you also find a globe with the positions of the satellites, pass times and a search for files. The same table for scripts: ${link('./satellites.csv', 'satellites.csv')} and ${link('./satellites.json', 'satellites.json')}. Last checked on ${date(checked)}.</p>
<h2>Measurements</h2>
<ul>
${topics.join('\n')}
</ul>
<h2>Long records from several satellites</h2>
<p>For trends over many years, use one of these. Their providers join the data of several satellites.</p>
<ul>
${records.filter(r => !r.to || r.to > '2001').map(r => `<li><b>${html(r.measures.map(measureName).join(', '))}</b>. ${link(r.url, r.name)}, ${html(r.product)}, ${r.to ? date(r.from) + ' to ' + date(r.to) : 'since ' + date(r.from)}</li>`).join('\n')}
</ul>
<h2>Active satellites</h2>
${rows.filter(m => !m.ended).map(satellite).join('\n')}
<h2>Retired satellites</h2>
${rows.filter(m => m.ended).map(satellite).join('\n')}
<p>Maintained by Alexander Polle, University of Bremen and Hokkaido University. ${link('https://github.com/a-polle/orbit-atlas/issues', 'Report a mistake')}</p>
</body>
</html>
`
}

export function build() {
  const rows = products.map(row)
  return {
    'satellites.csv': [Object.keys(rows[0]), ...rows.map(Object.values)].map(values => values.map(cell).join(',')).join('\n') + '\n',
    'satellites.json': JSON.stringify({ source: site, checked, products: rows }, null, 1) + '\n',
    'satellites.html': list(),
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'satellites'].map(path => `<url><loc>${site}${path}</loc></url>`).join('\n')}\n</urlset>\n`
  }
}

if (import.meta.url === pathToFileURL(argv[1]).href) {
  for (const [name, text] of Object.entries(build())) await writeFile(new URL('../dist/' + name, import.meta.url), text)
  console.log(products.length, 'products written')
}
