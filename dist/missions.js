import { firms, laads, copernicus, wiki, at, earthdata, nasa, esaFacts, nier, oscar, sister } from './sources.js'
import { variants } from './variants.js'
import { legacyMissions } from './legacy.js'

const viirs = {
  measures: ['fire'], tech: 'Thermal', swath: 3060, sunlit: false,
  swathSource: 'https://landweb.modaps.eosdis.nasa.gov/data/userguide/VIIRS_VegIndices_UserGuide_C2.pdf#page=34',
  sensor: 'VIIRS', instrument: 'Visible Infrared Imaging Radiometer Suite',
  altitude: 824, pixel: '375 m', km: 0.375, interval: 12, frequency: 'Twice daily',
  cycle: 'once by day, once by night', coverage: 'Global', provider: 'NASA FIRMS'
}

// Outline of a full TEMPO scan on 28 December 2026, as [latitude, longitude].
const northAmerica = [[57.3,-163.9],[54.5,-152.9],[50.3,-143],[43.8,-133.9],[35.5,-127.2],[25.1,-122.3],[17.5,-120.2],
  [17.3,-108.6],[17.4,-65.1],[29,-61.9],[38.9,-57.1],[47.4,-50],[54.8,-38.7],[59.4,-24.4],[62.8,-20.4],[62.1,-33.9],
  [58.8,-63.3],[57.6,-87.4],[58.1,-109.3],[60,-131.6],[62.2,-148.8],[63.7,-159.6],[58.8,-163]]

// Where the radar of Biomass stays off, as [south, west, north, east]. ESA only
// names Europe and North America. The edges come from the archive, which has no
// image inside these boxes for October to December 2026.
const radarOff = [[30,-30,36,12],[36,-30,42,18],[42,-30,82,30],[12,-170,85,-78],[18,-78,85,-50],[58,-50,85,-30]]

// Tanager altitudes approximate the orbits in the December 2026 CelesTrak catalog.
const tanager = {
  family:'Tanager-1/2', through:2029, image:'tanager.png', credit:'Planet Labs PBC',
  artSource:'https://www.jpl.nasa.gov/news/nasa-designed-greenhouse-gas-detection-instrument-launches/',
  alias:'Carbon Mapper hyperspectral plume leak point source', sensor:'Tanager', instrument:'Tanager imaging spectrometer',
  tech:'Spectrometer', measures:['methane','carbon'], sunlit:true, pixel:'30 m', km:0.03, swath:18.6, pointing:30,
  interval:null, frequency:'Variable', cycle:'only chosen sites', coverage:'Selected regions',
  product:'L3B plume images', provider:'Carbon Mapper', data:'https://data.carbonmapper.org/',
  source:'https://carbonmapper.org/articles/product-guide',
  swathSource:'https://docs.planet.com/guides/tanager-linestring-tasking/',
  swathNote:'The sensor can point up to 30° to either side. A single image spans about 18.6 km directly below the satellite. Only selected sites get an image.',
  note:'Look for individual methane or carbon dioxide plumes from landfills, mines and industrial sites. Wind, cloud cover and the brightness of the ground affect what is visible.'
}

const goes = {
  norad: 60133, measures: ['fire'], tech: 'Thermal', swath: null, sunlit: false,
  id: 'goes_19', family: 'GOES-18/19', name: 'GOES-19', alias: 'GOES East GOES-U',
  agencies: {
    NOAA: 'https://www.nesdis.noaa.gov/news/noaas-goes-19-now-operational-goes-east-providing-critical-new-data-forecasters',
    NASA: nasa('goes')
  },
  sensor: 'ABI', instrument: 'Advanced Baseline Imager', image: 'goes19.webp',
  artSource: 'https://www.nesdis.noaa.gov/s3/styles/600x400/s3/2026-09/GOES-U-spacecraft-rendering-with-night-sky.png.webp',
  credit: 'NOAA / NESDIS', launch: '2024-06-25', through: 2043, altitude: 35786,
  pixel: '2 km', km: 2, interval: 1 / 6, frequency: '10 min', cycle: 'full view of Earth',
  coverage: 'Americas', geo: true,
  product: 'ABI-L2-FDCF', provider: 'NOAA Open Data',
  note: 'GOES-East keeps the Americas in view as fires develop. Each pixel spans about 2 km directly below the satellite and covers more ground near the edge of the image.',
  data: 'https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-FDCF/',
  source: 'https://wiki.earthdata.nasa.gov/spaces/FIRMS/blog/2024/06/25/377718041/Geostationary%2BActive%2BFire%2BDetection%2BData%2Bin%2BFIRMS',
  reference: 'https://www.nesdis.noaa.gov/our-satellites/currently-flying/goes-east-west/advanced-baseline-imager-abi'
}

const gosat = {
  norad: 43672, measures: ['carbon','methane'], tech: 'Spectrometer', swath: 9.7, spots: true, pointing:35, sunlit: true,
  swathNote: 'The sensor can point 35° to either side, about 440 km from its track. It measures single spots 9.7 km across, and the target plan decides whether your place is one of them.',
  id: 'gosat_2', family: 'GOSAT and GOSAT-2', name: 'GOSAT-2', alias: 'Ibuki 2',
  agencies: {
    JAXA: 'https://global.jaxa.jp/projects/sat/gosat2/',
    MOE: 'https://www.env.go.jp/en/earth/cc/gosat.html',
    NIES: 'https://www.gosat-2.nies.go.jp/about/observation/'
  },
  sensor: 'TANSO-FTS-2', instrument: 'Thermal and Near Infrared Sensor for Carbon Observation, Fourier Transform Spectrometer 2',
  image: 'gosat2.jpg', credit: 'JAXA', launch: '2018-10-29', through: 2027,
  artSource: 'https://global.jaxa.jp/projects/sat/gosat2/',
  altitude: 613, pixel: '9.7 km', km: 9.7, interval: 144, frequency: '6 days',
  cycle: 'until the track repeats', coverage: 'Single spots worldwide',
  product: 'FTS-2 SWIR Level 2 SWFP', provider: 'NIES GOSAT-2',
  note: 'GOSAT-2 measures methane and carbon dioxide at the same spots. Clouds hide many spots, so some appear rarely in the data.',
  data: 'https://prdct.gosat-2.nies.go.jp/',
  reference: 'https://www.gosat-2.nies.go.jp/about/observation/',
  swathSource: 'https://www.gosat-2.nies.go.jp/about/spacecraft_and_instruments/',
  source: 'https://www.gosat-2.nies.go.jp/about/data_products/'
}

