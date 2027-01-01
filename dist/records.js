import { products, productKey, rowKey } from './missions.js'
import { access } from './access.js'
import { rowName } from './catalog.js'

// Records that join the data of several satellites. They have no orbit, so they
// have no card. Get data shows them above the satellites that measure the same.
const doi = id => 'https://doi.org/' + id
export const records = [
  { measures: ['seaIce'], name: 'NASA sea ice record', product: 'NSIDC-0051', from: '1978-10-26', to: '2025-12-31', url: doi('10.5067/MPYG15WAA4WX') },
  { measures: ['sea'], name: 'NASA sea level record', product: 'NASA_SSH_REF_SIMPLE_GRID_V11', from: '1992-10-21', url: doi('10.5067/NSREF-SG0V11') },
  { measures: ['crops', 'drought'], name: 'NOAA vegetation record', product: 'NOAA NDVI record, version 5', from: '1981-06-24', url: 'https://www.ncei.noaa.gov/products/climate-data-records/normalized-difference-vegetation-index' },
  { measures: ['sst'], name: 'NOAA sea temperature record', product: 'OISST, version 2.1', from: '1981-09-01', url: 'https://www.ncei.noaa.gov/products/optimum-interpolation-sst' },
  { measures: ['rain'], name: 'NASA precipitation record', product: 'GPM_3IMERGDL', from: '1998-01-01', url: doi('10.5067/GPM/IMERGDL/DAY/07') },
  { measures: ['radiation'], name: 'NASA radiation record', product: 'CERES_EBAF-TOA', from: '2000-03-01', url: doi('10.5067/TERRA-AQUA-NOAA20/CERES/EBAF-TOA_L3B004.2.1') },
  { measures: ['land', 'crops', 'forest'], name: 'NASA record of Landsat and Sentinel-2', product: 'HLSL30 and HLSS30', from: '2013-04-11', url: doi('10.5067/HLS/HLSL30.002') },
  { measures: ['height'], name: 'NASA elevation map', product: 'NASADEM_HGT', from: '2000-02-11', to: '2000-02-22', url: doi('10.5067/MEASURES/NASADEM/NASADEM_HGT.001') }
]

const day = 864e5
const span = ({ from, to, gap }, now) => {
  const start = Date.parse(from), end = to ? Date.parse(to.length > 7 ? to : to + '-28') + day : now
  return gap ? [[start, Date.parse(gap[0])], [Date.parse(gap[1]), end]] : [[start, end]]
}
const year = ms => new Date(ms).getUTCFullYear()
function words(spans, now) {
  const first = year(spans[0][0]), last = Math.max(...spans.map(s => s[1]))
  return last >= now ? 'since ' + first : first === year(last - 1) ? String(first) : first + ' to ' + year(last - 1)
}

// When each row of the catalog has data for one measurement. Sister satellites
// share a line, and one without a first day in the archive has none.
export function timeline(key, now = Date.now()) {
  const wanted = products.filter(m => m.measures.includes(key))
  const rows = new Map(), dated = wanted.filter(m => access[productKey(m)].from)
  for (const m of dated) {
    const row = rows.get(rowKey(m)) || { members: [], spans: [] }
    if (row.members.some(x => x.id === m.id)) continue
    const a = access[productKey(m)]
    row.members.push(m)
    // Some archives receive new files in batches and have a last day for now.
    // The file of GRACE-FO also holds the months of GRACE, which has its own line.
    const start = m.craft ? 0 : Date.parse(m.launch)
    row.spans.push(...span({ ...a, to: m.ended && a.to }, now).map(([from, to]) => [Math.max(from, start), to]).filter(([from, to]) => from < to))
    rows.set(rowKey(m), row)
  }
  const satellites = [...rows.values()].map(row => ({ ...row, name: rowName(row.members) }))
  const joined = records.filter(r => r.measures.includes(key)).map(r => ({ ...r, spans: span(r, now) }))
  for (const row of [...joined, ...satellites]) {
    // Times without a pause between them make one bar.
    row.spans = row.spans.sort((a, b) => a[0] - b[0]).reduce((list, [from, to]) => {
      const last = list.at(-1)
      if (last && from <= last[1]) last[1] = Math.max(last[1], to)
      else list.push([from, to])
      return list
    }, [])
    row.years = words(row.spans, now)
  }
  satellites.sort((a, b) => a.spans[0][0] - b.spans[0][0])
  const all = [...joined, ...satellites]
  if (!all.length) return { rows: all }
  const undated = [...new Set(wanted.filter(m => !dated.some(x => x.id === m.id)).map(m => m.name))]
  return { rows: all, undated, first: year(Math.min(...all.map(r => r.spans[0][0]))), last: year(now) }
}
