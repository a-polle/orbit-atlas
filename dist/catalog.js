import { missions, products, productKey, rowKey, orbit, status, lighting } from './missions.js'
import { dataFields } from './access.js'
import { fleets } from './fleets.js'
import { launches } from './launches.js'

// Labels appear on the map and cards. Search also matches common synonyms.
export const topics = {
  gas:     ['CO₂/CH₄', 'cloud', '#6ee3bc'],
  fire:    ['Fire', 'flame', '#ff9d66'],
  land:    ['Land', 'sprout', '#bedf80'],
  water:   ['Water', 'waves', '#79baff'],
  weather: ['Weather', 'cloud-rain', '#bda6ff'],
  ice:     ['Ice', 'snowflake', '#a2eafa'],
  air:     ['Air', 'wind', '#e1a4fa']
}

export const measures = {
  methane: ['gas', 'Methane', 'CH₄', 'greenhouse gas gases emissions ch4'],
  carbon: ['gas', 'Carbon dioxide', 'CO₂', 'greenhouse gas gases emissions co2'],
  air: ['air', 'Air quality', 'NO₂', 'nitrogen dioxide no2 pollution industry traffic'],
  aerosol: ['air', 'Aerosols', 'Aerosols', 'aerosol smoke dust haze ash plume particles height profile aod aot'],
  fire: ['fire', 'Active fires', 'Fire detection', 'wildfire hot spot hotspot thermal anomaly fire radiative power frp'],
  burn: ['fire', 'Burn scars', 'Burn scars', 'burned burnt area wildfire recovery severity nbr'],
  crops: ['land', 'Agriculture', 'Crops', 'vegetation crop health farming agriculture ndvi'],
  forest: ['land', 'Forests', 'Forests', 'deforestation forest loss trees logging'],
  canopy: ['land', 'Canopy height', 'Canopy height', 'tree height relative height structure rh98'],
  biomass: ['land', 'Forest biomass', 'Biomass', 'aboveground biomass density agbd carbon stock'],
  land: ['land', 'Land cover', 'Land cover', 'urban growth cities land use mapping'],
  soil: ['land', 'Soil moisture', 'Soil moisture', 'soil water irrigation'],
  drought: ['land', 'Drought', 'Drought', 'dryness soil drought monitoring'],
  deformation: ['land', 'Ground motion', 'Deformation', 'deformation landslide earthquake subsidence insar interferometry'],
  heat: ['land', 'Surface heat', 'Heat', 'temperature urban heat island lst thermal'],
  lights: ['land', 'Night lights', 'Night lights', 'nighttime nightlight cities outages black marble dnb'],
  storage: ['water', 'Groundwater and ice mass', 'Water storage', 'groundwater aquifer gravity terrestrial water storage mass depletion'],
  flood: ['water', 'Floods', 'Floods', 'flooding inundation flood extent'],
  water: ['water', 'Surface water', 'Water extent', 'lakes reservoirs wetlands river extent'],
  level: ['water', 'Water level', 'Water level', 'elevation height rivers lakes'],
  sea: ['water', 'Sea level', 'Sea level', 'sea surface height rise altimetry waves ocean'],
  ocean: ['water', 'Ocean color', 'Ocean color', 'ocean colour algae plankton phytoplankton chlorophyll marine'],
  quality: ['water', 'Water quality', 'Water quality', 'algal bloom water turbidity sediment'],
  rain: ['weather', 'Precipitation', 'Precipitation', 'rainfall rain snow precipitation'],
  cloud: ['weather', 'Clouds', 'Clouds', 'cloud cover thermal infrared'],
  storm: ['weather', 'Storms', 'Storms', 'hurricane cyclone typhoon severe weather'],
  snow: ['ice', 'Snow cover', 'Snow cover', 'snowpack melt glaciers'],
  ice: ['ice', 'Ice sheets', 'Ice sheets', 'land ice glacier elevation'],
  seaIce: ['ice', 'Sea ice', 'Sea ice', 'sea ice maritime polar'],
  height: ['land', 'Elevation', 'Elevation', 'terrain height laser topography']
}

const symbols = {
  air:'wind', aerosol:'cloud', sea:'ruler', carbon:'factory', burn:'tree-pine', forest:'trees', land:'layers', crops:'wheat',
  canopy:'tree-pine', biomass:'trees', soil:'sprout', drought:'sun', deformation:'activity', heat:'thermometer', lights:'moon',
  storage:'droplets', flood:'waves', water:'droplets', level:'ruler', ocean:'waves', quality:'droplet',
  storm:'wind', cloud:'cloud', snow:'snowflake', ice:'mountain-snow', seaIce:'waves', height:'mountain'
}
export const symbolFor = key => symbols[key] || topics[topic(key)][1]
export const topic = key => measures[key][0]
export const measureName = key => measures[key][1]
export const label = (m, key = m.measures[0]) =>
  m.measures.length === 2 && topic(key) === 'gas' ? 'CO₂ + CH₄' : measures[key][2]
