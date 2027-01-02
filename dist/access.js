import { date } from './missions.js'
import { firms, wiki, searchEarthdata, landsatFiles, landsatBands, terms, python, gis, table, alike, earthdataRecord as nasa } from './sources.js'
import { copernicusMap, radarLayer } from './archives.js'
import { legacyAccess } from './legacy-access.js'

// What each product contains and where to get it. Keys match productKey() in
// missions.js. Years, versions, sizes and DOIs come from the archives, checked
// on 1 January 2027. "from" and "to" are the first and last day with data, and
// "to" is set only when no more are expected or when files arrive in batches.
// "gap" holds the days or months between which there are no data. "hours" is the
// delay after the observation, from the provider or measured on the files of
// several days between October and December 2026. What a provider does not state
// is left out.
const fires = firms + 'data/active_fire/'
const fireMap = p => firms + 'map/' + (p ? `#d:24hrs;@${p.lon.toFixed(2)},${p.lat.toFixed(2)},8.0z` : '')
const tropomi = 'https://mpc-vdaf.tropomi.eu/'

// Layers of the Copernicus Browser, each with a zoom that shows an image.
const chlorophyll = ['S3OLCIL2_WATER', '2_WATER_CHL_OC4ME', 7], warmth = ['S3SLSTRL2_CDAS', 'LST', 7], hotspots = ['S3SLSTR_CDAS', 'F1_VISUALIZED', 7], seaWarmth = ['S3SLSTR_CDAS', 'S8_VISUALIZED', 7]
const gas = (name, layer = name) => copernicusMap([`S5_${name}_CDAS`, layer + '_VISUALIZED', 6])
const views = { crops: '3_NDVI', snow: '8-NDSI', water: '7-NDWI', burn: '3-WILDFIRES' }
const sentinel2 = (p, day, key) => copernicusMap(['S2_L2A_CDAS', views[key] || '1_TRUE_COLOR', 11])(p, day)

// NASA Worldview opens at the place with yesterday's map, because today's is not complete.
const worldview = craft => p => {
  const query = new URLSearchParams({ l: `VIIRS_${craft}_AOD_Deep_Blue_Land_Ocean,Coastlines_15m,VIIRS_${craft}_CorrectedReflectance_TrueColor`, t: new Date(Date.now() - 864e5).toISOString().slice(0, 10) })
  if (p) query.set('v', [p.lon - 15, p.lat - 8, p.lon + 15, p.lat + 8].map(v => v.toFixed(2)))
  return 'https://worldview.earthdata.nasa.gov/?' + decodeURIComponent(query)
}

