import { missions, products, productKey, rowKey, orbit, status, lighting, clouds } from './missions.js'
import { access, dataFields } from './access.js'
import { fleets } from './fleets.js'
import { launches } from './launches.js'
import { sensorsAboard } from './aboard.js'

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

// Topic, full name, short name for cards and words that people search for.
export const measures = {
  methane: ['gas', 'Methane (CH₄)', 'Methane', 'greenhouse gas gases emissions ch4'],
  carbon: ['gas', 'Carbon dioxide (CO₂)', 'CO₂', 'greenhouse gas gases emissions co2 xco2'],
  air: ['air', 'Nitrogen dioxide (NO₂)', 'NO₂', 'air quality no2 pollution industry traffic'],
  ozone: ['air', 'Ozone (O₃)', 'Ozone', 'o3 ozone hole ozone layer ultraviolet stratosphere'],
  co: ['air', 'Carbon monoxide (CO)', 'CO', 'co wildfire smoke pollution'],
  so2: ['air', 'Sulfur dioxide (SO₂)', 'SO₂', 'so2 sulphur dioxide volcano volcanic eruption smelter'],
  hcho: ['air', 'Formaldehyde (HCHO)', 'HCHO', 'ch2o volatile organic compounds voc'],
  aerosol: ['air', 'Aerosols', 'Aerosols', 'aerosol smoke dust haze ash plume particles particulate matter pm2.5 pm10 height profile aod aot'],
  fire: ['fire', 'Active fires', 'Active fires', 'wildfire fire detection hot spot hotspot thermal anomaly fire radiative power frp'],
  burn: ['fire', 'Burn scars', 'Burn scars', 'burned burnt area wildfire recovery severity nbr'],
  crops: ['land', 'Vegetation and crops', 'Vegetation', 'agriculture crop health farming ndvi evi vegetation index'],
  leaf: ['land', 'Leaf area', 'Leaf area', 'lai leaf area index fpar fapar'],
  fluorescence: ['land', 'Plant fluorescence', 'Fluorescence', 'sif solar induced chlorophyll fluorescence photosynthesis'],
  evaporation: ['land', 'Evapotranspiration', 'Evapotranspiration', 'et evaporation transpiration water use irrigation'],
  forest: ['land', 'Forests', 'Forests', 'deforestation forest loss trees logging'],
  canopy: ['land', 'Canopy height', 'Canopy height', 'tree height relative height structure rh98'],
  biomass: ['land', 'Forest biomass', 'Forest biomass', 'aboveground biomass density agbd carbon stock'],
  land: ['land', 'Land cover', 'Land cover', 'urban growth cities land use mapping'],
  soil: ['land', 'Soil moisture', 'Soil moisture', 'soil water irrigation'],
  drought: ['land', 'Drought', 'Drought', 'dryness soil drought monitoring'],
  heat: ['land', 'Land surface temperature', 'Surface temperature', 'heat urban heat island lst thermal'],
  minerals: ['land', 'Minerals', 'Minerals', 'mineral geology clay iron oxide dust source hyperspectral'],
  deformation: ['land', 'Ground motion', 'Ground motion', 'deformation landslide earthquake volcano subsidence permafrost insar interferometry'],
  height: ['land', 'Elevation', 'Elevation', 'terrain height dem digital elevation model laser topography'],
  lights: ['land', 'Night lights', 'Night lights', 'nighttime nightlight cities outages black marble dnb'],
  sea: ['water', 'Sea level and waves', 'Sea level', 'sea surface height ssh rise altimetry altimeter wave height'],
  sst: ['water', 'Sea surface temperature', 'Sea temperature', 'sst ocean temperature marine heat wave heatwave coral bleaching'],
  salinity: ['water', 'Sea surface salinity', 'Salinity', 'sss salt ocean'],
  ocean: ['water', 'Ocean color', 'Ocean color', 'ocean colour algae plankton phytoplankton chlorophyll marine'],
  quality: ['water', 'Water quality', 'Water quality', 'algal bloom water turbidity sediment'],
  water: ['water', 'Surface water', 'Surface water', 'water extent lakes reservoirs wetlands river extent'],
  level: ['water', 'Water level', 'Water level', 'elevation height rivers lakes'],
  flood: ['water', 'Floods', 'Floods', 'flooding inundation flood extent'],
  storage: ['water', 'Groundwater and ice mass', 'Groundwater', 'aquifer gravity terrestrial water storage mass depletion'],
  rain: ['weather', 'Precipitation', 'Precipitation', 'rain rainfall snowfall'],
  cloud: ['weather', 'Clouds', 'Clouds', 'cloud cover thermal infrared'],
  storm: ['weather', 'Storms', 'Storms', 'hurricane cyclone typhoon severe weather'],
  lightning: ['weather', 'Lightning', 'Lightning', 'flash flashes thunderstorm thunder'],
  wind: ['weather', 'Ocean wind', 'Ocean wind', 'scatterometer surface wind speed direction vector'],
  profile: ['weather', 'Air temperature and humidity', 'Air temperature', 'sounder sounding profile water vapor vapour'],
  radiation: ['weather', 'Radiation', 'Radiation', 'radiation budget outgoing longwave reflected solar shortwave energy balance'],
  snow: ['ice', 'Snow cover', 'Snow cover', 'snowpack melt glaciers'],
  depth: ['ice', 'Snow depth', 'Snow depth', 'snow water equivalent swe'],
  ice: ['ice', 'Ice sheets', 'Ice sheets', 'land ice glacier elevation'],
  seaIce: ['ice', 'Sea ice', 'Sea ice', 'ice concentration maritime polar freeboard']
}

