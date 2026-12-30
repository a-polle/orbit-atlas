const firms = 'https://firms.modaps.eosdis.nasa.gov/'
const laads = 'https://ladsweb.modaps.eosdis.nasa.gov/missions-and-measurements/products/'
const viirs = {
  agency: 'NOAA / NASA', sensor: 'VIIRS', instrument: 'Visible Infrared Imaging Radiometer Suite',
  gases: [], altitude: 824, pixel: '375 m', km: 0.375, interval: 12, frequency: 'Twice daily',
  cycle: 'Day and night passes', coverage: 'Global', provider: 'NASA FIRMS'
}

// Launch, nominal altitude and the lower bound on the expected end year come
// from the linked OSCAR entries. The track parameters are display coordinates.
export const missions = [
  {
    ...viirs, id: 'noaa_21', name: 'NOAA-21', alias: 'JPSS-2', image: 'jpss2.png',
    credit: 'NOAA / NESDIS', launch: '2022-11-10', through: 2029, track: [-54, 0.26, 64],
    product: 'VJ214IMGTDL_NRT', data: firms + 'active_fire/', source: laads + 'VJ214IMG',
    note: 'Find active fires and thermal anomalies by day and night. The 375 m pixel marks a detection area. A fire can occupy only part of it.',
    reference: 'https://www.nesdis.noaa.gov/news/noaa-21-operational'
  },
  {
    id: 'sentinel_5p', name: 'Sentinel-5P', alias: 'S5P', agency: 'ESA / Copernicus',
    image: 's5b.webp', credit: 'ESA / ATG medialab', launch: '2017-10-13', through: 2027,
    sensor: 'TROPOMI', instrument: 'Tropospheric Monitoring Instrument', gases: ['CH₄'],
    altitude: 824, pixel: '5.5 × 7 km', km: 7, interval: 24, frequency: 'Daily',
    cycle: 'Daylight swath', coverage: 'Global', track: [63, 0.55, 122],
    product: 'L2__CH4___', provider: 'Copernicus Data Space',
    note: 'Map regional methane concentrations in the atmospheric column. The pixel size applies to methane since August 2019. Cloud cover and dark surfaces can leave gaps.',
    source: 'https://sentinels.copernicus.eu/documents/247904/2474726/Sentinel-5P-Level-2-Product-User-Manual-Methane.pdf#page=79',
    reference: 'https://sentiwiki.copernicus.eu/web/s5p-mission',
    data: 'https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-5p'
  },
  {
    id: 'oco_2', name: 'OCO-2', alias: 'Orbiting Carbon Observatory', agency: 'NASA / JPL',
    sensor: 'OCO-2', instrument: 'Three high-resolution grating spectrometers', gases: ['CO₂'],
    image: 'oco2b.jpg', credit: 'NASA / JPL-Caltech', launch: '2014-07-02', through: 2030,
    altitude: 705, pixel: '1.29 × 2.25 km', km: 2.25, interval: 384, frequency: '16 days',
    cycle: 'Track repeat', coverage: 'Global tracks', track: [-74, -0.57, 37],
    product: 'OCO2_L2_Lite_FP', provider: 'NASA Earthdata',
    note: 'Study column carbon dioxide along narrow tracks. The footprint is nominal at nadir, directly below the satellite. The 16-day cycle repeats the track, with gaps between tracks.',
    data: 'https://search.earthdata.nasa.gov/search?q=OCO2_L2_Lite_FP',
    source: 'https://docserver.gesdisc.eosdis.nasa.gov/public/project/OCO/OCO2_DUG.V7.pdf#page=12',
    reference: 'https://ocov2.jpl.nasa.gov/mission/quick-facts/'
  },
  {
    id: 'goes_19', name: 'GOES-19', alias: 'GOES East GOES-U', agency: 'NOAA / NASA',
    sensor: 'ABI', instrument: 'Advanced Baseline Imager', gases: [], image: 'goes19.png',
    credit: 'NOAA / NESDIS', launch: '2024-06-25', through: 2043, altitude: 35786,
    pixel: '2 km', km: 2, interval: 1 / 6, frequency: '10 min', cycle: 'Full disk scan',
    coverage: 'Americas', track: [0, 0.3, 128], geo: true,
    product: 'ABI-L2-FDCF', provider: 'NOAA Open Data',
    note: 'Follow fast-changing fires over the Americas. GOES-East maintains a fixed view. Its fire pixels cover about 2 km at nadir and grow larger near the edge of the disk.',
    data: 'https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-FDCF/',
    source: 'https://wiki.earthdata.nasa.gov/spaces/FIRMS/blog/2024/06/25/377718041/Geostationary%2BActive%2BFire%2BDetection%2BData%2Bin%2BFIRMS',
    reference: 'https://www.goes-r.gov/spacesegment/abi.html'
  },
  {
    id: 'gosat_2', name: 'GOSAT-2', alias: 'Ibuki 2', agency: 'JAXA / MOE / NIES',
    sensor: 'TANSO-FTS-2', instrument: 'Thermal and Near Infrared Sensor for Carbon Observation, Fourier Transform Spectrometer 2',
    gases: ['CO₂', 'CH₄'], image: 'gosat2.jpg', credit: 'JAXA', launch: '2018-10-29', through: 2027,
    altitude: 613, pixel: '9.7 km', km: 9.7, interval: 144, frequency: '6 days',
    cycle: 'Track repeat', coverage: 'Global samples', track: [81, -0.62, 64],
    product: 'FTS-2 Level 2', provider: 'NIES GOSAT-2',
    note: 'Compare methane and carbon dioxide from the same instrument. Each sounding samples a spot about 9.7 km across. Target selection and clouds affect repeat observations.',
    data: 'https://prdct.gosat-2.nies.go.jp/',
    reference: 'https://www.gosat-2.nies.go.jp/about/observation/',
    source: 'https://www.gosat-2.nies.go.jp/about/spacecraft_and_instruments/'
  },
  {
    id: 'aqua', name: 'Aqua', alias: 'EOS PM-1', agency: 'NASA',
    sensor: 'MODIS', instrument: 'Moderate Resolution Imaging Spectroradiometer', gases: [],
    image: 'aqua.jpg', credit: 'NASA', launch: '2002-05-04', through: 2027, altitude: 705,
    pixel: '1 km', km: 1, interval: 48, frequency: '1–2 days', cycle: 'Global coverage',
    coverage: 'Global', track: [-39, 0.72, 145],
    product: 'MYD14', provider: 'NASA Earthdata',
    note: 'Study historical fire activity using thermal anomalies. Aqua’s local overpass time has drifted since 2022. Check acquisition times before comparing daily peaks.',
    data: 'https://search.earthdata.nasa.gov/search?q=MYD14',
    reference: 'https://science.nasa.gov/earth/earth-observatory/aqua-satellite-eyes-punjab-fires/',
    source: laads + 'MYD14'
  },
  {
    ...viirs, id: 'snpp', name: 'Suomi NPP', alias: 'SNPP', image: 'suomi.jpg',
    credit: 'NASA', launch: '2011-10-28', ended: '2026-11-01', track: [43, -0.38, 142],
    product: 'VNP14IMG', data: firms + 'download/',
    note: 'Use the archive for historical fire detections. WMO lists 1 November 2026 as the instrument end date. The FIRMS archive lists coverage through 2 November. NOAA-21 carries the same type of instrument for newer observations.',
    source: laads + 'VNP14IMG', reference: 'https://science.nasa.gov/mission/suomi-npp/'
  }
]

export function date(value) {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function age(m) {
  const end = m.ended ? new Date(m.ended) : new Date()
  const start = new Date(m.launch)
  const months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() - start.getUTCMonth() - Number(end.getUTCDate() < start.getUTCDate())
  return Math.floor(months / 12) + ' yr ' + (months % 12) + ' mo'
}
export const sunset = m => m.ended ? date(m.ended) : m.through + ' or later'
export const status = m => m.ended ? 'Archive' : 'Active'
export const orbit = m => m.geo ? 'Geostationary' : 'Sun-synchronous'
export const altitude = m => m.altitude.toLocaleString('en-US') + ' km'
export const wmo = m => 'https://space.oscar.wmo.int/satellites/view/' + m.id