const gems = {
  kind: 'Map', level: 2, format: 'NetCDF', opens: python, account: 'None', terms: terms.nier,
  files: [['Open NIER downloads', 'https://nesc.nier.go.kr/en/html/datasvc/index.do']],
  map: () => 'https://nesc.nier.go.kr/en/html/satellite/viewer/index.do'
}
const records = {
  tanager_1: {
    kind: 'Image', level: 3, gives: 'Images of single plumes, with estimates of how much gas is released. The company Planet operates Tanager, and Carbon Mapper offers the images free for non-commercial use. In the portal, choose Planet Tanager under Instrument.',
    format: 'GeoTIFF, CSV, GeoJSON', opens: table, account: 'None', accountNote: 'Accept the portal terms to view data. An account is needed for the API.',
    hours: 720, arrives: '30 days', from: '2024-09-19', terms: terms.carbonmapper, files: [['Open Carbon Mapper', 'https://data.carbonmapper.org/']]
  },
  geo_kompsat_2b: {
    ...gems, version: '4.0.1', gives: 'Maps show the amount of nitrogen dioxide in the lower atmosphere. On the GEMS website, choose Data, Level 2 and Tropospheric NO2.',
    validation: 'https://amt.copernicus.org/articles/17/6315/2024/'
  },
  'geo_kompsat_2b:GEMS L2 AOD': {
    ...gems, version: '2.1.0', gives: 'Maps of aerosol optical depth, which tells you how much light the particles in the air block. On the GEMS website, choose Data, Level 2 and Aerosol Optical Depth (443 nm).',
    validation: 'https://link.springer.com/article/10.1007/s44408-025-00030-0'
  },
  noaa_21: {
    kind: 'Points', level: 2, gives: 'Each row is one detected fire, with its coordinates, time, brightness and radiative power.',
    format: 'CSV, Shapefile, KML', opens: table, account: 'None', hours: 3, arrives: 'Within 3 hours', size: '5 MB per day, worldwide',
    from: '2023-03-01', recent: 'Past 7 days. FIRMS, NASA’s fire archive, starts on 1 March 2023.', version: '2', doi: '10.5067/FIRMS/VIIRS/VJ214IMGT_NRT.002', terms: terms.nasa, map: fireMap,
    files: [['Last 24 hours', fires + 'noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_24h.csv'], ['Last 7 days', fires + 'noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_7d.csv'], ['Older fires', firms + 'download/']],
    validation: 'https://viirsland.gsfc.nasa.gov/Val/Fire_Val.html'
  },
  'noaa_21:VJ246A1_NRT': {
    kind: 'Map', level: 3, gives: 'Nightly maps show lights from cities, roads and fishing fleets. For older nights, choose NOAA-20 or VJ246A2. VJ246A2 is corrected for moonlight and starts on 10 February 2023.',
    format: 'HDF5', opens: python, account: 'Free', hours: 24, arrives: 'About 4 hours after the day ends in UTC', size: 'About 50 MB per tile',
    recent: 'Past week only', version: '2', doi: '10.5067/VIIRS/VJ246A1_NRT.002', terms: terms.nasa,
    files: searchEarthdata('VJ246A1_NRT'), search: { archive: 'nasa', id: 'VJ246A1_NRT' }
  },
  'noaa_21:AERDB_L2_VIIRS_NOAA21': {
    kind: 'Map', level: 2, gives: 'Each pixel shows the aerosol optical depth over land or sea and the likely type, such as dust or smoke.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 2, arrives: '2 hours for early files, 12 hours for final ones', size: '8 MB',
    from: '2023-02-10', version: '2.1', doi: '10.5067/VIIRS/AERDB_L2_VIIRS_NOAA21.021', terms: terms.nasa,
    files: searchEarthdata('AERDB_L2_VIIRS_NOAA21'), map: worldview('NOAA21'),
    search: { archive: 'nasa', id: 'AERDB_L2_VIIRS_NOAA21', early: 'AERDB_L2_VIIRS_NOAA21_NRT', version: '2.1' }
  },
  sentinel_5p: {
    kind: 'Map', level: 2, gives: 'Each pixel shows the average methane concentration in the column of air above it. Use only pixels with a qa_value above 0.5.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: '1 hour for early files, 2 days for final ones', size: '4 MB early, 50 MB final',
    from: '2018-04-30', version: '3 (2 before 8 November 2026)', doi: [['10.57780/esa-1208800', 'version 3'], ['10.5270/S5P-3lcdqiv', 'version 2']], terms: terms.copernicus, ee: 'COPERNICUS/S5P/OFFL/L3_CH4',
    files: searchEarthdata('S5P_L2__CH4____HiR'), map: gas('CH4'), validation: tropomi + 'index.php/methane',
    search: { archive: 'nasa', id: 'S5P_L2__CH4____HiR', early: 'S5P_L2__CH4____HiR_NRT' }
  },
  'sentinel_5p:L2__NO2___': {
    kind: 'Map', level: 2, gives: 'Each pixel shows how much nitrogen dioxide is in the lower atmosphere above it. Use only pixels with a qa_value above 0.75.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: '1 hour for early files, 8 days for final ones', size: '60 MB early, 620 MB final',
    from: '2018-05-01', version: '3 (2 before 8 November 2026)', doi: [['10.57780/esa-7a0a44c', 'version 3'], ['10.5270/S5P-9bnp8q8', 'version 2']], terms: terms.copernicus, ee: 'COPERNICUS/S5P/OFFL/L3_NO2',
    files: searchEarthdata('S5P_L2__NO2____HiR'), map: gas('NO2'), validation: tropomi + 'index.php/nitrogen-dioxide',
    search: { archive: 'nasa', id: 'S5P_L2__NO2____HiR', early: 'S5P_L2__NO2____HiR_NRT' }
  },
  'sentinel_5p:L2__AER_AI': {
    kind: 'Map', level: 2, gives: 'Each pixel shows the ultraviolet aerosol index. Clearly positive values point to smoke, dust or ash. Use only pixels with a qa_value above 0.8.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: '1 hour for early files, 2 days for final ones', size: '25 MB early, 240 MB final',
    from: '2018-04-30', version: '3 (2 before 8 November 2026)', doi: [['10.57780/esa-2713cc0', 'version 3'], ['10.5270/S5P-3dgz66p', 'version 2']], terms: terms.copernicus, ee: 'COPERNICUS/S5P/OFFL/L3_AER_AI',
    files: searchEarthdata('S5P_L2__AER_AI_HiR'), map: gas('AER_AI', 'AER_AI_340_AND_380'), validation: tropomi,
    search: { archive: 'nasa', id: 'S5P_L2__AER_AI_HiR', early: 'S5P_L2__AER_AI_HiR_NRT' }
  },
  oco_2: {
    kind: 'Points', level: 2, gives: 'Each daily file contains carbon dioxide measurements along the satellite’s tracks worldwide, corrected for known errors. Use only those with xco2_quality_flag 0.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1220, arrives: '5 to 10 weeks', size: '60 MB per day',
    from: '2014-09-06', version: '11.3r from 2024, 11.2r before', doi: [['10.5067/C4OENLFCYVSA', '11.3r'], ['10.5067/70K2B2W8MNGY', '11.2r']], terms: terms.nasa,
    files: searchEarthdata('OCO2_L2_Lite_FP'), id: ['NASA product ID', 'OCO2_L2_Lite_FP'], validation: 'https://ocov2.jpl.nasa.gov/science/validation/'
  },
  goes_19: {
    kind: 'Map', level: 2, gives: 'Maps of the fires in the Americas with their radiative power, updated every 10 minutes. Use only mask codes 10, 11, 30 and 31, because the others contain many false alarms.',
    format: 'NetCDF', opens: python, account: 'None', hours: 1, arrives: 'Within minutes', size: '2 MB',
    from: '2024-10-17', doi: '10.7289/V5X065CR', terms: terms.noaa, ee: 'NOAA/GOES/19/FDCF',
    files: [['Open archive', 'https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-FDCF/']], map: fireMap,
    id: ['Folder at Amazon', 's3://noaa-goes19/ABI-L2-FDCF/']
  },
  gosat_2: {
    kind: 'Points', level: 2, gives: 'Methane and carbon dioxide measurements for single spots.',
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
    files: [['Open Copernicus Browser', sentinel2]], validation: wiki + 'document-library',
    search: { archive: 'sentinel2', id: 'sentinel-2-c1-l2a', platform: 'sentinel-2c', bands: [['visual', 'True color']], numbers: { green: 3, red: 4, nir: 8, swir16: 11, swir22: 12 } }
  },
  sentinel_1c: {
    kind: 'Image', level: 1, gives: 'Radar images that show how strongly the ground reflects the radar waves, even at night or through clouds. For sea ice, look for the wider images with EW in the file name.',
    format: 'SAFE with GeoTIFF', opens: ['SNAP', ...gis], account: 'Free', hours: 3, arrives: 'About 3 hours', size: 'About 1.8 GB',
    from: '2025-02-12', terms: terms.copernicus, ee: 'COPERNICUS/S1_GRD',
    files: [['Open Copernicus Browser', copernicusMap(radarLayer())]], validation: wiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-1', name: 'S1C_IW_GRDH', layer: radarLayer }
  },
  landsat_9: {
    kind: 'Image', level: 2, gives: 'Images in seven visible and infrared bands, corrected for haze.',
    format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for single bands below', hours: 72, arrives: '1 to 4 days at USGS, about a week in “Find files”', size: '100 MB per band',
    from: '2021-10-31', version: 'Collection 2', doi: '10.5066/P9OGBGM6', terms: terms.usgs, ee: 'LANDSAT/LC09/C02/T1_L2', series: 'HLSL30_VI',
    files: landsatFiles, search: { archive: 'landsat', id: 'landsat-c2-l2', platform: 'landsat-9', bands: [], numbers: landsatBands }
  },
  'landsat_9:LC09 Level-2 ST': {
    kind: 'Map', level: 2, gives: 'A map of how hot the ground surface was when Landsat passed over. Clouds look cold. The QA_PIXEL band marks them.',
    format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for single bands below', hours: 72, arrives: '1 to 4 days at USGS, about a week in “Find files”', size: '85 MB',
    from: '2021-10-31', version: 'Collection 2', doi: '10.5066/P9OGBGM6', terms: terms.usgs, ee: 'LANDSAT/LC09/C02/T1_L2',
    files: landsatFiles, search: { archive: 'landsat', id: 'landsat-c2-l2', platform: 'landsat-9', bands: [['lwir11', 'Temperature']] }
  },
  gpm_core_observatory: {
    kind: 'Map', level: 2, gives: 'Vertical profiles of rain and snow along the path of the radar.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 24, arrives: 'About 1 day', size: '360 MB per orbit',
    from: '2014-03-08', version: '8', doi: '10.5067/GPM/DPR/GPM/2A/08', terms: terms.nasa,
    files: searchEarthdata('GPM_2ADPR'), search: { archive: 'nasa', id: 'GPM_2ADPR', version: '08', line: true }, validation: 'https://gpm.nasa.gov/science/ground-validation'
  },
  smap: {
    kind: 'Map', level: 2, gives: 'Maps of moisture in the top layer of soil, with one value per 36 km grid cell.',
    format: 'HDF5', opens: python, account: 'Free', hours: 12, arrives: 'About 12 hours', size: '2 MB',
    from: '2015-03-31', version: '9', doi: '10.5067/K7Y2D8QQVZ4L', terms: terms.nasa, series: 'SPL3SMP',
    files: searchEarthdata('SPL2SMP'), search: { archive: 'nasa', id: 'SPL2SMP' }
  },
  sentinel_3b: {
    kind: 'Map', level: 2, gives: 'Maps of ocean color, chlorophyll and particles suspended in the water.',
    format: 'SAFE with NetCDF', opens: ['SNAP', ...python], account: 'Free', hours: 2, arrives: '2 hours for early files, about 30 hours for final ones', size: 'About 150 MB',
    from: '2018-05-14', terms: terms.copernicus, files: [['Open Copernicus Browser', copernicusMap(chlorophyll)]], validation: wiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_OL_2_WFR', layer: chlorophyll }
  },
  'sentinel_3b:SL_2_FRP': {
    kind: 'Points', level: 2, gives: 'For each detected hot spot, the file gives its coordinates and the power it radiates in megawatts.',
    format: 'SAFE with NetCDF', opens: python, account: 'Free', hours: 2, arrives: '2 hours for early files, about 34 hours for final ones', size: 'About 1 MB',
    from: '2020-08-08', terms: terms.copernicus, files: [['Open Copernicus Browser', copernicusMap(hotspots)]], validation: wiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_SL_2_FRP', layer: hotspots }
  },
  'sentinel_3b:SL_2_LST': {
    kind: 'Map', level: 2, gives: 'Maps of land surface temperature in kelvins, with uncertainty and cloud flags.',
    format: 'SAFE with NetCDF', opens: ['SNAP', ...python], account: 'Free', hours: 2, arrives: '2 hours for early files, about 34 hours for final ones', size: 'About 60 MB',
    from: '2018-05-09', terms: terms.copernicus, files: [['Open Copernicus Browser', copernicusMap(warmth)]], validation: wiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_SL_2_LST', layer: warmth }
  },
  'iss:GEDI02_A': {
    kind: 'Points', level: 2, gives: 'For each laser spot, the file gives the height of the ground, of the treetops and of several levels in between. Use only spots with l2a_quality_flag_rel3 equal to 1.',
    format: 'HDF5', opens: python, account: 'Free', arrives: 'In batches, months after the measurement', size: '870 MB',
    from: '2019-04-18', to: '2026-06-11', gap: ['2023-03-17', '2024-04-25'], version: '3', doi: '10.5067/GEDI/GEDI02_A.003', terms: terms.nasa, ee: ['LARSE/GEDI/GEDI02_A_002_MONTHLY', 'version 2'],
    files: searchEarthdata('GEDI02_A'), search: { archive: 'nasa', id: 'GEDI02_A', version: '003', line: true }
  },
  'iss:GEDI_L4A_AGB_Density_V3_2508': {
    kind: 'Points', level: 4, gives: 'Each laser spot has an estimate of aboveground biomass density and its standard error in metric tons per hectare. Use only spots with l4a_quality_flag_rel3 equal to 1.',
    format: 'HDF5', opens: python, account: 'Free', arrives: 'In batches, months after the measurement', size: '150 MB',
    from: '2019-04-04', to: '2025-07-10', gap: ['2023-03-17', '2024-04-25'], version: '3', doi: '10.3334/ORNLDAAC/2508', terms: terms.nasa, ee: ['LARSE/GEDI/GEDI04_A_002_MONTHLY', 'version 2.1'],
    files: searchEarthdata('GEDI_L4A_AGB_Density_V3_2508'), search: { archive: 'nasa', id: 'GEDI_L4A_AGB_Density_V3_2508', line: true }
  },
  swot: {
    kind: 'Map', level: 2, gives: 'Maps of water levels and the area covered by water along rivers, lakes and coasts.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 101, arrives: '4 to 6 days', size: '50 MB',
    from: '2023-03-28', version: 'D', doi: '10.5067/SWOT-RASTER-D', terms: terms.nasa,
    files: searchEarthdata('SWOT_L2_HR_Raster_100m_D'), search: { archive: 'nasa', id: 'SWOT_L2_HR_Raster_100m_D', scene: 'SWOT_L2_HR_Raster_100m_' }
  },
  icesat_2: {
    kind: 'Points', level: 3, gives: 'Ice surface heights every 20 m along the laser tracks.',
    format: 'HDF5', opens: python, account: 'Free', hours: 2000, arrives: '2 to 4 months, in batches', size: 'About 40 MB',
    from: '2018-10-14', version: '7', doi: '10.5067/ATLAS/ATL06.007', terms: terms.nasa,
    files: searchEarthdata('ATL06'), search: { archive: 'nasa', id: 'ATL06', line: true }
  },
  pace: {
    kind: 'Map', level: 2, gives: 'Chlorophyll estimates and other measurements of ocean biology derived from water color.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: '3 hours for early files, 1 to 2 months for final ones', size: '10 MB',
    from: '2024-03-05', version: '3.2', doi: '10.5067/PACE/OCI/L2/OC_BGC/3.2', terms: terms.nasa,
    files: searchEarthdata('PACE_OCI_L2_BGC'), search: { archive: 'nasa', id: 'PACE_OCI_L2_BGC', early: 'PACE_OCI_L2_BGC_NRT' }
  },
  'pace:PACE_OCI_L2_AER_UAA': {
    kind: 'Map', level: 2, gives: 'Each pixel shows the aerosol optical depth, the height of the layer and how strongly the particles absorb light.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 12, arrives: '12 hours for early files, 1 to 2 months for final ones', size: '1 MB',
    from: '2024-03-05', version: '3.1', doi: '10.5067/PACE/OCI/L2/AER_UAA/3.1', terms: terms.nasa,
    files: searchEarthdata('PACE_OCI_L2_AER_UAA'), search: { archive: 'nasa', id: 'PACE_OCI_L2_AER_UAA', early: 'PACE_OCI_L2_AER_UAA_NRT' }
  },
  himawari_9: {
    kind: 'Image', level: 1, gives: 'Infrared images of Asia, Australia and the western Pacific every 10 minutes.',
    format: 'Himawari Standard Data', opens: python, account: 'None', hours: 1, arrives: 'About 12 minutes', size: '20 MB per band',
    from: '2022-10-28', terms: terms.jma, files: [['Open archive', 'https://noaa-himawari9.s3.amazonaws.com/index.html#AHI-L1b-FLDK/']],
    id: ['Folder at Amazon', 's3://noaa-himawari9/AHI-L1b-FLDK/'],
    map: () => 'https://www.jma.go.jp/bosai/map.html#contents=himawari&lang=en'
  },
  nisar: {
    kind: 'Image', level: 2, gives: 'Radar images with the effect of hills already corrected. Each file covers an area of about 240 by 240 km.',
    format: 'HDF5', opens: python, account: 'Free', hours: 96, arrives: '2 to 6 days', size: '0.3 to 6 GB',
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
    files: searchEarthdata('EMITL2BCH4ENH'), search: { archive: 'nasa', id: 'EMITL2BCH4ENH', version: '003', file: /_CH4ENH_[^/]*\.tif$/ }
  },
  'iss:ECO_L2T_LSTE': {
    kind: 'Map', level: 2, gives: 'Maps of surface temperature with 70 m pixels. The download below is the temperature layer. Clouds are included and look cold. The layer ending in cloud.tif marks them.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 91, arrives: '2 to 6 days. Nothing new since 21 December 2026, when a cooling fault on the Space Station switched ECOSTRESS off.', size: '55 MB for all layers',
    from: '2018-07-09', version: '3', doi: '10.5067/ECOSTRESS/ECO_L2T_LSTE.003', terms: terms.nasa, ee: ['NASA/ECOSTRESS/L2T_LSTE/V2', 'version 2'], series: ['ECO_L2T_LSTE', 'version 2'],
    files: searchEarthdata('ECO_L2T_LSTE'), search: { archive: 'nasa', id: 'ECO_L2T_LSTE', version: '003', file: /_LST\.tif$/ }
  },
  sentinel_6b: {
    kind: 'Points', level: 2, gives: 'Sea surface height, wave height and wind speed along the satellite’s track.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: '3 hours for early files, 3 to 8 weeks for final ones', size: '3 MB early, 6 MB final',
    from: '2026-07-16', version: 'G', doi: [['10.5067/S6BP4-2HSNT', 'final files, from 9 September 2026'], ['10.5067/S6BP4-2HSNR', 'early files']], terms: terms.copernicus,
    files: [...searchEarthdata('JASON_CS_S6B_L2_ALT_HR_STD_OST_NTC_G'), ['Weekly maps since 1992', 'https://search.earthdata.nasa.gov/search?q=NASA_SSH_REF_SIMPLE_GRID_V11']],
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
    format: 'CSV or NetCDF. For dates before 24 March 2026, choose CSV, because the NetCDF files do not list the fires.', opens: table, account: 'Free', hours: 1, arrives: 'About 20 minutes', size: '2 MB',
    from: '2025-01', terms: terms.lsasaf, files: [['Open LSA SAF archive', 'https://datalsasaf.lsasvcs.ipma.pt/PRODUCTS/MTG/MTFRPPixel/NATIVE/']]
  },
  grace_fo: {
    kind: 'Map', level: 3, gives: 'Monthly maps of how much water and ice each region gained or lost, in centimeters of water. One file holds all months measured since April 2002. Some single months are missing.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1440, arrives: 'About 2 months', size: '50 MB',
    from: '2002-04', gap: ['2017-07', '2018-05'], version: 'RL06.3Mv04', doi: '10.5067/TEMSC-3JC634', terms: terms.nasa, ee: ['NASA/GRACE/MASS_GRIDS_V04/MASCON_CRI', 'until September 2024'],
    files: searchEarthdata('TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4'), id: ['NASA product ID', 'TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4']
  },
  biomass: {
    kind: 'Image', level: 1, gives: 'Four radar images of each forest scene. They differ in whether the waves swing horizontally or vertically when they are sent and when they are received. Each file covers about 60 by 140 km.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 24, arrives: 'About 1 day', size: '110 MB',
    from: '2025-11-21', doi: '10.57780/bio-d739338', terms: terms.esa,
    files: [['Open ESA explorer', 'https://explorer.maap.eo.esa.int/']], search: { archive: 'maap', id: 'BiomassLevel1b', asset: 'enclosure_tiff' }
  },
  gcom_w: nasa('AMSR2-REMSS-L3U-v8.2', {
    kind: 'Map', level: 3, gives: 'Daily world maps of sea surface temperature in kelvins, one for the day and one for the night.',
    hours: 60, arrives: '2 to 3 days for early files, about 5 days for final ones', size: '5 MB per day',
    from: '2012-07-02', gap: ['2013-05-10', '2013-05-13'], version: '8.2', doi: [['10.5067/GHAM2-3UR82', 'final files'], ['10.5067/GHAM2-3TR82', 'early files']], search: { early: 'AMSR2-REMSS-L3U_RT-v8.2' }
  }),
  gosat_gw: {
    kind: 'Map', level: 2, gives: 'The share of the sea surface covered by ice, along each half orbit. The University of Bremen makes daily maps from the same sensor, as GeoTIFF and without an account.',
    format: 'NetCDF', opens: python, account: 'Free', from: '2025-08-11', version: '1A', doi: '10.57746/EO.01hmt15y9kkfxqp0b2nbdgwzjk', terms: terms.jaxa,
    files: [['Sea ice data', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html'], ['Daily maps from Bremen', 'https://data.seaice.uni-bremen.de/amsr3/asi_daygrid_swath/'], ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
  },
  'gosat_gw:GOSAT-GW_AMSR3_L2_SMC': {
    kind: 'Map', level: 2, gives: 'The share of water in the top layer of soil, in percent of its volume, along each half orbit.',
    format: 'NetCDF', opens: python, account: 'Free', from: '2025-08-11', version: '1A', doi: '10.57746/EO.01hmt1aaqvt5sez1zhm9ke0vb3', terms: [terms.jaxa[0], 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html'],
    files: [['Soil moisture data', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html'], ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
  },
  tempo: {
    kind: 'Map', level: 3, gives: 'Hourly maps of nitrogen dioxide in the lower atmosphere from Mexico to central Canada. NASA calls this product provisional, because its checks are not finished.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: 'About 2½ hours',
    from: '2023-08-02', version: '4', doi: '10.5067/IS-40e/TEMPO/NO2_L3.004', terms: terms.nasa, ee: 'NASA/TEMPO/NO2_L3_V4',
    files: searchEarthdata('TEMPO_NO2_L3'), search: { archive: 'nasa', id: 'TEMPO_NO2_L3', version: 'V04' }
  }
}

// Further NASA products have much in common, so each entry names only the rest.
const eumetsat = (product, record) => ({
  level: 2, format: 'NetCDF', opens: python, account: 'Free', terms: terms.metop,
  files: [['Open EUMETSAT archive', 'https://data.eumetsat.int/product/' + product]], id: ['EUMETSAT product ID', product], ...record
})
const amsr3 = (name, doi, gives) => ({
  kind: 'Map', level: 2, gives, format: 'NetCDF', opens: python, account: 'Free', from: '2025-08-11', version: '1A', doi: '10.57746/EO.' + doi, terms: [terms.jaxa[0], 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_' + name + '.html'],
  files: [['Product page', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_' + name + '.html'], ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
})
const amsr2 = (name, version, doi, gives, ...files) => ({
  ...amsr3(name, doi, gives), format: 'HDF5', from: '2012-07-02', version, terms: [terms.jaxa[0], 'https://eolp.jaxa.jp/GCOM-W_AMSR2_L2_' + name + '.html'],
  files: [['Product page', 'https://eolp.jaxa.jp/GCOM-W_AMSR2_L2_' + name + '.html'], ...files, ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
})
const grid = { kind: 'Map', level: 3 }
Object.assign(records, {
  'noaa_20:VJ113A1': nasa('VJ113A1', {
    ...grid, gives: 'Maps of the vegetation indices NDVI and EVI on a 500 m grid, with the day on which each pixel was seen.',
    format: 'HDF5', hours: 392, arrives: 'About 8 hours after the 16 days end', size: '3.5 MB per tile',
    from: '2018-01-01', version: '2', doi: '10.5067/VIIRS/VJ113A1.002', series: 'VJ113A1', validation: 'https://viirsland.gsfc.nasa.gov/Val/VI_Val.html'
  }),
  'noaa_20:VJ115A2H': nasa('VJ115A2H', {
    kind: 'Map', level: 4, gives: 'Maps of leaf area index and of the share of sunlight that plants absorb (FPAR), with an uncertainty for each pixel.',
    format: 'HDF5', hours: 200, arrives: 'About 8 hours after the 8 days end', size: '0.3 MB per tile',
    from: '2018-01-01', version: '2', doi: '10.5067/VIIRS/VJ115A2H.002', series: 'VJ115A2H', validation: 'https://viirsland.gsfc.nasa.gov/Val/LAI_Fpar_Val.html'
  }),
  'noaa_20:VJ110A1': nasa('VJ110A1', {
    ...grid, gives: 'Daily maps of snow on a 375 m grid. Clouds, night and water have their own codes.',
    format: 'HDF5', hours: 31, arrives: 'About 7 hours after the day ends in UTC', size: '0.3 MB per tile',
    from: '2018-01-05', version: '2', doi: '10.5067/UAJGR7WVWDDI', ee: 'NASA/VIIRS/002/VJ110A1', series: 'VJ110A1'
  }),
  'noaa_20:VJ164A1': nasa('VJ164A1', {
    ...grid, gives: 'One map per month with the day on which each pixel burned and how uncertain that day is.',
    format: 'HDF4', hours: 1500, arrives: 'About 5 weeks after the month ends', size: '0.1 MB per tile',
    from: '2018-02-01', version: '2', doi: '10.5067/VIIRS/VJ164A1.002', search: { file: /\.hdf$/ }
  }),
  'noaa_20:VIIRS_N20-STAR-L2P-v2.80': nasa('VIIRS_N20-STAR-L2P-v2.80', {
    kind: 'Map', gives: 'Maps of sea surface temperature in kelvins, with a quality level for each pixel. One file covers 10 minutes of flight.',
    hours: 2, arrives: 'About 1½ hours', size: '55 MB', from: '2018-01-05', version: '2.80', doi: '10.5067/GHV20-2PO28',
    validation: 'https://www.star.nesdis.noaa.gov/sod/sst/squam/'
  }),
  'noaa_20:OMPS_N20_NMTO3_L2': nasa('OMPS_N20_NMTO3_L2', {
    kind: 'Map', gives: 'The total amount of ozone above each pixel, in Dobson units.',
    format: 'HDF5', hours: 7, arrives: 'About 6 hours', size: '100 MB per orbit', from: '2018-01-16', version: '2', doi: '10.5067/T4BRYY6L5HFD'
  }),
  'noaa_20:SNDRJ1IML2CCPRET': nasa('SNDRJ1IML2CCPRET', {
    kind: 'Points', gives: 'Profiles of temperature, water vapor and several gases at up to 100 heights, each with its uncertainty.',
    hours: 1400, arrives: '1 to 3 months, in monthly batches', size: '20 MB', from: '2018-02-17', version: '2', doi: '10.5067/LESQUBLWS18H'
  }),
  'noaa_20:FLASH_TISA_NOAA20': nasa('FLASH_TISA_NOAA20', {
    ...grid, gives: 'Daily world maps of reflected sunlight, of the heat that leaves Earth and of the radiation at the ground.',
    hours: 84, arrives: 'About 3½ days', size: '200 MB', from: '2024-01-01', version: '1A', doi: '10.5067/NOAA20/CERES/FLASH_TISA_L3.001A', search: undefined, id: ['NASA product ID', 'FLASH_TISA_NOAA20']
  }),
  'aqua:MYD13Q1': nasa('MYD13Q1', {
    ...grid, gives: 'Maps of the vegetation indices NDVI and EVI on a 250 m grid, with the day on which each pixel was seen.',
    format: 'HDF4', hours: 448, arrives: 'About 3 days after the 16 days end', size: '5 MB per tile',
    from: '2002-07-04', version: '6.1', doi: '10.5067/MODIS/MYD13Q1.061', ee: 'MODIS/061/MYD13Q1', series: 'MYD13Q1', search: { version: '061', file: /\.hdf$/ },
    validation: 'https://modis-land.gsfc.nasa.gov/MODLAND_val.html'
  }),
  'aqua:MYD11A1': nasa('MYD11A1', {
    ...grid, gives: 'Daily maps of land surface temperature on a 1 km grid, with the time and the angle of each view.',
    format: 'HDF4', hours: 43, arrives: 'About 19 hours after the day ends in UTC', size: '0.5 MB per tile',
    from: '2002-07-04', version: '6.1', doi: '10.5067/MODIS/MYD11A1.061', ee: 'MODIS/061/MYD11A1', series: 'MYD11A1', search: { version: '061', file: /\.hdf$/ },
    validation: 'https://modis-land.gsfc.nasa.gov/MODLAND_val.html'
  }),
  'aqua:MYD16A2GF': nasa('MYD16A2GF', {
    kind: 'Map', level: 4, gives: 'Maps of evapotranspiration, which is the water that soil and plants give off, in kilograms per square meter over 8 days. The last map of a year covers 5 or 6 days.',
    format: 'HDF4', arrives: 'Once a year, in February', size: '1 MB per tile',
    from: '2002-07-04', to: '2025-12-27', version: '6.1', doi: '10.5067/MODIS/MYD16A2GF.061', search: { version: '061', file: /\.hdf$/ },
    validation: 'https://modis-land.gsfc.nasa.gov/MODLAND_val.html'
  }),
  'sentinel_3b:SL_2_WST': {
    kind: 'Map', level: 2, gives: 'Maps of sea surface temperature in kelvins, with a quality level for each pixel.',
    format: 'SAFE with NetCDF', opens: ['SNAP', ...python], account: 'Free', hours: 1, arrives: 'About 1 hour for early files, longer for final ones', size: '20–40 MB early, 600 MB per orbit final',
    from: '2019-03-12', terms: terms.copernicus, files: [['Open Copernicus Browser', copernicusMap(seaWarmth)]], validation: 'https://metis.eumetsat.int/sst/',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_SL_2_WST', layer: seaWarmth }
  },
  'sentinel_3b:SR_2_WAT': {
    kind: 'Points', level: 2, gives: 'Sea surface height, wave height and wind speed about every 300 m along the track.',
    format: 'SAFE with NetCDF', opens: python, account: 'Free', hours: 1.2, arrives: 'About 1 hour for early files, 1 to 2 days for those that “Find files” lists', size: '45–60 MB',
    from: '2018-05-08', terms: terms.copernicus, files: [['Open Copernicus Browser', 'https://browser.dataspace.copernicus.eu/']], validation: wiki + 'document-library',
    search: { archive: 'copernicus', id: 'SENTINEL-3', name: 'S3B_SR_2_WAT', line: true }
  },
  'sentinel_5p:L2__CO____': alike(records.sentinel_5p, {
    gives: 'Each pixel shows the total amount of carbon monoxide above it. Use only pixels with a qa_value above 0.5.',
    size: '23 MB early, 220 MB final', doi: [['10.57780/esa-02298c4', 'version 3'], ['10.5270/S5P-bj3nry0', 'version 2']], ee: 'COPERNICUS/S5P/OFFL/L3_CO',
    files: searchEarthdata('S5P_L2__CO_____HiR'), map: gas('CO'), validation: tropomi + 'index.php/carbon-monoxide', search: { id: 'S5P_L2__CO_____HiR', early: 'S5P_L2__CO_____HiR_NRT' }
  }),
  'sentinel_5p:L2__SO2___': alike(records.sentinel_5p, {
    gives: 'Each pixel shows the total amount of sulfur dioxide above it. Use only pixels with a qa_value above 0.5.',
    size: '115 MB early, 1.1 GB final', doi: [['10.57780/esa-2efbc88', 'version 3'], ['10.5270/S5P-74eidii', 'version 2']], ee: 'COPERNICUS/S5P/OFFL/L3_SO2',
    files: searchEarthdata('S5P_L2__SO2____HiR'), map: gas('SO2'), validation: tropomi + 'index.php/sulphur-dioxide', search: { id: 'S5P_L2__SO2____HiR', early: 'S5P_L2__SO2____HiR_NRT' }
  }),
  'sentinel_5p:L2__HCHO__': alike(records.sentinel_5p, {
    gives: 'Each pixel shows the amount of formaldehyde in the lower atmosphere above it. Use only pixels with a qa_value above 0.5.',
    size: '80 MB early, 730 MB final', from: '2018-05-07', doi: [['10.57780/esa-d399888', 'version 3'], ['10.5270/S5P-vg1i7t0', 'version 2']], ee: 'COPERNICUS/S5P/OFFL/L3_HCHO',
    files: searchEarthdata('S5P_L2__HCHO___HiR'), map: gas('HCHO'), validation: tropomi + 'index.php/formaldehyde', search: { id: 'S5P_L2__HCHO___HiR', early: 'S5P_L2__HCHO___HiR_NRT' }
  }),
  'sentinel_5p:L2__O3____': alike(records.sentinel_5p, {
    gives: 'Each pixel shows the total amount of ozone above it. Use only pixels with a qa_value above 0.5.',
    size: '35 MB early, 330 MB final', doi: [['10.57780/esa-368a800', 'version 3'], ['10.5270/S5P-ft13p57', 'version 2']], ee: 'COPERNICUS/S5P/OFFL/L3_O3',
    files: searchEarthdata('S5P_L2__O3_TOT_HiR'), map: gas('O3'), validation: tropomi + 'index.php/total-ozone', search: { id: 'S5P_L2__O3_TOT_HiR', early: 'S5P_L2__O3_TOT_HiR_NRT' }
  }),
  'tempo:TEMPO_HCHO_L3': alike(records.tempo, {
    gives: 'Hourly maps of formaldehyde from Mexico to central Canada.', doi: '10.5067/IS-40e/TEMPO/HCHO_L3.004', ee: ['NASA/TEMPO/HCHO_L3_V4_QA', 'only good values'],
    files: searchEarthdata('TEMPO_HCHO_L3'), search: { id: 'TEMPO_HCHO_L3' }
  }),
  'tempo:TEMPO_O3TOT_L3': alike(records.tempo, {
    gives: 'Hourly maps of the total amount of ozone from Mexico to central Canada.', hours: 2, arrives: 'About 1½ hours', doi: '10.5067/IS-40e/TEMPO/O3TOT_L3.004', ee: 'NASA/TEMPO/O3_L3_V4_QA',
    files: searchEarthdata('TEMPO_O3TOT_L3'), search: { id: 'TEMPO_O3TOT_L3' }
  }),
  'oco_2:OCO2_L2_Lite_SIF': nasa('OCO2_L2_Lite_SIF', {
    kind: 'Points', gives: 'Each daily file contains fluorescence values along the satellite’s tracks worldwide. Use only those with Quality_Flag 0 or 1.',
    hours: 1460, arrives: 'About 2 months', size: '22 MB per day', from: '2014-09-06', version: '11.4r from 2015, 11r before',
    doi: [['10.5067/FY448JEGNJBK', '11.4r, NASA’s page behind this link does not open at the moment'], ['10.5067/OTRE7KQS8AU8', '11r']], search: undefined, id: ['NASA product ID', 'OCO2_L2_Lite_SIF']
  }),
  'iss:EMITL2BMIN': nasa('EMITL2BMIN', {
    kind: 'Map', gives: 'EMIT looks for two groups of minerals, which show in different parts of the spectrum. For each pixel, the file names the best match in each group and the strength of its signal.',
    hours: 31, arrives: '1 to 2 days', size: '40 MB', from: '2022-08-10', version: '2', doi: '10.5067/EMIT/EMITL2BMIN.002', search: { version: '002', file: /_MIN_0\d\d_[^/]*\.nc$/ }
  }),
  'iss:EMITL2ARFL': nasa('EMITL2ARFL', {
    kind: 'Image', gives: 'Images of reflected light in 285 bands from 380 to 2,500 nm, corrected for haze and water vapor.',
    hours: 31, arrives: '1 to 2 days', size: '1.9 GB', from: '2022-08-10', version: '2', doi: '10.5067/EMIT/EMITL2ARFL.002', ee: ['NASA/EMIT/L2A/RFL', 'version 1, until August 2026'], search: { version: '002', file: /_RFL_0\d\d_[^/]*\.nc$/ }
  }),
  'iss:ECO_L3T_JET': nasa('ECO_L3T_JET', {
    kind: 'Map', level: 3, gives: 'Maps of evapotranspiration with 70 m pixels. The download below is the estimate from sunrise to sunset, in millimeters of water.',
    format: 'GeoTIFF', opens: gis, hours: 126, arrives: 'Normally 2 to 5 days. The newest files are from November 2026. ECOSTRESS itself has been off since 21 December 2026, after a cooling fault on the Space Station.', size: '20 MB for all layers',
    from: '2018-07-10', version: '3 (2 for the years still being processed)', doi: [['10.5067/ECOSTRESS/ECO_L3T_JET.003', 'version 3'], ['10.5067/ECOSTRESS/ECO_L3T_JET.002', 'version 2']], series: 'ECO_L3T_JET',
    search: { version: '003', file: /_ETdaily\.tif$/ }
  }),
  'iss:OCO3_L2_Lite_FP': nasa('OCO3_L2_Lite_FP', {
    kind: 'Points', gives: 'Each daily file contains carbon dioxide measurements along the tracks worldwide, corrected for known errors. Use only those with xco2_quality_flag 0.',
    hours: 1088, arrives: 'About 6 weeks. OCO-3 has been off since 21 December 2026, after a cooling fault on the Space Station.', size: '80 MB per day', from: '2019-08-06', version: '11r', doi: '10.5067/8U0VGVQC7HZG', search: undefined, id: ['NASA product ID', 'OCO3_L2_Lite_FP']
  }),
  'iss:OCO3_L2_Lite_SIF': nasa('OCO3_L2_Lite_SIF', {
    kind: 'Points', gives: 'Each daily file contains fluorescence values along the tracks worldwide. Use only those with Quality_Flag 0 or 1.',
    hours: 1303, arrives: 'About 8 weeks. OCO-3 has been off since 21 December 2026, after a cooling fault on the Space Station.', size: '21 MB per day', from: '2019-08-06', version: '11.4r', doi: [['10.5067/BOAS71QCXZHD', 'NASA’s page behind this link does not open at the moment']], search: undefined, id: ['NASA product ID', 'OCO3_L2_Lite_SIF']
  }),
  'smap:SMAP_JPL_L2B_SSS_CAP_V5': nasa('SMAP_JPL_L2B_SSS_CAP_V5', {
    kind: 'Map', gives: 'Maps of salinity at the sea surface with an uncertainty for each point. The file also has the speed of strong winds.',
    format: 'HDF5', hours: 51, arrives: 'About 2 days', size: '20 MB per orbit', from: '2015-03-31', gap: ['2026-05-19', '2026-05-25'], version: '5', doi: '10.5067/SMP50-2TOCS'
  }),
  'swot:SWOT_L2_HR_LakeSP_D': nasa('SWOT_L2_HR_LakeSP_D', {
    kind: 'Map', gives: 'Outlines of lakes with their water level, area and uncertainty. One file covers a pass over a continent.',
    format: 'Shapefile in a ZIP file', opens: gis, hours: 137, arrives: 'About 6 days', size: '20 MB', from: '2023-03-28', version: 'D', doi: '10.5067/SWOT-LAKESP-D', search: { file: /\.zip$/ }
  }),
  'swot:SWOT_L2_LR_SSH_D': nasa('SWOT_L2_LR_SSH_D', {
    kind: 'Map', gives: 'The height of the sea surface on a 2 km grid. A second kind of file has points 250 m apart.',
    hours: 51, arrives: 'About 2 days', size: '35 MB, 800 MB with 250 m points', from: '2023-01-19', version: 'D', doi: '10.5067/SWOT-SSH-D'
  }),
  'icesat_2:ATL08': nasa('ATL08', {
    kind: 'Points', level: 3, gives: 'Height of the ground, height of the canopy and a canopy cover estimate for each 100 m of track.',
    format: 'HDF5', hours: 1147, arrives: 'About 7 weeks, at times longer', size: 'About 50 MB', from: '2018-10-14', version: '7', doi: '10.5067/ATLAS/ATL08.007', search: { line: true }
  }),
  'icesat_2:ATL10': nasa('ATL10', {
    kind: 'Points', level: 3, gives: 'The height of ice and snow above the sea surface, along the laser tracks.',
    format: 'HDF5', hours: 1147, arrives: 'About 7 weeks, at times longer', size: 'About 65 MB', from: '2018-10-14', version: '7', doi: '10.5067/ATLAS/ATL10.007', search: { line: true }
  }),
  'icesat_2:ATL13': nasa('ATL13', {
    kind: 'Points', level: 3, gives: 'Water surface heights along the laser tracks, with the type and the name or number of the lake or river.',
    format: 'HDF5', hours: 1233, arrives: 'About 7 weeks, at times longer', size: 'About 55 MB', from: '2018-10-13', version: '7', doi: '10.5067/ATLAS/ATL13.007', search: { line: true }
  }),
  'gcom_w:GCOM-W_AMSR2_L2_SND': amsr2('SND', '2', '01gs73b0pqqnq6tdedra896md9', 'Snow depth on land in centimeters, along each half orbit.'),
  'gcom_w:LPRM_AMSR2_DS_D_SOILM3': nasa('LPRM_AMSR2_DS_D_SOILM3', {
    ...grid, gives: 'Daily world maps of moisture in the top layer of soil. For the passes of the afternoon, search for LPRM_AMSR2_DS_A_SOILM3.',
    hours: 12, arrives: 'About half a day after the day ends, sometimes several days', size: '10 MB per day',
    from: '2012-07-03', gap: ['2013-05-11', '2013-05-13'], version: '1', doi: '10.5067/SITUTTDUKYZE'
  }),
  'gcom_w:GCOM-W_AMSR2_L2_SIC': amsr2('SIC', '3', '01gs73b2m9swgmcr9jr77gcsbe', 'The share of the sea surface covered by ice, along each half orbit. The University of Bremen makes daily maps from the same sensor, as GeoTIFF and without an account.', ['Daily maps from Bremen', 'https://data.seaice.uni-bremen.de/amsr2/asi_daygrid_swath/']),
  'gcom_w:GCOM-W_AMSR2_L2_SSW': amsr2('SSW', '4', '01gs73b0rqp8m5hrzzcaqehxpb', 'Wind speed over the sea in meters per second, along each half orbit.'),
  'gcom_w:GPM_2AGPROFGCOMW1AMSR2_CLIM': nasa('GPM_2AGPROFGCOMW1AMSR2_CLIM', {
    kind: 'Map', gives: 'Rain and snowfall in millimeters per hour, along each orbit. The early files are called GPM_2AGPROFGCOMW1AMSR2.',
    hours: 132, arrives: '5 to 6 days for early files, about 3 months for final ones', size: '70 MB early, 690 MB final',
    from: '2012-07-02', version: '8', doi: [['10.5067/GPM/AMSR2/GCOMW1/GPROFCLIM/2A/08', 'final files'], ['10.5067/GPM/AMSR2/GCOMW1/GPROF/2A/08', 'early files, from March 2026']], search: { version: '08', early: 'GPM_2AGPROFGCOMW1AMSR2' },
    validation: 'https://gpm.nasa.gov/science/ground-validation'
  }),
  'gosat_gw:GOSAT-GW_AMSR3_L2_SST': amsr3('SST', '01hmt2mbk9hcvp8xen4ggm5t9y', 'Sea surface temperature in degrees Celsius, along each half orbit.'),
  'gosat_gw:GOSAT-GW_AMSR3_L2_SSW': amsr3('SSW', '01hmt2s8z2pjv8qgd8h0t9tch1', 'Wind speed over the sea in meters per second, along each half orbit.'),
  'gosat_gw:GOSAT-GW_AMSR3_L2_SND': amsr3('SND', '01hmt1hpjpb0r02g4p5eq8qd3m', 'Snow depth on land in centimeters, along each half orbit.'),
  'meteosat_12:LI Level-2 Lightning Flashes': eumetsat('EO:EUM:DAT:0691', {
    kind: 'Points', gives: 'Time, position, duration and brightness of each flash, in files of 10 minutes.',
    hours: 1, arrives: 'Within minutes', size: 'Less than 1 MB', from: '2024-07-04', map: () => 'https://view.eumetsat.int/'
  }),
  'goes_19:GLM-L2-LCFA': {
    kind: 'Points', level: 2, gives: 'Time, position and energy of each flash, in files of 20 seconds.',
    format: 'NetCDF', opens: python, account: 'None', hours: 1, arrives: 'Within a minute', size: '0.2 MB', from: '2025-01-15', doi: '10.7289/V5KH0KK6', terms: terms.noaa,
    files: [['Open archive', 'https://noaa-goes19.s3.amazonaws.com/index.html#GLM-L2-LCFA/']], id: ['Folder at Amazon', 's3://noaa-goes19/GLM-L2-LCFA/']
  },
  metop_c: nasa('ASCATC-L2-Coastal', {
    kind: 'Map', gives: 'Wind speed and direction at 10 m above the sea, with a quality flag for each point.',
    hours: 2, arrives: 'About 2 hours', size: '3.5 MB per orbit', from: '2019-10-22', terms: terms.metop
  }),
  'metop_c:IASI Level-2 IASSND02': eumetsat('EO:EUM:DAT:METOP:IASSND02', {
    kind: 'Points', gives: 'Profiles of temperature and humidity, and amounts of ozone and carbon monoxide, for each spot.',
    format: 'EPS native or NetCDF', hours: 3.5, arrives: 'About 3½ hours', size: '160–175 MB per orbit', from: '2019-10-24'
  }),
  'metop_c:IASI Level-2 CO': eumetsat('EO:EUM:DAT:METOP:IASIL2COX', {
    kind: 'Points', gives: 'The total amount of carbon monoxide and its amount in 19 layers, for each spot.',
    format: 'BUFR', hours: 2, arrives: '1 to 2 hours', size: '0.4 MB', from: '2024-07-15', validation: 'https://amt.copernicus.org/articles/18/129/2025/'
  }),
  'metop_c:GOME-2 Level-2 NTO': eumetsat('EO:EUM:DAT:METOP:NTO', {
    kind: 'Map', gives: 'Total amounts of ozone, nitrogen dioxide, sulfur dioxide and formaldehyde above each pixel.',
    format: 'HDF5', hours: 1.3, arrives: 'About 1¼ hours', size: '0.7 MB', from: '2024-07-15'
  }),
  aura: nasa('OMTO3', {
    kind: 'Map', gives: 'The total amount of ozone above each pixel, in Dobson units. Daily world maps have the name OMTO3d.',
    format: 'HDF5', hours: 5, arrives: 'About 4 hours', size: '30 MB per orbit', from: '2004-10-01', version: '4', doi: '10.5067/Aura/OMI/DATA2424', search: { version: '004', file: /\.he5$/ }
  }),
  'aura:ML2O3': nasa('ML2O3', {
    kind: 'Points', gives: 'About 3,500 ozone profiles per day, each with its precision and quality.',
    format: 'HDF5', hours: 37, arrives: '1 to 2 days', size: '2.5 MB per day', from: '2004-08-02', version: '6', doi: '10.5067/Aura/MLS/DATA2616', search: { version: '006', globe: true, file: /\.he5$/ },
    validation: 'https://mls.jpl.nasa.gov/data/v6-0_data_quality_document.pdf'
  }),
  'aura:OMNO2': nasa('OMNO2', {
    kind: 'Map', gives: 'The amount of nitrogen dioxide in the lower atmosphere above each pixel. Daily world maps have the name OMNO2d.',
    format: 'HDF5', hours: 44, arrives: 'About 2 days', size: '18 MB per orbit', from: '2004-10-01', version: '4', doi: '10.5067/AURA/OMI/DATA2417', search: { version: '004', file: /\.he5$/ }
  })
})

// Sister satellites deliver the same files under another name.
const like = (key, changes) => alike(records[key], changes)
// USGS states 4 to 11 days for Landsat 8 and 3 for Landsat 9.
const later = { hours: 240, arrives: '4 to 14 days at USGS, 2 to 3 weeks in “Find files”' }
// Radar files that keep the phase of the signal.
const phase = (letter, dates) => like('sentinel_1c', {
  ...dates, ee: undefined,
  gives: 'Radar images that also record the phase, which is the position within the radar wave when the echo returns. Comparing the phase of two dates shows how far the ground moved.',
  opens: ['SNAP', ...python], size: '7–8 GB', search: { name: `S1${letter.toUpperCase()}_IW_SLC` }
})
// The same maps from NOAA-21.
const sister21 = (name, product, changes) => like('noaa_20:' + name, { from: '2023-02-10', files: searchEarthdata(product), search: { id: product }, ...changes })
const active = {
  ...records,
  tanager_2: like('tanager_1', { from: '2026-10' }),
  noaa_20: like('noaa_21', {
    from: '2018-04-01', recent: 'Past 7 days. FIRMS, NASA’s fire archive, starts on 1 April 2018.', doi: '10.5067/FIRMS/VIIRS/VJ114IMGT_NRT.002', ee: ['NASA/LANCE/NOAA20_VIIRS/C2', 'from October 2023'],
    files: [['Last 24 hours', fires + 'noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_24h.csv'], ['Last 7 days', fires + 'noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global_7d.csv'], ['Older fires', firms + 'download/']]
  }),
  'noaa_20:VJ146A1': like('noaa_21:VJ246A1_NRT', {
    gives: 'Nightly maps show lights from cities, roads and fishing fleets. VJ146A2 is corrected for moonlight and starts on 19 January 2018.',
    from: '2024-01-01', recent: undefined, doi: '10.5067/VIIRS/VJ146A1.002', arrives: 'About 8 hours after the day ends in UTC',
    files: searchEarthdata('VJ146A1'), search: { id: 'VJ146A1' }
  }),
  // NASA delivers the early files of NOAA-20 in two versions at the moment.
  'noaa_20:AERDB_L2_VIIRS_NOAA20': like('noaa_21:AERDB_L2_VIIRS_NOAA21', {
    from: '2018-01-05', doi: '10.5067/VIIRS/AERDB_L2_VIIRS_NOAA20.021', files: searchEarthdata('AERDB_L2_VIIRS_NOAA20'), map: worldview('NOAA20'),
    search: { id: 'AERDB_L2_VIIRS_NOAA20', early: 'AERDB_L2_VIIRS_NOAA20_NRT' }
  }),
  sentinel_2a: like('sentinel_2c', { from: '2015-07-04', hours: 5, arrives: 'About 5 hours', search: { platform: 'sentinel-2a' } }),
  sentinel_2b: like('sentinel_2c', { from: '2017-03-17', search: { platform: 'sentinel-2b' } }),
  sentinel_1d: like('sentinel_1c', { from: '2026-03-17', search: { name: 'S1D_IW_GRDH' } }),
  sentinel_3a: like('sentinel_3b', { from: '2016-04-25', search: { name: 'S3A_OL_2_WFR' } }),
  'sentinel_3a:SL_2_FRP': like('sentinel_3b:SL_2_FRP', { search: { name: 'S3A_SL_2_FRP' } }),
  'sentinel_3a:SL_2_LST': like('sentinel_3b:SL_2_LST', { from: '2016-04-19', search: { name: 'S3A_SL_2_LST' } }),
  landsat_8: like('landsat_9', { ...later, from: '2013-03-18', ee: 'LANDSAT/LC08/C02/T1_L2', search: { platform: 'landsat-8' } }),
  'landsat_8:LC08 Level-2 ST': like('landsat_9:LC09 Level-2 ST', { ...later, from: '2013-03-18', ee: 'LANDSAT/LC08/C02/T1_L2', search: { platform: 'landsat-8' } }),
  'sentinel_1c:IW SLC': phase('c', { from: '2025-01-18' }),
  'sentinel_1d:IW SLC': phase('d', { from: '2026-01-09' }),
  'sentinel_3a:SL_2_WST': like('sentinel_3b:SL_2_WST', { from: '2016-04-18', search: { name: 'S3A_SL_2_WST' } }),
  'sentinel_3a:SR_2_WAT': like('sentinel_3b:SR_2_WAT', { from: '2016-05-05', search: { name: 'S3A_SR_2_WAT' } }),
  'noaa_21:VJ213A1': sister21('VJ113A1', 'VJ213A1', { doi: '10.5067/VIIRS/VJ213A1.002', ee: 'NASA/VIIRS/002/VJ213A1', series: undefined }),
  'noaa_21:VJ215A2H': sister21('VJ115A2H', 'VJ215A2H', { doi: '10.5067/VIIRS/VJ215A2H.002', ee: 'NASA/VIIRS/002/VJ215A2H', series: undefined }),
  'noaa_21:VJ210A1': sister21('VJ110A1', 'VJ210A1', { doi: '10.5067/IX3NQYYS3MOV', ee: undefined, series: undefined }),
  sentinel_6a: like('sentinel_6b', {
    from: '2020-12-17', version: 'G01', doi: [['10.5067/S6AP4-2HSNTR-G01', 'final files'], ['10.5067/S6AP4-2HSNR', 'early files']],
    files: [...searchEarthdata('JASON_CS_S6A_L2_ALT_HR_STD_OST_NTC_G01'), records.sentinel_6b.files[1]],
    search: { id: 'JASON_CS_S6A_L2_ALT_HR_STD_OST_NTC_G01', early: 'JASON_CS_S6A_L2_ALT_HR_STD_OST_NRT_F', final: undefined }
  }),
  goes_18: like('goes_19', {
    gives: 'Maps of the fires from the Pacific to the Americas with their radiative power, updated every 10 minutes. Use only mask codes 10, 11, 30 and 31, because the others contain many false alarms.', from: '2022-05-11', size: '1 MB', ee: 'NOAA/GOES/18/FDCF',
    files: [['Open archive', 'https://noaa-goes18.s3.amazonaws.com/index.html#ABI-L2-FDCF/']], id: ['Folder at Amazon', 's3://noaa-goes18/ABI-L2-FDCF/']
  }),
  'goes_18:GLM-L2-LCFA': like('goes_19:GLM-L2-LCFA', { from: '2022-09-19', files: [['Open archive', 'https://noaa-goes18.s3.amazonaws.com/index.html#GLM-L2-LCFA/']], id: ['Folder at Amazon', 's3://noaa-goes18/GLM-L2-LCFA/'] }),
  gosat: like('oco_2', {
    gives: 'Each daily file contains carbon dioxide measurements for single spots worldwide, corrected for known errors. Use only those with xco2_quality_flag 0.', hours: 2000, arrives: 'In batches, every 2 to 3 months', size: '1.3 MB per day',
    from: '2009-04-18', to: '2026-11-11', version: '11.0', doi: '10.5067/UAY6VJYTS8OD', files: searchEarthdata('ACOS_L2_Lite_FP'), id: ['NASA product ID', 'ACOS_L2_Lite_FP'], validation: undefined
  }),
  metop_b: like('metop_c', { from: '2012-10-29', files: searchEarthdata('ASCATB-L2-Coastal'), search: { id: 'ASCATB-L2-Coastal' } }),
  'metop_b:IASI Level-2 IASSND02': like('metop_c:IASI Level-2 IASSND02', { from: '2013-06-18' }),
  'metop_b:IASI Level-2 CO': like('metop_c:IASI Level-2 CO', { from: '2024-01-01' }),
  'metop_b:GOME-2 Level-2 NTO': like('metop_c:GOME-2 Level-2 NTO', {})
}
export const access = { ...active, ...legacyAccess(active) }

// SNAP is the only program here that few people know.
const software = { SNAP: 'SNAP (free from ESA)' }
export const opensWith = a => a.opens.map(name => software[name] || name).join(', ')
export const accountText = { None: 'Not needed', Free: 'Free account', Email: 'Email code or free account' }
// Names under which scripts find the same product. "ee" has a note if Google holds
// an older version or fewer years.
const catalogs = {
  nasa: 'NASA product ID', sentinel2: 'Collection at Earth Search', landsat: 'Collection at Planetary Computer',
  maap: 'Collection at ESA MAAP', copernicus: 'Copernicus file names start with',
  terrascope: 'Collection at Terrascope', canada: 'Collection in the Canadian archive'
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
export const years = a => a.recent || (a.from && (a.to ? date(a.from) + ' to ' + date(a.to) : 'Since ' + date(a.from)) + (a.gap ? `, no data from ${date(a.gap[0])} to ${date(a.gap[1])}` : ''))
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