// Winds come from two strips, one on each side of the track.
const metop = {
  id:'metop_c', family:'Metop-B/C', norad:43689, name:'Metop-C', alias:'MetOp-C Metop',
  agencies:{ EUMETSAT:'https://www.eumetsat.int/our-satellites/metop-series', ESA:'https://www.esa.int/about-us/directorates/earth-observation-programmes/meteorological-missions' },
  image:'metop.webp', credit:'EUMETSAT', artSource:'https://www.eumetsat.int/our-satellites/metop-series', launch:'2018-11-07', through:2033, altitude:827,
  sensor:'ASCAT', instrument:'Advanced Scatterometer', tech:'Radar', measures:['wind','storm'],
  swath:1800, strips:[[-900,-350],[350,900]], sunlit:false, pixel:'25 km', km:25,
  interval:36, frequency:'1.5 days', cycle:'to cover the globe', joint:24, together:'daily in most places with Metop-B', coverage:'Global waters',
  product:'ASCATC-L2-Coastal', provider:'NASA Earthdata', data:earthdata+'ASCATC-L2-Coastal',
  source:'https://scatterometer.knmi.nl/publications/pdf/ASCAT_Product_Manual.pdf', reference:'https://www.eumetsat.int/our-satellites/metop-series',
  swathSource:oscar+'ascat',
  swathNote:'The radar sees two strips, each about 550 km wide. The gap of about 700 km between them has no data.',
  note:'ASCAT measures the speed and the direction of the wind near the sea surface, day and night and through clouds. Leave out values marked by the quality flag of KNMI, the Dutch weather service, because heavy rain or sea ice can spoil them. Values are also less reliable in calm air and above 25 m/s. The file has a point every 12.5 km.'
}

const gems = {
  id:'geo_kompsat_2b', norad:45246, name:'GEO-KOMPSAT-2B', alias:'GK-2B GK2B Cheollian 2B air pollution',
  agencies:{ NIER:nier+'cntnts/73/satellite/introduction.do' },
  image:'gk2b.png', credit:'NIER', artSource:nier+'cntnts/73/satellite/introduction.do',
  launch:'2020-02-18', through:2030, altitude:35786, geo:true, sunlit:true, swath:null,
  sensor:'GEMS', instrument:'Geostationary Environment Monitoring Spectrometer', tech:'Spectrometer',
  // Outer limits of the field of regard, in latitude and longitude. Individual scans vary.
  area:[[-5,75],[-5,145],[45,145],[45,75]], coverage:'Asia, from India to Japan',
  interval:1, frequency:'Hourly', cycle:'in daylight', provider:'NIER', data:nier+'datasvc/index.do',
  reference:nier+'cntnts/72/satellite/payload.do',
  swathSource:nier+'satellite/operation.do',
  swathNote:'The outline shows the full region GEMS can see. It scans 6 to 10 times a day, depending on the season, and moves west with the Sun. Parts of India are only in the last 2 to 4 scans, between about 10:00 and 13:00 there.',
  measures:['air'], pixel:'7 × 8 km', km:8, product:'GEMS L2 NO2_Trop',
  source:nier+'cntnts/68/outputs/no2.do',
  note:'Follow nitrogen dioxide from India to Japan through the day. The value is a total for the lower atmosphere, not the concentration at street level.'
}