const symbols = {
  air:'wind', ozone:'sun-medium', co:'cloud-fog', so2:'factory', hcho:'flask-conical', aerosol:'cloud', sea:'ruler', sst:'thermometer', salinity:'droplet',
  carbon:'factory', burn:'tree-pine', forest:'trees', land:'layers', crops:'wheat', leaf:'leaf', fluorescence:'sun-medium', evaporation:'droplets',
  canopy:'tree-pine', biomass:'trees', soil:'sprout', drought:'sun', deformation:'activity', heat:'thermometer', minerals:'gem', lights:'moon',
  storage:'droplets', flood:'waves', water:'droplets', level:'ruler', ocean:'waves', quality:'droplet',
  storm:'wind', wind:'wind', cloud:'cloud', lightning:'zap', profile:'thermometer', radiation:'sun', snow:'snowflake', depth:'ruler',
  ice:'mountain-snow', seaIce:'waves', height:'mountain'
}
export const symbolFor = key => symbols[key] || topics[topic(key)][1]
export const topic = key => measures[key][0]
export const measureName = key => measures[key][1]
export const label = (m, key = m.measures[0]) =>
  m.measures.length === 2 && topic(key) === 'gas' ? 'CO₂ + CH₄' : measures[key][2]
export const color = key => topics[topic(key)][2]
export const allProducts = [...products,...fleets]
export const byKey = id => allProducts.find(m => productKey(m) === id)
// Some products were listed by the name of their early files before January 2027.
export const currentKey = id => byKey(id) ? id : String(id).replace(/_NRT$/,'')

