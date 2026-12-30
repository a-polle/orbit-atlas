const firms = 'https://firms.modaps.eosdis.nasa.gov/'
const laads = 'https://ladsweb.modaps.eosdis.nasa.gov/missions-and-measurements/products/'
const copernicus = 'https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/'
const wiki = 'https://sentiwiki.copernicus.eu/web/'
const earthdata = 'https://search.earthdata.nasa.gov/search?q='
const nasa = mission => 'https://science.nasa.gov/mission/' + mission + '/'
const esaFacts = mission => 'https://www.esa.int/articles/about-us/directorates/earth-observation-programmes/copernicus/' + mission + '/facts-and-figures'
const viirs = {
  measures: ['fire'], tech: 'Thermal', swath: 3060, sunlit: false,
  swathSource: 'https://landweb.modaps.eosdis.nasa.gov/data/userguide/VIIRS_VegIndices_UserGuide_C2.pdf#page=34',
  sensor: 'VIIRS', instrument: 'Visible Infrared Imaging Radiometer Suite',
  altitude: 824, pixel: '375 m', km: 0.375, interval: 12, frequency: 'Twice daily',
  cycle: 'Day and night passes', coverage: 'Global', provider: 'NASA FIRMS'
}

// Launch, nominal altitude and the lower bound on the expected end year come
// from the linked OSCAR entries. Strip offsets are approximate km to the right of travel.
export const missions = [
  {
    ...viirs, norad: 54234, id: 'noaa_21', name: 'NOAA-21', alias: 'JPSS-2', image: 'jpss2.png',
    agencies: { NOAA: 'https://www.nesdis.noaa.gov/news/noaa-21-operational', NASA: nasa('jpss') },
    artSource: 'https://www.nesdis.noaa.gov/s3/2023-07/jpss2-beauty-thumbnail.png',
    credit: 'NOAA / NESDIS', launch: '2022-11-10', through: 2029,
    product: 'VJ214IMGTDL_NRT', data: firms + 'active_fire/', source: laads + 'VJ214IMG',
    note: 'VIIRS detects fires and other heat sources day and night. A fire may cover only a small part of the 375 m pixel that triggered the alert.',
    reference: 'https://www.nesdis.noaa.gov/news/noaa-21-operational'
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
    altitude: 824, pixel: '5.5 × 7 km', km: 7, interval: 24, frequency: 'Daily',
    cycle: 'Daylight swath', coverage: 'Global',
    product: 'L2__CH4___', provider: 'Copernicus Data Space',
    note: 'TROPOMI measures methane through the full column of air above each location. The pixel size shown here applies from August 2019 onward. Clouds and dark surfaces can leave gaps in the map.',
    source: 'https://sentinels.copernicus.eu/documents/247904/2474726/Sentinel-5P-Level-2-Product-User-Manual-Methane.pdf#page=79',
    reference: 'https://sentiwiki.copernicus.eu/web/s5p-mission',
    data: 'https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-5p'
  },
  {
    norad: 40059, measures: ['carbon'], tech: 'Spectrometer', swath: 10, sunlit: true,
    swathNote: 'OCO-2 can point away from its track in target and glint modes.',
    swathSource: 'https://ocov2.jpl.nasa.gov/media/publications/taylor_eta_oco2_modis_cloud_val_AMT_2016.pdf#page=7',
    id: 'oco_2', name: 'OCO-2', alias: 'Orbiting Carbon Observatory',
    agencies: { NASA: nasa('oco-2'), JPL: 'https://ocov2.jpl.nasa.gov/mission/quick-facts/' },
    sensor: 'OCO-2', instrument: 'Three high-resolution grating spectrometers',
    image: 'oco2b.jpg', credit: 'NASA / JPL-Caltech', launch: '2014-07-02', through: 2030,
    artSource: 'https://ocov2.jpl.nasa.gov/media/images/artists-rendering-shows-NASA-Orbi.2e16d0ba.fill-1200x630.jpg',
    altitude: 705, pixel: '1.29 × 2.25 km', km: 2.25, interval: 384, frequency: '16 days',
    cycle: 'Track repeat', coverage: 'Global tracks',
    product: 'OCO2_L2_Lite_FP', provider: 'NASA Earthdata',
    note: 'OCO-2 measures carbon dioxide through the column of air along a narrow strip. The footprint shown here is for a point directly below the satellite. The same track repeats every 16 days, leaving gaps between tracks.',
    data: 'https://search.earthdata.nasa.gov/search?q=OCO2_L2_Lite_FP',
    source: 'https://docserver.gesdisc.eosdis.nasa.gov/public/project/OCO/OCO2_DUG.V7.pdf#page=12',
    reference: 'https://ocov2.jpl.nasa.gov/mission/quick-facts/'
  },
  {
    norad: 60133, measures: ['fire'], tech: 'Thermal', swath: null, sunlit: false,
    id: 'goes_19', name: 'GOES-19', alias: 'GOES East GOES-U',
    agencies: {
      NOAA: 'https://www.nesdis.noaa.gov/news/noaas-goes-19-now-operational-goes-east-providing-critical-new-data-forecasters',
      NASA: nasa('goes')
    },
    sensor: 'ABI', instrument: 'Advanced Baseline Imager', image: 'goes19.webp',
    artSource: 'https://www.nesdis.noaa.gov/s3/styles/600x400/s3/2026-09/GOES-U-spacecraft-rendering-with-night-sky.png.webp',
    credit: 'NOAA / NESDIS', launch: '2024-06-25', through: 2043, altitude: 35786,
    pixel: '2 km', km: 2, interval: 1 / 6, frequency: '10 min', cycle: 'Full-disk scan',
    coverage: 'Americas', geo: true,
    product: 'ABI-L2-FDCF', provider: 'NOAA Open Data',
    note: 'GOES-East keeps the Americas in view as fires develop. Each pixel spans about 2 km directly below the satellite and covers more ground near the edge of the image.',
    data: 'https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-FDCF/',
    source: 'https://wiki.earthdata.nasa.gov/spaces/FIRMS/blog/2024/06/25/377718041/Geostationary%2BActive%2BFire%2BDetection%2BData%2Bin%2BFIRMS',
    reference: 'https://www.goes-r.gov/spacesegment/abi.html'
  },
  {
    norad: 43672, measures: ['carbon','methane'], tech: 'Spectrometer', swath: 9.7, sunlit: true,
    swathNote: 'The sensor can point to specific targets. Its 9.7 km footprint may miss your location even on a close pass.',
    id: 'gosat_2', name: 'GOSAT-2', alias: 'Ibuki 2',
    agencies: {
      JAXA: 'https://global.jaxa.jp/projects/sat/gosat2/',
      MOE: 'https://www.env.go.jp/en/earth/cc/gosat.html',
      NIES: 'https://www.gosat-2.nies.go.jp/about/observation/'
    },
    sensor: 'TANSO-FTS-2', instrument: 'Thermal and Near Infrared Sensor for Carbon Observation, Fourier Transform Spectrometer 2',
    image: 'gosat2.jpg', credit: 'JAXA', launch: '2018-10-29', through: 2027,
    artSource: 'https://global.jaxa.jp/projects/sat/gosat2/',
    altitude: 613, pixel: '9.7 km', km: 9.7, interval: 144, frequency: '6 days',
    cycle: 'Track repeat', coverage: 'Global samples',
    product: 'FTS-2 SWIR Level 2 SWFP', provider: 'NIES GOSAT-2',
    note: 'GOSAT-2 measures methane and carbon dioxide at the same locations. Clouds and the choice of observation targets affect how often each location appears in the record.',
    data: 'https://prdct.gosat-2.nies.go.jp/',
    reference: 'https://www.gosat-2.nies.go.jp/about/observation/',
    swathSource: 'https://www.gosat-2.nies.go.jp/about/spacecraft_and_instruments/',
    source: 'https://prdct.gosat-2.nies.go.jp/documents/pdf/Vol.5_FTS-2_L2_SWFP_ver0220_en_05.pdf#page=6'
  },
  {
    norad: 27424, measures: ['fire'], tech: 'Thermal', swath: 2330, sunlit: false,
    swathSource: 'https://terra.nasa.gov/data/modis-data',
    id: 'aqua', name: 'Aqua', alias: 'EOS PM-1',
    agencies: { NASA: nasa('aqua') },
    sensor: 'MODIS', instrument: 'Moderate Resolution Imaging Spectroradiometer',
    image: 'aqua.jpg', credit: 'NASA', launch: '2002-05-04', through: 2027, altitude: 705,
    artSource: nasa('aqua'),
    pixel: '1 km', km: 1, interval: 48, frequency: '1–2 days', cycle: 'Global coverage',
    coverage: 'Global',
    product: 'MYD14', provider: 'NASA Earthdata',
    note: 'Aqua’s local overpass time has shifted since 2022. Check the time of each fire detection before comparing daily peaks across years.',
    data: 'https://search.earthdata.nasa.gov/search?q=MYD14',
    reference: 'https://science.nasa.gov/earth/earth-observatory/aqua-satellite-eyes-punjab-fires/',
    source: laads + 'MYD14'
  },
  ...moreMissions(),
  {
    ...viirs, id: 'snpp', name: 'Suomi NPP', alias: 'SNPP', image: 'suomi.jpg',
    agencies: {
      NOAA: 'https://www.nesdis.noaa.gov/news/noaa-deorbit-the-suomi-npp-satellite-after-more-15-years-service',
      NASA: nasa('suomi-npp')
    },
    artSource: nasa('suomi-npp'),
    credit: 'NASA', launch: '2011-10-28', ended: '2026-11-01',
    product: 'VNP14IMG', data: firms + 'download/',
    note: 'WMO lists 1 November 2026 as the last day of instrument operation. The FIRMS archive includes detections through 2 November. For later observations, NOAA-21 also carries VIIRS.',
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
export const orbit = m => m.geo ? 'Geostationary' : m.inclined ? 'Inclined LEO' : 'Sun-synchronous'
export const altitude = m => m.altitude.toLocaleString('en-US') + ' km'
export const wmo = m => 'https://space.oscar.wmo.int/satellites/view/' + m.id

function moreMissions() {
  return [
    {
      id:'sentinel_2c', norad:60989, name:'Sentinel-2C', alias:'S2C NDVI crop health',
      agencies: { ESA: esaFacts('sentinel-2'), Copernicus: wiki + 's2-mission' },
      image:'s2.jpg', credit:'ESA / Copernicus', launch:'2024-09-04', through:2034, altitude:786,
      artSource: copernicus + 'sentinel-2',
      sensor:'MSI', instrument:'Multispectral Instrument', tech:'Optical',
      measures:['crops','forest','land','water','burn','snow'], sunlit:true, swath:290,
      pixel:'10 m', km:0.01, interval:240, frequency:'10 days', cycle:'Track repeat', coverage:'Global land',
      product:'MSI Level-2A', provider:'Copernicus Data Space', data:copernicus+'2',
      source:wiki+'s2-products', reference:wiki+'s2-mission',
      note:'The red and near-infrared bands help show changes in crops and forest cover. Four bands have 10 m pixels. The rest use 20 or 60 m pixels. The 10-day repeat is for Sentinel-2C alone.'
    },
    {
      id:'sentinel_1c', norad:62261, name:'Sentinel-1C', alias:'S1C InSAR interferometry subsidence',
      agencies: { ESA: esaFacts('sentinel-1'), Copernicus: wiki + 's1-mission' },
      image:'s1.jpg', credit:'ESA / Copernicus', launch:'2024-12-05', through:2034, altitude:693,
      artSource: copernicus + 'sentinel-1',
      sensor:'C-SAR', instrument:'C-band synthetic aperture radar', tech:'Radar',
      measures:['flood','deformation','seaIce','forest','land','water'], swath:250, strips:[[344,617]], sunlit:false,
      swathNote:'The radar looks to the right of its path and takes images only where a scan is scheduled.',
      pixel:'5 × 20 m', km:0.02, interval:288, frequency:'12 days', cycle:'Track repeat', coverage:'Selected regions',
      product:'IW SLC', provider:'Copernicus Data Space', data:copernicus+'1',
      source:wiki+'s1-products', reference:wiki+'s1-mission',
      note:'Radar can map floods even under cloud cover. Pairs of images can also reveal ground movement. The resolution shown here applies to a single look in Interferometric Wide mode.'
    },
    {
      id:'landsat_9', norad:49260, name:'Landsat 9', alias:'L9 Landsat-9 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-9', NASA: nasa('landsat-9') },
      image:'ls9.jpg', credit:'NASA', launch:'2021-09-27', through:2031, altitude:705,
      artSource: nasa('landsat-9'),
      sensor:'OLI-2', instrument:'Operational Land Imager 2', tech:'Optical',
      measures:['land','forest','crops','water','snow','burn'], swath:185, sunlit:true,
      pixel:'30 m', km:0.03, interval:384, frequency:'16 days', cycle:'Track repeat', coverage:'Global land',
      product:'LC09 Level-2 SR', provider:'USGS EarthExplorer', data:'https://earthexplorer.usgs.gov/',
      source:'https://www.usgs.gov/landsat-missions/landsat-collection-2-level-2-science-products',
      reference:'https://www.usgs.gov/centers/eros/science/usgs-eros-archive-landsat-archives-landsat-8-9-operational-land-imager-and',
      swathSource:'https://pubs.usgs.gov/circ/1500/circ1500.pdf#page=186',
      note:'To see where forests, shorelines or burn scars have changed, compare images from the same season. That helps separate long-term changes from seasonal growth.'
    },
    {
      id:'gpm_core_observatory', norad:39574, name:'GPM Core', alias:'Global Precipitation Measurement rain snow storm',
      agencies: { NASA: nasa('gpm'), JAXA: 'https://global.jaxa.jp/projects/sat/gpm/index.html' },
      image:'gpm.jpg', credit:'NASA', launch:'2014-02-27', through:2029, altitude:442, inclined:true,
      artSource: nasa('gpm'),
      sensor:'DPR', instrument:'Dual-frequency Precipitation Radar', tech:'Radar',
      measures:['rain','storm'], swath:277.9, sunlit:false, pixel:'5.48 km', km:5.48,
      interval:null, frequency:'Variable', cycle:'Track sampling', coverage:'65° S to 65° N',
      product:'GPM_2ADPR', provider:'NASA Earthdata', data:earthdata+'GPM_2ADPR',
      source:'https://gpm.nasa.gov/sites/default/files/2024-09/ATBD_DPR_L2.pdf#page=19',
      reference:'https://eolp.jaxa.jp/GPM_DPR_L2_DD2.html',
      note:'The radar shows how rain and snow vary with height inside a storm. The footprint directly below the satellite and the scan width reflect the 442 km orbit reached in November 2023. The time between passes varies by location. Half-hourly global maps combine several satellites.'
    },
    {
      id:'smap', norad:40376, name:'SMAP', alias:'Soil Moisture Active Passive drought irrigation',
      agencies: { NASA: nasa('smap') },
      image:'smap.jpg', credit:'NASA / JPL-Caltech', launch:'2015-01-31', through:2029, altitude:685,
      artSource: nasa('smap'),
      sensor:'L-band', instrument:'L-band microwave radiometer', tech:'Microwave',
      measures:['soil','drought'], swath:1000, sunlit:false, pixel:'36 km', km:36,
      interval:72, frequency:'2–3 days', cycle:'Mean revisit', coverage:'Global land',
      product:'SPL2SMP', provider:'NSIDC', data:'https://nsidc.org/data/spl2smp/versions/9',
      source:'https://nsidc.org/sites/default/files/documents/user-guide/spl2smp-v009-userguide.pdf#page=10',
      reference:'https://science.nasa.gov/mission/smap/',
      note:'A 36 km cell can span many fields, so SMAP is most useful for regional soil moisture patterns. Frozen ground and dense vegetation can obscure the signal.'
    },
    {
      id:'sentinel_3b', norad:43437, name:'Sentinel-3B', alias:'S3B algae phytoplankton turbidity',
      agencies: { ESA: esaFacts('sentinel-3'), EUMETSAT: 'https://www.eumetsat.int/sentinel-3' },
      image:'s3.jpg', credit:'ESA / Copernicus', launch:'2018-04-25', through:2028, altitude:814.5,
      artSource: copernicus + 'sentinel-3',
      sensor:'OLCI', instrument:'Ocean and Land Colour Instrument', tech:'Optical',
      measures:['ocean','quality'], swath:1270, strips:[[-327,947]], sunlit:true,
      swathNote:'The camera tilts away from the Sun to cut glare, so it sees farther on one side of the track.',
      pixel:'300 m', km:0.3, interval:91.2, frequency:'< 3.8 days', cycle:'Equatorial revisit', coverage:'Global waters',
      product:'OL_2_WFR', provider:'Copernicus Data Space', data:copernicus+'3',
      source:wiki+'olci-products', reference:wiki+'s3-mission',
      note:'Water color helps reveal chlorophyll and particles suspended near the coast and offshore. The revisit time is for Sentinel-3B alone at the equator, excluding sun glint. Clouds can block the view.'
    },
    {
      id:'swot', norad:54754, name:'SWOT', alias:'Surface Water and Ocean Topography rivers lakes',
      agencies: { NASA: 'https://swot.jpl.nasa.gov/mission/overview/', CNES: 'https://cnes.fr/en/projects/swot' },
      image:'swot.jpg', credit:'NASA / JPL-Caltech', launch:'2022-12-16', through:2029, altitude:891, inclined:true,
      artSource: 'https://www.jpl.nasa.gov/images/pia25621-swot-above-earth-illustration/',
      sensor:'KaRIn', instrument:'Ka-band Radar Interferometer', tech:'Radar',
      measures:['level','water','flood'], swath:120, strips:[[-60,-10],[10,60]], sunlit:false,
      swathNote:'Two 50 km strips leave a 20 km gap directly under the satellite.',
      pixel:'100 m', km:0.1, interval:504, frequency:'21 days', cycle:'Track repeat', coverage:'78° S to 78° N',
      product:'SWOT_L2_HR_Raster_100m_D', provider:'NASA Earthdata', data:earthdata+'SWOT_L2_HR_Raster_100m_D',
      source:'https://podaac.jpl.nasa.gov/dataset/SWOT_L2_HR_Raster_100m_D',
      reference:'https://science.nasa.gov/science-research/earth-science/summary-of-the-10th-swot-applications-workshop/',
      note:'The 100 m spacing is the distance between grid points on the map. The accuracy of the water level depends on the size of the water body and the quality of the measurements.'
    },
    {
      id:'icesat_2', norad:43613, name:'ICESat-2', alias:'Ice Cloud and Land Elevation Satellite glaciers ice sheets',
      agencies: { NASA: nasa('icesat-2') },
      image:'icesat.jpg', credit:'NASA', launch:'2018-09-15', through:2029, altitude:475, inclined:true,
      artSource: nasa('icesat-2'),
      sensor:'ATLAS', instrument:'Advanced Topographic Laser Altimeter System', tech:'Lidar',
      measures:['ice','height'], swath:6.6, sunlit:false,
      swathNote:'The six laser beams trace separate paths across a strip about 6.6 km wide. Over land they can also point to either side.',
      pixel:'40 m', km:0.04, interval:2184, frequency:'91 days', cycle:'Track repeat', coverage:'Global tracks',
      product:'ATL06', provider:'NSIDC', data:'https://nsidc.org/data/atl06/versions/7',
      source:'https://nsidc.org/sites/default/files/documents/user-guide/atl06-v007-userguide.pdf#page=8',
      reference:'https://science.nasa.gov/mission/icesat-2/',
      swathSource:'https://icesat-2.gsfc.nasa.gov/sites/default/files/page_files/ICESat2_ATL03_ATBD_r007.pdf#page=16',
      note:'Each height estimate uses a 40 m section of a laser track. The sections overlap, so the file contains a height every 20 m. Check that a beam crosses the glacier or ice sheet you want to study.'
    },
    {
      id:'pace', norad:58928, name:'PACE', alias:'Plankton Aerosol Cloud ocean Ecosystem algae bloom phytoplankton',
      agencies: { NASA: nasa('pace') },
      image:'pace.jpg', credit:'NASA', launch:'2024-02-08', through:2027, altitude:676,
      artSource: nasa('pace'),
      sensor:'OCI', instrument:'Ocean Color Instrument', tech:'Spectrometer',
      measures:['ocean','quality'], swath:2663, sunlit:true, pixel:'1.2 km', km:1.2,
      interval:48, frequency:'2 days', cycle:'Global coverage', coverage:'Global waters',
      product:'PACE_OCI_L2_BGC', provider:'NASA Earthdata', data:earthdata+'PACE_OCI_L2_BGC',
      source:'https://ntrs.nasa.gov/api/citations/20260001700/downloads/STI_Caplan_Huemmrich_OCI_Land_20250212.pdf#page=2',
      reference:'https://science.nasa.gov/mission/pace/',
      swathSource:'https://ntrs.nasa.gov/api/citations/20230009869/downloads/OCI%20Imaging%20and%20Detection%20System%20Presentation%20for%20IGARSS2023.pdf#page=2',
      note:'PACE measures ocean color across many wavelengths to study phytoplankton. Each pixel spans about 1.2 km directly below the satellite and widens toward the edge of the scan.'
    },
    {
      id:'himawari_9', norad:41836, name:'Himawari-9', alias:'Himawari 9 typhoon cyclone cloud top temperature Japan',
      agencies: { JMA: 'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html' },
      image:'himawari8.jpg', photo:true, credit:'Japan Meteorological Agency, Himawari-8 before launch', launch:'2016-11-02', through:2034, altitude:35786, geo:true,
      artSource: 'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html',
      sensor:'AHI', instrument:'Advanced Himawari Imager', tech:'Thermal',
      measures:['cloud','storm'], swath:null, sunlit:false, pixel:'2 km', km:2,
      interval:1/6, frequency:'10 min', cycle:'Full-disk scan', coverage:'Asia-Pacific',
      product:'AHI Band 13', provider:'JMA satellite map', data:'https://www.jma.go.jp/bosai/map.html#contents=himawari&lang=en',
      source:'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html',
      reference:'https://www.data.jma.go.jp/mscweb/ja/info/spsg_spacecraft.html',
      note:'Thermal infrared images show cloud tops and the movement of typhoons over the western Pacific, day and night. The 2 km spacing applies directly below the satellite.'
    }
  ]
}

const variants = {
  noaa_21: {
    measures:['lights'], tech:'Low-light', product:'VJ246A1_NRT', frequency:'Nightly', interval:24,
    pixel:'≈ 460 m', km:0.464, nightOnly:true, cycle:'Night pass', coverage:'Global land',
    data:earthdata+'VJ246A1_NRT', provider:'NASA Earthdata', source:laads+'VJ246A1_NRT',
    note:'Night lights can reveal power outages or changes in urban areas. The grid spacing is 15 arcseconds, about 460 m at the equator. Clouds, moonlight and snow also affect brightness.'
  },
  sentinel_5p: {
    measures:['air'], product:'L2__NO2___', pixel:'3.5 × 5.5 km', km:5.5, source:wiki+'s5p-products',
    note:'TROPOMI measures nitrogen dioxide through the lower atmosphere. Estimating concentrations at street level requires a separate model.'
  },
  landsat_9: {
    measures:['heat'], sensor:'TIRS-2', instrument:'Thermal Infrared Sensor 2', tech:'Thermal',
    product:'LC09 Level-2 ST', pixel:'100 m', km:0.1,
    source:'https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature',
    note:'Compare the surface temperature of a city with the surrounding countryside. Landsat measures heat at 100 m and reports it on a 30 m grid. Processing also uses reflected sunlight, so this product needs daylight.'
  }
}

// One satellite can offer different products with independent footprints.
export const products = missions.flatMap(m => variants[m.id] ? [m, {...m,...variants[m.id]}] : [m])
export const productKey = m => missions.includes(m) ? m.id : m.id + ':' + m.product
export const swath = m => m.geo ? 'Full disk' : m.swath.toLocaleString('en-US') + ' km'
export const lighting = m => m.nightOnly ? 'Night only' : m.sunlit ? 'Daylight' : 'Day and night'
