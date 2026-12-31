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

// Outline of a full TEMPO scan on 28 December 2026, as [latitude, longitude].
const northAmerica = [[57.3,-163.9],[54.5,-152.9],[50.3,-143],[43.8,-133.9],[35.5,-127.2],[25.1,-122.3],[17.5,-120.2],
  [17.3,-108.6],[17.4,-65.1],[29,-61.9],[38.9,-57.1],[47.4,-50],[54.8,-38.7],[59.4,-24.4],[62.8,-20.4],[62.1,-33.9],
  [58.8,-63.3],[57.6,-87.4],[58.1,-109.3],[60,-131.6],[62.2,-148.8],[63.7,-159.6],[58.8,-163]]

// Sister satellites share a row in the list. Each keeps its own orbit, dates
// and archive entry, so only the differences are listed.
const sister = (base, changes) => ({ ...base, ...changes })

// Tanager altitudes approximate the orbits in the December 2026 CelesTrak catalog.
const tanager = {
  family:'Tanager-1/2', through:2029, image:'tanager.png', credit:'Planet Labs PBC',
  artSource:'https://www.jpl.nasa.gov/news/nasa-designed-greenhouse-gas-detection-instrument-launches/',
  alias:'Carbon Mapper hyperspectral plume leak point source', sensor:'Tanager', instrument:'Tanager imaging spectrometer',
  tech:'Spectrometer', measures:['methane','carbon'], sunlit:true, pixel:'30 m', km:0.03, swath:18.6, pointing:30,
  interval:null, frequency:'Variable', cycle:'Targeted observations', coverage:'Selected regions',
  product:'L3B plume images', provider:'Carbon Mapper', data:'https://data.carbonmapper.org/',
  source:'https://carbonmapper.org/articles/product-guide',
  swathSource:'https://docs.planet.com/guides/tanager-linestring-tasking/',
  swathNote:'The sensor can point up to 30° to either side. A single image spans about 18.6 km directly below the satellite. Only selected sites get an image.',
  note:'Look for individual methane or carbon dioxide plumes from landfills, mines and industrial sites. A plume shows where gas was detected on that pass. Wind, cloud cover and the brightness of the ground affect what is visible.'
}

const nier = 'https://nesc.nier.go.kr/en/html/'
const gems = {
  id:'geo_kompsat_2b', norad:45246, name:'GEO-KOMPSAT-2B', shortName:'GK-2B GEMS', alias:'GK-2B GK2B Cheollian 2B air pollution',
  agencies:{ NIER:nier+'cntnts/73/satellite/introduction.do' },
  image:'gk2b.png', credit:'NIER', artSource:nier+'cntnts/73/satellite/introduction.do',
  launch:'2020-02-18', through:2030, altitude:35786, geo:true, sunlit:true, swath:null,
  sensor:'GEMS', instrument:'Geostationary Environment Monitoring Spectrometer', tech:'Spectrometer',
  // Outer limits of the field of regard, in latitude and longitude. Individual scans vary.
  area:[[-5,75],[-5,145],[45,145],[45,75]], coverage:'East Asia',
  interval:1, frequency:'Hourly', cycle:'Daylight scans', provider:'NIER', data:nier+'datasvc/index.do',
  reference:nier+'cntnts/72/satellite/payload.do',
  swathNote:'The outline shows the full region GEMS can see. Daylight scans shift east or west with the season and time of day.',
  measures:['air'], pixel:'7 × 8 km', km:8, product:'GEMS L2 NO2_Trop',
  source:nier+'cntnts/68/outputs/no2.do',
  note:'Follow nitrogen dioxide over East Asia through the day. The instrument measures the column of air in the lower atmosphere. Street-level concentrations require a model.'
}

