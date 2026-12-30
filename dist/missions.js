const firms = 'https://firms.modaps.eosdis.nasa.gov/'
const laads = 'https://ladsweb.modaps.eosdis.nasa.gov/missions-and-measurements/products/'
const copernicus = 'https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/'
const wiki = 'https://sentiwiki.copernicus.eu/web/'
const earthdata = 'https://search.earthdata.nasa.gov/search?q='
const viirs = {
  measures: ['fire'], tech: 'Thermal', swath: 3060, sunlit: false,
  swathSource: 'https://landweb.modaps.eosdis.nasa.gov/data/userguide/VIIRS_VegIndices_UserGuide_C2.pdf#page=34',
  agency: 'NOAA / NASA', sensor: 'VIIRS', instrument: 'Visible Infrared Imaging Radiometer Suite',
  altitude: 824, pixel: '375 m', km: 0.375, interval: 12, frequency: 'Twice daily',
  cycle: 'Day and night passes', coverage: 'Global', provider: 'NASA FIRMS'
}

// Launch, nominal altitude and the lower bound on the expected end year come
// from the linked OSCAR entries. Strip offsets are approximate km to the right of travel.
export const missions = [
  {
    ...viirs, norad: 54234, id: 'noaa_21', name: 'NOAA-21', alias: 'JPSS-2', image: 'jpss2.png',
    credit: 'NOAA / NESDIS', launch: '2022-11-10', through: 2029,
    product: 'VJ214IMGTDL_NRT', data: firms + 'active_fire/', source: laads + 'VJ214IMG',
    note: 'Find active fires and thermal anomalies by day and night. The 375 m pixel marks a detection area. A fire can occupy only part of it.',
    reference: 'https://www.nesdis.noaa.gov/news/noaa-21-operational'
  },
  {
    norad: 42969, measures: ['methane'], tech: 'Spectrometer', swath: 2600, sunlit: true,
    id: 'sentinel_5p', name: 'Sentinel-5P', alias: 'S5P', agency: 'ESA / Copernicus',
    image: 's5b.webp', credit: 'ESA / ATG medialab', launch: '2017-10-13', through: 2027,
    sensor: 'TROPOMI', instrument: 'Tropospheric Monitoring Instrument',
    altitude: 824, pixel: '5.5 × 7 km', km: 7, interval: 24, frequency: 'Daily',
    cycle: 'Daylight swath', coverage: 'Global',
    product: 'L2__CH4___', provider: 'Copernicus Data Space',
    note: 'Map regional methane concentrations in the atmospheric column. The pixel size applies to methane since August 2019. Cloud cover and dark surfaces can leave gaps.',
    source: 'https://sentinels.copernicus.eu/documents/247904/2474726/Sentinel-5P-Level-2-Product-User-Manual-Methane.pdf#page=79',
    reference: 'https://sentiwiki.copernicus.eu/web/s5p-mission',
    data: 'https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-5p'
  },
  {
    norad: 40059, measures: ['carbon'], tech: 'Spectrometer', swath: 10, sunlit: true,
    swathNote: 'OCO-2 can point away from its track in target and glint modes.',
    swathSource: 'https://ocov2.jpl.nasa.gov/media/publications/taylor_eta_oco2_modis_cloud_val_AMT_2016.pdf#page=7',
    id: 'oco_2', name: 'OCO-2', alias: 'Orbiting Carbon Observatory', agency: 'NASA / JPL',
    sensor: 'OCO-2', instrument: 'Three high-resolution grating spectrometers',
    image: 'oco2b.jpg', credit: 'NASA / JPL-Caltech', launch: '2014-07-02', through: 2030,
    altitude: 705, pixel: '1.29 × 2.25 km', km: 2.25, interval: 384, frequency: '16 days',
    cycle: 'Track repeat', coverage: 'Global tracks',
    product: 'OCO2_L2_Lite_FP', provider: 'NASA Earthdata',
    note: 'Study column carbon dioxide along narrow tracks. The footprint is nominal at nadir, directly below the satellite. The 16-day cycle repeats the track, with gaps between tracks.',
    data: 'https://search.earthdata.nasa.gov/search?q=OCO2_L2_Lite_FP',
    source: 'https://docserver.gesdisc.eosdis.nasa.gov/public/project/OCO/OCO2_DUG.V7.pdf#page=12',
    reference: 'https://ocov2.jpl.nasa.gov/mission/quick-facts/'
  },
  {
    norad: 60133, measures: ['fire'], tech: 'Thermal', swath: null, sunlit: false,
    id: 'goes_19', name: 'GOES-19', alias: 'GOES East GOES-U', agency: 'NOAA / NASA',
    sensor: 'ABI', instrument: 'Advanced Baseline Imager', image: 'goes19.webp',
    credit: 'NOAA / NESDIS', launch: '2024-06-25', through: 2043, altitude: 35786,
    pixel: '2 km', km: 2, interval: 1 / 6, frequency: '10 min', cycle: 'Full disk scan',
    coverage: 'Americas', geo: true,
    product: 'ABI-L2-FDCF', provider: 'NOAA Open Data',
    note: 'Follow fast-changing fires over the Americas. GOES-East maintains a fixed view. Its fire pixels cover about 2 km at nadir and grow larger near the edge of the disk.',
    data: 'https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-FDCF/',
    source: 'https://wiki.earthdata.nasa.gov/spaces/FIRMS/blog/2024/06/25/377718041/Geostationary%2BActive%2BFire%2BDetection%2BData%2Bin%2BFIRMS',
    reference: 'https://www.goes-r.gov/spacesegment/abi.html'
  },
  {
    norad: 43672, measures: ['carbon','methane'], tech: 'Spectrometer', swath: 9.7, sunlit: true,
    swathNote: 'A steerable instrument samples individual 9.7 km spots and can skip a site even on a close pass.',
    id: 'gosat_2', name: 'GOSAT-2', alias: 'Ibuki 2', agency: 'JAXA / MOE / NIES',
    sensor: 'TANSO-FTS-2', instrument: 'Thermal and Near Infrared Sensor for Carbon Observation, Fourier Transform Spectrometer 2',
     image: 'gosat2.jpg', credit: 'JAXA', launch: '2018-10-29', through: 2027,
    altitude: 613, pixel: '9.7 km', km: 9.7, interval: 144, frequency: '6 days',
    cycle: 'Track repeat', coverage: 'Global samples',
    product: 'FTS-2 SWIR Level 2 SWFP', provider: 'NIES GOSAT-2',
    note: 'Compare methane and carbon dioxide from the same instrument. Each sounding samples a spot about 9.7 km across. Target selection and clouds affect repeat observations.',
    data: 'https://prdct.gosat-2.nies.go.jp/',
    reference: 'https://www.gosat-2.nies.go.jp/about/observation/',
    swathSource: 'https://www.gosat-2.nies.go.jp/about/spacecraft_and_instruments/',
    source: 'https://prdct.gosat-2.nies.go.jp/documents/pdf/Vol.5_FTS-2_L2_SWFP_ver0220_en_05.pdf#page=6'
  },
  {
    norad: 27424, measures: ['fire'], tech: 'Thermal', swath: 2330, sunlit: false,
    swathSource: 'https://terra.nasa.gov/data/modis-data',
    id: 'aqua', name: 'Aqua', alias: 'EOS PM-1', agency: 'NASA',
    sensor: 'MODIS', instrument: 'Moderate Resolution Imaging Spectroradiometer',
    image: 'aqua.jpg', credit: 'NASA', launch: '2002-05-04', through: 2027, altitude: 705,
    pixel: '1 km', km: 1, interval: 48, frequency: '1–2 days', cycle: 'Global coverage',
    coverage: 'Global',
    product: 'MYD14', provider: 'NASA Earthdata',
    note: 'Study historical fire activity using thermal anomalies. Aqua’s local overpass time has drifted since 2022. Check acquisition times before comparing daily peaks.',
    data: 'https://search.earthdata.nasa.gov/search?q=MYD14',
    reference: 'https://science.nasa.gov/earth/earth-observatory/aqua-satellite-eyes-punjab-fires/',
    source: laads + 'MYD14'
  },
  ...moreMissions(),
  {
    ...viirs, id: 'snpp', name: 'Suomi NPP', alias: 'SNPP', image: 'suomi.jpg',
    credit: 'NASA', launch: '2011-10-28', ended: '2026-11-01',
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
export const orbit = m => m.geo ? 'Geostationary' : m.inclined ? 'Inclined LEO' : 'Sun-synchronous'
export const altitude = m => m.altitude.toLocaleString('en-US') + ' km'
export const wmo = m => 'https://space.oscar.wmo.int/satellites/view/' + m.id

function moreMissions() {
  return [
    {
      id:'sentinel_2c', norad:60989, name:'Sentinel-2C', alias:'S2C NDVI crop health', agency:'ESA / Copernicus',
      image:'s2.jpg', credit:'ESA / Copernicus', launch:'2024-09-04', through:2034, altitude:786,
      sensor:'MSI', instrument:'Multispectral Instrument', tech:'Optical',
      measures:['crops','forest','land','water','burn','snow'], sunlit:true, swath:290,
      pixel:'10 m', km:0.01, interval:240, frequency:'10 days', cycle:'Track repeat', coverage:'Global land',
      product:'MSI Level-2A', provider:'Copernicus Data Space', data:copernicus+'2',
      source:wiki+'s2-products', reference:wiki+'s2-mission',
      note:'Use red and near-infrared bands to track crop vigor and forest clearing. Four bands sample at 10 m. The other bands use 20 or 60 m. This is the single-satellite cycle.'
    },
    {
      id:'sentinel_1c', norad:62261, name:'Sentinel-1C', alias:'S1C InSAR interferometry subsidence', agency:'ESA / Copernicus',
      image:'s1.jpg', credit:'ESA / Copernicus', launch:'2024-12-05', through:2034, altitude:693,
      sensor:'C-SAR', instrument:'C-band synthetic aperture radar', tech:'Radar',
      measures:['flood','deformation','seaIce','forest','land','water'], swath:250, strips:[[344,617]], sunlit:false,
      swathNote:'The radar looks to the right and follows an acquisition plan, so a pass can occur without an image.',
      pixel:'5 × 20 m', km:0.02, interval:288, frequency:'12 days', cycle:'Track repeat', coverage:'Selected regions',
      product:'IW SLC', provider:'Copernicus Data Space', data:copernicus+'1',
      source:wiki+'s1-products', reference:wiki+'s1-mission',
      note:'Map flood extent through cloud or pair complex images to measure ground motion. Resolution is for a single look in Interferometric Wide mode. Check the acquisition plan before relying on the repeat cycle.'
    },
    {
      id:'landsat_9', norad:49260, name:'Landsat 9', alias:'L9 Landsat-9 NDVI NBR', agency:'USGS / NASA',
      image:'ls9.jpg', credit:'NASA', launch:'2021-09-27', through:2031, altitude:705,
      sensor:'OLI-2', instrument:'Operational Land Imager 2', tech:'Optical',
      measures:['land','forest','crops','water','snow','burn'], swath:185, sunlit:true,
      pixel:'30 m', km:0.03, interval:384, frequency:'16 days', cycle:'Track repeat', coverage:'Global land',
      product:'LC09 Level-2 SR', provider:'USGS EarthExplorer', data:'https://earthexplorer.usgs.gov/',
      source:'https://www.usgs.gov/landsat-missions/landsat-collection-2-level-2-science-products',
      reference:'https://www.usgs.gov/centers/eros/science/usgs-eros-archive-landsat-archives-landsat-8-9-operational-land-imager-and',
      swathSource:'https://pubs.usgs.gov/circ/1500/circ1500.pdf#page=186',
      note:'Map forest loss, water extent or burn scars with surface reflectance. Pair scenes from the same season to reduce the effect of changing vegetation.'
    },
    {
      id:'gpm_core_observatory', norad:39574, name:'GPM Core', alias:'Global Precipitation Measurement rain snow storm',
      agency:'NASA / JAXA', image:'gpm.jpg', credit:'NASA', launch:'2014-02-27', through:2029, altitude:442, inclined:true,
      sensor:'DPR', instrument:'Dual-frequency Precipitation Radar', tech:'Radar',
      measures:['rain','storm'], swath:277.9, sunlit:false, pixel:'5.48 km', km:5.48,
      interval:null, frequency:'Variable', cycle:'Track sampling', coverage:'65° S to 65° N',
      product:'GPM_2ADPR', provider:'NASA Earthdata', data:earthdata+'GPM_2ADPR',
      source:'https://gpm.nasa.gov/sites/default/files/2024-09/ATBD_DPR_L2.pdf#page=19',
      reference:'https://eolp.jaxa.jp/GPM_DPR_L2_DD2.html',
      note:'Explore rain and snow profiles through storms. The footprint at nadir and swath use the 442 km orbit after the November 2023 boost. Sampling varies by location. This sensor alone does not provide half-hourly global maps.'
    },
    {
      id:'smap', norad:40376, name:'SMAP', agency:'NASA', alias:'Soil Moisture Active Passive drought irrigation',
      image:'smap.jpg', credit:'NASA / JPL-Caltech', launch:'2015-01-31', through:2029, altitude:685,
      sensor:'L-band', instrument:'L-band microwave radiometer', tech:'Microwave',
      measures:['soil','drought'], swath:1000, sunlit:false, pixel:'36 km', km:36,
      interval:72, frequency:'2–3 days', cycle:'Mean revisit', coverage:'Global land',
      product:'SPL2SMP', provider:'NSIDC', data:'https://nsidc.org/data/spl2smp/versions/9',
      source:'https://nsidc.org/sites/default/files/documents/user-guide/spl2smp-v009-userguide.pdf#page=10',
      reference:'https://science.nasa.gov/mission/smap/',
      note:'Track moisture in the top layer of soil across a region. A 36 km grid cell can contain many fields. Frozen ground and dense vegetation limit retrievals.'
    },
    {
      id:'sentinel_3b', norad:43437, name:'Sentinel-3B', alias:'S3B algae phytoplankton turbidity', agency:'ESA / EUMETSAT',
      image:'s3.jpg', credit:'ESA / Copernicus', launch:'2018-04-25', through:2028, altitude:814.5,
      sensor:'OLCI', instrument:'Ocean and Land Colour Instrument', tech:'Optical',
      measures:['ocean','quality'], swath:1270, strips:[[-327,947]], sunlit:true,
      swathNote:'The camera looks away from the Sun to reduce glint, so the swath extends farther to one side.',
      pixel:'300 m', km:0.3, interval:91.2, frequency:'< 3.8 days', cycle:'Equatorial revisit', coverage:'Global waters',
      product:'OL_2_WFR', provider:'Copernicus Data Space', data:copernicus+'3',
      source:wiki+'olci-products', reference:wiki+'s3-mission',
      note:'Explore chlorophyll and suspended particles along coasts and over water. The revisit figure is for one spacecraft at the equator with sun glint excluded. Clouds reduce usable coverage.'
    },
    {
      id:'swot', norad:54754, name:'SWOT', agency:'NASA / CNES', alias:'Surface Water and Ocean Topography rivers lakes',
      image:'swot.jpg', credit:'NASA / JPL-Caltech', launch:'2022-12-16', through:2029, altitude:891, inclined:true,
      sensor:'KaRIn', instrument:'Ka-band Radar Interferometer', tech:'Radar',
      measures:['level','water','flood'], swath:120, strips:[[-60,-10],[10,60]], sunlit:false,
      swathNote:'Two 50 km strips leave a 20 km gap directly under the satellite.',
      pixel:'100 m', km:0.1, interval:504, frequency:'21 days', cycle:'Track repeat', coverage:'78° S to 78° N',
      product:'SWOT_L2_HR_Raster_100m_D', provider:'NASA Earthdata', data:earthdata+'SWOT_L2_HR_Raster_100m_D',
      source:'https://podaac.jpl.nasa.gov/dataset/SWOT_L2_HR_Raster_100m_D',
      reference:'https://science.nasa.gov/science-research/earth-science/summary-of-the-10th-swot-applications-workshop/',
      note:'Compare river and lake surface heights over time. The 100 m figure describes the horizontal raster grid. Vertical accuracy depends on water area and data quality.'
    },
    {
      id:'icesat_2', norad:43613, name:'ICESat-2', agency:'NASA', alias:'Ice Cloud and Land Elevation Satellite glaciers ice sheets',
      image:'icesat.jpg', credit:'NASA', launch:'2018-09-15', through:2029, altitude:475, inclined:true,
      sensor:'ATLAS', instrument:'Advanced Topographic Laser Altimeter System', tech:'Lidar',
      measures:['ice','height'], swath:6.6, sunlit:false,
      swathNote:'Six laser beams sample separate tracks across roughly 6.6 km and can point off track over land.',
      pixel:'40 m', km:0.04, interval:2184, frequency:'91 days', cycle:'Track repeat', coverage:'Global tracks',
      product:'ATL06', provider:'NSIDC', data:'https://nsidc.org/data/atl06/versions/7',
      source:'https://nsidc.org/sites/default/files/documents/user-guide/atl06-v007-userguide.pdf#page=8',
      reference:'https://science.nasa.gov/mission/icesat-2/',
      swathSource:'https://icesat-2.gsfc.nasa.gov/sites/default/files/page_files/ICESat2_ATL03_ATBD_r007.pdf#page=16',
      note:'Measure changes in glacier and ice sheet height. Heights are fitted to overlapping 40 m segments along each beam. Check the actual tracks before choosing a site.'
    },
    {
      id:'pace', norad:58928, name:'PACE', agency:'NASA', alias:'Plankton Aerosol Cloud ocean Ecosystem algae bloom phytoplankton',
      image:'pace.jpg', credit:'NASA', launch:'2024-02-08', through:2027, altitude:676,
      sensor:'OCI', instrument:'Ocean Color Instrument', tech:'Spectrometer',
      measures:['ocean','quality'], swath:2663, sunlit:true, pixel:'1.2 km', km:1.2,
      interval:48, frequency:'2 days', cycle:'Global coverage', coverage:'Global waters',
      product:'PACE_OCI_L2_BGC', provider:'NASA Earthdata', data:earthdata+'PACE_OCI_L2_BGC',
      source:'https://ntrs.nasa.gov/api/citations/20260001700/downloads/STI_Caplan_Huemmrich_OCI_Land_20250212.pdf#page=2',
      reference:'https://science.nasa.gov/mission/pace/',
      swathSource:'https://ntrs.nasa.gov/api/citations/20230009869/downloads/OCI%20Imaging%20and%20Detection%20System%20Presentation%20for%20IGARSS2023.pdf#page=2',
      note:'Study chlorophyll and phytoplankton with ocean color spectra. A pixel is about 1.2 km at nadir and gets larger near the edge of a scan.'
    },
    {
      id:'himawari_9', norad:41836, name:'Himawari-9', agency:'JMA', alias:'Himawari 9 typhoon cyclone cloud top temperature Japan',
      image:'himawari.jpg', credit:'Mitsubishi Electric, Himawari-8/9 series', launch:'2016-11-02', through:2034, altitude:35786, geo:true,
      sensor:'AHI', instrument:'Advanced Himawari Imager', tech:'Thermal',
      measures:['cloud','storm'], swath:null, sunlit:false, pixel:'2 km', km:2,
      interval:1/6, frequency:'10 min', cycle:'Full disk scan', coverage:'Asia-Pacific',
      product:'AHI Band 13', provider:'JMA satellite map', data:'https://www.jma.go.jp/bosai/map.html#contents=himawari&lang=en',
      source:'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html',
      reference:'https://www.data.jma.go.jp/mscweb/ja/info/spsg_spacecraft.html',
      note:'Track cloud tops and typhoons day and night with thermal infrared imagery over the western Pacific. The 2 km sampling applies at the point directly below the satellite.'
    }
  ]
}

const variants = {
  noaa_21: {
    measures:['lights'], tech:'Low-light', product:'VJ246A1_NRT', frequency:'Nightly', interval:24,
    pixel:'≈ 460 m', km:0.464, nightOnly:true, cycle:'Night pass', coverage:'Global land',
    data:earthdata+'VJ246A1_NRT', provider:'NASA Earthdata', source:laads+'VJ246A1_NRT',
    note:'Study night lights, power outages and urban growth. The grid is 15 arcseconds, about 460 m at the equator. Clouds, moonlight and snow can change apparent brightness.'
  },
  sentinel_5p: {
    measures:['air'], product:'L2__NO2___', pixel:'3.5 × 5.5 km', km:5.5, source:wiki+'s5p-products',
    note:'Map tropospheric nitrogen dioxide from cities, traffic and industry. This is an atmospheric column measurement. Surface concentrations require additional modeling.'
  },
  landsat_9: {
    measures:['heat'], sensor:'TIRS-2', instrument:'Thermal Infrared Sensor 2', tech:'Thermal',
    product:'LC09 Level-2 ST', pixel:'100 m', km:0.1,
    source:'https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature',
    note:'Compare urban heat and rural land surface temperatures. Thermal data acquired at 100 m are resampled onto a 30 m grid. This product needs daylight because its processing uses optical information.'
  }
}

// One satellite can offer different products with independent footprints.
export const products = missions.flatMap(m => variants[m.id] ? [m, {...m,...variants[m.id]}] : [m])
export const productKey = m => missions.includes(m) ? m.id : m.id + ':' + m.product
export const swath = m => m.geo ? 'Full disk' : m.swath.toLocaleString('en-US') + ' km'
export const lighting = m => m.nightOnly ? 'Night only' : m.sunlit ? 'Daylight' : 'Day and night'