// Launch, nominal altitude and the earliest planned end year come from the
// linked OSCAR entries, except for Landsat 8 (CEOS database) and Sentinel-2A,
// where Copernicus has announced the last day. Strip offsets are approximate km
// to the right of travel. "cycle" explains the frequency in brackets. "joint" is
// the interval in hours that sister satellites reach together.
const recent = moreMissions()
const all = [
  {
    ...viirs, norad: 54234, id: 'noaa_21', family: 'NOAA-20/21', name: 'NOAA-21', alias: 'JPSS-2', image: 'jpss2.webp',
    agencies: { NOAA: 'https://www.nesdis.noaa.gov/news/noaa-21-operational', NASA: nasa('jpss') },
    artSource: 'https://www.nesdis.noaa.gov/s3/2023-07/jpss2-beauty-thumbnail.png',
    credit: 'NOAA / NESDIS', launch: '2022-11-10', through: 2029,
    together: 'four times a day with NOAA-20', product: 'VJ214IMGTDL_NRT', data: firms + 'active_fire/', source: laads + 'VJ214IMG',
    note: 'VIIRS detects fires and other heat sources day and night. A fire may cover only a small part of the 375 m pixel that triggered the alert.',
    reference: 'https://www.nesdis.noaa.gov/news/noaa-21-operational'
  },
  {
    ...viirs, norad: 43013, id: 'noaa_20', family: 'NOAA-20/21', name: 'NOAA-20', alias: 'JPSS-1', image: 'jpss2.webp',
    agencies: { NOAA: 'https://www.nesdis.noaa.gov/our-satellites/currently-flying/joint-polar-satellite-system', NASA: nasa('jpss') },
    artSource: 'https://www.nesdis.noaa.gov/s3/2023-07/jpss2-beauty-thumbnail.png',
    credit: 'NOAA / NESDIS', pictured:'NOAA-21 (JPSS-2)', launch: '2017-11-18', through: 2031,
    together: 'four times a day with NOAA-21', product: 'VJ114IMGTDL_NRT', data: firms + 'active_fire/', source: laads + 'VJ114IMG',
    note: 'NOAA-20 carries the same VIIRS sensor as NOAA-21 and flies in the same orbit, about half a lap apart. Together they observe most places four times a day, and more often toward the poles.',
    reference: 'https://www.nesdis.noaa.gov/our-satellites/currently-flying/joint-polar-satellite-system'
  },
  {
    norad: 42969, measures: ['methane'], tech: 'Spectrometer', swath: 2600, sunlit: true,
    id: 'sentinel_5p', name: 'Sentinel-5P', alias: 'S5P',
    agencies: {
      ESA: 'https://www.esa.int/articles/about-us/directorates/operations/sentinel-5p-operations',
      Copernicus: wiki + 's5p-mission'
    },
    image: 's5b.webp', credit: 'ESA / ATG medialab', launch: '2017-10-13', through: 2027,
    artSource: 'https://www.esa.int/articles/about-us/directorates/operations/sentinel-5p-operations',
    sensor: 'TROPOMI', instrument: 'Tropospheric Monitoring Instrument',
    swathNote: 'Before 6 August 2019 the pixels were 7 km long instead of 5.5 km.',
    altitude: 824, pixel: '5.5 × 7 km', km: 7, interval: 24, frequency: 'Daily',
    cycle: 'in daylight', coverage: 'Global',
    product: 'L2__CH4___', provider: 'NASA Earthdata',
    note: 'Clouds and dark surfaces can leave gaps in the map.',
    source: 'https://sentinels.copernicus.eu/documents/247904/2474726/Sentinel-5P-Level-2-Product-User-Manual-Methane.pdf#page=79',
    reference: 'https://sentiwiki.copernicus.eu/web/s5p-mission',
    data: earthdata + 'S5P_L2__CH4____HiR'
  },
  {
    norad: 40059, measures: ['carbon'], tech: 'Spectrometer', swath: 10, sunlit: true,
    swathNote: 'OCO-2 sometimes points away from its track, toward a chosen site or toward the reflection of the Sun on the sea.',
    swathSource: 'https://ocov2.jpl.nasa.gov/media/publications/taylor_eta_oco2_modis_cloud_val_AMT_2016.pdf#page=7',
    id: 'oco_2', name: 'OCO-2', alias: 'Orbiting Carbon Observatory',
    agencies: { NASA: nasa('oco-2'), JPL: 'https://ocov2.jpl.nasa.gov/mission/quick-facts/' },
    sensor: 'OCO-2', instrument: 'Three high-resolution grating spectrometers',
    image: 'oco2b.webp', credit: 'NASA / JPL-Caltech', launch: '2014-07-02', through: 2030,
    artSource: 'https://ocov2.jpl.nasa.gov/media/images/artists-rendering-shows-NASA-Orbi.2e16d0ba.fill-1200x630.jpg',
    altitude: 705, pixel: '1.29 × 2.25 km', km: 2.25, interval: 384, frequency: '16 days',
    cycle: 'until the track repeats', coverage: 'Global tracks',
    product: 'OCO2_L2_Lite_FP', provider: 'NASA Earthdata',
    note: 'OCO-2 measures the carbon dioxide in the whole column of air below it, along a narrow strip. The footprint shown here is for a point directly below the satellite. The same track repeats every 16 days, leaving gaps between tracks.',
    data: 'https://search.earthdata.nasa.gov/search?q=OCO2_L2_Lite_FP',
    source: 'https://docserver.gesdisc.eosdis.nasa.gov/public/project/OCO/OCO2_DUG.V7.pdf#page=12',
    reference: 'https://ocov2.jpl.nasa.gov/mission/quick-facts/'
  },
  goes,
  sister(goes, {
    id:'goes_18', norad:51850, name:'GOES-18', alias:'GOES West GOES-T Hawaii Alaska', launch:'2022-03-01', through:2041, pictured:'GOES-19',
    agencies:{ NOAA:'https://www.nesdis.noaa.gov/our-satellites/currently-flying/geostationary-satellites', NASA:nasa('goes') },
    coverage:'Pacific and Americas', data:'https://noaa-goes18.s3.amazonaws.com/index.html#ABI-L2-FDCF/',
    note:'GOES-West watches the Pacific, from New Zealand to Hawaii and Alaska, and the west of the Americas. Each pixel spans about 2 km directly below the satellite and covers more ground near the edge of the image.'
  }),
  gosat,
  sister(gosat, {
    id:'gosat', norad:33492, name:'GOSAT', alias:'Ibuki GOSAT-1', measures:['carbon'], launch:'2009-01-23', through:2027, altitude:666,
    agencies:{ JAXA:'https://global.jaxa.jp/projects/sat/gosat/', MOE:'https://www.env.go.jp/en/earth/cc/gosat.html', NIES:'https://www.gosat.nies.go.jp/en/' },
    image:'gosat.webp', artSource:'https://global.jaxa.jp/projects/sat/gosat/',
    sensor:'TANSO-FTS', instrument:'Thermal and Near Infrared Sensor for Carbon Observation, Fourier Transform Spectrometer',
    pixel:'10.5 km', km:10.5, swath:10.5, interval:72, frequency:'3 days',
    swathNote:'The sensor can point 35° to either side of its track. It measures single spots 10.5 km across, often several hundred kilometers apart.',
    product:'ACOS_L2_Lite_FP', provider:'NASA Earthdata', data:earthdata+'ACOS_L2_Lite_FP',
    source:'https://docserver.gesdisc.eosdis.nasa.gov/public/project/ACOS_GOSAT/ACOS_B11_L2_Lite_Data_Users_Guide_20260414.pdf',
    reference:'https://www.gosat.nies.go.jp/en/', swathSource:oscar+'tanso_fts',
    note:'GOSAT was built to measure carbon dioxide and has done so since April 2009, more than five years longer than OCO-2. This product uses the same method as the OCO-2 product, which makes the two easier to compare.'
  }),
  {
    norad: 27424, measures: ['fire'], tech: 'Thermal', swath: 2330, sunlit: false,
    swathSource: 'https://terra.nasa.gov/data/modis-data',
    id: 'aqua', name: 'Aqua', alias: 'EOS PM-1 MYD14',
    agencies: { NASA: nasa('aqua') },
    sensor: 'MODIS', instrument: 'Moderate Resolution Imaging Spectroradiometer',
    image: 'aqua.webp', credit: 'NASA', launch: '2002-05-04', through: 2027, altitude: 690,
    artSource: nasa('aqua'),
    pixel: '1 km', km: 1, interval: 12, frequency: 'Twice daily', cycle: 'once by day, once by night',
    coverage: 'Global',
    product: 'MCD14DL', provider: 'NASA FIRMS',
    note: 'Aqua’s local overpass time has shifted since 2022. If you compare years in the archive, check the time of each detection first.',
    data: firms + 'active_fire/',
    reference: 'https://science.nasa.gov/earth/earth-observatory/aqua-satellite-eyes-punjab-fires/',
    source: laads + 'MYD14'
  },
  ...recent,
  {
    ...tanager, id:'tanager_1', norad:60507, name:'Tanager-1', launch:'2024-08-16', altitude:435,
    agencies:{ Planet:'https://docs.planet.com/data/imagery/tanager/', JPL:tanager.artSource },
    reference:'https://carbonmapper.org/articles/new-tanager-1-methane-data'
  },
  {
    ...tanager, id:'tanager_2', norad:100886, name:'Tanager-2', launch:'2026-10-01', altitude:475,
    agencies:{ Planet:'https://www.planet.com/pulse/sharing-first-light-images-from-tanager-2-and-superdove-flock-4j/' },
    reference:'https://carbonmapper.org/articles/Tanager-2_Data_Added'
  },
  gems,
  metop,
  sister(metop, {
    id:'metop_b', norad:38771, name:'Metop-B', alias:'MetOp-B Metop', launch:'2012-09-17', through:2030, altitude:830,
    product:'ASCATB-L2-Coastal', data:earthdata+'ASCATB-L2-Coastal', together:'daily in most places with Metop-C',
    note:'Metop-B carries the same wind radar as Metop-C. Its files start in October 2012, seven years earlier. Together with the radars on ERS, QuikSCAT and Metop-A, the record of ocean winds goes back to 1991.'
  }),
  {
    id:'aura', norad:28376, name:'Aura', alias:'EOS Chem ozone hole',
    agencies:{ NASA:nasa('aura') },
    image:'aura.webp', credit:'NASA', artSource:'https://images.nasa.gov/details/PIA18178', launch:'2004-07-15', through:2028, altitude:690,
    sensor:'OMI', instrument:'Ozone Monitoring Instrument, from the Netherlands and Finland', tech:'Spectrometer',
    measures:['ozone'], swath:2600, sunlit:true, pixel:'13 × 24 km', km:24,
    interval:48, frequency:'2 days', cycle:'for a full world map', coverage:'Global',
    product:'OMTO3', provider:'NASA Earthdata', data:earthdata+'OMTO3',
    source:'https://docserver.gesdisc.eosdis.nasa.gov/public/project/OMI/OMTO3_ReleaseDetails_V004.pdf', reference:nasa('aura'),
    swathSource:oscar+'omi',
    note:'OMI has mapped the ozone layer with the same instrument since October 2004. Something outside the instrument has blocked part of its view since 2007, mostly on the right side of the swath. Leave out the values that are flagged as row anomaly.'
  },
  ...legacyMissions(viirs, ...['sentinel_1c','landsat_9'].map(id => recent.find(m => m.id === id)))
]