// Launch, nominal altitude and the lower bound on the expected end year come
// from the linked OSCAR entries, except for Sentinel-2A, where Copernicus has
// announced the last day. Strip offsets are approximate km to the right of travel.
const recent = moreMissions()
export const missions = [
  {
    ...viirs, norad: 54234, id: 'noaa_21', family: 'NOAA-20/21', name: 'NOAA-21', alias: 'JPSS-2', image: 'jpss2.webp',
    agencies: { NOAA: 'https://www.nesdis.noaa.gov/news/noaa-21-operational', NASA: nasa('jpss') },
    artSource: 'https://www.nesdis.noaa.gov/s3/2023-07/jpss2-beauty-thumbnail.png',
    credit: 'NOAA / NESDIS', launch: '2022-11-10', through: 2029,
    product: 'VJ214IMGTDL_NRT', data: firms + 'active_fire/', source: laads + 'VJ214IMG',
    note: 'VIIRS detects fires and other heat sources day and night. A fire may cover only a small part of the 375 m pixel that triggered the alert.',
    reference: 'https://www.nesdis.noaa.gov/news/noaa-21-operational'
  },
  {
    ...viirs, norad: 43013, id: 'noaa_20', family: 'NOAA-20/21', name: 'NOAA-20', alias: 'JPSS-1', image: 'jpss2.webp',
    agencies: { NOAA: 'https://www.nesdis.noaa.gov/our-satellites/currently-flying/joint-polar-satellite-system', NASA: nasa('jpss') },
    artSource: 'https://www.nesdis.noaa.gov/s3/2023-07/jpss2-beauty-thumbnail.png',
    credit: 'NOAA / NESDIS', pictured:'NOAA-21 (JPSS-2)', launch: '2017-11-18', through: 2031,
    product: 'VJ114IMGTDL_NRT', data: firms + 'active_fire/', source: laads + 'VJ114IMG',
    note: 'NOAA-20 carries the same VIIRS sensor as NOAA-21 and flies in the same orbit, about half a lap apart. Together they give about four looks a day, and more toward the poles.',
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
    altitude: 824, pixel: '5.5 × 7 km', km: 7, interval: 24, frequency: 'Daily',
    cycle: 'Daylight swath', coverage: 'Global',
    product: 'L2__CH4___', provider: 'Copernicus Data Space',
    note: 'TROPOMI measures methane in the whole column of air above the ground. The pixel size shown here applies from August 2019 onward. Clouds and dark surfaces can leave gaps in the map.',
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
    image: 'oco2b.webp', credit: 'NASA / JPL-Caltech', launch: '2014-07-02', through: 2030,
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
    norad: 43672, measures: ['carbon','methane'], tech: 'Spectrometer', swath: 9.7, spots: true, pointing:35, sunlit: true,
    swathNote: 'The sensor can point 35° to either side, about 440 km from its track. It measures single spots 9.7 km across, and the target plan decides whether your pin is one of them.',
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
    note: 'GOSAT-2 measures methane and carbon dioxide at the same spots. Cloud cover and target selection affect how often each spot appears in the data.',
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
    image: 'aqua.webp', credit: 'NASA', launch: '2002-05-04', through: 2027, altitude: 705,
    artSource: nasa('aqua'),
    pixel: '1 km', km: 1, interval: 48, frequency: '1–2 days', cycle: 'Global coverage',
    coverage: 'Global',
    product: 'MYD14', provider: 'NASA Earthdata',
    note: 'Aqua’s local overpass time has shifted since 2022. Check the time of each fire detection before comparing daily peaks across years.',
    data: 'https://search.earthdata.nasa.gov/search?q=MYD14',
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
  {
    ...viirs, id: 'snpp', norad:37849, name: 'Suomi NPP', alias: 'SNPP', image: 'suomi.webp',
    agencies: {
      NOAA: 'https://www.nesdis.noaa.gov/news/noaa-deorbit-the-suomi-npp-satellite-after-more-15-years-service',
      NASA: nasa('suomi-npp')
    },
    artSource: nasa('suomi-npp'),
    credit: 'NASA', launch: '2011-10-28', ended: '2026-11-01', reentered: '2026-12-12',
    product: 'VNP14IMG', data: firms + 'download/',
    note: 'WMO lists 1 November 2026 as the last day of instrument operation. The FIRMS archive includes detections through 2 November. For later observations, NOAA-21 also carries VIIRS.',
    source: laads + 'VNP14IMG', reference: 'https://science.nasa.gov/mission/suomi-npp/'
  },
  ...legacyMissions(...['sentinel_1c','landsat_9'].map(id => recent.find(m => m.id === id)))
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
export const sunset = m => m.ended ? date(m.ended) : m.through ? m.through + ' or later' : 'Unknown'
export const status = m => m.ended ? 'Archive' : 'Active'
export const today = m => m.reentered ? 'Re-entered ' + date(m.reentered) : 'Still in orbit'
export const orbit = m => m.geo ? 'Geostationary' : m.inclined ? 'Inclined LEO' : 'Sun-synchronous'
export const altitude = m => m.altitude.toLocaleString('en-US') + ' km'
export const wmo = m => 'https://space.oscar.wmo.int/satellites/view/' + (m.wmo || m.id)

function moreMissions() {
  const [sentinel2, sentinel1, landsat, gpm, smap, sentinel3, ...others] = [
    {
      id:'sentinel_2c', family:'Sentinel-2A/B/C', norad:60989, name:'Sentinel-2C', alias:'S2C NDVI crop health',
      agencies: { ESA: esaFacts('sentinel-2'), Copernicus: wiki + 's2-mission' },
      image:'s2.webp', credit:'ESA / Copernicus', launch:'2024-09-04', through:2034, altitude:786,
      artSource: copernicus + 'sentinel-2',
      sensor:'MSI', instrument:'Multispectral Instrument', tech:'Optical',
      measures:['crops','forest','land','water','burn','snow'], sunlit:true, swath:290,
      pixel:'10 m', km:0.01, interval:240, frequency:'10 days', cycle:'Track repeat', coverage:'Global land',
      product:'MSI Level-2A', provider:'Copernicus Data Space', data:copernicus+'sentinel-2',
      source:wiki+'s2-products', reference:wiki+'s2-mission',
      note:'The red and near-infrared bands help show changes in crops and forest cover. Four bands have 10 m pixels. The rest use 20 or 60 m pixels. The 10-day repeat is for Sentinel-2C alone.'
    },
    {
      id:'sentinel_1c', family:'Sentinel-1C/D', norad:62261, name:'Sentinel-1C', alias:'S1C',
      agencies: { ESA: esaFacts('sentinel-1'), Copernicus: wiki + 's1-mission' },
      image:'s1.webp', credit:'ESA / Copernicus', launch:'2024-12-05', through:2034, altitude:693,
      artSource: copernicus + 'sentinel-1',
      sensor:'C-SAR', instrument:'C-band synthetic aperture radar', tech:'Radar',
      measures:['flood','seaIce','forest','land','water'], swath:250, strips:[[344,617]], sunlit:false,
      swathNote:'The radar looks to the right of its path and takes images only where a scan is scheduled.',
      pixel:'20 × 22 m', km:0.022, interval:288, frequency:'12 days', cycle:'Track repeat', coverage:'Selected regions',
      product:'IW GRDH', provider:'Copernicus Data Space', data:copernicus+'sentinel-1',
      source:wiki+'s1-products', reference:wiki+'s1-mission',
      note:'Radar can map floods even under cloud cover, because calm water looks dark in the image. The pixels are 10 m apart, but details smaller than about 20 m blur together.'
    },
    {
      id:'landsat_9', family:'Landsat 8/9', norad:49260, name:'Landsat 9', alias:'L9 Landsat-9 NDVI NBR',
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
      image:'gpm.webp', credit:'NASA', launch:'2014-02-27', through:2029, altitude:442, inclined:true,
      artSource: nasa('gpm'),
      sensor:'DPR', instrument:'Dual-frequency Precipitation Radar', tech:'Radar',
      measures:['rain','storm'], swath:277.9, sunlit:false, pixel:'5.48 km', km:5.48,
      interval:null, frequency:'Variable', cycle:'Track sampling', coverage:'65° S to 65° N',
      product:'GPM_2ADPR', provider:'NASA Earthdata', data:earthdata+'GPM_2ADPR',
      source:'https://gpm.nasa.gov/sites/default/files/2024-09/ATBD_DPR_L2.pdf#page=19',
      reference:'https://eolp.jaxa.jp/GPM_DPR_L2_DD2.html',
      note:'Radar shows how rain and snow vary with height in a storm. The footprint directly below the satellite and the scan width are for the 442 km orbit reached in November 2023. Pass frequency varies by place. Half-hourly global maps combine several satellites.'
    },
    {
      id:'smap', norad:40376, name:'SMAP', alias:'Soil Moisture Active Passive drought irrigation',
      agencies: { NASA: nasa('smap') },
      image:'smap.webp', credit:'NASA / JPL-Caltech', launch:'2015-01-31', through:2029, altitude:685,
      artSource: nasa('smap'),
      sensor:'L-band', instrument:'L-band microwave radiometer', tech:'Microwave',
      measures:['soil','drought'], swath:1000, sunlit:false, pixel:'36 km', km:36,
      interval:72, frequency:'2–3 days', cycle:'Mean revisit', coverage:'Global land',
      product:'SPL2SMP', provider:'NSIDC', data:'https://nsidc.org/data/spl2smp/versions/9',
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
      pixel:'300 m', km:0.3, interval:91.2, frequency:'< 3.8 days', cycle:'Equatorial revisit', coverage:'Global waters',
      product:'OL_2_WFR', provider:'Copernicus Data Space', data:copernicus+'sentinel-3',
      source:wiki+'olci-products', reference:wiki+'s3-mission',
      note:'Water color helps estimate chlorophyll and suspended particles near the coast and offshore. The revisit time applies to Sentinel-3B alone at the equator and excludes views affected by sun glare. Clouds can block the view.'
    },
    {
      id:'swot', norad:54754, name:'SWOT', alias:'Surface Water and Ocean Topography rivers lakes',
      agencies: { NASA: 'https://science.nasa.gov/mission/swot/', CNES: 'https://cnes.fr/en/projects/swot' },
      image:'swot.webp', credit:'NASA / JPL-Caltech', launch:'2022-12-16', through:2029, altitude:891, inclined:true,
      artSource: 'https://www.jpl.nasa.gov/images/pia25621-swot-above-earth-illustration/',
      sensor:'KaRIn', instrument:'Ka-band Radar Interferometer', tech:'Radar',
      measures:['level','water','flood'], swath:120, strips:[[-60,-10],[10,60]], sunlit:false,
      swathNote:'Two 50 km strips leave a 20 km gap directly under the satellite.',
      pixel:'100 m', km:0.1, interval:504, frequency:'21 days', cycle:'Track repeat', coverage:'78° S to 78° N',
      product:'SWOT_L2_HR_Raster_100m_D', provider:'NASA Earthdata', data:earthdata+'SWOT_L2_HR_Raster_100m_D',
      source:'https://podaac.jpl.nasa.gov/dataset/SWOT_L2_HR_Raster_100m_D',
      reference:'https://science.nasa.gov/science-research/earth-science/summary-of-the-10th-swot-applications-workshop/',
      note:'Grid points on the map are 100 m apart. Water level accuracy depends on the size of the water body and the quality of the measurements.'
    },
    {
      id:'icesat_2', norad:43613, name:'ICESat-2', alias:'Ice Cloud and Land Elevation Satellite glaciers ice sheets',
      agencies: { NASA: nasa('icesat-2') },
      image:'icesat.webp', credit:'NASA', launch:'2018-09-15', through:2029, altitude:475, inclined:true,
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
      image:'pace.webp', credit:'NASA', launch:'2024-02-08', through:2027, altitude:676,
      artSource: nasa('pace'),
      sensor:'OCI', instrument:'Ocean Color Instrument', tech:'Spectrometer',
      measures:['ocean','quality'], swath:2663, sunlit:true, pixel:'1.2 km', km:1.2,
      interval:48, frequency:'2 days', cycle:'Global coverage', coverage:'Global waters',
      product:'PACE_OCI_L2_BGC', provider:'NASA Earthdata', data:earthdata+'PACE_OCI_L2_BGC',
      source:'https://ntrs.nasa.gov/api/citations/20260001700/downloads/STI_Caplan_Huemmrich_OCI_Land_20250212.pdf#page=2',
      reference:'https://science.nasa.gov/mission/pace/',
      swathSource:'https://ntrs.nasa.gov/api/citations/20230009869/downloads/OCI%20Imaging%20and%20Detection%20System%20Presentation%20for%20IGARSS2023.pdf#page=2',
      note:'PACE measures ocean color at many wavelengths to study phytoplankton. Each pixel spans about 1.2 km directly below the satellite and widens toward the edge of the scan.'
    },
    {
      id:'himawari_9', norad:41836, name:'Himawari-9', alias:'Himawari 9 typhoon cyclone cloud top temperature Japan',
      agencies: { JMA: 'https://www.jma.go.jp/jma/jma-eng/satellite/himawari89.html' },
      image:'himawari8.jpg', photo:true, credit:'Japan Meteorological Agency', pictured:'Himawari-8 before launch', launch:'2016-11-02', through:2034, altitude:35786, geo:true,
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
  return [
    sentinel2,
    sister(sentinel2, {
      id:'sentinel_2b', norad:42063, name:'Sentinel-2B', alias:'S2B NDVI crop health', launch:'2017-03-07', through:2027,
      note:'Sentinel-2B flies half an orbit from Sentinel-2C, so the pair passes over the same ground every five days. Four bands have 10 m pixels. The rest use 20 or 60 m pixels.'
    }),
    sister(sentinel2, {
      id:'sentinel_2a', norad:40697, name:'Sentinel-2A', alias:'S2A NDVI crop health', launch:'2015-06-23', through:2027,
      coverage:'Selected regions', reference:'https://dataspace.copernicus.eu/news/2026-10-9-sentinel-2a-extension-campaign-continue-until-end-2027',
      swathNote:'Sentinel-2A only takes images in selected regions.',
      note:'Sentinel-2A adds images to those from 2B and 2C. Copernicus plans to end this extra campaign on 31 December 2027.'
    }),
    sentinel1,
    sister(sentinel1, {
      id:'sentinel_1d', norad:66315, name:'Sentinel-1D', alias:'S1D', launch:'2025-11-04', through:2035,
      note:'Sentinel-1D carries the same radar as Sentinel-1C and flies half an orbit away, so the pair covers the same track every six days.'
    }),
    {
      id:'nisar', norad:65053, name:'NISAR', alias:'NASA-ISRO Synthetic Aperture Radar L-band biomass',
      agencies: { NASA: nasa('nisar'), ISRO: 'https://www.isro.gov.in/Mission_GSLVF16_NISAR_Home.html' },
      image:'nisar.webp', credit:'NASA / JPL-Caltech', launch:'2025-07-30', through:2028, altitude:747,
      artSource: nasa('nisar'),
      sensor:'L-SAR', instrument:'L-band synthetic aperture radar', tech:'Radar',
      measures:['forest','crops','flood','land'], swath:240, strips:[[-688,-440]], sunlit:false,
      swathNote:'The radar looks to the left of its path.',
      pixel:'10–20 m', km:0.02, interval:288, frequency:'12 days', cycle:'Track repeat', coverage:'Global land',
      product:'NISAR_L2_GCOV_V1', provider:'Alaska Satellite Facility', data:'https://search.asf.alaska.edu/',
      source:'https://nisar-docs.asf.alaska.edu/gcov/', reference:'https://nisar.jpl.nasa.gov/mission/quick-facts/',
      swathSource:'https://nisar.jpl.nasa.gov/mission/quick-facts/',
      note:'NISAR’s 24 cm radar waves reach through leaves to branches and trunks, so it can follow changes in forests and find flooding under trees, day or night and through clouds.'
    },
    landsat,
    sister(landsat, {
      id:'landsat_8', norad:39084, name:'Landsat 8', alias:'L8 Landsat-8 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-8', NASA: nasa('landsat-8') },
      image:'ls8.webp', launch:'2013-02-11', through:2026, artSource: nasa('landsat-8'),
      sensor:'OLI', instrument:'Operational Land Imager', product:'LC08 Level-2 SR',
      note:'Landsat 8 and Landsat 9 follow the same tracks eight days apart. Its record starts in 2013, which helps when you compare a place over many years.'
    }),
    {
      id:'iss', wmo:'iss_emit', norad:25544, name:'Space Station', alias:'ISS International Space Station plume leak',
      agencies: { NASA: nasa('emit'), JPL: 'https://earth.jpl.nasa.gov/emit/' },
      image:'iss.webp', photo:true, credit:'NASA', launch:'2022-07-15', through:2029, altitude:424, inclined:true,
      artSource: 'https://images.nasa.gov/details/iss066e081311',
      sensor:'EMIT', instrument:'Earth Surface Mineral Dust Source Investigation', tech:'Spectrometer',
      measures:['methane'], swath:80, strips:[[-32,48]], sunlit:true,
      swathNote:'EMIT only takes images where a scan is scheduled.',
      pixel:'60 m', km:0.06, interval:null, frequency:'Variable', cycle:'Track sampling', coverage:'52° S to 52° N',
      product:'EMITL2BCH4ENH', provider:'NASA Earthdata', data:earthdata+'EMITL2BCH4ENH',
      source:'https://github.com/emit-sds/emit-sds-tgp/blob/main/docs/EMIT_L2B_TRACE_GAS_User_Guide.md',
      swathSource:'https://github.com/emit-sds/emit-sds-tgp/blob/main/docs/EMIT_L2B_TRACE_GAS_User_Guide.md',
      reference:nasa('emit'),
      note:'EMIT shows methane plumes from single sites such as landfills, pipelines and oil wells. Bright spots can also come from the ground surface, so check a plume’s shape before you trust it. The launch date is the instrument’s.'
    },
    gpm,
    smap,
    sentinel3,
    sister(sentinel3, {
      id:'sentinel_3a', norad:41335, name:'Sentinel-3A', alias:'S3A', launch:'2016-02-16', through:2027,
      note:'Sentinel-3A and Sentinel-3B carry the same camera. Together they cover the equator in less than two days, even excluding views affected by sun glare. Clouds can block the view.'
    }),
    {
      id:'sentinel_6b', norad:66514, name:'Sentinel-6B', alias:'S6B Jason-CS altimeter altimetry sea surface height waves',
      agencies: { EUMETSAT: 'https://www.eumetsat.int/sentinel-6', NASA: nasa('sentinel-6b') },
      image:'s6.webp', credit:'NASA', pictured:'Sentinel-6A', launch:'2025-11-17', through:2033, altitude:1336, inclined:true,
      artSource: 'https://images.nasa.gov/details/PIA24105',
      sensor:'Poseidon-4', instrument:'Poseidon-4 radar altimeter', tech:'Radar',
      measures:['sea'], swath:20, nadir:true, sunlit:false,
      swathNote:'The altimeter measures only below its track. Passes lists it when the track comes within 10 km.',
      pixel:'300 m', km:0.3, interval:238, frequency:'10 days', cycle:'Track repeat', coverage:'66° S to 66° N',
      product:'JASON_CS_S6B_L2_ALT_HR_STD_OST_NRT_G', provider:'NASA Earthdata', data:earthdata+'JASON_CS_S6B_L2_ALT_HR_STD_OST_NRT_G',
      source:'https://user.eumetsat.int/data/satellites/sentinel-6/resources',
      reference:'https://www.eoportal.org/satellite-missions/copernicus-sentinel-6-michael-freilich',
      note:'Sentinel-6B measures the height of the sea surface and of waves. It continues a sea level record that began in 1992. The 300 m resolution applies along the track.'
    },
    ...others,
    {
      id:'earthcare', norad:59908, name:'EarthCARE', alias:'Earth Cloud Aerosol and Radiation Explorer Hakuryu lidar profile',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/earthcare', JAXA: 'https://global.jaxa.jp/projects/sat/earthcare/' },
      image:'earthcare.webp', credit:'ESA', launch:'2024-05-28', through:2034, altitude:394,
      artSource: 'https://earth.esa.int/eogateway/missions/earthcare',
      sensor:'ATLID', instrument:'Atmospheric Lidar', tech:'Lidar',
      measures:['aerosol','cloud'], swath:20, nadir:true, sunlit:false,
      swathNote:'The laser measures only below its track. Passes lists it when the track comes within 10 km.',
      pixel:'140 m', km:0.14, interval:600, frequency:'25 days', cycle:'Track repeat', coverage:'Global tracks',
      product:'ATL_EBD_2A', provider:'ESA EarthCARE', data:'https://earth.esa.int/eogateway/missions/earthcare/data',
      source:'https://earth.esa.int/eogateway/instruments/atlid', reference:'https://www.eoportal.org/satellite-missions/earthcare',
      note:'The laser shows how high smoke, dust and thin clouds are and how thick each layer is. Its pulses are about 140 m apart along the track, with a value every 103 m in height. Thick clouds block everything below them.'
    },
    {
      id:'meteosat_12', norad:54743, name:'Meteosat-12', alias:'MTG-I1 Meteosat Third Generation Europe Africa thunderstorm cloud top temperature',
      agencies: { EUMETSAT: 'https://www.eumetsat.int/meteosat-third-generation', ESA: 'https://www.esa.int/about-us/directorates/earth-observation-programmes/meteorological-missions' },
      image:'mtg.webp', credit:'EUMETSAT', launch:'2022-12-13', through:2033, altitude:35786, geo:true,
      artSource: 'https://www-cdn.eumetsat.int/files/2020-06/ASpot_MTG.jpg',
      sensor:'FCI', instrument:'Flexible Combined Imager', tech:'Thermal',
      measures:['cloud','storm'], swath:null, sunlit:false, pixel:'2 km', km:2,
      interval:1/6, frequency:'10 min', cycle:'Full-disk scan', coverage:'Europe and Africa',
      product:'FCI Level 1c FDHSI', provider:'EUMETSAT Data Store', data:'https://data.eumetsat.int/product/EO:EUM:DAT:0662',
      source:'https://space.oscar.wmo.int/instruments/view/fci', reference:'https://www.eumetsat.int/meteosat-third-generation',
      note:'Meteosat-12 watches clouds and storms over Europe, Africa and the Atlantic, day and night. The 2 km pixels are for the infrared channels directly below the satellite. Visible channels have 1 km pixels.'
    },
    {
      id:'grace_fo', wmo:'grace_c_grace_fo', norad:43476, name:'GRACE-FO', alias:'Gravity Recovery and Climate Experiment Follow-On aquifer mascon',
      agencies: { NASA: nasa('grace-fo'), GFZ: 'https://www.gfz.de/en/section/global-geomonitoring-and-gravity-field/projects/grace-fo-gravity-recovery-and-climate-experiment-follow-on-mission' },
      image:'gracefo.webp', credit:'NASA', launch:'2018-05-22', through:2029, altitude:500, inclined:true,
      artSource: nasa('grace-fo'),
      sensor:'MWI', instrument:'Microwave Instrument, measures the distance between the two satellites', tech:'Gravity',
      measures:['storage','ice','drought'], swath:null, monthly:true, sunlit:false,
      swathNote:'GRACE-FO takes no pictures. Two satellites about 220 km apart measure the distance between them, which changes with the gravity below. The marker shows the first of the two.',
      pixel:'≈ 300 km', km:300, interval:720, frequency:'Monthly', cycle:'Global map', coverage:'Global',
      product:'TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4', provider:'NASA Earthdata', data:earthdata+'TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4',
      source:'https://grace.jpl.nasa.gov/data/get-data/jpl_global_mascons/',
      reference:'https://www.eoportal.org/satellite-missions/grace-fo',
      note:'Monthly maps show the combined change in water stored in ice, soil, lakes and aquifers. Estimating groundwater alone takes a model of the other sources. Grid points are 0.5° apart, but the maps resolve changes across regions about 300 km wide.'
    },
    {
      id:'biomass', norad:63772, name:'Biomass', alias:'Earth Explorer P-band SAR carbon stock tree height rainforest',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/biomass' },
      image:'biomass.webp', credit:'ESA', launch:'2025-04-29', through:2030, altitude:660,
      artSource: 'https://earth.esa.int/eogateway/missions/biomass',
      sensor:'P-SAR', instrument:'P-band synthetic aperture radar', tech:'Radar',
      measures:['forest'], swath:60, strips:[[-410,-249]], sunlit:false,
      swathNote:'The radar looks to the left of its path. It records one strip about 60 km wide at a time and moves between three neighboring strips, so many passes bring no image of your place.',
      pixel:'50–60 m', km:0.06, interval:null, frequency:'Variable', cycle:'Series of 3-day repeats', coverage:'Selected regions',
      product:'Biomass Level-1b DGM', provider:'ESA Biomass', data:'https://earth.esa.int/eogateway/missions/biomass/biomass-data',
      source:'https://space.oscar.wmo.int/instruments/view/sar_p', swathSource:'https://www.eoportal.org/satellite-missions/biomass',
      reference:'https://www.eoportal.org/satellite-missions/biomass',
      note:'Radar waves about 70 cm long pass through leaves and reflect from trunks and large branches. The archive contains radar images of selected regions. Check the archive for coverage before planning a study.'
    },
    {
      id:'gosat_gw', norad:64694, name:'GOSAT-GW', alias:'Ibuki GW AMSR-E AMSR2 Arctic Antarctic',
      agencies: { JAXA: 'https://www.satnavi.jaxa.jp/files/project/gosat-gw/en/', MOE: 'https://www.env.go.jp/en/earth/cc/gosat.html' },
      image:'gosatgw.webp', credit:'JAXA', launch:'2025-06-28', through:2032, altitude:666,
      artSource: 'https://www.satnavi.jaxa.jp/ja/project/gosat-gw/',
      sensor:'AMSR3', instrument:'Advanced Microwave Scanning Radiometer 3', tech:'Radiometer',
      measures:['seaIce'], swath:1535, sunlit:false, pixel:'15 km', km:15,
      interval:24, frequency:'Daily', cycle:'Global coverage', coverage:'Polar seas',
      product:'GOSAT-GW_AMSR3_L2_SIC', provider:'JAXA G-Portal', data:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html',
      source:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html', reference:'https://space.oscar.wmo.int/instruments/view/amsr3',
      note:'AMSR3 maps how much of the sea is covered by ice, through clouds and in the polar night. JAXA has offered its data since 30 June 2026. The satellite also carries TANSO-3 for greenhouse gases, which is not listed here yet.'
    },
    {
      id:'tempo', norad:56174, name:'TEMPO', alias:'Tropospheric Emissions Monitoring of Pollution Intelsat 40e',
      agencies: { NASA: nasa('tempo'), SAO: 'https://tempo.si.edu/instrument.html' },
      image:'tempo.jpg', credit:'NASA', pictured:'Intelsat 40e, TEMPO’s host', launch:'2023-04-07', through:2029, altitude:35786, geo:true,
      artSource: nasa('tempo'),
      sensor:'TEMPO', instrument:'Tropospheric Emissions: Monitoring of Pollution', tech:'Spectrometer',
      measures:['air'], swath:null, sunlit:true, area:northAmerica, pixel:'2 × 4.75 km', km:4.75,
      interval:1, frequency:'Hourly', cycle:'Daylight scan', coverage:'North America',
      product:'TEMPO_NO2_L3_NRT', provider:'NASA Earthdata', data:earthdata+'TEMPO_NO2_L3_NRT',
      source:'https://tempo.si.edu/instrument.html', reference:nasa('tempo'),
      note:'TEMPO scans North America every hour in daylight, so you can follow pollution from the morning rush to the evening. It travels on the communications satellite Intelsat 40e. The pixel size applies to the center of the scan.'
    }
  ]
}

// Retired satellites with a free archive. The end date is the last day with
// data in that archive. Re-entry dates come from the CelesTrak catalog.
function legacyMissions(sentinel1, landsat) {
  const old = { through:undefined, swathNote:undefined, swathSource:undefined }
  return [
    {
      id:'terra', norad:25994, name:'Terra', alias:'EOS AM-1 MOD14',
      agencies: { NASA: nasa('terra') },
      image:'terra.webp', credit:'NASA', launch:'1999-12-18', ended:'2026-12-01', altitude:690,
      artSource: nasa('terra'),
      sensor:'MODIS', instrument:'Moderate Resolution Imaging Spectroradiometer', tech:'Thermal',
      measures:['fire'], swath:2330, sunlit:false, pixel:'1 km', km:1,
      interval:48, frequency:'1–2 days', cycle:'Global coverage', coverage:'Global',
      product:'MOD14', provider:'NASA FIRMS', data:firms+'download/',
      source:laads+'MOD14', reference:'https://mcst.gsfc.nasa.gov/news/terra-modis-end-science',
      note:'Terra recorded fires for more than 26 years, usually in the late morning and evening. Aqua passes in the afternoon and at night, so do not mix the two when you compare years. NASA turned off MODIS on Terra on 1 December 2026.'
    },
    sister(sentinel1, {
      ...old, id:'sentinel_1a', family:'Sentinel-1A/B', norad:39634, name:'Sentinel-1A', alias:'S1A',
      launch:'2014-04-03', ended:'2026-06-29',
      note:'Sentinel-1A recorded more than twelve years of radar images with the same geometry. That makes it a good choice for comparing coasts, forests and lakes over many years.'
    }),
    sister(sentinel1, {
      ...old, id:'sentinel_1b', family:'Sentinel-1A/B', norad:41456, name:'Sentinel-1B', alias:'S1B',
      launch:'2016-04-25', ended:'2021-12-23',
      note:'Sentinel-1B stopped sending images after a power failure on 23 December 2021. Until then it flew six days apart from Sentinel-1A, so together they show changes from week to week.'
    }),
    sister(landsat, {
      ...old, id:'landsat_7', family:'Landsat 5/7', norad:25682, name:'Landsat 7', alias:'L7 Landsat-7 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-7', NASA: nasa('landsat-7') },
      image:'ls7.jpg', launch:'1999-04-15', ended:'2024-01-19', artSource: nasa('landsat-7'), reference: nasa('landsat-7'),
      sensor:'ETM+', instrument:'Enhanced Thematic Mapper Plus', product:'LE07 Level-2 SR',
      note:'A mirror that corrected the scan lines failed on 31 May 2003. Images after that date have striped gaps that cover about 22% of each scene.'
    }),
    sister(landsat, {
      ...old, id:'landsat_5', family:'Landsat 5/7', norad:14780, name:'Landsat 5', alias:'L5 Landsat-5 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-5', NASA: nasa('landsat-5') },
      image:'ls5.webp', launch:'1984-03-01', ended:'2012-05-05', artSource: nasa('landsat-5'), reference: nasa('landsat-5'),
      sensor:'TM', instrument:'Thematic Mapper', product:'LT05 Level-2 SR',
      note:'Landsat 5 worked for more than 28 years. Compare its images with Landsat 8 or 9 to see how a coast, city or forest has changed since 1984. Regular imaging stopped in November 2011.'
    }),
    {
      id:'envisat', norad:27386, name:'Envisat', alias:'Environmental Satellite MERIS algae phytoplankton turbidity chlorophyll',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/envisat' },
      image:'envisat.jpg', credit:'ESA', launch:'2002-03-01', ended:'2012-04-08', altitude:774,
      artSource: 'https://earth.esa.int/eogateway/missions/envisat',
      sensor:'MERIS', instrument:'Medium Resolution Imaging Spectrometer', tech:'Optical',
      measures:['ocean','quality'], swath:1150, sunlit:true, pixel:'300 m', km:0.3,
      interval:72, frequency:'3 days', cycle:'Global coverage', coverage:'Global waters',
      product:'MERIS_L2_FRS_OC', provider:'NASA Earthdata', data:earthdata+'MERIS_L2_FRS_OC',
      source:'https://earth.esa.int/eogateway/instruments/meris', reference:'https://earth.esa.int/eogateway/missions/envisat',
      note:'MERIS is the forerunner of the camera on Sentinel-3. Contact with Envisat was lost on 8 April 2012. At about eight tonnes it is one of the largest pieces of debris in orbit.'
    },
    {
      id:'alos', norad:28931, name:'ALOS', alias:'Daichi PALSAR L-band',
      agencies: { JAXA: 'https://global.jaxa.jp/projects/sat/alos/' },
      image:'alos.jpg', credit:'JAXA', launch:'2006-01-24', ended:'2011-04-22', altitude:692,
      artSource: 'https://global.jaxa.jp/projects/sat/alos/',
      sensor:'PALSAR', instrument:'Phased Array type L-band Synthetic Aperture Radar', tech:'Radar',
      measures:['deformation','forest','flood','land'], swath:70, sunlit:false, pixel:'10 m', km:0.01,
      interval:1104, frequency:'46 days', cycle:'Track repeat', coverage:'Selected regions',
      product:'PALSAR Level 1.1', provider:'Alaska Satellite Facility', data:'https://search.asf.alaska.edu/#/?dataset=ALOS',
      source:'https://asf.alaska.edu/datasets/daac/alos-palsar/', reference:'https://global.jaxa.jp/projects/sat/alos/',
      note:'The long radar waves of PALSAR pass through leaves, so they can show ground movement even under forests. Its archive covers the 2008 Wenchuan and the 2011 Tohoku earthquakes. The values shown apply to its fine mode.'
    },
    {
      id:'calipso', norad:29108, name:'CALIPSO', alias:'Cloud-Aerosol Lidar and Infrared Pathfinder profile',
      agencies: { NASA: nasa('calipso'), CNES: 'https://cnes.fr/en/projects/calipso' },
      image:'calipso.jpg', credit:'NASA, with CloudSat behind it', launch:'2006-04-28', ended:'2023-06-30', altitude:689,
      artSource: nasa('calipso'),
      sensor:'CALIOP', instrument:'Cloud-Aerosol Lidar with Orthogonal Polarization', tech:'Lidar',
      measures:['aerosol','cloud'], swath:20, nadir:true, sunlit:false, pixel:'5 km', km:5,
      interval:384, frequency:'16 days', cycle:'Track repeat', coverage:'Global tracks',
      product:'CAL_LID_L2_05kmAPro', provider:'NASA Earthdata', data:earthdata+'CAL_LID_L2_05kmAPro-Standard-V4-51',
      source:'https://www.eoportal.org/satellite-missions/calipso', reference:nasa('calipso'),
      note:'CALIPSO recorded the height of smoke, dust and cloud layers for 17 years. EarthCARE now carries a similar laser. The 5 km length applies along the track, and the repeat to the orbit before 2018.'
    },
    {
      id:'trmm', norad:25063, name:'TRMM', alias:'Tropical Rainfall Measuring Mission typhoon hurricane',
      agencies: { NASA: nasa('trmm'), JAXA: 'https://global.jaxa.jp/projects/sat/trmm/' },
      image:'trmm.jpg', credit:'NASA', launch:'1997-11-27', ended:'2015-04-01', reentered:'2015-06-16', altitude:402, inclined:true,
      artSource: nasa('trmm'),
      sensor:'PR', instrument:'Precipitation Radar', tech:'Radar',
      measures:['rain','storm'], swath:247, sunlit:false, pixel:'5 km', km:5,
      interval:null, frequency:'Variable', cycle:'Track sampling', coverage:'36° S to 36° N',
      product:'GPM_2APR', provider:'NASA Earthdata', data:earthdata+'GPM_2APR',
      source:'https://gpm.nasa.gov/missions/trmm', reference:'https://gpm.nasa.gov/missions/trmm',
      note:'TRMM carried the first rain radar in space and covered the tropics and subtropics. GPM Core continues the record. The swath and pixel size apply after the orbit was raised in August 2001.'
    },
    {
      id:'icesat', norad:27642, name:'ICESat', alias:'Ice Cloud and Land Elevation Satellite glaciers ice sheets',
      agencies: { NASA: nasa('icesat') },
      image:'icesat1.webp', credit:'NASA / Ball Aerospace', launch:'2003-01-13', ended:'2009-10-11', reentered:'2010-08-30', altitude:600, inclined:true,
      artSource: 'https://commons.wikimedia.org/wiki/File:Icesat.jpg',
      sensor:'GLAS', instrument:'Geoscience Laser Altimeter System', tech:'Lidar',
      measures:['ice','height'], swath:20, nadir:true, sunlit:false, pixel:'65 m', km:0.065,
      interval:null, frequency:'Variable', cycle:'Campaigns of about a month', coverage:'Global tracks',
      product:'GLAH06', provider:'NSIDC', data:'https://nsidc.org/data/glah06/versions/34',
      source:'https://nsidc.org/data/glah06/versions/34', reference:nasa('icesat'),
      note:'Subtract these heights from those of ICESat-2 to see how much a glacier or ice sheet has thinned since 2003. Each laser spot is about 65 m wide, and the spots are about 170 m apart.'
    }
  ]
}

const slstr = {
  sensor:'SLSTR', instrument:'Sea and Land Surface Temperature Radiometer', tech:'Thermal',
  swath:1470, strips:[[-485,985]], sunlit:false, pixel:'1 km', km:1,
  interval:24, frequency:'Daily', cycle:'Mean at the equator', coverage:'Global',
  swathSource:wiki+'s3-slstr-instrument',
  swathNote:'The wide scan reaches farther to the right of the flight path. Each satellite averages one pass a day at the equator.'
}
const thermal = [
  {
    ...slstr, measures:['fire'], product:'SL_2_FRP',
    source:'https://metis.eumetsat.int/frp/',
    note:'Locate active fires by day or night and compare the heat they release in megawatts. A 1 km pixel can contain a much smaller fire. Clouds can hide it.'
  },
  {
    ...slstr, measures:['heat'], product:'SL_2_LST', coverage:'Global land',
    source:wiki+'slstr-products',
    note:'Compare how quickly cities and nearby fields cool at night. The reading is the temperature of the surface under clear skies. Air temperatures can differ.'
  }
]

const gedi = {
  alias:'ISS International Space Station laser vegetation', wmo:'iss_gedi', launch:'2018-12-05',
  agencies:{ NASA:nasa('gedi') }, sensor:'GEDI', instrument:'Global Ecosystem Dynamics Investigation', tech:'Lidar',
  sunlit:false, pixel:'25 m', km:0.025, swath:4.2, strips:undefined, pointing:6, coverage:'51.6° S to 51.6° N',
  swathSource:'https://gedi.umd.edu/mission/technology/', reference:'https://gedi.umd.edu/data/products/',
  swathNote:'GEDI can aim about 6° off track. Its eight laser tracks span 4.2 km. Each track samples 25 m spots about 60 m apart, with gaps between them.'
}

const variants = {
  sentinel_3a:thermal, sentinel_3b:thermal,
  geo_kompsat_2b: {
    measures:['aerosol'], pixel:'3.5 × 8 km', product:'GEMS L2 AOD',
    source:nier+'cntnts/60/outputs/aerosol.do',
    note:'Aerosol optical depth tells you how much light airborne particles block. Follow dust or smoke across the region. The amount near the ground depends on the height of the layer.'
  },
  noaa_21: [{
    measures:['lights'], tech:'Low-light', product:'VJ246A1_NRT', frequency:'Nightly', interval:24,
    pixel:'≈ 460 m', km:0.464, nightOnly:true, cycle:'Night pass', coverage:'Global land',
    data:earthdata+'VJ246A1_NRT', provider:'NASA Earthdata', source:laads+'VJ246A1_NRT',
    note:'Night lights can reveal power outages and changes in cities. Clouds, moonlight and snow also affect brightness. Grid points are 15 arcseconds apart, about 460 m at the equator.'
  }, {
    measures:['aerosol'], tech:'Optical', product:'AERDB_L2_VIIRS_NOAA21_NRT', frequency:'Daily', interval:24,
    pixel:'6 km', km:6, sunlit:true, cycle:'Daylight swath', coverage:'Global',
    data:earthdata+'AERDB_L2_VIIRS_NOAA21_NRT', provider:'NASA Earthdata', source:laads+'AERDB_L2_VIIRS_NOAA21',
    note:'Follow smoke, dust and haze around the world from day to day. Aerosol optical depth tells you how much light the particles block between the ground and space. Clouds leave gaps. The 6 km pixels are directly below the satellite and grow toward the edge of the swath.'
  }],
  nisar: {
    measures:['deformation'], product:'NISAR_L2_GUNW_V1', pixel:'80 m', km:0.08,
    source:'https://nisar-docs.asf.alaska.edu/gunw/',
    note:'Each file compares two passes 12 days apart and shows how far the ground moved toward or away from the satellite, for example after an earthquake or above a drained aquifer.'
  },
  iss: [{
    measures:['heat','drought'], sensor:'ECOSTRESS', instrument:'ECOsystem Spaceborne Thermal Radiometer Experiment on Space Station',
    agencies: { NASA: nasa('ecostress'), JPL: 'https://ecostress.jpl.nasa.gov/' }, wmo:'iss_ecostress',
    tech:'Thermal', launch:'2018-06-29', swath:400, strips:undefined, sunlit:false, pixel:'70 m', km:0.07,
    swathNote:'ECOSTRESS only takes images where a scan is scheduled.',
    product:'ECO_L2T_LSTE', data:earthdata+'ECO_L2T_LSTE', reference:nasa('ecostress'),
    source:'https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/documents/ECOL2_User_Guide_V3.pdf',
    swathSource:'https://ecostress.jpl.nasa.gov/downloads/atbd/ECOSTRESS_L1_ATBD_Geolocation_2018-03-08.pdf',
    note:'ECOSTRESS measures how hot the ground and plants are. The station passes at a different local time on each visit, so you can compare morning, afternoon and night. The launch date is the instrument’s.'
  }, {
    ...gedi, measures:['canopy','forest','height'], product:'GEDI02_A', data:earthdata+'GEDI02_A',
    source:'https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/documents/GEDI02_User_Guide_V3.pdf',
    note:'Measure tree height from the time it takes laser light to return from the treetops and the ground.'
  }, {
    ...gedi, measures:['biomass','forest'], product:'GEDI_L4A_AGB_Density_V3_2508', data:earthdata+'GEDI_L4A_AGB_Density_V3_2508',
    source:'https://daac.ornl.gov/GEDI/guides/GEDI_L4A_AGB_Density_V3.html',
    note:'Models use laser measurements and field plots to estimate aboveground forest biomass in metric tons per hectare. Each estimate comes with its uncertainty.'
  }],
  meteosat_12: {
    measures:['fire'], product:'LSA-509 MTFRPPIXEL', provider:'LSA SAF', pixel:'1 km', km:1,
    data:'https://lsa-saf.eumetsat.int/en/data/products/fire-products/mtfrp/',
    source:'https://lsa-saf.eumetsat.int/en/news/news/release-of-mtg-fire-radiative-power-product-as-demonstration/',
    note:'The 10-minute steps show how a large fire grows and fades through the day. This is a demonstration product. Its checks are not finished and files can be missing. The 1 km pixels are directly below the satellite and grow toward the edge of the view.'
  },
  gosat_gw: {
    measures:['soil','drought'], product:'GOSAT-GW_AMSR3_L2_SMC', pixel:'50 km', km:50, coverage:'Global land',
    data:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html', source:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html',
    note:'The map shows how wet the soil is near the surface. The method does not work near coasts, large lakes and dense forest.'
  },
  sentinel_5p: [{
    measures:['air'], product:'L2__NO2___', pixel:'3.5 × 5.5 km', km:5.5, source:wiki+'s5p-products',
    note:'TROPOMI measures nitrogen dioxide through the lower atmosphere. Estimating street-level concentrations requires a separate model.'
  }, {
    measures:['aerosol'], product:'L2__AER_AI', pixel:'3.5 × 5.5 km', km:5.5, source:wiki+'s5p-products',
    note:'The aerosol index shows where smoke, desert dust or volcanic ash absorbs ultraviolet light, even above clouds. It is not an amount. A high layer gives a stronger signal than the same smoke near the ground.'
  }],
  pace: {
    measures:['aerosol'], product:'PACE_OCI_L2_AER_UAA', pixel:'8.4 km', km:8.4, coverage:'Global',
    data:earthdata+'PACE_OCI_L2_AER_UAA', source:'https://oceandata.sci.gsfc.nasa.gov/files/atbd/atbd-obdaac-aerosol-UAA.pdf#page=20',
    note:'See how much light particles in the air block, how large they are and how strongly they absorb. This helps to tell smoke from dust. Values within a day use early weather data and can change in the final files.'
  },
  landsat_9: {
    measures:['heat'], sensor:'TIRS-2', instrument:'Thermal Infrared Sensor 2', tech:'Thermal',
    product:'LC09 Level-2 ST', pixel:'100 m', km:0.1,
    source:'https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature',
    note:'Compare the surface temperature of a city with the surrounding countryside. Landsat measures heat at 100 m and reports it on a 30 m grid. Processing also uses reflected sunlight, so this product needs daylight.'
  }
}

// The files with the phase of the signal, for ground movement only.
for (const id of ['sentinel_1a','sentinel_1b','sentinel_1c','sentinel_1d']) variants[id] = {
  measures:['deformation'], product:'IW SLC', pixel:'5 × 20 m', km:0.02,
  note:'Two images of the same place, taken on different days, show how far the ground moved, for example after an earthquake or above a mine. Both must come from the same track. The resolution applies before any averaging.'
}
const [lights, haze] = variants.noaa_21
variants.noaa_20 = [
  { ...lights, product:'VJ146A1_NRT', data:earthdata+'VJ146A1_NRT', source:laads+'VJ146A1_NRT' },
  { ...haze, product:'AERDB_L2_VIIRS_NOAA20_NRT', data:earthdata+'AERDB_L2_VIIRS_NOAA20_NRT', source:laads+'AERDB_L2_VIIRS_NOAA20' }
]
variants.landsat_8 = { ...variants.landsat_9, sensor:'TIRS', instrument:'Thermal Infrared Sensor', product:'LC08 Level-2 ST' }

// One satellite can offer different products with independent footprints.
export const products = missions.flatMap(m => {
  const extra = variants[m.id] || []
  return [m, ...(Array.isArray(extra) ? extra : [extra]).map(product => ({...m,...product}))]
})
export const productKey = m => m.commercial || missions.includes(m) ? m.id : m.id + ':' + m.product
export const rowKey = m => m.family || m.id
export const swath = m => m.commercial ? 'Varies by scene' : m.monthly ? 'No swath' : m.area ? m.coverage : m.geo ? 'Full disk' : m.nadir ? 'Track only' : m.spots ? m.pixel + ' spots' : m.swath.toLocaleString('en-US') + ' km'
export const lighting = m => m.nightOnly ? 'Night only' : m.sunlit ? 'Daylight' : 'Day and night'