const group = values => [...new Set(values)].sort().map(name => [name, name])
// The home of each agency. A joint mission belongs to every partner's country,
// and French and German missions count as European too.
const homes = {
  'United States': ['NASA','NOAA','USGS','JPL','SAO','Planet'],
  'South Korea': ['NIER'],
  Europe: ['ESA','Copernicus','EUMETSAT','CNES','GFZ'],
  Japan: ['JAXA','JMA','NIES','MOE'],
  France: ['CNES'],
  Germany: ['GFZ'],
  India: ['ISRO'],
  Canada: ['CSA']
}
export const countries = m => m.commercial ? [m.country] : Object.keys(homes).filter(name => homes[name].some(agency => Object.hasOwn(m.agencies,agency)))
// A product whose archive does not name a first day counts from the launch on,
// and one that keeps only the newest files counts for this year.
const thisYear = new Date().getUTCFullYear()
function hasYear(m, year) {
  const {from,to,gap,recent} = access[productKey(m)]
  const first = from ? from.slice(0,4) : recent ? thisYear : m.launch.slice(0,4)
  const without = gap && year > gap[0].slice(0,4) && year < gap[1].slice(0,4)
  return year >= first && year <= (m.ended ? to.slice(0,4) : thisYear) && !without
}
export const mainFilters = [
  ...dataFields(productKey),
  ['country','Agency country or region',group(Object.keys(homes)), (m,v) => countries(m).includes(v)],
  ['data','Data in the year',Array.from({length:thisYear - 1971},(_,i) => [thisYear - i,String(thisYear - i)]), (m,v) => hasYear(m,Number(v))]
]
// Sister satellites count together, for example Sentinel-2B and 2C.
const interval = m => m.joint ?? m.interval ?? Infinity
// Geostationary sensors have no swath, but they see a whole continent or more.
const width = m => m.geo ? 1e5 : m.swath || 0
export const fields = [
  ...mainFilters,
  ['tech','Sensor type',group(products.map(m=>m.tech)), (m,v) => m.tech === v],
  ['lighting','Lighting',group(products.map(lighting)), (m,v) => lighting(m) === v],
  ['clouds','Sees through clouds',[['Yes','Yes']], (m,v) => clouds(m) === v],
  ['km','Resolution',[[0.01,'Up to 10 m'],[0.03,'Up to 30 m'],[0.1,'Up to 100 m'],[0.5,'Up to 500 m'],[1,'Up to 1 km'],[3,'Up to 3 km'],[7,'Up to 7 km']], (m,v) => m.km <= Number(v)],
  ['interval','Frequency',[[1,'Every hour'],[12,'Every 12 hours'],[24,'Every day'],[72,'Every 3 days'],[168,'Every 7 days'],[384,'Every 16 days']], (m,v) => interval(m) <= Number(v)],
  ['swath','Swath width',[[100,'At least 100 km'],[250,'At least 250 km'],[1000,'At least 1,000 km'],[2000,'At least 2,000 km'],[3000,'At least 3,000 km']], (m,v) => width(m) >= Number(v)],
  ['agency','Agency',group(missions.flatMap(m=>Object.keys(m.agencies))), (m,v) => Object.hasOwn(m.agencies,v)],
  ['orbit','Orbit',group(missions.map(orbit)), (m,v) => orbit(m) === v],
  ['status','Status',[['Active','Active'],['Retired','Retired']], (m,v) => status(m) === v],
  ['year','Planned until at least',[2027,2029,2030,2034,2040].map(v=>[v,String(v)]), (m,v) => !m.ended && m.through >= Number(v)],
  ['sort','Sort by',[['recent','Newest launch'],['old','Oldest launch'],['fast','Most frequent'],['fine','Finest resolution'],['wide','Widest swath'],['name','Name A to Z']]]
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
// "Vegetation since 1985" and "flood May 2024" name a year, which asks for data from then.
export function period(query) {
  const pattern = /(^|\s)(?:(?:since|from|in|during|after|year)\s+)?(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?((?:19[789]|20[0-3])\d)(?=\s|$)/i
  const found = query.match(pattern)
  return { text: found ? query.replace(pattern, ' ').replace(/\s+/g, ' ').trim() : query, year: found && Number(found[2]) }
}
// A number belongs to the word before it, so "sentinel 2" does not find Sentinel-5P.
const split = query => normalize(period(query).text).trim().replace(/rain ?forest/,'forest').replace(/\s+/g,' ').split(/ (?!\d)/).filter(Boolean)
const words = key => [topic(key) === 'gas' ? 'GHG' : topics[topic(key)][0], ...measures[key].slice(1)].join(' ')
const names = new Set(allProducts.map(m => normalize(m.name)))
const index = new Map(allProducts.map(m => [
  m, ' ' + normalize([m.name, m.name.replace(/[- ]/g,''), m.craft, m.alias, ...Object.keys(m.agencies), ...countries(m), m.sensor, m.instrument, m.product.replace(/level.?\w*/i,''), m.tech, m.coverage,
    m.provider, m.norad, orbit(m), status(m), lighting(m), ...m.measures.map(words)].join(' ')) + ' '
]))

// Other sensors on board, and what the listed ones measure besides their products here.
const synonyms = {
  'sea temperature':'sst sea surface temperature', ozone:'o3', 'carbon monoxide':'co', 'sulfur dioxide':'so2 sulphur volcano', formaldehyde:'hcho',
  'plant fluorescence':'sif solar induced chlorophyll fluorescence photosynthesis', 'leaf area':'lai', 'frozen ground':'permafrost freeze thaw',
  'the salinity of the sea surface':'sss sea surface salinity', 'radiation that leaves Earth':'radiation budget outgoing longwave reflected solar', evapotranspiration:'et evaporation', vegetation:'ndvi evi', wind:'ocean wind'
}
const also = new Map(products.map(m => {
  const listed = products.filter(x => x.id === m.id).map(x => x.sensor)
  return [m, sensorsAboard(m).flatMap(({ names, parts }) => parts.map(text => {
    const own = listed.includes(names[0])
    return { names, text, own, words: ' ' + normalize([...(own ? [] : names), text, synonyms[text] || ''].join(' ')) + ' ' }
  }))]
}))

// A short term such as "CO" counts as a whole word if one exists. Until then it
// is the beginning of a longer word.
const vocabulary = new Set([...index.values(), ...[...also.values()].flat().map(s => s.words)].join(' ').split(' '))
const has = (text, term) => text.includes(' ' + term + (term.length < 4 && vocabulary.has(term) ? ' ' : ''))
const own = (m, term) => has(index.get(m), term)
const inMeasure = (key, terms) => terms.every(term => has(' ' + normalize(words(key)) + ' ', term))

// What the search found outside the listed products, such as another sensor.
export function sensorFound(m, query) {
  const terms = split(query), list = also.get(m) || []
  if (!terms.length || m.measures.some(key => inMeasure(key, terms))) return
  return list.find(s => s.own && terms.every(term => has(s.words, term))) ||
    !terms.every(term => own(m, term)) && list.find(s => terms.every(term => own(m, term) || has(s.words, term))) || undefined
}

export function matchingMeasure(m, filters, query) {
  const terms = split(query)
  return m.measures.find(key => filters.measures?.includes(key))
    || terms.length && (m.measures.find(key => inMeasure(key, terms)) || m.measures.find(key => terms.some(term => inMeasure(key, [term]))))
    || m.measures[0]
}

// First satellites with that name, then those with that measurement, then
// other names such as "ISS", the rest and finally other sensors on board.
function rank(m, query) {
  const wanted = normalize(period(query).text).trim(), terms = split(query)
  if (!terms.length) return 0
  return normalize(m.name).startsWith(wanted) ? 5
    : m.measures.some(key => terms.every(term => has(' ' + normalize(measureName(key)) + ' ', term))) ? 4
    : (' ' + normalize(m.alias || '')).includes(' ' + wanted) ? 3
    : m.measures.some(key => inMeasure(key, terms)) ? 2
    : terms.every(term => own(m, term)) ? 1 : 0
}

export function matches(m, f, query) {
  const keys = f.measures || []
  if (keys.length && (f.all ? !keys.every(key => m.measures.includes(key))
    : !keys.some(key => m.measures.includes(key)))) return false
  const { text: asked, year } = period(query)
  const text = normalize(asked).trim().replace(/^(us|usa|united states of america)$/, 'united states')
  // A complete mission name should not match longer words such as "terrain" for Terra.
  const match = names.has(text) ? index.get(m).includes(' ' + text + ' ') : split(text).every(term => own(m, term)) || Boolean(sensorFound(m, text))
  return match && (!year || (m.commercial ? year >= Number(m.launch.slice(0,4)) : hasYear(m,year)))
    && (m.commercial ? fleetFields : fields).every(([key,,,test]) => !f[key] || !test || test(m, f[key]))
}

const sorts = {
  recent: (a,b) => b.launch.localeCompare(a.launch),
  old: (a,b) => a.launch.localeCompare(b.launch),
  fast: (a,b) => interval(a) - interval(b) || 0,
  fine: (a,b) => a.km - b.km,
  wide: (a,b) => width(b) - width(a),
  name: (a,b) => a.name.localeCompare(b.name)
}

// Sister satellites share one row, and retired ones come last. Keep every qualifying product available
// so the user can change sensors without losing the search or comparison.
export function select(filters = {}, query = '', saved = null, preferences = new Map(), collection = 'open') {
  if (collection === 'upcoming') {
    const terms = normalize(query).trim().split(/\s+/)
    const list = launches.filter(m => {
      const text = ' ' + normalize([m.name,m.name.replace(/[- ]/g,''),m.topic].join(' '))
      return terms.every(term => text.includes(' ' + term))
    })
    return {list, count:list.length, retired:0}
  }
  const source = collection === 'commercial' ? fleets : products
  const matching = source.filter(m => (!saved || saved.has(m.id)) && matches(m,filters,query))
  const order = new Map(matching.map(m => [m,rank(m,query)]))
  if (sorts[filters.sort]) matching.sort(sorts[filters.sort])
  else matching.sort((a,b) => order.get(b) - order.get(a))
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
    key, count:select({},query,saved,undefined,key).count
  })).filter(match => match.count)
}

// The same kind of product from every satellite in the row, one from each.
export function sisters(m, group) {
  const alike = group.filter(x => x.measures[0] === m.measures[0])
  return alike.filter(x => x === m || x.id !== m.id && x === alike.find(y => y.id === x.id))
}
export const rowName = group => new Set(group.map(m => m.id)).size > 1 ? group[0].family : group[0].name