export const color = key => topics[topic(key)][2]
export const allProducts = [...products,...fleets]
export const byKey = id => allProducts.find(m => productKey(m) === id)

const group = values => [...new Set(values)].sort().map(name => [name, name])
// The home of each agency. A joint mission belongs to every partner's country,
// and French missions count as European too.
const homes = {
  'United States': ['NASA','NOAA','USGS','JPL','SAO','Planet'],
  'South Korea': ['NIER'],
  Europe: ['ESA','Copernicus','EUMETSAT','CNES','GFZ'],
  Japan: ['JAXA','JMA','NIES','MOE'],
  France: ['CNES'],
  India: ['ISRO']
}
export const countries = m => m.commercial ? [m.country] : Object.keys(homes).filter(name => homes[name].some(agency => Object.hasOwn(m.agencies,agency)))
export const mainFilters = [
  ...dataFields(productKey),
  ['country','Agency country or region',group(Object.keys(homes)), (m,v) => countries(m).includes(v)]
]
// Geostationary sensors have no swath, but they see a whole continent or more.
const width = m => m.geo ? 1e5 : m.swath || 0
export const fields = [
  ...mainFilters,
  ['tech','Sensor type',group(products.map(m=>m.tech)), (m,v) => m.tech === v],
  ['lighting','Lighting',group(products.map(lighting)), (m,v) => lighting(m) === v],
  ['km','Resolution',[[0.01,'Up to 10 m'],[0.03,'Up to 30 m'],[0.1,'Up to 100 m'],[0.5,'Up to 500 m'],[1,'Up to 1 km'],[3,'Up to 3 km'],[7,'Up to 7 km']], (m,v) => m.km <= Number(v)],
  ['interval','Observation cycle',[[1,'Within 1 hour'],[12,'Within 12 hours'],[24,'Daily or faster'],[72,'Within 3 days'],[168,'Within 7 days'],[384,'Within 16 days']], (m,v) => m.interval != null && m.interval <= Number(v)],
  ['swath','Swath width',[[100,'At least 100 km'],[250,'At least 250 km'],[1000,'At least 1,000 km'],[2000,'At least 2,000 km'],[3000,'At least 3,000 km']], (m,v) => width(m) >= Number(v)],
  ['coverage','Coverage',group(products.map(m=>m.coverage)), (m,v) => m.coverage === v],
  ['agency','Agency',group(missions.flatMap(m=>Object.keys(m.agencies))), (m,v) => Object.hasOwn(m.agencies,v)],
  ['orbit','Orbit',group(missions.map(orbit)), (m,v) => orbit(m) === v],
  ['status','Availability',[['Active','Active'],['Archive','Archive only']], (m,v) => status(m) === v],
  ['launch','Launch date',[[2005,'By 2005'],[2015,'By 2015'],[2020,'By 2020'],[2022,'By 2022'],[2024,'By 2024']], (m,v) => Number(m.launch.slice(0,4)) <= Number(v)],
  ['year','Expected through',[2027,2029,2030,2034,2040].map(v=>[v,String(v)]), (m,v) => !m.ended && m.through >= Number(v)],
  ['sort','Sort by',[['recent','Newest launch'],['old','Oldest launch'],['fast','Fastest cycle'],['fine','Finest resolution'],['wide','Widest swath'],['name','Name A to Z']]]
]

const fleetFields = [
  ['tech','Sensor type',group(fleets.map(m=>m.tech)), (m,v) => m.tech === v],
  ['km','Image detail',[[0.0003,'Up to 30 cm'],[0.0005,'Up to 50 cm'],[0.001,'Up to 1 m'],[0.003,'Up to 3 m']], (m,v) => m.km <= Number(v)],
  ['samples','Sample data',[['yes','Free samples']], m => !!m.samples],
  ['agency','Provider',group(fleets.map(m=>m.provider)), (m,v) => m.provider === v],
  ['country','Mission country',group(fleets.map(m=>m.country)), (m,v) => m.country === v],
  ['sort','Sort by',[['fine','Finest detail'],['name','Name A to Z'],['recent','Newest launch'],['old','Oldest launch']]]
]
export const fieldsFor = collection => collection === 'commercial' ? fleetFields : fields
export const keysFor = collection => Object.keys(measures).filter(key =>
  collection !== 'commercial' || fleets.some(m => m.measures.includes(key)))

