import { date } from './missions.js'
import { copernicusMap, radarLayer } from './archives.js'

// What each product contains and where to get it. Keys match productKey() in
// missions.js. Years, versions, sizes and DOIs come from the archives, checked
// on 1 January 2027. "from" and "to" are the first and last day with data, and
// "to" is set only when no more are expected or when files arrive in batches.
// "gap" holds the days or months between which there are no data. "hours" is the
// delay after the observation, from the provider or measured on the files of
// several days between October and December 2026. What a provider does not state
// is left out.
const firms = 'https://firms.modaps.eosdis.nasa.gov/'
const fires = firms + 'data/active_fire/'
const earthdata = name => [['Search Earthdata', 'https://search.earthdata.nasa.gov/search?q=' + name]]
const fireMap = p => firms + 'map/' + (p ? `#d:24hrs;@${p.lon.toFixed(2)},${p.lat.toFixed(2)},8.0z` : '')
const sentiwiki = 'https://sentiwiki.copernicus.eu/web/'
const tropomi = 'https://mpc-vdaf.tropomi.eu/'

// Layers of the Copernicus Browser, each with a zoom that shows an image.
const chlorophyll = ['S3OLCIL2_WATER', '2_WATER_CHL_OC4ME', 7], warmth = ['S3SLSTRL2_CDAS', 'LST', 7], hotspots = ['S3SLSTR_CDAS', 'F1_VISUALIZED', 7]
const gas = (name, layer = name) => copernicusMap([`S5_${name}_CDAS`, layer + '_VISUALIZED', 6])
const views = { crops: '3_NDVI', snow: '8-NDSI', water: '7-NDWI', burn: '3-WILDFIRES' }
const sentinel2 = (p, day, key) => copernicusMap(['S2_L2A_CDAS', views[key] || '1_TRUE_COLOR', 11])(p, day)

// NASA Worldview opens at the place with yesterday's map, because today's is not complete.
const worldview = craft => p => {
  const query = new URLSearchParams({ l: `VIIRS_${craft}_AOD_Deep_Blue_Land_Ocean,Coastlines_15m,VIIRS_${craft}_CorrectedReflectance_TrueColor`, t: new Date(Date.now() - 864e5).toISOString().slice(0, 10) })
  if (p) query.set('v', [p.lon - 15, p.lat - 8, p.lon + 15, p.lat + 8].map(v => v.toFixed(2)))
  return 'https://worldview.earthdata.nasa.gov/?' + decodeURIComponent(query)
}