// The most used satellites open the list, the others keep the order above.
const first = ['sentinel_2c','landsat_9','sentinel_1c','noaa_21','sentinel_5p','sentinel_6b','sentinel_3b','goes_19','metop_c']
export const missions = [...first.map(id => all.find(m => m.id === id)), ...all.filter(m => !first.includes(m.id))]

// "2024-05" has no day, so none is shown.
export function date(value) {
  return new Date(value).toLocaleDateString('en-GB', { ...(String(value).length !== 7 && { day: 'numeric' }), month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function age(m) {
  const end = m.ended ? new Date(m.ended) : new Date()
  const start = new Date(m.launch)
  const months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() - start.getUTCMonth() - Number(end.getUTCDate() < start.getUTCDate())
  const years = Math.floor(months / 12), rest = months % 12
  const count = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's')
  return !years ? count(rest, 'month') : !rest ? count(years, 'year') : years + ' yr ' + rest + ' mo'
}
export const sunset = m => m.ended ? date(m.ended) : m.until ? date(m.until) : m.through ? m.through + ' or later' : 'Unknown'
export const status = m => m.ended ? 'Retired' : 'Active'
export const today = m => m.reentered ? 'Re-entered ' + date(m.reentered) : 'Still in orbit'
export const orbit = m => m.geo ? 'Geostationary' : m.inclined ? 'Inclined low orbit' : 'Sun-synchronous'
// Sister satellites share the work, so name what they reach together.
export const frequency = m => m.frequency + (m.cycle ? ' (' + m.cycle + ')' : '') + (m.together ? ', ' + m.together : '')
export const altitude = m => m.altitude.toLocaleString('en-US') + ' km'
export const wmo = m => 'https://space.oscar.wmo.int/satellites/view/' + (m.wmo || m.id)

function moreMissions() {
  const [sentinel2, sentinel1, landsat, gpm, smap, sentinel3, ...others] = [
    {
      id:'sentinel_2c', family:'Sentinel-2A/B/C', norad:60989, name:'Sentinel-2C', alias:'S2C NDVI crop health HLS coral reefs',
      agencies: { ESA: esaFacts('sentinel-2'), Copernicus: wiki + 's2-mission' },
      image:'s2.webp', credit:'ESA / Copernicus', launch:'2024-09-05', through:2034, altitude:786,
      artSource: copernicus + 'sentinel-2',
      sensor:'MSI', instrument:'Multispectral Instrument', tech:'Optical',
      measures:['crops','forest','land','water','burn','snow'], sunlit:true, swath:290,
      pixel:'10 m', km:0.01, interval:240, frequency:'10 days', cycle:'until the track repeats', joint:120, together:'5 days with 2B', coverage:'Global land',
      product:'MSI Level-2A', provider:'Copernicus Data Space', data:copernicus+'sentinel-2',
      source:wiki+'s2-products', reference:wiki+'s2-mission',
      note:'The red and near-infrared bands show changes in crops and forests. Four bands have 10 m pixels. The rest use 20 or 60 m pixels.'
    },
    {
      id:'sentinel_1c', family:'Sentinel-1C/D', norad:62261, name:'Sentinel-1C', alias:'S1C',
      agencies: { ESA: esaFacts('sentinel-1'), Copernicus: wiki + 's1-mission' },
      image:'s1.webp', credit:'ESA / Copernicus', launch:'2024-12-05', through:2034, altitude:693,
      artSource: copernicus + 'sentinel-1',
      sensor:'C-SAR', instrument:'C-band synthetic aperture radar', tech:'Radar',
      measures:['flood','seaIce','forest','land','water'], swath:250, strips:[[344,617]], sunlit:false,
      swathNote:'The radar looks to the right of its path and takes images only over scheduled areas.',
      pixel:'20 × 22 m', km:0.022, interval:288, frequency:'12 days', cycle:'until the track repeats', joint:144, together:'6 days with 1D', coverage:'Selected regions',
      product:'IW GRDH', provider:'Copernicus Data Space', data:copernicus+'sentinel-1',
      source:wiki+'s1-products', reference:wiki+'s1-mission',
      note:'Calm water looks dark in the images, so floods stand out. The pixels are 10 m apart, but details smaller than about 20 m blur together.'
    },
    {
      id:'landsat_9', family:'Landsat 8/9', norad:49260, name:'Landsat 9', alias:'L9 Landsat-9 NDVI NBR HLS',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-9', NASA: nasa('landsat-9') },
      image:'ls9.jpg', credit:'NASA', launch:'2021-09-27', through:2031, altitude:705,
      artSource: nasa('landsat-9'),
      sensor:'OLI-2', instrument:'Operational Land Imager 2', tech:'Optical',
      measures:['land','forest','crops','water','snow','burn'], swath:185, sunlit:true,
      pixel:'30 m', km:0.03, interval:384, frequency:'16 days', cycle:'until the track repeats', joint:192, together:'8 days with Landsat 8', coverage:'Global land',
      product:'LC09 Level-2 SR', provider:'USGS EarthExplorer', data:'https://earthexplorer.usgs.gov/',
      source:'https://www.usgs.gov/landsat-missions/landsat-collection-2-level-2-science-products',
      reference:'https://www.usgs.gov/centers/eros/science/usgs-eros-archive-landsat-archives-landsat-8-9-operational-land-imager-and',
      swathSource:'https://pubs.usgs.gov/circ/1500/circ1500.pdf#page=186',
      note:'To see where forests, shorelines or burn scars have changed, compare images from the same season. That helps separate long-term changes from seasonal growth.'
    },
    {
      id:'gpm_core_observatory', norad:39574, name:'GPM Core', alias:'Global Precipitation Measurement rain snow storm IMERG',
      agencies: { NASA: nasa('gpm'), JAXA: 'https://global.jaxa.jp/projects/sat/gpm/index.html' },
      image:'gpm.webp', credit:'NASA', launch:'2014-02-27', through:2029, altitude:442, inclined:true,
      artSource: nasa('gpm'),
      sensor:'DPR', instrument:'Dual-frequency Precipitation Radar', tech:'Radar',
      measures:['rain','storm'], swath:278, sunlit:false, pixel:'5.5 km', km:5.5,
      interval:null, frequency:'Variable', cycle:'differs by place', coverage:'65° S to 65° N',
      product:'GPM_2ADPR', provider:'NASA Earthdata', data:earthdata+'GPM_2ADPR',
      source:'https://gpm.nasa.gov/sites/default/files/2024-09/ATBD_DPR_L2.pdf#page=19',
      reference:'https://eolp.jaxa.jp/GPM_DPR_L2_DD2.html',
      note:'The pixel and swath shown here are for the 442 km orbit reached in November 2023. For half-hourly maps of the whole globe, look for IMERG, which combines several satellites.'
    },
    {
      id:'smap', norad:40376, name:'SMAP', alias:'Soil Moisture Active Passive drought irrigation',
      agencies: { NASA: nasa('smap') },
      image:'smap.webp', credit:'NASA / JPL-Caltech', launch:'2015-01-31', through:2029, altitude:685,
      artSource: nasa('smap'),
      sensor:'SMAP radiometer', instrument:'L-band microwave radiometer', tech:'Microwave radiometer',
      measures:['soil','drought'], swath:1000, sunlit:false, pixel:'36 km', km:36,
      interval:72, frequency:'2–3 days', cycle:'on average', coverage:'Global land',
      product:'SPL2SMP', provider:'NASA Earthdata', data:earthdata+'SPL2SMP',
      source:'https://nsidc.org/sites/default/files/documents/user-guide/spl2smp-v009-userguide.pdf#page=10',
      reference:'https://science.nasa.gov/mission/smap/',
      note:'Each 36 km cell can cover many fields. SMAP works best for regional soil moisture patterns. Frozen ground and dense vegetation can weaken the signal.'
    },
    {
      id:'sentinel_3b', family:'Sentinel-3A/B', norad:43437, name:'Sentinel-3B', alias:'S3B',
      agencies: { ESA: esaFacts('sentinel-3'), EUMETSAT: 'https://www.eumetsat.int/sentinel-3' },
      image:'s3.webp', credit:'ESA / Copernicus', launch:'2018-04-25', through:2028, altitude:814.5,
      artSource: copernicus + 'sentinel-3',
      sensor:'OLCI', instrument:'Ocean and Land Colour Instrument', tech:'Optical',
      measures:['ocean','quality'], swath:1270, strips:[[-327,947]], sunlit:true,
      swathNote:'The camera tilts away from the Sun to cut glare, so it sees farther on one side of the track.',
      pixel:'300 m', km:0.3, interval:91.2, frequency:'Less than 4 days', cycle:'at the equator', joint:48, together:'less than 2 days with 3A', coverage:'Global waters',
      product:'OL_2_WFR', provider:'Copernicus Data Space', data:copernicus+'sentinel-3',
      source:wiki+'olci-products', reference:wiki+'s3-mission',
      note:'The color of the water shows how much chlorophyll and how many particles it holds, near the coast and offshore. Clouds can block the view.'
    },
    {
      id:'swot', norad:54754, name:'SWOT', alias:'Surface Water and Ocean Topography rivers lakes',
      agencies: { NASA: 'https://science.nasa.gov/mission/swot/', CNES: 'https://cnes.fr/en/projects/swot' },
      image:'swot.webp', credit:'NASA / JPL-Caltech', launch:'2022-12-16', through:2029, altitude:891, inclined:true,
      artSource: 'https://www.jpl.nasa.gov/images/pia25621-swot-above-earth-illustration/',
      sensor:'KaRIn', instrument:'Ka-band Radar Interferometer', tech:'Radar',
      measures:['level','water','flood'], swath:120, strips:[[-60,-10],[10,60]], sunlit:false,
      swathNote:'Two 50 km strips leave a 20 km gap directly under the satellite.',
      pixel:'100 m', km:0.1, interval:504, frequency:'21 days', cycle:'until the track repeats', coverage:'78° S to 78° N',
      product:'SWOT_L2_HR_Raster_100m_D', provider:'NASA Earthdata', data:earthdata+'SWOT_L2_HR_Raster_100m_D',
      source:'https://doi.org/10.5067/SWOT-RASTER-D',
      reference:'https://science.nasa.gov/science-research/earth-science/summary-of-the-10th-swot-applications-workshop/',
      note:'The points of the map are 100 m apart, and each has its own uncertainty. The average over a larger area of water is more accurate than a single point. Until July 2023 SWOT crossed a few places daily, and since then it has covered the globe every 21 days.'
    },
    {
      id:'icesat_2', norad:43613, name:'ICESat-2', alias:'Ice Cloud and Land Elevation Satellite glaciers ice sheets',
      agencies: { NASA: nasa('icesat-2') },
      image:'icesat.webp', credit:'NASA', launch:'2018-09-15', through:2029, altitude:480, inclined:true,
      artSource: nasa('icesat-2'),
      sensor:'ATLAS', instrument:'Advanced Topographic Laser Altimeter System', tech:'Lidar',
      measures:['ice','height'], swath:6.6, sunlit:false,
      swathNote:'The six laser beams trace separate paths across a strip about 6.6 km wide. Over land between 65° S and 65° N the lasers point beside the track, so they do not measure the same line every 91 days.',
      pixel:'40 m', km:0.04, interval:2184, frequency:'91 days', cycle:'until the track repeats', coverage:'Global tracks',
      product:'ATL06', provider:'NASA Earthdata', data:earthdata+'ATL06',
      source:'https://nsidc.org/sites/default/files/documents/user-guide/atl06-v007-userguide.pdf#page=8',
      reference:'https://science.nasa.gov/mission/icesat-2/',
      swathSource:'https://icesat-2.gsfc.nasa.gov/sites/default/files/page_files/ICESat2_ATL03_ATBD_r007.pdf#page=16',
      note:'Each height comes from a 40 m section of a laser track, and neighboring sections overlap. Check that a beam crosses the glacier or ice sheet you want to study.'
    },
    {
      id:'pace', norad:58928, name:'PACE', alias:'Plankton Aerosol Cloud ocean Ecosystem algae bloom phytoplankton hyperspectral',
      agencies: { NASA: nasa('pace') },
      image:'pace.webp', credit:'NASA', launch:'2024-02-08', through:2027, altitude:676,
      artSource: nasa('pace'),
      sensor:'OCI', instrument:'Ocean Color Instrument', tech:'Spectrometer',
      measures:['ocean','quality'], swath:2700, sunlit:true, pixel:'1.2 km', km:1.2,
      interval:48, frequency:'2 days', cycle:'to cover the globe', coverage:'Global waters',
      product:'PACE_OCI_L2_BGC', provider:'NASA Earthdata', data:earthdata+'PACE_OCI_L2_BGC',
      source:'https://pace.oceansciences.org/oci.htm', swathSource:'https://pace.oceansciences.org/oci.htm',
      reference:'https://science.nasa.gov/mission/pace/',
      note:'PACE measures ocean color at many wavelengths to study phytoplankton. Each pixel spans about 1.2 km directly below the satellite and widens toward the edge of the scan.'
    },
    {
      id:'himawari_9', norad:41836, name:'Himawari-9', alias:'Himawari 9 typhoon cyclone cloud top temperature Japan',
      agencies: { JMA: 'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html' },
      image:'himawari8.jpg', photo:true, credit:'Japan Meteorological Agency', pictured:'Himawari-8 before launch', launch:'2016-11-02', through:2034, altitude:35786, geo:true,
      artSource: 'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html',
      sensor:'AHI', instrument:'Advanced Himawari Imager', tech:'Thermal',
      measures:['cloud','storm'], swath:null, sunlit:false, pixel:'2 km', km:2,
      interval:1/6, frequency:'10 min', cycle:'full view of Earth', coverage:'Asia-Pacific',
      product:'AHI Band 13', provider:'NOAA Open Data', data:'https://noaa-himawari9.s3.amazonaws.com/index.html#AHI-L1b-FLDK/',
      source:'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html',
      reference:'https://www.data.jma.go.jp/mscweb/ja/info/spsg_spacecraft.html',
      note:'Thermal infrared images show cloud tops and the movement of typhoons over the western Pacific, day and night. The 2 km spacing applies directly below the satellite.'
    }
  ]
  const sentinel6 = {
    id:'sentinel_6b', family:'Sentinel-6A/B', norad:66514, name:'Sentinel-6B', alias:'S6B Jason-CS altimeter altimetry sea surface height waves',
    agencies: { EUMETSAT: 'https://www.eumetsat.int/sentinel-6', NASA: nasa('sentinel-6b') },
    image:'s6.webp', credit:'NASA', pictured:'Sentinel-6A', launch:'2025-11-17', through:2033, altitude:1336, inclined:true,
    artSource: 'https://images.nasa.gov/details/PIA24105',
    sensor:'Poseidon-4', instrument:'Poseidon-4 radar altimeter', tech:'Radar',
    measures:['sea'], swath:20, nadir:true, sunlit:false,
    swathNote:'The altimeter measures only below its track. The “Passes” list includes a pass when the track comes within 10 km of your place.',
    pixel:'300 m', km:0.3, interval:238, frequency:'10 days', cycle:'until the track repeats', coverage:'66° S to 66° N',
    product:'JASON_CS_S6B_L2_ALT_HR_STD_OST_NTC_G', provider:'NASA Earthdata', data:earthdata+'JASON_CS_S6B_L2_ALT_HR_STD_OST_NTC_G',
    source:'https://user.eumetsat.int/data/satellites/sentinel-6/resources',
    reference:'https://www.eoportal.org/satellite-missions/copernicus-sentinel-6-michael-freilich',
    note:'Sentinel-6B continues a sea level record that began with TOPEX/Poseidon in 1992. For trends, use the separate weekly maps that join all satellites in that record. The 300 m resolution applies along the track.'
  }
  return [
    sentinel2,
    sister(sentinel2, {
      id:'sentinel_2b', norad:42063, name:'Sentinel-2B', alias:'S2B NDVI crop health HLS coral reefs', launch:'2017-03-07', through:2027, together:'5 days with 2C',
      note:'Sentinel-2B flies half an orbit from Sentinel-2C, so the pair passes over the same ground every five days. Four bands have 10 m pixels. The rest use 20 or 60 m pixels.'
    }),
    sister(sentinel2, {
      id:'sentinel_2a', norad:40697, name:'Sentinel-2A', alias:'S2A NDVI crop health HLS coral reefs', launch:'2015-06-23', through:2027, until:'2027-12-31',
      joint:undefined, together:undefined, reference:'https://dataspace.copernicus.eu/news/2026-10-9-sentinel-2a-extension-campaign-continue-until-end-2027',
      swathNote:'Sentinel-2A records Europe and the tropics of Africa and South America every 10 days, and most other land about every 20 days.',
      note:'Sentinel-2A still takes extra images alongside 2B and 2C. Copernicus plans to stop this on 31 December 2027.'
    }),
    sentinel1,
    sister(sentinel1, {
      id:'sentinel_1d', norad:66315, name:'Sentinel-1D', alias:'S1D', launch:'2025-11-04', through:2035, together:'6 days with 1C',
      note:'Sentinel-1D carries the same radar as Sentinel-1C and flies half an orbit away, so the pair covers the same track every six days. Calm water looks dark in the images, so floods stand out.'
    }),
    {
      id:'nisar', norad:65053, name:'NISAR', alias:'NASA-ISRO Synthetic Aperture Radar L-band biomass',
      agencies: { NASA: nasa('nisar'), ISRO: 'https://www.isro.gov.in/Mission_GSLVF16_NISAR_Home.html' },
      image:'nisar.webp', credit:'NASA / JPL-Caltech', launch:'2025-07-30', through:2028, altitude:747,
      artSource: nasa('nisar'),
      sensor:'L-SAR', instrument:'L-band synthetic aperture radar', tech:'Radar',
      measures:['forest','crops','flood','land'], swath:240, strips:[[-688,-440]], sunlit:false,
      swathNote:'The radar looks to the left of its path.',
      pixel:'10–20 m', km:0.02, interval:288, frequency:'12 days', cycle:'until the track repeats', coverage:'Global land',
      product:'NISAR_L2_GCOV_V1', provider:'Alaska Satellite Facility', data:'https://search.asf.alaska.edu/',
      source:'https://nisar-docs.asf.alaska.edu/gcov/', reference:'https://science.nasa.gov/mission/nisar/mission-overview/',
      swathSource:'https://science.nasa.gov/mission/nisar/mission-overview/',
      note:'NISAR’s 24 cm radar waves reach through leaves to branches and trunks, so it can follow changes in forests and find flooding under trees, day or night and through clouds.'
    },
    landsat,
    sister(landsat, {
      id:'landsat_8', norad:39084, name:'Landsat 8', alias:'L8 Landsat-8 NDVI NBR HLS',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-8', NASA: nasa('landsat-8') },
      image:'ls8.webp', launch:'2013-02-11', through:2030, together:'8 days with Landsat 9', artSource: nasa('landsat-8'),
      sensor:'OLI', instrument:'Operational Land Imager', product:'LC08 Level-2 SR',
      note:'Landsat 8 and 9 follow the same tracks eight days apart. The images of Landsat 8 start in 2013, which helps when you compare a place over many years.'
    }),
    {
      id:'iss', wmo:'iss_emit', norad:25544, name:'Space Station', alias:'ISS International Space Station plume leak hyperspectral',
      agencies: { NASA: nasa('emit'), JPL: 'https://earth.jpl.nasa.gov/emit/' },
      image:'iss.webp', photo:true, credit:'NASA', launch:'2022-07-15', through:2029, altitude:424, inclined:true,
      artSource: 'https://images.nasa.gov/details/iss066e081311',
      sensor:'EMIT', instrument:'Earth Surface Mineral Dust Source Investigation', tech:'Spectrometer',
      measures:['methane'], swath:75, strips:[[-30,45]], sunlit:true,
      swathNote:'EMIT takes images only over scheduled areas.',
      pixel:'60 m', km:0.06, interval:null, frequency:'Variable', cycle:'differs by place', coverage:'52° S to 52° N',
      product:'EMITL2BCH4ENH', provider:'NASA Earthdata', data:earthdata+'EMITL2BCH4ENH',
      source:'https://github.com/emit-sds/emit-sds-tgp/blob/main/docs/EMIT_L2B_TRACE_GAS_User_Guide.md',
      swathSource:'https://github.com/emit-sds/emit-sds-tgp/blob/main/docs/EMIT_L2B_TRACE_GAS_User_Guide.md',
      reference:nasa('emit'),
      note:'EMIT shows methane plumes from single sites such as landfills, pipelines and oil wells. Bright spots can also come from the ground surface, so check a plume’s shape before you trust it.'
    },
    gpm,
    smap,
    sentinel3,
    sister(sentinel3, {
      id:'sentinel_3a', norad:41335, name:'Sentinel-3A', alias:'S3A', launch:'2016-02-16', through:2027, together:'less than 2 days with 3B',
      note:'Sentinel-3A and Sentinel-3B carry the same camera. Together they cover the equator in less than two days, even excluding views affected by sun glare. Clouds can block the view.'
    }),
    sentinel6,
    sister(sentinel6, {
      id:'sentinel_6a', norad:46984, name:'Sentinel-6A', alias:'S6A Sentinel-6 Michael Freilich Jason-CS altimeter altimetry sea surface height waves',
      agencies:{ EUMETSAT:'https://www.eumetsat.int/sentinel-6', NASA:nasa('sentinel-6-michael-freilich') },
      pictured:undefined, launch:'2020-11-21', through:2028,
      product:'JASON_CS_S6A_L2_ALT_HR_STD_OST_NTC_G01', data:earthdata+'JASON_CS_S6A_L2_ALT_HR_STD_OST_NTC_G01',
      note:'Sentinel-6A has been the reference satellite for the sea level record since April 2022, when it took over from Jason-3. Sentinel-6B is due to replace it in January 2027, and 6A then moves to a track between those of 6B. The 300 m resolution applies along the track.'
    }),
    ...others,
    {
      id:'earthcare', norad:59908, name:'EarthCARE', alias:'Earth Cloud Aerosol and Radiation Explorer Hakuryu lidar profile',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/earthcare', JAXA: 'https://global.jaxa.jp/projects/sat/earthcare/' },
      image:'earthcare.webp', credit:'ESA', launch:'2024-05-28', through:2034, altitude:394,
      artSource: 'https://earth.esa.int/eogateway/missions/earthcare',
      sensor:'ATLID', instrument:'Atmospheric Lidar', tech:'Lidar',
      measures:['aerosol','cloud'], swath:20, nadir:true, sunlit:false,
      swathNote:'The laser measures only below its track. The “Passes” list includes a pass when the track comes within 10 km of your place.',
      pixel:'About 1 km', km:1, interval:600, frequency:'25 days', cycle:'until the track repeats', coverage:'Global tracks',
      product:'ATL_EBD_2A', provider:'ESA MAAP', data:'https://explorer.maap.eo.esa.int/',
      source:'https://earth.esa.int/eogateway/catalog/earthcare-esa-l2-products', reference:'https://www.eoportal.org/satellite-missions/earthcare',
      note:'The file has about one profile for each kilometer along the track, averaged over longer stretches where the signal is weak. Thick clouds block everything below them.'
    },
    {
      id:'meteosat_12', norad:54743, name:'Meteosat-12', alias:'MTG-I1 Meteosat Third Generation Europe Africa thunderstorm cloud top temperature',
      agencies: { EUMETSAT: 'https://www.eumetsat.int/meteosat-third-generation', ESA: 'https://www.esa.int/about-us/directorates/earth-observation-programmes/meteorological-missions' },
      image:'mtg.webp', credit:'EUMETSAT', launch:'2022-12-13', through:2033, altitude:35786, geo:true,
      artSource: 'https://www-cdn.eumetsat.int/files/2020-06/ASpot_MTG.jpg',
      sensor:'FCI', instrument:'Flexible Combined Imager', tech:'Thermal',
      measures:['cloud','storm'], swath:null, sunlit:false, pixel:'2 km', km:2,
      interval:1/6, frequency:'10 min', cycle:'full view of Earth', coverage:'Europe and Africa',
      product:'FCI Level 1c FDHSI', provider:'EUMETSAT Data Store', data:'https://data.eumetsat.int/product/EO:EUM:DAT:0662',
      source:oscar+'fci', reference:'https://www.eumetsat.int/meteosat-third-generation',
      note:'The infrared channels show clouds and storms day and night. Their pixels are 2 km wide directly below the satellite. Those of the visible channels are 1 km wide.'
    },
    {
      id:'grace_fo', wmo:'grace_c_grace_fo', norad:43476, name:'GRACE-FO', alias:'Gravity Recovery and Climate Experiment Follow-On aquifer mascon',
      agencies: { NASA: nasa('grace-fo'), GFZ: 'https://www.gfz.de/' },
      image:'gracefo.webp', credit:'NASA', launch:'2018-05-22', through:2029, altitude:450, inclined:true,
      artSource: nasa('grace-fo'),
      sensor:'MWI', instrument:'Microwave Instrument, measures the distance between the two satellites', tech:'Gravity',
      measures:['storage','ice','drought'], swath:null, monthly:true, sunlit:false,
      swathNote:'GRACE-FO takes no pictures. Two satellites about 220 km apart measure the distance between them, which changes with the gravity below. The marker shows the first of the two.',
      pixel:'≈ 300 km', km:300, interval:720, frequency:'Monthly', cycle:'one global map', coverage:'Global',
      product:'TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4', provider:'NASA Earthdata', data:earthdata+'TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4',
      source:'https://doi.org/10.5067/TEMSC-3JC634',
      reference:'https://www.eoportal.org/satellite-missions/grace-fo',
      note:'The values combine ice, soil, lakes and aquifers. Estimating groundwater alone takes a model of the other sources. Grid points are 0.5° apart, but the maps resolve changes across regions about 300 km wide.'
    },
    {
      id:'biomass', norad:63772, name:'Biomass', alias:'Earth Explorer P-band SAR carbon stock tree height tropical forest',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/biomass' },
      image:'biomass.webp', credit:'ESA', launch:'2025-04-29', through:2030, altitude:660,
      artSource: 'https://earth.esa.int/eogateway/missions/biomass',
      sensor:'P-SAR', instrument:'P-band synthetic aperture radar', tech:'Radar',
      measures:['forest'], swath:60, strips:[[-410,-249]], sunlit:false, off:radarOff,
      swathNote:'The radar looks to the left of its path. It stays off over Europe and over North and Central America, because it would disturb radars that track objects in space. Elsewhere it records only a strip about 60 km wide, so many passes bring no image of your place.',
      pixel:'50–60 m', km:0.06, interval:null, frequency:'Variable', cycle:'series of images 3 days apart', coverage:'Selected regions',
      product:'Biomass Level-1b DGM', provider:'ESA MAAP', data:'https://explorer.maap.eo.esa.int/',
      source:oscar+'sar_p', swathSource:'https://www.eoportal.org/satellite-missions/biomass',
      reference:'https://www.eoportal.org/satellite-missions/biomass',
      note:'Radar waves about 70 cm long pass through leaves and reflect from trunks and large branches. The archive only covers selected regions, so check it before planning a study.'
    },
    {
      id:'gcom_w', norad:38337, wmo:'gcom_w', name:'GCOM-W', alias:'Shizuku GCOM-W1 AMSR-E Arctic Antarctic',
      agencies: { JAXA: 'https://global.jaxa.jp/projects/sat/gcom_w/' },
      image:'gcomw.webp', credit:'JAXA', launch:'2012-05-17', through:2027, altitude:700,
      artSource: 'https://global.jaxa.jp/projects/sat/gcom_w/',
      sensor:'AMSR2', instrument:'Advanced Microwave Scanning Radiometer 2', tech:'Microwave radiometer',
      measures:['sst'], swath:1450, sunlit:false, pixel:'25 km', km:25,
      interval:48, frequency:'1–2 days', cycle:'to cover the globe', coverage:'Global waters',
      ...at('AMSR2-REMSS-L3U-v8.2'),
      source:'https://doi.org/10.5067/GHAM2-3UR82', reference:oscar+'amsr2', swathSource:oscar+'amsr2',
      note:'Microwaves pass through clouds, so these maps have far fewer gaps than infrared ones. Values are missing where it rains, where the sea reflects the Sun, and close to land. The file has a point every 25 km, but the sensor sees no details smaller than about 50 km.'
    },
    {
      id:'gosat_gw', norad:64694, name:'GOSAT-GW', alias:'Ibuki GW Arctic Antarctic',
      agencies: { JAXA: 'https://www.satnavi.jaxa.jp/files/project/gosat-gw/en/', MOE: 'https://www.env.go.jp/en/earth/cc/gosat.html' },
      image:'gosatgw.webp', credit:'JAXA', launch:'2025-06-28', through:2032, altitude:666,
      artSource: 'https://www.satnavi.jaxa.jp/ja/project/gosat-gw/',
      sensor:'AMSR3', instrument:'Advanced Microwave Scanning Radiometer 3', tech:'Microwave radiometer',
      measures:['seaIce'], swath:1535, sunlit:false, pixel:'15 km', km:15,
      interval:24, frequency:'Daily', cycle:'in polar seas', coverage:'Polar seas',
      product:'GOSAT-GW_AMSR3_L2_SIC', provider:'JAXA G-Portal', data:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html',
      source:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html', reference:oscar+'amsr3',
      note:'AMSR3 sees the ice through clouds and in the polar night. The satellite also carries TANSO-3 for greenhouse gases, which is not listed here yet.'
    },
    {
      id:'tempo', norad:56174, name:'TEMPO', alias:'Tropospheric Emissions Monitoring of Pollution Intelsat 40e',
      agencies: { NASA: nasa('tempo'), SAO: 'https://tempo.si.edu/instrument.html' },
      image:'tempo.jpg', credit:'NASA', pictured:'Intelsat 40e, TEMPO’s host', launch:'2023-04-07', through:2029, altitude:35786, geo:true,
      artSource: nasa('tempo'),
      sensor:'TEMPO', instrument:'Tropospheric Emissions: Monitoring of Pollution', tech:'Spectrometer',
      measures:['air'], swath:null, sunlit:true, area:northAmerica, pixel:'2 × 4.75 km', km:4.75,
      interval:1, frequency:'Hourly', cycle:'in daylight', coverage:'North America',
      product:'TEMPO_NO2_L3', provider:'NASA Earthdata', data:earthdata+'TEMPO_NO2_L3',
      source:'https://tempo.si.edu/instrument.html', reference:nasa('tempo'),
      note:'TEMPO scans North America every hour in daylight, so you can follow pollution from the morning rush to the evening. It travels on the communications satellite Intelsat 40e. The pixel size applies to the center of the scan.'
    }
  ]
}

// One satellite can offer different products with independent footprints.
export const products = missions.flatMap(m => {
  const extra = variants[m.id] || []
  return [m, ...(Array.isArray(extra) ? extra : [extra]).map(product => ({...m,...product}))]
})
export const productKey = m => m.commercial || missions.includes(m) ? m.id : m.id + ':' + m.product
export const rowKey = m => m.family || m.id
export const swath = m => m.commercial ? 'Varies by scene' : m.monthly ? 'No swath' : m.area ? m.coverage : m.geo ? 'The whole visible side of Earth' : m.nadir ? 'Track only' : m.spots ? m.pixel + ' spots' : m.swath.toLocaleString('en-US') + ' km'
// Radio waves and gravity pass through clouds, light and heat do not. Lightning
// shines through them, and the infrared sounders get help from a microwave one.
export const clouds = m => /Radar|Microwave|Gravity|Lightning/.test(m.tech) ? 'Yes' : m.tech === 'Infrared sounder' && m.measures.includes('profile') ? 'Partly' : 'No'
export const lighting = m => m.nightOnly ? 'Night only' : m.sunlit ? 'Daylight' : 'Day and night'