const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('₂','2').replaceAll('₄','4').replace(/[-_/(),]+/g,' ')
// A number belongs to the word before it, so "sentinel 2" does not find Sentinel-5P.
const split = query => normalize(query).trim().replace(/\s+/g,' ').split(/ (?!\d)/)
const words = key => [topic(key) === 'gas' ? 'GHG' : topics[topic(key)][0], ...measures[key].slice(1)].join(' ')
const names = new Set(allProducts.map(m => normalize(m.name)))
const index = new Map(allProducts.map(m => [
  m, ' ' + normalize([m.name, m.name.replace(/[- ]/g,''), m.craft, m.alias, ...Object.keys(m.agencies), ...countries(m), m.sensor, m.instrument, m.product, m.tech, m.coverage,
    m.provider, m.norad, orbit(m), status(m), lighting(m), ...m.measures.map(words)].join(' ')) + ' '
]))

export function matchingMeasure(m, filters, query) {
  const terms = split(query)
  return m.measures.find(key => filters.measures?.includes(key))
    || m.measures.find(key => terms.some(word => word && (' ' + normalize(words(key))).includes(' ' + word)))
    || m.measures[0]
}

export function matches(m, f, query) {
  const keys = f.measures || []
  if (keys.length && (f.all ? !keys.every(key => m.measures.includes(key))
    : !keys.some(key => m.measures.includes(key)))) return false
  const text = normalize(query).trim().replace(/^(us|usa|united states of america)$/, 'united states')
  // A complete mission name should not match longer words such as "terrain" for Terra.
  const match = names.has(text) ? index.get(m).includes(' ' + text + ' ') : split(text).every(term => index.get(m).includes(' ' + term))
  return match
    && (m.commercial ? fleetFields : fields).every(([key,,,test]) => !f[key] || !test || test(m, f[key]))
}

const sorts = {
  recent: (a,b) => b.launch.localeCompare(a.launch),
  old: (a,b) => a.launch.localeCompare(b.launch),
  fast: (a,b) => (a.interval ?? Infinity) - (b.interval ?? Infinity),
  fine: (a,b) => a.km - b.km,
  wide: (a,b) => width(b) - width(a),
  name: (a,b) => a.name.localeCompare(b.name)
}

// Sister satellites share one row, and retired ones come last. Keep every qualifying product available
// so the user can change sensors without losing the search or comparison.
export function select(filters = {}, query = '', saved = null, preferences = new Map(), collection = 'open') {
  if (collection === 'upcoming') {
    const terms = split(query)
    const list = launches.filter(m => {
      const text = ' ' + normalize([m.name,m.name.replace(/[- ]/g,''),m.topic].join(' '))
      return terms.every(term => text.includes(' ' + term))
    })
    return {list, count:list.length, retired:0}
  }
  const source = collection === 'commercial' ? fleets : products
  const matching = source.filter(m => (!saved || saved.has(m.id)) && matches(m,filters,query))
  // Put satellites whose name starts with the search text first, then other names such as "ISS".
  const wanted = normalize(query).trim()
  const named = m => !wanted ? 0 : normalize(m.name).startsWith(wanted) ? 2 : (' ' + normalize(m.alias || '')).includes(' ' + wanted) ? 1 : 0
  if (sorts[filters.sort]) matching.sort(sorts[filters.sort])
  else matching.sort((a,b) => named(b) - named(a))
  const groups = new Map()
  for (const m of matching) {
    if (!groups.has(rowKey(m))) groups.set(rowKey(m), [])
    groups.get(rowKey(m)).push(m)
  }
  const list = [...groups.values()].map(group =>
    group.find(m => productKey(m) === preferences.get(rowKey(m))) || group[0])
  if (sorts[filters.sort]) list.sort(sorts[filters.sort])
  list.sort((a,b) => Boolean(a.ended) - Boolean(b.ended))
  const ids = own => new Set(own.map(m => m.id)).size
  return {list, groups, count:ids(matching), retired:ids(matching.filter(m => m.ended))}
}

// Keep the search when changing catalogs. Filters belong to the current catalog.
export function otherMatches(collection, query, saved = null) {
  if (query.trim().length < 2) return []
  const others = saved ? ['open','commercial'] : ['open','commercial','upcoming']
  return others.filter(key => key !== collection).map(key => ({
    key, count:select({},query,saved,undefined,key).list.length
  })).filter(match => match.count)
}

// The same kind of product from every satellite in the row.
export const sisters = (m, group) => group.filter(x => x.measures[0] === m.measures[0])
export const rowName = group => new Set(group.map(m => m.id)).size > 1 ? group[0].family : group[0].name