// Terms of use in a few words, with the page that has the full text.
const terms = {
  nasa: ['Free for any use, NASA asks for a citation', 'https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-use-guidance'],
  copernicus: ['Free for any use, name Copernicus as the source', 'https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice'],
  usgs: ['Free for any use, USGS asks to be named as the source', 'https://www.usgs.gov/faqs/are-there-any-restrictions-use-or-redistribution-landsat-data'],
  noaa: ['Free for any use', 'https://registry.opendata.aws/noaa-goes/'],
  jma: ['Free for any use, from JMA through NOAA', 'https://registry.opendata.aws/noaa-himawari/'],
  eumetsat: ['CC BY 4.0 for the images on the hour. Those in between are free for research and teaching, after one hour for any use, but must not be passed on.', 'https://www-cdn.eumetsat.int/files/2026-01/45173%20-%20Data_Policy.pdf'],
  lsasaf: ['CC BY 4.0', 'https://lsa-saf.eumetsat.int/en/data/'],
  esa: ['Free, name ESA as the source', 'https://earth.esa.int/eogateway/documents/20142/1564626/Terms-and-Conditions-for-the-use-of-ESA-Data.pdf'],
  jaxa: ['Free for any peaceful use, name JAXA as the source, notify JAXA before commercial use', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html'],
  palsar: ['Free, name JAXA as the owner', 'https://doi.org/10.5067/PAFUZQHBZF3A'],
  nies: ['Free for any peaceful use, name JAXA/NIES/MOE', 'https://www.nies.go.jp/soc/en/documents/datapolicy/'],
  nier: ['Free, name NIER as the source', 'https://nesc.nier.go.kr/en/html/cntnts/84/etc/policy.do'],
  carbonmapper: ['Non-commercial use only, name Carbon Mapper as the source', 'https://carbonmapper.org/terms']
}

const python = ['Python']
const gis = ['Map software', ...python]
const table = ['Spreadsheet', ...gis]
const gems = {
  kind: 'Map', level: 2, format: 'NetCDF', opens: python, account: 'None', terms: terms.nier,
  files: [['Open NIER downloads', 'https://nesc.nier.go.kr/en/html/datasvc/index.do']],
  map: () => 'https://nesc.nier.go.kr/en/html/satellite/viewer/index.do'
}
const landsatFiles = [['Open EarthExplorer', 'https://earthexplorer.usgs.gov/'], ['About the copy at Microsoft', 'https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2']]
// Band numbers of each sensor, under the names that the archives use.
const landsatBands = { green: 3, red: 4, nir08: 5, swir16: 6, swir22: 7 }, olderBands = { green: 2, red: 3, nir08: 4, swir16: 5, swir22: 7 }

const records = {
  tanager_1: {
    kind: 'Image', level: 3, gives: 'Planet operates Tanager. Carbon Mapper makes these plume images and emission estimates free for non-commercial use. In the portal, choose Planet Tanager under Instrument.',
    format: 'GeoTIFF, CSV, GeoJSON', opens: table, account: 'None', accountNote: 'Accept the portal terms to view data. An account is needed for the API.',
    hours: 720, arrives: '30 days', from: '2024-09-19', terms: terms.carbonmapper, files: [['Open Carbon Mapper', 'https://data.carbonmapper.org/']]
  },
  geo_kompsat_2b: {
    ...gems, version: '4.0.1', gives: 'Maps show the amount of nitrogen dioxide in the lower atmosphere. Choose Data, Level 2 and Tropospheric NO2.',
    validation: 'https://amt.copernicus.org/articles/17/6315/2024/'
  },
  'geo_kompsat_2b:GEMS L2 AOD': {
    ...gems, version: '2.1.0', gives: 'Maps of aerosol optical depth, which tells you how much light the particles in the air block. Choose Data, Level 2 and Aerosol Optical Depth (443 nm).',
    validation: 'https://link.springer.com/article/10.1007/s44408-025-00030-0'
  },
  noaa_21: {
    kind: 'Points', level: 2, gives: 'Each row is one detected fire, with its coordinates, time, brightness and radiative power.',
    format: 'CSV, Shapefile, KML', opens: table, account: 'None', hours: 3, arrives: 'Within 3 hours', size: '5 MB per day, worldwide',
    from: '2023-03-01', recent: 'Past 7 days. The FIRMS archive starts on 1 March 2023.', version: '2', doi: '10.5067/FIRMS/VIIRS/VJ214IMGT_NRT.002', terms: terms.nasa, map: fireMap,
    files: [['Last 24 hours', fires + 'noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_24h.csv'], ['Last 7 days', fires + 'noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_7d.csv'], ['Older fires', firms + 'download/']],
    validation: 'https://viirsland.gsfc.nasa.gov/Val/Fire_Val.html'
  },
  'noaa_21:VJ246A1_NRT': {
    kind: 'Map', level: 3, gives: 'Nightly maps show lights from cities, roads and fishing fleets. For older nights, choose NOAA-20 or VJ246A2, which is corrected for moonlight and starts on 10 February 2023.',
    format: 'HDF5', opens: python, account: 'Free', hours: 24, arrives: 'About 4 hours after the day ends in UTC', size: 'About 50 MB per tile',
    recent: 'Past week only', version: '2', doi: '10.5067/VIIRS/VJ246A1_NRT.002', terms: terms.nasa,
    files: earthdata('VJ246A1_NRT'), search: { archive: 'nasa', id: 'VJ246A1_NRT' }
  },
  'noaa_21:AERDB_L2_VIIRS_NOAA21': {
    kind: 'Map', level: 2, gives: 'Each pixel shows the aerosol optical depth over land or sea and the likely type, such as dust or smoke.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 2, arrives: '2 hours for early files, 12 hours for final ones', size: '8 MB',
    from: '2023-02-10', version: '2.1', doi: '10.5067/VIIRS/AERDB_L2_VIIRS_NOAA21.021', terms: terms.nasa,
    files: earthdata('AERDB_L2_VIIRS_NOAA21'), map: worldview('NOAA21'),
    search: { archive: 'nasa', id: 'AERDB_L2_VIIRS_NOAA21', early: 'AERDB_L2_VIIRS_NOAA21_NRT', version: '2.1' }
  },
  sentinel_5p: {
    kind: 'Map', level: 2, gives: 'Each pixel shows the average methane concentration in the column of air above it. Use only pixels with a qa_value above 0.5.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: '1 hour for early files, 2 days for final ones', size: '4 MB early, 50 MB final',
    from: '2018-04-30', version: '3 (2 before 8 November 2026)', doi: [['10.57780/esa-1208800', 'version 3'], ['10.5270/S5P-3lcdqiv', 'version 2']], terms: terms.copernicus, ee: 'COPERNICUS/S5P/OFFL/L3_CH4',
    files: earthdata('S5P_L2__CH4____HiR'), map: gas('CH4'), validation: tropomi + 'index.php/methane',
    search: { archive: 'nasa', id: 'S5P_L2__CH4____HiR', early: 'S5P_L2__CH4____HiR_NRT' }
  },
  'sentinel_5p:L2__NO2___': {
    kind: 'Map', level: 2, gives: 'Each pixel shows how much nitrogen dioxide is in the lower atmosphere above it. Use only pixels with a qa_value above 0.75.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: '1 hour for early files, 8 days for final ones', size: '60 MB early, 620 MB final',
    from: '2018-05-01', version: '3 (2 before 8 November 2026)', doi: [['10.57780/esa-7a0a44c', 'version 3'], ['10.5270/S5P-9bnp8q8', 'version 2']], terms: terms.copernicus, ee: 'COPERNICUS/S5P/OFFL/L3_NO2',
    files: earthdata('S5P_L2__NO2____HiR'), map: gas('NO2'), validation: tropomi + 'index.php/nitrogen-dioxide',
    search: { archive: 'nasa', id: 'S5P_L2__NO2____HiR', early: 'S5P_L2__NO2____HiR_NRT' }
  },
  'sentinel_5p:L2__AER_AI': {
    kind: 'Map', level: 2, gives: 'Each pixel shows the ultraviolet aerosol index. Clearly positive values point to smoke, dust or ash. Use only pixels with a qa_value above 0.8.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: '1 hour for early files, 2 days for final ones', size: '25 MB early, 240 MB final',
    from: '2018-04-30', version: '3 (2 before 8 November 2026)', doi: [['10.57780/esa-2713cc0', 'version 3'], ['10.5270/S5P-3dgz66p', 'version 2']], terms: terms.copernicus, ee: 'COPERNICUS/S5P/OFFL/L3_AER_AI',
    files: earthdata('S5P_L2__AER_AI_HiR'), map: gas('AER_AI', 'AER_AI_340_AND_380'), validation: tropomi,
    search: { archive: 'nasa', id: 'S5P_L2__AER_AI_HiR', early: 'S5P_L2__AER_AI_HiR_NRT' }
  },
  oco_2: {
    kind: 'Points', level: 2, gives: 'Each daily file contains corrected carbon dioxide measurements along the satellite’s tracks worldwide. Use only those with xco2_quality_flag 0.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1220, arrives: '5 to 10 weeks', size: '60 MB per day',
    from: '2014-09-06', version: '11.3r from 2024, 11.2r before', doi: [['10.5067/C4OENLFCYVSA', '11.3r'], ['10.5067/70K2B2W8MNGY', '11.2r']], terms: terms.nasa,
    files: earthdata('OCO2_L2_Lite_FP'), id: ['NASA product ID', 'OCO2_L2_Lite_FP'], validation: 'https://ocov2.jpl.nasa.gov/science/validation/'
  },
  goes_19: {
    kind: 'Map', level: 2, gives: 'Maps of the fires in the Americas with their temperature and radiative power, updated every 10 minutes.',
    format: 'NetCDF', opens: python, account: 'None', hours: 1, arrives: 'Within minutes', size: '2 MB',
    from: '2024-10-17', doi: '10.7289/V5X065CR', terms: terms.noaa, ee: 'NOAA/GOES/19/FDCF',
    files: [['Open archive', 'https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-FDCF/']], map: fireMap,
    id: ['Folder at Amazon', 's3://noaa-goes19/ABI-L2-FDCF/']
  },
  gosat_2: {
    kind: 'Points', level: 2, gives: 'Methane and carbon dioxide measurements for individual spots about 9.7 km across.',
    format: 'HDF5', opens: python, account: 'Free', from: '2019-03', terms: terms.nies,
    files: [['Open product archive', 'https://prdct.gosat-2.nies.go.jp/']]
  },
  aqua: {
    kind: 'Points', level: 2, gives: 'Each row is one detected fire, with its coordinates, time, brightness and radiative power. Older files also hold fires from Terra. The satellite column says which is which.',
    format: 'CSV, Shapefile, KML', opens: table, account: 'None', hours: 3, arrives: 'Within 3 hours', size: '1 MB per day, worldwide',
    from: '2002-07-04', recent: 'Past 7 days. The FIRMS archive has Aqua fires since 4 July 2002.', version: '6.1', doi: '10.5067/FIRMS/MODIS/MCD14DL.NRT.0061', terms: terms.nasa, ee: 'FIRMS', map: fireMap,
    files: [['Last 24 hours', fires + 'modis-c6.1/csv/MODIS_C6_1_Global_24h.csv'], ['Last 7 days', fires + 'modis-c6.1/csv/MODIS_C6_1_Global_7d.csv'], ['Older fires', firms + 'download/']]
  },
  sentinel_2c: {
    kind: 'Image', level: 2, gives: 'Images in 12 visible and infrared bands, corrected for haze.',
    format: 'GeoTIFF or JPEG 2000', opens: gis, account: 'None', accountNote: 'Not needed for direct downloads', hours: 3, arrives: 'About 3 hours', size: '160 MB for the color image',
    from: '2024-10-29', doi: '10.5270/S2_-znk9xsj', terms: terms.copernicus, ee: 'COPERNICUS/S2_SR_HARMONIZED', series: ['HLSS30_VI', '30 m pixels'],
    files: [['Open Copernicus Browser', sentinel2]], validation: sentiwiki + 'document-library',
    search: { archive: 'sentinel2', id: 'sentinel-2-c1-l2a', platform: 'sentinel-2c', bands: [['visual', 'True color']], numbers: { green: 3, red: 4, nir: 8, swir16: 11, swir22: 12 } }
  },
  sentinel_1c: {
    kind: 'Image', level: 1, gives: 'Radar images that show how strongly the ground reflects, even at night or through clouds. Most images of sea ice use a wider mode, with EW in the file name. They cover 400 km with a resolution of about 90 m.',
    format: 'SAFE with GeoTIFF', opens: ['SNAP', ...gis], account: 'Free', hours: 3, arrives: 'About 3 hours', size: 'About 1.8 GB',
    from: '2025-02-12', terms: terms.copernicus, ee: 'COPERNICUS/S1_GRD',
    files: [['Open Copernicus Browser', copernicusMap(radarLayer())]], validation: sentiwiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-1', name: 'S1C_IW_GRDH', layer: radarLayer }
  },
  landsat_9: {
    kind: 'Image', level: 2, gives: 'Images in seven visible and infrared bands, corrected for haze.',
    format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for single bands below', hours: 72, arrives: '1 to 4 days at USGS, about a week in the copy that “Find files” searches', size: '100 MB per band',
    from: '2021-10-31', version: 'Collection 2', doi: '10.5066/P9OGBGM6', terms: terms.usgs, ee: 'LANDSAT/LC09/C02/T1_L2', series: 'HLSL30_VI',
    files: landsatFiles, search: { archive: 'landsat', id: 'landsat-c2-l2', platform: 'landsat-9', bands: [], numbers: landsatBands }
  },
  'landsat_9:LC09 Level-2 ST': {
    kind: 'Map', level: 2, gives: 'A map of how hot the ground surface was when Landsat passed over. Clouds look cold. The QA_PIXEL band marks them.',
    format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for single bands below', hours: 72, arrives: '1 to 4 days at USGS, about a week in the copy that “Find files” searches', size: '85 MB',
    from: '2021-10-31', version: 'Collection 2', doi: '10.5066/P9OGBGM6', terms: terms.usgs, ee: 'LANDSAT/LC09/C02/T1_L2',
    files: landsatFiles, search: { archive: 'landsat', id: 'landsat-c2-l2', platform: 'landsat-9', bands: [['lwir11', 'Temperature']] }
  },
  gpm_core_observatory: {
    kind: 'Map', level: 2, gives: 'Vertical profiles of rain and snow along the path of the radar.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 24, arrives: 'About 1 day', size: '360 MB per orbit',
    from: '2014-03-08', version: '8', doi: '10.5067/GPM/DPR/GPM/2A/08', terms: terms.nasa,
    files: earthdata('GPM_2ADPR'), search: { archive: 'nasa', id: 'GPM_2ADPR', version: '08', line: true }, validation: 'https://gpm.nasa.gov/science/ground-validation'
  },
  smap: {
    kind: 'Map', level: 2, gives: 'Maps of moisture in the top layer of soil, with one value per 36 km grid cell.',
    format: 'HDF5', opens: python, account: 'Free', hours: 12, arrives: 'About 12 hours', size: '2 MB',
    from: '2015-03-31', version: '9', doi: '10.5067/K7Y2D8QQVZ4L', terms: terms.nasa, series: 'SPL3SMP',
    files: earthdata('SPL2SMP'), search: { archive: 'nasa', id: 'SPL2SMP' }
  },
  sentinel_3b: {
    kind: 'Map', level: 2, gives: 'Maps of ocean color, chlorophyll and particles suspended in the water.',
    format: 'SAFE with NetCDF', opens: ['SNAP', ...python], account: 'Free', hours: 2, arrives: '2 hours for early files, about 30 hours for final ones', size: 'About 150 MB',
    from: '2018-05-14', terms: terms.copernicus, files: [['Open Copernicus Browser', copernicusMap(chlorophyll)]], validation: sentiwiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_OL_2_WFR', layer: chlorophyll }
  },
  'sentinel_3b:SL_2_FRP': {
    kind: 'Points', level: 2, gives: 'For each detected hot spot, the file gives its coordinates and the power it radiates in megawatts.',
    format: 'SAFE with NetCDF', opens: python, account: 'Free', hours: 2, arrives: '2 hours for early files, about 34 hours for final ones', size: 'About 1 MB',
    from: '2020-08-08', terms: terms.copernicus, files: [['Open Copernicus Browser', copernicusMap(hotspots)]], validation: sentiwiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_SL_2_FRP', layer: hotspots }
  },
  'sentinel_3b:SL_2_LST': {
    kind: 'Map', level: 2, gives: 'Maps of land surface temperature in kelvins, with uncertainty and cloud flags.',
    format: 'SAFE with NetCDF', opens: ['SNAP', ...python], account: 'Free', hours: 2, arrives: '2 hours for early files, about 34 hours for final ones', size: 'About 60 MB',
    from: '2018-05-09', terms: terms.copernicus, files: [['Open Copernicus Browser', copernicusMap(warmth)]], validation: sentiwiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_SL_2_LST', layer: warmth }
  },
  'iss:GEDI02_A': {
    kind: 'Points', level: 2, gives: 'Each laser spot has ground elevation and a set of heights through the canopy. Use only spots with l2a_quality_flag_rel3 equal to 1.',
    format: 'HDF5', opens: python, account: 'Free', arrives: 'In batches, months after the measurement', size: '870 MB',
    from: '2019-04-18', to: '2026-06-11', gap: ['2023-03-17', '2024-04-25'], version: '3', doi: '10.5067/GEDI/GEDI02_A.003', terms: terms.nasa, ee: ['LARSE/GEDI/GEDI02_A_002_MONTHLY', 'version 2'],
    files: earthdata('GEDI02_A'), search: { archive: 'nasa', id: 'GEDI02_A', version: '003', line: true }
  },
  'iss:GEDI_L4A_AGB_Density_V3_2508': {
    kind: 'Points', level: 4, gives: 'Each laser spot has an estimate of aboveground biomass density and its standard error in metric tons per hectare. Use only spots with l4a_quality_flag_rel3 equal to 1.',
    format: 'HDF5', opens: python, account: 'Free', arrives: 'In batches, months after the measurement', size: '150 MB',
    from: '2019-04-04', to: '2025-07-10', gap: ['2023-03-17', '2024-04-25'], version: '3', doi: '10.3334/ORNLDAAC/2508', terms: terms.nasa, ee: ['LARSE/GEDI/GEDI04_A_002_MONTHLY', 'version 2.1'],
    files: earthdata('GEDI_L4A_AGB_Density_V3_2508'), search: { archive: 'nasa', id: 'GEDI_L4A_AGB_Density_V3_2508', line: true }
  },
  swot: {
    kind: 'Map', level: 2, gives: 'Maps of water levels and the area covered by water along rivers, lakes and coasts.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 101, arrives: '4 to 6 days', size: '50 MB',
    from: '2023-03-28', version: 'D', doi: '10.5067/SWOT-RASTER-D', terms: terms.nasa,
    files: earthdata('SWOT_L2_HR_Raster_100m_D'), search: { archive: 'nasa', id: 'SWOT_L2_HR_Raster_100m_D', scene: 'SWOT_L2_HR_Raster_100m_' }
  },
  icesat_2: {
    kind: 'Points', level: 3, gives: 'Ice surface heights every 20 m along the laser tracks.',
    format: 'HDF5', opens: python, account: 'Free', hours: 2000, arrives: '2 to 4 months, in batches', size: 'About 40 MB',
    from: '2018-10-14', version: '7', doi: '10.5067/ATLAS/ATL06.007', terms: terms.nasa,
    files: earthdata('ATL06'), search: { archive: 'nasa', id: 'ATL06', line: true }
  },
  pace: {
    kind: 'Map', level: 2, gives: 'Chlorophyll estimates and other measurements of ocean biology derived from water color.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: '3 hours for early files, 1 to 2 months for final ones', size: '10 MB',
    from: '2024-03-05', version: '3.2', doi: '10.5067/PACE/OCI/L2/OC_BGC/3.2', terms: terms.nasa,
    files: earthdata('PACE_OCI_L2_BGC'), search: { archive: 'nasa', id: 'PACE_OCI_L2_BGC', early: 'PACE_OCI_L2_BGC_NRT' }
  },
  'pace:PACE_OCI_L2_AER_UAA': {
    kind: 'Map', level: 2, gives: 'Each pixel shows the aerosol optical depth, the height of the layer and how strongly the particles absorb light.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 12, arrives: '12 hours for early files, 1 to 2 months for final ones', size: '1 MB',
    from: '2024-03-05', version: '3.1', doi: '10.5067/PACE/OCI/L2/AER_UAA/3.1', terms: terms.nasa,
    files: earthdata('PACE_OCI_L2_AER_UAA'), search: { archive: 'nasa', id: 'PACE_OCI_L2_AER_UAA', early: 'PACE_OCI_L2_AER_UAA_NRT' }
  },
  himawari_9: {
    kind: 'Image', level: 1, gives: 'Infrared images of Asia, Australia and the western Pacific every 10 minutes.',
    format: 'Himawari Standard Data', opens: python, account: 'None', hours: 1, arrives: 'About 12 minutes', size: '20 MB per band',
    from: '2022-10-28', terms: terms.jma, files: [['Open archive', 'https://noaa-himawari9.s3.amazonaws.com/index.html#AHI-L1b-FLDK/']],
    id: ['Folder at Amazon', 's3://noaa-himawari9/AHI-L1b-FLDK/'],
    map: () => 'https://www.jma.go.jp/bosai/map.html#contents=himawari&lang=en'
  },
  snpp: {
    kind: 'Points', level: 2, gives: 'Historical records of where and when VIIRS detected fires, including brightness and radiative power.',
    format: 'CSV, Shapefile, JSON', opens: table, account: 'Email', size: 'Depends on the area and period',
    from: '2012-01-20', to: '2026-11-02', version: '2', doi: [['10.5067/VIIRS/VNP14IMG.002', 'VNP14IMG, from which FIRMS makes the list']], terms: terms.nasa, ee: ['NASA/LANCE/SNPP_VIIRS/C2', 'from September 2023'],
    files: [['Request archive', firms + 'download/']], validation: 'https://viirsland.gsfc.nasa.gov/Val/Fire_Val.html'
  },
  landsat_7: {
    kind: 'Image', level: 2, gives: 'Images with 30 m pixels in visible and infrared light, corrected for haze.',
    format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for single bands below', size: '60 MB per band',
    from: '1999-05-28', to: '2024-01-19', version: 'Collection 2', doi: '10.5066/P9C7I13B', terms: terms.usgs, ee: 'LANDSAT/LE07/C02/T1_L2',
    files: landsatFiles, search: { archive: 'landsat', id: 'landsat-c2-l2', platform: 'landsat-7', bands: [], numbers: olderBands }
  },
  envisat: {
    kind: 'Map', level: 2, gives: 'Maps of ocean color, chlorophyll and particles suspended in the water.',
    format: 'NetCDF', opens: python, account: 'Free', size: '240 MB',
    from: '2002-05-17', to: '2012-04-08', version: '2022.0', doi: '10.5067/ENVISAT/MERIS/L2/FRS/OC/2022.0', terms: terms.nasa,
    files: earthdata('MERIS_L2_FRS_OC'), search: { archive: 'nasa', id: 'MERIS_L2_FRS_OC' }
  },
  alos: {
    kind: 'Image', level: 1, gives: 'Radar images that keep the phase of the signal, which you need to measure ground movement between two dates.',
    format: 'CEOS in a ZIP file', opens: python, account: 'Free', size: '0.4–1.3 GB',
    from: '2006-03-23', to: '2011-04-21', doi: '10.5067/PAFUZQHBZF3A', terms: terms.palsar,
    files: [['Open archive', 'https://search.asf.alaska.edu/#/?dataset=ALOS']], search: { archive: 'nasa', id: 'ALOS_PSR_L1.1', file: /\.zip$/ }
  },
  calipso: {
    kind: 'Points', level: 2, gives: 'Profiles from the ground up to about 30 km that show layers of smoke, dust and thin cloud.',
    format: 'HDF4', opens: python, account: 'Free', size: '150 MB',
    from: '2006-06-12', to: '2023-06-30', version: '5.00', doi: '10.5067/CALIOP/CALIPSO/CAL_LID_L2_05kmAPro-Standard-V5-00', terms: terms.nasa,
    files: earthdata('CAL_LID_L2_05kmAPro-Standard-V5-00'), search: { archive: 'nasa', id: 'CAL_LID_L2_05kmAPro-Standard-V5-00', line: true }
  },
  trmm: {
    kind: 'Map', level: 2, gives: 'Vertical profiles of rain along the path of the radar.',
    format: 'HDF5', opens: python, account: 'Free', size: '630 MB per orbit',
    from: '1997-12-07', to: '2015-04-01', version: '7', doi: '10.5067/GPM/PR/TRMM/2A/07', terms: terms.nasa,
    files: earthdata('GPM_2APR'), search: { archive: 'nasa', id: 'GPM_2APR', line: true }
  },
  icesat: {
    kind: 'Points', level: '1B', gives: 'Surface heights of laser spots about 65 m wide, one about every 170 m along the track.',
    format: 'HDF5', opens: python, account: 'Free', size: '2 MB',
    from: '2003-02-20', to: '2009-10-11', version: '34', doi: '10.5067/ICESAT/GLAS/DATA109', terms: terms.nasa,
    files: earthdata('GLAH06'), search: { archive: 'nasa', id: 'GLAH06', line: true }
  },
  nisar: {
    kind: 'Image', level: 2, gives: 'Radar images with the effect of hills already corrected. Each file covers an area of about 240 by 240 km.',
    format: 'HDF5', opens: python, account: 'Free', hours: 96, arrives: '2 to 6 days', size: '0.3 GB, up to 6 GB',
    from: '2025-09-27', version: '1', doi: '10.5067/NIL2GCOV-V1', terms: terms.nasa,
    files: [['Open NISAR archive', 'https://search.asf.alaska.edu/']], search: { archive: 'nasa', id: 'NISAR_L2_GCOV_V1' }
  },
  'nisar:NISAR_L2_GUNW_V1': {
    kind: 'Map', level: 2, gives: 'Maps of ground movement between two passes, measured along the radar’s line of sight.',
    format: 'HDF5', opens: python, account: 'Free', hours: 96, arrives: '2 to 6 days after the second pass', size: '2 GB',
    from: '2025-09-27', version: '1', doi: '10.5067/NIL2GUNW-V1', terms: terms.nasa,
    files: [['Open NISAR archive', 'https://search.asf.alaska.edu/']], search: { archive: 'nasa', id: 'NISAR_L2_GUNW_V1' }
  },
  iss: {
    kind: 'Map', level: 2, gives: 'Maps of extra methane in the air compared with the surroundings, with 60 m pixels.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 50, arrives: '1 to 4 days', size: '40 MB',
    from: '2022-08-10', version: '3', doi: '10.5067/EMIT/EMITL2BCH4ENH.003', terms: terms.nasa,
    files: earthdata('EMITL2BCH4ENH'), search: { archive: 'nasa', id: 'EMITL2BCH4ENH', version: '003', file: /_CH4ENH_[^/]*\.tif$/ }
  },
  'iss:ECO_L2T_LSTE': {
    kind: 'Map', level: 2, gives: 'Maps of surface temperature with 70 m pixels. The download below is the temperature layer. Clouds are included and look cold. The layer ending in cloud.tif marks them.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 91, arrives: '2 to 6 days, at times longer', size: '55 MB for all layers',
    from: '2018-07-09', version: '3', doi: '10.5067/ECOSTRESS/ECO_L2T_LSTE.003', terms: terms.nasa, ee: ['NASA/ECOSTRESS/L2T_LSTE/V2', 'version 2'], series: ['ECO_L2T_LSTE', 'version 2'],
    files: earthdata('ECO_L2T_LSTE'), search: { archive: 'nasa', id: 'ECO_L2T_LSTE', version: '003', file: /_LST\.tif$/ }
  },
  sentinel_6b: {
    kind: 'Points', level: 2, gives: 'Sea surface height, wave height and wind speed along the satellite’s track.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: '3 hours for early files, 3 to 8 weeks for final ones', size: '3 MB early, 6 MB final',
    from: '2026-07-16', version: 'G', doi: [['10.5067/S6BP4-2HSNT', 'final files, from 9 September 2026'], ['10.5067/S6BP4-2HSNR', 'early files']], terms: terms.copernicus,
    files: [...earthdata('JASON_CS_S6B_L2_ALT_HR_STD_OST_NTC_G'), ['Weekly maps since 1992', 'https://search.earthdata.nasa.gov/search?q=NASA_SSH_REF_SIMPLE_GRID_V11']],
    search: { archive: 'nasa', id: 'JASON_CS_S6B_L2_ALT_HR_STD_OST_NTC_G', early: 'JASON_CS_S6B_L2_ALT_HR_STD_OST_NRT_G', final: '2026-09-09', partly: true }
  },
  earthcare: {
    kind: 'Points', level: 2, gives: 'Profiles from the ground up to about 40 km that show layers of smoke, dust and thin cloud.',
    format: 'HDF5', opens: python, account: 'Free', hours: 2, arrives: 'About 2 hours', size: 'About 60 MB',
    from: '2024-07-25', version: 'BA to CB, depending on the date', doi: [['10.57780/eca-4644a1f', 'version BA'], ['10.57780/eca-e7e0502', 'version BB'], ['10.57780/eca-d00d438', 'version BC'], ['10.57780/esa-bcdae09', 'version BD. ESA lists none for CA and CB yet']], terms: terms.esa,
    files: [['Open ESA explorer', 'https://explorer.maap.eo.esa.int/']], search: { archive: 'maap', id: 'EarthCAREL2Validated_MAAP', asset: 'enclosure_h5', type: 'ATL_EBD_2A' }
  },
  meteosat_12: {
    kind: 'Image', level: 1, gives: 'Images of Europe, Africa and the Atlantic every 10 minutes, in 16 visible and infrared channels.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: 'About 15 minutes', size: '800 MB for all channels',
    from: '2024-09-24', terms: terms.eumetsat, files: [['Open EUMETSAT archive', 'https://data.eumetsat.int/product/EO:EUM:DAT:0662']], id: ['EUMETSAT product ID', 'EO:EUM:DAT:0662'], map: () => 'https://view.eumetsat.int/'
  },
  'meteosat_12:LSA-509 MTFRPPIXEL': {
    kind: 'Points', level: 2, gives: 'Coordinates, time and radiative power of each detected fire in Europe, Africa and the east of South America, every 10 minutes.',
    format: 'CSV or NetCDF. Before 24 March 2026 only the CSV lists the fires.', opens: table, account: 'Free', hours: 1, arrives: 'About 20 minutes', size: '2 MB',
    from: '2025-01', terms: terms.lsasaf, files: [['Open LSA SAF archive', 'https://datalsasaf.lsasvcs.ipma.pt/PRODUCTS/MTG/MTFRPPixel/NATIVE/']]
  },
  grace_fo: {
    kind: 'Map', level: 3, gives: 'Monthly maps of how much water and ice each region gained or lost, in centimeters of water. One file holds all months measured since April 2002. Some single months are missing.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1440, arrives: 'About 2 months', size: '50 MB',
    from: '2002-04', gap: ['2017-07', '2018-05'], version: 'RL06.3Mv04', doi: '10.5067/TEMSC-3JC634', terms: terms.nasa, ee: ['NASA/GRACE/MASS_GRIDS_V04/MASCON_CRI', 'until September 2024'],
    files: earthdata('TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4'), id: ['NASA product ID', 'TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4']
  },
  biomass: {
    kind: 'Image', level: 1, gives: 'Radar images of forests in four polarizations. Each file covers about 60 by 140 km.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 24, arrives: 'About 1 day', size: '110 MB',
    from: '2025-11-21', doi: '10.57780/bio-d739338', terms: terms.esa,
    files: [['Open ESA explorer', 'https://explorer.maap.eo.esa.int/']], search: { archive: 'maap', id: 'BiomassLevel1b', asset: 'enclosure_tiff' }
  },
  gosat_gw: {
    kind: 'Map', level: 2, gives: 'The share of the sea surface covered by ice, along each half orbit.',
    format: 'NetCDF', opens: python, account: 'Free', from: '2025-08-11', version: '1A', doi: '10.57746/EO.01hmt15y9kkfxqp0b2nbdgwzjk', terms: terms.jaxa,
    files: [['Sea ice data', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html'], ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
  },
  'gosat_gw:GOSAT-GW_AMSR3_L2_SMC': {
    kind: 'Map', level: 2, gives: 'Soil moisture near the surface in percent, along each half orbit.',
    format: 'NetCDF', opens: python, account: 'Free', from: '2025-08-11', version: '1A', doi: '10.57746/EO.01hmt1aaqvt5sez1zhm9ke0vb3', terms: terms.jaxa,
    files: [['Soil moisture data', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html'], ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
  },
  tempo: {
    kind: 'Map', level: 3, gives: 'Hourly maps of nitrogen dioxide in the lower atmosphere from Mexico to central Canada. NASA calls this version provisional.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: 'About 2½ hours',
    from: '2023-08-02', version: '4', doi: '10.5067/IS-40e/TEMPO/NO2_L3.004', terms: terms.nasa, ee: 'NASA/TEMPO/NO2_L3_V4',
    files: earthdata('TEMPO_NO2_L3'), search: { archive: 'nasa', id: 'TEMPO_NO2_L3', version: 'V04' }
  }
}

// Sister satellites deliver the same files under another name.
const like = (key, { search, ...changes }) => ({ ...records[key], ...changes, ...(search && { search: { ...records[key].search, ...search } }) })
const retired = { hours: undefined, arrives: undefined }
// USGS states 4 to 11 days for Landsat 8 and 3 for Landsat 9.
const later = { hours: 240, arrives: '4 to 14 days at USGS, 2 to 3 weeks in the copy that “Find files” searches' }
export const access = {
  ...records,
  tanager_2: like('tanager_1', { from: '2026-10' }),
  noaa_20: like('noaa_21', {
    from: '2018-04-01', recent: 'Past 7 days. The FIRMS archive starts on 1 April 2018.', doi: '10.5067/FIRMS/VIIRS/VJ114IMGT_NRT.002', ee: ['NASA/LANCE/NOAA20_VIIRS/C2', 'from October 2023'],
    files: [['Last 24 hours', fires + 'noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv'], ['Last 7 days', fires + 'noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_7d.csv'], ['Older fires', firms + 'download/']]
  }),
  'noaa_20:VJ146A1': like('noaa_21:VJ246A1_NRT', {
    gives: 'Nightly maps show lights from cities, roads and fishing fleets. VJ146A2 is corrected for moonlight and starts on 19 January 2018.',
    from: '2024-01-01', recent: undefined, doi: '10.5067/VIIRS/VJ146A1.002', arrives: 'About 8 hours after the day ends in UTC',
    files: earthdata('VJ146A1'), search: { id: 'VJ146A1' }
  }),
  // NASA delivers the early files of NOAA-20 in two versions at the moment.
  'noaa_20:AERDB_L2_VIIRS_NOAA20': like('noaa_21:AERDB_L2_VIIRS_NOAA21', {
    from: '2018-01-05', doi: '10.5067/VIIRS/AERDB_L2_VIIRS_NOAA20.021', files: earthdata('AERDB_L2_VIIRS_NOAA20'), map: worldview('NOAA20'),
    search: { id: 'AERDB_L2_VIIRS_NOAA20', early: 'AERDB_L2_VIIRS_NOAA20_NRT' }
  }),
  terra: like('snpp', { gives: 'Historical records of where and when MODIS on Terra and Aqua detected fires, including brightness and radiative power.', from: '2000-11-01', to: '2026-12-01', version: '6.1', doi: [['10.5067/FIRMS/MODIS/MCD14ML', 'NASA’s page behind this link is missing at the moment']], ee: 'FIRMS', validation: undefined }),
  sentinel_2a: like('sentinel_2c', { from: '2015-07-04', hours: 5, arrives: 'About 5 hours', search: { platform: 'sentinel-2a' } }),
  sentinel_2b: like('sentinel_2c', { from: '2017-03-17', search: { platform: 'sentinel-2b' } }),
  sentinel_1d: like('sentinel_1c', { from: '2026-03-17', search: { name: 'S1D_IW_GRDH' } }),
  sentinel_1a: like('sentinel_1c', { ...retired, from: '2014-10-03', to: '2026-06-29', search: { name: 'S1A_IW_GRDH' } }),
  sentinel_1b: like('sentinel_1c', { ...retired, from: '2016-09-26', to: '2021-12-23', search: { name: 'S1B_IW_GRDH' } }),
  landsat_5: like('landsat_7', { from: '1984-03-05', to: '2012-05-05', doi: '10.5066/P9IAXOVV', ee: 'LANDSAT/LT05/C02/T1_L2', search: { platform: 'landsat-5' } }),
  sentinel_3a: like('sentinel_3b', { from: '2016-04-25', search: { name: 'S3A_OL_2_WFR' } }),
  'sentinel_3a:SL_2_FRP': like('sentinel_3b:SL_2_FRP', { search: { name: 'S3A_SL_2_FRP' } }),
  'sentinel_3a:SL_2_LST': like('sentinel_3b:SL_2_LST', { from: '2016-04-19', search: { name: 'S3A_SL_2_LST' } }),
  landsat_8: like('landsat_9', { ...later, from: '2013-03-18', ee: 'LANDSAT/LC08/C02/T1_L2', search: { platform: 'landsat-8' } }),
  'landsat_8:LC08 Level-2 ST': like('landsat_9:LC09 Level-2 ST', { ...later, from: '2013-03-18', ee: 'LANDSAT/LC08/C02/T1_L2', search: { platform: 'landsat-8' } })
}

// Radar files that keep the phase of the signal.
for (const [letter, from, to] of [['a', '2014-10-04', '2026-06-29'], ['b', '2016-08-20', '2021-12-23'], ['c', '2025-01-18'], ['d', '2026-01-09']]) {
  access[`sentinel_1${letter}:IW SLC`] = like('sentinel_1c', {
    from, ...(to && { ...retired, to }), ee: undefined,
    gives: 'Radar images that keep the phase of the signal, which you need to measure ground movement between two dates.',
    opens: ['SNAP', ...python], size: '7–8 GB', search: { name: `S1${letter.toUpperCase()}_IW_SLC` }
  })
}

// SNAP is the only program here that few people know.
const software = { SNAP: 'SNAP (free from ESA)' }
export const opensWith = a => a.opens.map(name => software[name] || name).join(', ')
export const accountText = { None: 'Not needed', Free: 'Free account', Email: 'Email code or free account' }
// Names under which scripts find the same product. "ee" has a note if Google holds
// an older version or fewer years.
const catalogs = {
  nasa: 'NASA product ID', sentinel2: 'Collection at Earth Search', landsat: 'Collection at Planetary Computer',
  maap: 'Collection at ESA MAAP', copernicus: 'Copernicus file names start with'
}
export const identifiers = ({ search, id, ee }) => [
  ...(search ? [[catalogs[search.archive], search.name || search.id]] : id ? [id] : []),
  ...(search?.early ? [['Early files', search.early]] : []), ...(ee ? [[['Google Earth Engine', ...[ee].flat().slice(1)].join(', '), [ee].flat()[0]]] : [])
]
// The usual index for a topic is made of two bands.
const indexes = {
  crops: ['vegetation index NDVI', 'red', 'nir'], snow: ['snow index NDSI', 'green', 'swir16'],
  water: ['water index NDWI', 'green', 'nir'], burn: ['burn index NBR', 'nir', 'swir22']
}
const light = { green: 'green', red: 'red', nir: 'near infrared', nir08: 'near infrared', swir16: 'shortwave infrared', swir22: 'shortwave infrared' }
export function indexFor({ search }, key) {
  const numbers = search?.numbers
  if (!numbers) return
  const [name, ...pair] = indexes[key] || indexes.crops
  const bands = pair.map(start => Object.keys(numbers).find(band => band.startsWith(start)))
  const [first, second] = bands.map(band => `${numbers[band]} (${light[band]})`)
  return { text: `The ${name} needs bands ${first} and ${second}.`, bands: [...search.bands, ...bands.map(band => [band, `Band ${numbers[band]}, ${light[band]}`])] }
}
export const dois = a => Array.isArray(a.doi) ? a.doi : a.doi ? [[a.doi]] : []
export const years = a => a.recent || (a.from && (a.to ? date(a.from) + ' to ' + date(a.to) : 'Since ' + date(a.from)) + (a.gap ? `, none from ${date(a.gap[0])} to ${date(a.gap[1])}` : ''))
// The same in a few words for the card.
export const since = ({ from, to, recent }) => from ? (to ? date(from.slice(0, 7)) + ' to ' : 'since ') + date((to || from).slice(0, 7)) : recent ? 'past week only' : ''

const values = key => [...new Set(Object.values(access).flatMap(a => a[key]))].filter(Boolean)
export const dataFields = key => {
  const test = check => (m, value) => Boolean(access[key(m)]) && check(access[key(m)], value)
  return [
    ['kind', 'Data type', [['Image', 'Images'], ['Map', 'Maps'], ['Points', 'Point data']], test((a, v) => a.kind === v)],
    ['opens', 'Software', values('opens').map(v => [v, software[v] || v]), test((a, v) => a.opens.includes(v))],
    ['account', 'Sign-up for download', [['None', 'Not needed']], test((a, v) => a.account === v)],
    ['hours', 'Typical delay', [[1, 'Within 1 hour'], [3, 'Within 3 hours'], [24, 'Within 1 day'], [168, 'Within 1 week']], test((a, v) => a.hours <= Number(v))]
  ]
}
