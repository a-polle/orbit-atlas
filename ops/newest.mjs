import { readFile, writeFile, rename } from 'node:fs/promises'
import { products, productKey } from '../dist/missions.js'
import { access } from '../dist/access.js'
import { request } from '../dist/request.js'

// Asks each archive once a day for the day of its newest file, worldwide. The
// page shows it, so readers see when a satellite has stopped. If an archive
// does not answer, the last known day stays.
const target = new URL('../dist/newest.json', import.meta.url), pending = new URL('./newest.pending', import.meta.url)
const hour = 3_600_000, now = Date.now()
const stac = base => async ({ id, platform }) => {
  const query = { collections: id, query: JSON.stringify({ platform: { eq: platform } }), limit: 1, sortby: '-datetime', datetime: new Date(now - 60 * 24 * hour).toISOString().slice(0, 19) + 'Z/..' }
  if (base.includes('element84')) query.sortby = '-properties.datetime'
  return (await request(base + '/search?' + new URLSearchParams(query), 40, 'json')).features[0]?.properties.datetime
}
const ask = {
  async nasa({ id, early, version }) {
    const days = await Promise.all([[id, version], [early]].filter(([name]) => name).map(async ([name, version]) => {
      const query = new URLSearchParams({ short_name: name, ...(version && { version }), sort_key: '-start_date', page_size: 1 })
      return (await request('https://cmr.earthdata.nasa.gov/search/granules.json?' + query, 40, 'json')).feed.entry[0]?.time_start
    }))
    return days.filter(Boolean).sort().at(-1)
  },
  async copernicus({ id, name }) {
    const named = name.includes('_GRD') ? `startswith(Name,'${name.slice(0, 4)}') and contains(Name,'_GRD')` : `startswith(Name,'${name}')`
    const query = new URLSearchParams({ $filter: `Collection/Name eq '${id}' and ${named} and ContentDate/Start gt ${new Date(now - 20 * 24 * hour).toISOString()}`, $orderby: 'ContentDate/Start desc', $top: 1 })
    return (await request('https://catalogue.dataspace.copernicus.eu/odata/v1/Products?' + query, 40, 'json')).value[0]?.ContentDate.Start
  },
  sentinel2: stac('https://earth-search.aws.element84.com/v1'),
  landsat: stac('https://planetarycomputer.microsoft.com/api/stac/v1'),
  async maap({ id, type }) {
    const query = new URLSearchParams({ ...(type && { productType: type }), limit: 1, sortby: '-datetime' })
    return (await request('https://catalog.maap.eo.esa.int/catalogue/collections/' + id + '/items?' + query, 40, 'json')).features[0]?.properties.datetime
  }
}

const old = await readFile(target, 'utf8').then(JSON.parse, () => ({ files: {} }))
if (now - Date.parse(old.checked) < 20 * hour) console.log('Newest files were checked at', old.checked)
else {
  const files = {}, silent = []
  const queue = products.filter(m => !m.ended && access[productKey(m)].search)
  const worker = async () => {
    for (let m; m = queue.shift();) {
      const key = productKey(m), { search } = access[key]
      const day = await ask[search.archive](search).then(time => time?.slice(0, 10), () => undefined)
      if (!day || Date.parse(day) > now + 24 * hour) silent.push(key)
      files[key] = day && Date.parse(day) <= now + 24 * hour ? day : old.files[key]
    }
  }
  await Promise.all([1, 2, 3, 4].map(worker))
  const sorted = Object.fromEntries(Object.entries(files).filter(([, day]) => day).sort())
  await writeFile(pending, JSON.stringify({ checked: new Date(now).toISOString(), files: sorted }, null, 1) + '\n')
  await rename(pending, target)
  console.log('Newest files of', Object.keys(sorted).length, 'products', silent.length ? 'No answer for ' + silent.join(', ') : '')
}
