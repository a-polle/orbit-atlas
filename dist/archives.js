import { request } from './request.js'

// Searches the public archives for files that cover a place. Without a start
// day the newest files come first, and with one the first files from that day on.
// Every search is a plain address, so the same one works in a script.
const day = 864e5
const json = url => request(url, 20, 'json')
const second = time => new Date(time).toISOString().slice(0, 19) + 'Z'
const span = (after, before, between) => second(after) + between + (before ? second(before) : '')
const megabytes = n => n >= 1000 ? (n / 1000).toFixed(1) + ' GB' : Math.max(1, Math.round(n)) + ' MB'
const fileName = address => address && decodeURIComponent(address.split(/[?#]/)[0].split('/').pop())

// Accept only links to the archive itself.
function archiveUrl(value, domain) {
  let url
  try { url = new URL(value) } catch { return }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return
  if (url.hostname === domain || url.hostname.endsWith('.' + domain)) return url.href
}

// A laser track is a thin line, and NASA outlines only the middle of the rain
// radar's swath, so accept files that pass within about 50 km.
function around(p) {
  const wide = Math.min(180, 0.45 / Math.max(0.05, Math.cos(p.lat * Math.PI / 180)))
  return [Math.max(-180, p.lon - wide), Math.max(-90, p.lat - 0.45), Math.min(180, p.lon + wide), Math.min(90, p.lat + 0.45)]
    .map(v => v.toFixed(2)).join()
}

const cmr = 'https://cmr.earthdata.nasa.gov/search/granules.json?'
const nasaHosts = ['nasa.gov', 'asf.alaska.edu', 'ssec.wisc.edu']

// SWOT maps carry the whole globe as their outline. The pixel tiles of the same
// pass have the right one, and two tiles along the track make one map scene.
async function scenes(p, { after, before }) {
  const query = new URLSearchParams({ short_name: 'SWOT_L2_HR_PIXCVec_D', point: p.lon + ',' + p.lat, temporal: span(after, before, ','), sort_key: before ? 'start_date' : '-start_date', page_size: 20 })
  const { feed } = await json(cmr + query)
  const found = feed.entry.map(g => /_(\d{3}_\d{3})_(\d{3})[LR]_/.exec(g.title)).filter(Boolean)
    .map(([, pass, tile]) => pass + '_' + String(Math.ceil(tile / 2)).padStart(3, '0') + 'F')
  return [...new Set(found)].slice(0, 8)
}

const stac = (base, field) => ({ id, platform }, p, { after, before }) => base + '/search?' + new URLSearchParams({
  collections: id, intersects: JSON.stringify({ type: 'Point', coordinates: [p.lon, p.lat] }),
  query: JSON.stringify({ platform: { eq: platform } }), ...(before && { datetime: span(after, before, '/') }), sortby: (before ? '+' : '-') + field, limit: 3
})
const planetary = 'https://planetarycomputer.microsoft.com/api/'
// For images, which either show the place or do not.
const spot = p => [p.lon - 0.01, p.lat - 0.01, p.lon + 0.01, p.lat + 0.01].map(v => v.toFixed(2)).join()
const newest = before => before ? '+' : '-'

const archives = {
  nasa: {
    async address({ id, version, line, partly, scene, globe }, p, period) {
      const query = new URLSearchParams({ short_name: id, ...(version && { version }) })
      if (scene) {
        for (const name of await scenes(p, period)) query.append('readable_granule_name[]', scene + '*_' + name + '_*')
        if (!query.has('readable_granule_name[]')) return
        query.set('options[readable_granule_name][pattern]', 'true')
      } else if (line || partly) query.set('bounding_box', around(p))
      else if (!globe) query.set('point', p.lon + ',' + p.lat)
      if (partly || period.before) query.set('temporal', span(period.after, period.before, ','))
      query.set('sort_key', period.before ? 'start_date' : '-start_date')
      query.set('page_size', partly ? 300 : 12)
      return cmr + query
    },
    read({ feed }, { file = /\.(nc4?|h5|hdf5?)$/i, partly }) {
      // Part of the Sentinel-6 files have the whole globe as their outline.
      const global = g => g.boxes?.some(box => { const [, west, , east] = box.split(' ').map(Number); return east - west > 359 })
      return feed.entry.filter(g => !(partly && global(g))).map(g => {
        const links = (g.links || []).filter(l => !l.inherited && nasaHosts.some(host => archiveUrl(l.href, host)))
        const previews = links.filter(l => /browse#$/.test(l.rel) && /\.(png|jpe?g)(\?|$)/.test(l.href) && !/protected/.test(l.href))
        const link = links.find(l => /\/data#$/.test(l.rel) && file.test(l.href.split('?')[0]))?.href
        return {
          time: g.time_start, size: g.granule_size > 0.05 && megabytes(Number(g.granule_size)), name: fileName(link), link,
          preview: previews.find(l => /thumb/.test(l.href))?.href || previews[0]?.href
        }
      })
    }
  },
  sentinel2: {
    address: stac('https://earth-search.aws.element84.com/v1', 'properties.datetime'),
    read: ({ features }, { bands }) => features.map(f => ({
      time: f.properties.datetime, cloud: f.properties['eo:cloud_cover'], name: f.id, preview: archiveUrl(f.assets.thumbnail?.href, 'amazonaws.com'),
      bands: bands.map(([band, text]) => ({ text, link: archiveUrl(f.assets[band]?.href, 'amazonaws.com') })).filter(b => b.link)
    }))
  },
  landsat: {
    address: stac(planetary + 'stac/v1', 'datetime'),
    read: ({ features }, { id, bands }) => features.map(f => ({
      time: f.properties.datetime, cloud: f.properties['eo:cloud_cover'], name: f.id,
      bands: bands.filter(([band]) => archiveUrl(f.assets[band]?.href, 'blob.core.windows.net')).map(([band, text]) => ({ text, sign: planetary + 'sas/v1/sign?href=' + encodeURIComponent(f.assets[band].href) })),
      // The first Landsats had no blue band, so show infrared, red and green.
      preview: f.assets.red && planetary + 'data/v1/item/preview.png?' + new URLSearchParams([['collection', id], ['item', f.id], ...(f.assets.blue ? ['red', 'green', 'blue'] : ['nir08', 'red', 'green']).map(band => ['assets', band]),
        f.assets.blue ? ['color_formula', 'gamma RGB 2.7, saturation 1.5, sigmoidal RGB 15 0.55'] : ['rescale', '0,255'], ['max_size', '256']])
    }))
  },
  maap: {
    address: ({ id, type, exact, days, limit = 3 }, p, { after, before, end }) => 'https://catalog.maap.eo.esa.int/catalogue/collections/' + id + '/items?' +
      new URLSearchParams({ ...(type && { productType: type }), limit, bbox: exact ? spot(p) : around(p), ...((before || days) && { datetime: span(after, before || end, '/'), sortby: newest(before) + 'datetime' }) }),
    read: ({ features }, { asset }) => features.map(f => {
      const file = f.assets[asset], link = archiveUrl(file?.href, 'eo.esa.int')
      return { time: f.properties.datetime, size: file?.['file:size'] && megabytes(file['file:size'] / 1e6), name: fileName(link), link,
        preview: archiveUrl(f.assets.thumbnail?.href.replace(/^http:/, 'https:'), 'eo.esa.int') }
    })
  },
  // Vegetation maps of SPOT and Proba-V, and the Canadian radar images.
  terrascope: {
    address: ({ id }, p, { after, before, end }) => 'https://stac.terrascope.be/search?' + new URLSearchParams({
      collections: id, limit: 3, bbox: spot(p), datetime: span(after, before || end, '/'), sortby: newest(before) + 'properties.datetime' }),
    read: ({ features }, { asset, picture }) => features.map(f => {
      const file = f.assets[asset], link = archiveUrl(file?.href, 'terrascope.be')
      return { time: f.properties.datetime, size: file?.['file:size'] && megabytes(file['file:size'] / 1e6), name: fileName(link), link, preview: archiveUrl(f.assets[picture]?.href, 'terrascope.be') }
    })
  },
  canada: {
    address: ({ id }, p, { after, before, end }) => 'https://www.eodms-sgdot.nrcan-rncan.gc.ca/search/search?' + new URLSearchParams({
      collections: id, limit: 3, bbox: spot(p), datetime: span(after, before || end, '/'), sortby: newest(before) + 'datetime' }),
    read: ({ features }) => features.map(f => {
      const link = archiveUrl(f.assets.cog?.href, 'amazonaws.com')
      return { time: f.properties.datetime, size: f.properties.megabytes && megabytes(f.properties.megabytes), name: fileName(link), link, preview: archiveUrl(f.assets.thumbnail?.href, 'nrcan-rncan.gc.ca') }
    })
  },
  copernicus: {
    address({ id, name, line }, p, { after, before }) {
      // Ground range images come in several modes, for example a wide one for sea ice.
      // Each is stored twice, and the cloud-optimized copy is smaller.
      const named = name.includes('_GRD') ? `startswith(Name,'${name.slice(0, 4)}') and contains(Name,'_GRD') and contains(Name,'_COG')` : `startswith(Name,'${name}')`
      // A satellite that measures a line gets a box around the place. Its early files are
      // pieces of a few minutes, so look for the later ones, which hold half an orbit.
      const [w, s, e, n] = around(p).split(','), box = `POLYGON((${w} ${s},${e} ${s},${e} ${n},${w} ${n},${w} ${s}))`
      const area = line ? box : `POINT(${p.lon} ${p.lat})`
      // The archive answers slowly without a start date.
      const filter = `Collection/Name eq '${id}' and ${named}${line ? " and not contains(Name,'_NR_')" : ''} and ContentDate/Start gt ${new Date(after).toISOString()}${before ? ' and ContentDate/Start lt ' + new Date(before).toISOString() : ''} and OData.CSC.Intersects(area=geography'SRID=4326;${area}')`
      return 'https://catalogue.dataspace.copernicus.eu/odata/v1/Products?' + new URLSearchParams({ $filter: filter, $orderby: 'ContentDate/Start ' + (before ? 'asc' : 'desc'), $top: 6, $expand: 'Assets' })
    },
    read: ({ value }, { layer }, p) => value.map(f => ({
      time: f.ContentDate.Start, size: megabytes(f.ContentLength / 1e6), name: f.Name, page: layer && copernicusMap(typeof layer === 'function' ? layer(f.Name) : layer)(p, f.ContentDate.Start.slice(0, 10)),
      preview: archiveUrl(f.Assets?.find(a => a.Type === 'QUICKLOOK')?.DownloadLink, 'dataspace.copernicus.eu')
    }))
  }
}

// The Copernicus Browser documents these addresses in its deep-linking.txt. It
// opens the newest image of the layer if the address has no day.
export const copernicusMap = ([dataset, layer, zoom]) => (p, day) => 'https://browser.dataspace.copernicus.eu/?' + new URLSearchParams({
  ...(p && { zoom, lat: p.lat.toFixed(2), lng: p.lon.toFixed(2) }), datasetId: dataset, layerId: layer,
  ...(day && { fromTime: day + 'T00:00:00.000Z', toTime: day + 'T23:59:59.999Z' })
})

// Every radar mode and polarization has its own layer there. The file name holds both,
// for example S1C_EW_GRDM_1SDH for the wide mode with the polarizations HH and HV.
const polarizations = { DV: ['VVVH', 'DV-VV'], DH: ['HHHV', 'DH-HH'], SV: ['VV', 'DV-VV'], SH: ['HH', 'SH-HH'] }
export function radarLayer(name = '') {
  const [, beam, waves] = /^S1._(..)_.*?_1S(..)_/.exec(name) || ['', 'IW', 'DV']
  const mode = beam.startsWith('S') ? 'SM' : beam, [dataset, layer] = polarizations[waves]
  return [`S1_CDAS_${mode}_${dataset}`, `${mode}-${layer}-DECIBEL-GAMMA0-ORTHORECTIFIED`, mode === 'EW' ? 8 : 10]
}

// Files of the same second are neighboring tiles or editions of one file. Keep
// the latest edition, which has the last name if V10 comes after V9.
const early = (a, b) => a.time.localeCompare(b.time)
export const inOrder = (files, oldest) => files.sort(oldest ? early : (a, b) => early(b, a))
function single(files) {
  const seen = new Set()
  return files.sort((a, b) => early(b, a) || b.name.localeCompare(a.name, 'en', { numeric: true })).filter(f => {
    const second = f.time.slice(0, 19)
    return !seen.has(second) && seen.add(second)
  })
}

// Up to three files, and the address that found them. A retired satellite may
// have crossed a place less often in its last weeks, so look back further.
// "since" and "until" tell which period was searched, if it was limited.
export async function findFiles({ search, to }, place, start) {
  const { address, read } = archives[search.archive]
  // Round coordinates before sending them to an external archive.
  const p = { lat: Number(place.lat.toFixed(2)), lon: Number(place.lon.toFixed(2)) }
  const end = to && Date.parse(to) + day - 1000
  const after = start ? Date.parse(start) : to ? Date.parse(to) - (search.days || 119) * day : Date.now() - 40 * day
  const before = start ? after + 120 * day : undefined
  // Early files stay in the archive for a few weeks only, so older days need the final
  // ones. Those of a new satellite may begin later than its early files.
  const final = start && !(start < search.final)
  const editions = !search.early ? [search.id] : final ? [search.id, search.early] : [search.early]
  let url
  for (const id of editions) {
    const options = { ...search, id }
    url = await address(options, p, { after, before, end })
    const files = !url ? [] : single(read(await json(url), options, p).filter(f => f.bands ? f.bands.length : f.name))
    if (files.length) return { files: inOrder(files, start).slice(0, 3), address: url, early: id === search.early }
  }
  const limited = start || search.partly || search.scene || to || search.archive === 'copernicus'
  return { files: [], address: url, ...(limited && { since: after, until: before || (to ? Date.parse(to) : Date.now()) }) }
}

// Sign Landsat links on demand because they expire.
export async function signed(url) {
  const result = archiveUrl((await json(url)).href, 'blob.core.windows.net')
  if (!result) throw new Error('No Landsat download available')
  return result
}
