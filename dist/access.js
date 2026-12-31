// Keys match productKey() in missions.js. Unless the provider publishes a
// delivery time, use the median delay for files sampled on 30 December 2026.
const firms = 'https://firms.modaps.eosdis.nasa.gov/'
const fires = firms + 'data/active_fire/'
const search = name => 'https://search.earthdata.nasa.gov/search?q=' + name
const at = (p, digits = 2) => p.lat.toFixed(digits) + '&lng=' + p.lon.toFixed(digits)
const copernicus = p => 'https://browser.dataspace.copernicus.eu/' + (p ? '?zoom=9&lat=' + at(p) : '')
const fireMap = p => firms + 'map/' + (p ? `#d:24hrs;@${p.lon.toFixed(2)},${p.lat.toFixed(2)},8.0z` : '')

// NASA Worldview opens at the pin with yesterday's map, because today's is not complete.
const worldview = craft => p => {
  const query = new URLSearchParams({ l: `VIIRS_${craft}_AOD_Deep_Blue_Land_Ocean,Coastlines_15m,VIIRS_${craft}_CorrectedReflectance_TrueColor`, t: new Date(Date.now() - 864e5).toISOString().slice(0, 10) })
  if (p) query.set('v', [p.lon - 15, p.lat - 8, p.lon + 15, p.lat + 8].map(v => v.toFixed(2)))
  return 'https://worldview.earthdata.nasa.gov/?' + decodeURIComponent(query)
}

const python = ['Python']
const gis = ['Map software', ...python]
const table = ['Spreadsheet', ...gis]
const gems = {
  kind:'Map', format:'NetCDF', opens:python, account:'None',
  files:[['Open NIER downloads','https://nesc.nier.go.kr/en/html/datasvc/index.do']],
  map:() => 'https://nesc.nier.go.kr/en/html/satellite/viewer/index.do'
}

const records = {
  tanager_1: {
    kind:'Image', gives:'Planet operates Tanager. Carbon Mapper makes these plume images and emission estimates free for non-commercial use. In the portal, choose Planet Tanager under Instrument.',
    format:'GeoTIFF, CSV, GeoJSON', opens:table, account:'None', accountNote:'Accept the portal terms to view data. An account is needed for the API.',
    hours:720, arrives:'30 days', since:'2024', files:[['Open Carbon Mapper','https://data.carbonmapper.org/']]
  },
  geo_kompsat_2b: {
    ...gems, gives:'Maps show the amount of nitrogen dioxide in the lower atmosphere. Choose Data, Level 2 and Tropospheric NO2.'
  },
  'geo_kompsat_2b:GEMS L2 AOD': {
    ...gems, gives:'Maps show how strongly particles in the air scatter and absorb sunlight. Choose Data, Level 2 and Aerosol Optical Depth (443 nm).'
  },
  noaa_21: {
    kind: 'Points', gives: 'Each row gives the location, time, brightness and radiative power of a fire detection.',
    format: 'CSV, Shapefile, KML', opens: table, account: 'None', hours: 3, arrives: 'Within 3 hours', size: '5 MB per day, worldwide',
    since: 'Past 7 days. Earlier records are available from FIRMS.', map: fireMap,
    files: [['Last 24 hours', fires + 'noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_24h.csv'], ['Last 7 days', fires + 'noaa-21-viirs-c2/csv/J2_VIIRS_C2_Global_7d.csv']]
  },
  'noaa_21:VJ246A1_NRT': {
    kind: 'Map', gives: 'Nightly maps show lights from cities, roads and fishing fleets.',
    format: 'HDF5', opens: python, account: 'Free', hours: 24, arrives: 'About 5 hours after midnight UTC', size: '50 MB per tile', since: 'July 2026',
    files: [['Search Earthdata', search('VJ246A1_NRT')]], newest: ['nasa', 'VJ246A1_NRT']
  },
  'noaa_21:AERDB_L2_VIIRS_NOAA21_NRT': {
    kind: 'Map', gives: 'Each pixel shows the aerosol optical depth over land or sea and the likely type, such as dust or smoke.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: 'About 2 hours', size: '8 MB', since: 'Past two weeks. Older files are in AERDB_L2_VIIRS_NOAA21.',
    files: [['Search Earthdata', search('AERDB_L2_VIIRS_NOAA21')]], map: worldview('NOAA21'),
    newest: ['nasa', 'AERDB_L2_VIIRS_NOAA21_NRT']
  },
  sentinel_5p: {
    kind: 'Map', gives: 'Each pixel shows the average methane concentration in the column of air above it, along with a quality score.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: '1 hour for early data, 2 days for final data', size: '4–6 MB early, 60 MB final', since: 'November 2018',
    files: [['Search Earthdata', search('S5P_L2__CH4____HiR_NRT')]], map: copernicus, newest: ['nasa', 'S5P_L2__CH4____HiR_NRT']
  },
  'sentinel_5p:L2__NO2___': {
    kind: 'Map', gives: 'Each pixel shows how much nitrogen dioxide is in the lower atmosphere above it, along with a quality score.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: 'About 1 hour', size: '70 MB', since: 'June 2018',
    files: [['Search Earthdata', search('S5P_L2__NO2____HiR_NRT')]], map: copernicus, newest: ['nasa', 'S5P_L2__NO2____HiR_NRT']
  },
  'sentinel_5p:L2__AER_AI': {
    kind: 'Map', gives: 'Each pixel shows the ultraviolet aerosol index. Clearly positive values point to smoke, dust or ash.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: 'About 1 hour', size: '24 MB', since: 'April 2018',
    files: [['Search Earthdata', search('S5P_L2__AER_AI_HiR')]], map: copernicus, newest: ['nasa', 'S5P_L2__AER_AI_HiR_NRT']
  },
  oco_2: {
    kind: 'Points', gives: 'Each daily file contains corrected, quality-checked carbon dioxide measurements along the satellite’s tracks worldwide.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1128, arrives: 'About 7 weeks', size: '60 MB per day', since: 'September 2014',
    files: [['Search Earthdata', search('OCO2_L2_Lite_FP')]]
  },
  goes_19: {
    kind: 'Map', gives: 'Fire locations, temperatures and radiative power across the Americas, updated every 10 minutes.',
    format: 'NetCDF', opens: python, account: 'None', hours: 1, arrives: 'Within minutes', size: '2 MB', since: '2024',
    files: [['Open archive', 'https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-FDCF/']], map: fireMap
  },
  gosat_2: {
    kind: 'Points', gives: 'Methane and carbon dioxide measurements for individual spots about 9.7 km across.',
    format: 'HDF5', opens: python, account: 'Free',
    files: [['Open product archive', 'https://prdct.gosat-2.nies.go.jp/']]
  },
  aqua: {
    kind: 'Points', gives: 'Each row lists the time, location, brightness and radiative power of a fire detection. In the satellite column, A means Aqua and T means Terra.',
    format: 'CSV, Shapefile, KML', opens: table, account: 'None', hours: 3, arrives: 'Within 3 hours', size: '1 MB per day, worldwide',
    since: 'Past 7 days. Earlier records are available from FIRMS.', map: fireMap,
    files: [['Last 24 hours', fires + 'modis-c6.1/csv/MODIS_C6_1_Global_24h.csv'], ['Last 7 days', fires + 'modis-c6.1/csv/MODIS_C6_1_Global_7d.csv']]
  },
  sentinel_2c: {
    kind: 'Image', gives: 'True-color images with 10 m pixels, made from three of the 12 visible and infrared bands.',
    format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for direct downloads', hours: 4, arrives: 'About 4 hours', size: '160 MB per image', since: 'October 2024',
    files: [['Open Copernicus Browser', copernicus]], newest: ['sentinel2', 'sentinel-2c']
  },
  sentinel_1c: {
    kind: 'Image', gives: 'Radar images that show how strongly the ground reflects, even at night or through clouds.',
    format: 'SAFE with GeoTIFF', opens: ['SNAP', ...gis], account: 'Free', hours: 3, arrives: 'About 2 hours', size: '1–2 GB', since: 'January 2025',
    files: [['Open Copernicus Browser', copernicus]], newest: ['copernicus', 'SENTINEL-1', 'S1C_IW_GRDH']
  },
  landsat_9: {
    kind: 'Image', gives: 'Surface reflectance in seven visible and infrared bands, each in a separate file. The download below is for the red band.',
    format: 'GeoTIFF', opens: gis, account: 'None', hours: 72, arrives: 'Within a few days', size: '100 MB per band', since: 'October 2021',
    files: [['Open Landsat archive', 'https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2']], newest: ['landsat', 'red', 'Red band', 'landsat-9']
  },
  'landsat_9:LC09 Level-2 ST': {
    kind: 'Map', gives: 'A map of how hot the ground surface was when Landsat passed over.',
    format: 'GeoTIFF', opens: gis, account: 'None', hours: 72, arrives: 'Within a few days', size: '85 MB', since: 'October 2021',
    files: [['Open Landsat archive', 'https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2']], newest: ['landsat', 'lwir11', 'Temperature', 'landsat-9']
  },
  gpm_core_observatory: {
    kind: 'Map', gives: 'Vertical profiles of rain and snow along the path of the radar.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 24, arrives: 'About 1 day', size: '360 MB per orbit', since: 'March 2014',
    files: [['Search Earthdata', search('GPM_2ADPR')]], newest: ['nasa', 'GPM_2ADPR']
  },
  smap: {
    kind: 'Map', gives: 'Maps of moisture in the top layer of soil, with one value per 36 km grid cell.',
    format: 'HDF5', opens: python, account: 'Free', hours: 12, arrives: 'About 11 hours', size: '2 MB', since: 'March 2015',
    files: [['Search Earthdata', search('SPL2SMP')]], newest: ['nasa', 'SPL2SMP']
  },
  sentinel_3b: {
    kind: 'Map', gives: 'Maps of ocean color, chlorophyll and particles suspended in the water.',
    format: 'SAFE with NetCDF', opens: ['SNAP', ...python], account: 'Free', hours: 3, arrives: 'About 2 hours for the first release', size: '300 MB', since: 'May 2018',
    files: [['Open Copernicus Browser', copernicus]], newest: ['copernicus', 'SENTINEL-3', 'S3B_OL_2_WFR']
  },
  'sentinel_3b:SL_2_FRP': {
    kind:'Points', gives:'For each detected hot spot, the file gives its coordinates and the power it radiates in megawatts. Look for SL_2_FRP.',
    format:'SAFE with NetCDF', opens:python, account:'Free', hours:2.5, arrives:'Within 2.5 hours for early data', size:'About 1 MB',
    files:[['Open Copernicus Browser',copernicus]], newest:['copernicus','SENTINEL-3','S3B_SL_2_FRP']
  },
  'sentinel_3b:SL_2_LST': {
    kind:'Map', gives:'Maps of land surface temperature in kelvins, with uncertainty and cloud flags. Look for SL_2_LST.',
    format:'SAFE with NetCDF', opens:['SNAP', ...python], account:'Free', hours:1.5, arrives:'About 1½ hours for early data', size:'About 60 MB',
    files:[['Open Copernicus Browser',copernicus]], newest:['copernicus','SENTINEL-3','S3B_SL_2_LST']
  },
  'iss:GEDI02_A': {
    kind:'Points', gives:'Each laser spot has ground elevation and a set of heights through the canopy. Filter by the quality flags before comparing sites.',
    format:'HDF5', opens:python, account:'Free', since:'April 2019',
    files:[['Search Earthdata',search('GEDI02_A')]], newest:['nasa','GEDI02_A',undefined,true]
  },
  'iss:GEDI_L4A_AGB_Density_V3_2508': {
    kind:'Points', gives:'Each laser spot has an estimate of aboveground biomass density and its standard error in metric tons per hectare.',
    format:'HDF5', opens:python, account:'Free', since:'April 2019',
    files:[['Search Earthdata',search('GEDI_L4A_AGB_Density_V3_2508')]], newest:['nasa','GEDI_L4A_AGB_Density_V3_2508',undefined,true]
  },
  swot: {
    kind: 'Map', gives: 'Maps of water levels and the area covered by water along rivers, lakes and coasts.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 120, arrives: 'About 5 days', size: '70 MB', since: 'December 2022',
    files: [['Search Earthdata', search('SWOT_L2_HR_Raster_100m_D')]], newest: ['nasa', 'SWOT_L2_HR_Raster_100m_D']
  },
  icesat_2: {
    kind: 'Points', gives: 'Ice surface heights every 20 m along the laser tracks.',
    format: 'HDF5', opens: python, account: 'Free', hours: 1145, arrives: 'About 7 weeks', size: '60–90 MB', since: 'October 2018',
    files: [['Search Earthdata', search('ATL06')]], newest: ['nasa', 'ATL06', undefined, true]
  },
  pace: {
    kind: 'Map', gives: 'Chlorophyll estimates and other measurements of ocean biology derived from water color.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: '2 hours for early data, 3 weeks for final data', size: '10 MB', since: 'March 2024',
    files: [['Search Earthdata', search('PACE_OCI_L2_BGC')]], newest: ['nasa', 'PACE_OCI_L2_BGC_NRT']
  },
  'pace:PACE_OCI_L2_AER_UAA': {
    kind: 'Map', gives: 'Each pixel shows the aerosol optical depth, the height of the layer and how strongly the particles absorb light.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 24, arrives: 'About 12 hours for early data', size: '1 MB', since: 'March 2024',
    files: [['Search Earthdata', search('PACE_OCI_L2_AER_UAA')]], newest: ['nasa', 'PACE_OCI_L2_AER_UAA_NRT']
  },
  himawari_9: {
    kind: 'Image', gives: 'Infrared images of Asia, Australia and the western Pacific every 10 minutes.',
    format: 'Himawari Standard Data', opens: python, account: 'None', hours: 1, arrives: 'About 12 minutes', size: '20 MB per band', since: '2022',
    files: [['Open archive', 'https://noaa-himawari9.s3.amazonaws.com/index.html#AHI-L1b-FLDK/']],
    map: () => 'https://www.jma.go.jp/bosai/map.html#contents=himawari&lang=en'
  },
  snpp: {
    kind: 'Points', gives: 'Historical records of where and when VIIRS detected fires, including brightness and radiative power.',
    format: 'CSV, Shapefile, JSON', opens: table, account: 'Email', arrives: 'Archive only', since: 'January 2012 to November 2026',
    files: [['Request archive', firms + 'download/']]
  },
  landsat_7: {
    kind: 'Image', gives: 'Images with 30 m pixels in visible and infrared light, corrected for haze. The download below is one band.',
    format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for single bands', size: '60 MB per band', since: 'June 1999 to January 2024',
    files: [['Open EarthExplorer', 'https://earthexplorer.usgs.gov/']], newest: ['landsat', 'red', 'Red band', 'landsat-7']
  },
  envisat: {
    kind: 'Map', gives: 'Maps of ocean color, chlorophyll and particles suspended in the water.',
    format: 'NetCDF', opens: python, account: 'Free', size: '200 MB', since: 'April 2002 to April 2012',
    files: [['Search Earthdata', search('MERIS_L2_FRS_OC')]], newest: ['nasa', 'MERIS_L2_FRS_OC']
  },
  alos: {
    kind: 'Image', gives: 'Radar images that keep the phase of the signal, which you need to measure ground movement between two dates.',
    format: 'CEOS in a ZIP file', opens: python, account: 'Free', size: '0.4–1.3 GB', since: 'March 2006 to April 2011',
    files: [['Open archive', 'https://search.asf.alaska.edu/#/?dataset=ALOS']], newest: ['nasa', 'ALOS_PSR_L1.1', /\.zip$/]
  },
  calipso: {
    kind: 'Points', gives: 'Profiles from the ground up to about 30 km that show layers of smoke, dust and thin cloud.',
    format: 'HDF4', opens: python, account: 'Free', size: '150 MB', since: 'June 2006 to June 2023',
    files: [['Search Earthdata', search('CAL_LID_L2_05kmAPro-Standard-V4-51')]], newest: ['nasa', 'CAL_LID_L2_05kmAPro-Standard-V4-51', undefined, true]
  },
  trmm: {
    kind: 'Map', gives: 'Vertical profiles of rain along the path of the radar.',
    format: 'HDF5', opens: python, account: 'Free', size: '620 MB per orbit', since: 'December 1997 to April 2015',
    files: [['Search Earthdata', search('GPM_2APR')]], newest: ['nasa', 'GPM_2APR']
  },
  icesat: {
    kind: 'Points', gives: 'Surface heights about every 170 m along the laser tracks.',
    format: 'HDF5', opens: python, account: 'Free', size: '3 MB', since: 'February 2003 to October 2009',
    files: [['Search Earthdata', search('GLAH06')]], newest: ['nasa', 'GLAH06', undefined, true]
  },
  nisar: {
    kind: 'Image', gives: 'Radar images with the effect of hills already corrected. Each file covers an area of about 240 by 240 km.',
    format: 'HDF5', opens: python, account: 'Free', hours: 48, arrives: 'About 2 days', size: 'Up to 6 GB', since: 'September 2025',
    files: [['Open NISAR archive', 'https://search.asf.alaska.edu/']], newest: ['nasa', 'NISAR_L2_GCOV_V1']
  },
  'nisar:NISAR_L2_GUNW_V1': {
    kind: 'Map', gives: 'Maps of ground movement between two passes, measured along the radar’s line of sight.',
    format: 'HDF5', opens: python, account: 'Free', hours: 48, arrives: 'About 2 days after the second pass', size: '2 GB', since: 'September 2025',
    files: [['Open NISAR archive', 'https://search.asf.alaska.edu/']], newest: ['nasa', 'NISAR_L2_GUNW_V1']
  },
  iss: {
    kind: 'Map', gives: 'Maps of extra methane in the air compared with the surroundings, with 60 m pixels.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 48, arrives: 'About 1 day', size: '40–70 MB', since: 'August 2022',
    files: [['Search Earthdata', search('EMITL2BCH4ENH')]], newest: ['nasa', 'EMITL2BCH4ENH', /_CH4ENH_[^/]*\.tif$/]
  },
  'iss:ECO_L2T_LSTE': {
    kind: 'Map', gives: 'Maps of surface temperature with 70 m pixels. The download below is the temperature layer.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 48, arrives: '1–3 days', size: '10–90 MB for all layers', since: 'July 2018',
    files: [['Search Earthdata', search('ECO_L2T_LSTE')]], newest: ['nasa', 'ECO_L2T_LSTE', /_LST\.tif$/]
  },
  sentinel_6b: {
    kind: 'Points', gives: 'Sea surface height, wave height and wind speed along the satellite’s track.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: 'Within 3 hours', size: '3 MB', since: 'July 2026',
    files: [['Search Earthdata', search('JASON_CS_S6B_L2_ALT_HR_STD_OST_NRT_G')]], newest: ['nasa', 'JASON_CS_S6B_L2_ALT_HR_STD_OST_NRT_G']
  },
  earthcare: {
    kind: 'Points', gives: 'Profiles from the ground up to about 40 km that show layers of smoke, dust and thin cloud.',
    format: 'HDF5', opens: python, account: 'Free', hours: 3, arrives: 'Within a few hours', size: '20–100 MB', since: '2024',
    files: [['Open ESA explorer', 'https://explorer.maap.eo.esa.int/']], newest: ['maap', 'EarthCAREL2Validated_MAAP', 'enclosure_h5', 'ATL_EBD_2A']
  },
  meteosat_12: {
    kind: 'Image', gives: 'Images of Europe, Africa and the Atlantic every 10 minutes, in 16 visible and infrared channels.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: 'About 15 minutes', size: '800 MB for all channels', since: 'September 2024',
    files: [['Open EUMETSAT archive', 'https://data.eumetsat.int/product/EO:EUM:DAT:0662']], map: () => 'https://view.eumetsat.int/'
  },
  'meteosat_12:LSA-509 MTFRPPIXEL': {
    kind: 'Points', gives: 'Location, time and radiative power of each fire in Europe, Africa and South America, every 10 minutes.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1, arrives: 'About 20 minutes', size: '2 MB', since: 'January 2025',
    files: [['Open LSA SAF archive', 'https://datalsasaf.lsasvcs.ipma.pt/PRODUCTS/MTG/MTFRPPixel/NATIVE/']]
  },
  grace_fo: {
    kind: 'Map', gives: 'Monthly maps of how much water and ice each region gained or lost, in centimeters of water.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 1440, arrives: 'About 2 months', size: 'One file with all months', since: 'April 2002, starting with the first GRACE mission',
    files: [['Search Earthdata', search('TELLUS_GRAC-GRFO_MASCON_CRI_GRID_RL06.3_V4')]]
  },
  biomass: {
    kind: 'Image', gives: 'Radar images of forests in four polarizations. Each file covers about 60 by 140 km.',
    format: 'GeoTIFF', opens: gis, account: 'Free', hours: 24, arrives: 'About 1 day', size: '110 MB', since: 'November 2025',
    files: [['Open ESA explorer', 'https://explorer.maap.eo.esa.int/']], newest: ['maap', 'BiomassLevel1b', 'enclosure_tiff']
  },
  gosat_gw: {
    kind: 'Map', gives: 'The share of the sea surface covered by ice, along each half orbit.',
    format: 'NetCDF', opens: python, account: 'Free', since: 'August 2025',
    files: [['Sea ice data', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SIC.html'], ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
  },
  'gosat_gw:GOSAT-GW_AMSR3_L2_SMC': {
    kind: 'Map', gives: 'Soil moisture near the surface in percent, along each half orbit.',
    format: 'NetCDF', opens: python, account: 'Free', since: 'August 2025',
    files: [['Soil moisture data', 'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html'], ['Open G-Portal', 'https://gportal.jaxa.jp/gpr/?lang=en']]
  },
  tempo: {
    kind: 'Map', gives: 'Hourly maps of nitrogen dioxide in the lower atmosphere from Mexico to southern Canada.',
    format: 'NetCDF', opens: python, account: 'Free', hours: 3, arrives: 'Within 3 hours', since: 'August 2026 for this early version. Final data go back to August 2023.',
    files: [['Search Earthdata', search('TEMPO_NO2_L3')]], newest: ['nasa', 'TEMPO_NO2_L3_NRT']
  }
}

// Sister satellites deliver the same files under another name.
const like = (key, changes) => ({ ...records[key], ...changes })
const recent = name => [['Last 24 hours', fires + name + '_24h.csv'], ['Last 7 days', fires + name + '_7d.csv']]
export const access = {
  ...records,
  tanager_2: like('tanager_1', { since:'October 2026' }),
  noaa_20: like('noaa_21', { files: recent('noaa-20-viirs-c2/csv/J1_VIIRS_C2_Global') }),
  'noaa_20:VJ146A1_NRT': like('noaa_21:VJ246A1_NRT', { since: 'Past week. Older nights are in VJ146A1.', files: [['Search Earthdata', search('VJ146A1_NRT')]], newest: ['nasa', 'VJ146A1_NRT'] }),
  // NASA delivers this product in two versions at the moment.
  'noaa_20:AERDB_L2_VIIRS_NOAA20_NRT': like('noaa_21:AERDB_L2_VIIRS_NOAA21_NRT', { since: 'Past two weeks. Older files are in AERDB_L2_VIIRS_NOAA20.', files: [['Search Earthdata', search('AERDB_L2_VIIRS_NOAA20')]],
    map: worldview('NOAA20'), newest: ['nasa', 'AERDB_L2_VIIRS_NOAA20_NRT', undefined, false, '2.1'] }),
  terra: like('snpp', { gives: 'Historical records of where and when MODIS on Terra and Aqua detected fires, including brightness and radiative power.', since: 'November 2000 to December 2026' }),
  sentinel_2a: like('sentinel_2c', { since: 'July 2015', newest: ['sentinel2', 'sentinel-2a'] }),
  sentinel_2b: like('sentinel_2c', { since: 'July 2017', newest: ['sentinel2', 'sentinel-2b'] }),
  sentinel_1d: like('sentinel_1c', { since: 'April 2026', newest: ['copernicus', 'SENTINEL-1', 'S1D_IW_GRDH'] }),
  sentinel_1a: like('sentinel_1c', { hours: undefined, arrives: undefined, since: 'October 2014 to June 2026', newest: ['copernicus', 'SENTINEL-1', 'S1A_IW_GRDH', '2026-06-30'] }),
  sentinel_1b: like('sentinel_1c', { hours: undefined, arrives: undefined, since: 'September 2016 to December 2021', newest: ['copernicus', 'SENTINEL-1', 'S1B_IW_GRDH', '2021-12-24'] }),
  landsat_5: like('landsat_7', { since: 'March 1984 to May 2012', newest: ['landsat', 'red', 'Red band', 'landsat-5'] }),
  sentinel_3a: like('sentinel_3b', { since: 'April 2016', newest: ['copernicus', 'SENTINEL-3', 'S3A_OL_2_WFR'] }),
  'sentinel_3a:SL_2_FRP': like('sentinel_3b:SL_2_FRP', { newest:['copernicus','SENTINEL-3','S3A_SL_2_FRP'] }),
  'sentinel_3a:SL_2_LST': like('sentinel_3b:SL_2_LST', { newest:['copernicus','SENTINEL-3','S3A_SL_2_LST'] }),
  landsat_8: like('landsat_9', { since: 'March 2013', newest: ['landsat', 'red', 'Red band', 'landsat-8'] }),
  'landsat_8:LC08 Level-2 ST': like('landsat_9:LC09 Level-2 ST', { since: 'March 2013', newest: ['landsat', 'lwir11', 'Temperature', 'landsat-8'] })
}

// Radar files that keep the phase of the signal.
for (const [letter, end] of [['a', '2026-06-30'], ['b', '2021-12-24'], ['c'], ['d']]) {
  access[`sentinel_1${letter}:IW SLC`] = like('sentinel_1c', {
    ...(end && { hours: undefined, arrives: undefined }), since: access['sentinel_1' + letter].since,
    gives: 'Radar images that keep the phase of the signal, which you need to measure ground movement between two dates.',
    opens: ['SNAP', ...python], size: '8 GB', newest: ['copernicus', 'SENTINEL-1', `S1${letter.toUpperCase()}_IW_SLC`, end]
  })
}

export const accountText = { None: 'Not needed', Free: 'Free account', Email: 'Email code or free account' }

const values = key => [...new Set(Object.values(access).flatMap(a => a[key]))].filter(Boolean)
export const dataFields = key => {
  const test = check => (m, value) => Boolean(access[key(m)]) && check(access[key(m)], value)
  return [
    ['kind', 'Data type', [['Image', 'Images'], ['Map', 'Maps'], ['Points', 'Point data']], test((a, v) => a.kind === v)],
    ['opens', 'Software', values('opens').map(v => [v, v]), test((a, v) => a.opens.includes(v))],
    ['account', 'Sign-up for download', [['None', 'Not needed']], test((a, v) => a.account === v)],
    ['hours', 'Typical delay', [[1, 'Within 1 hour'], [3, 'Within 3 hours'], [24, 'Within 1 day'], [168, 'Within 1 week']], test((a, v) => a.hours <= Number(v))]
  ]
}

const json = async (url, body) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) })
  if (!response.ok) throw new Error('Archive answered ' + response.status)
  return response.json()
}
const megabytes = n => n >= 1000 ? (n / 1000).toFixed(1) + ' GB' : Math.max(1, Math.round(n)) + ' MB'
function archiveUrl(value, domain) {
  if (!URL.canParse(value)) return
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return
  if (url.hostname === domain || url.hostname.endsWith('.' + domain)) return url.href
}
const stac = (url, collection, platform, p) => json(url + '/search', {
  collections: [collection], intersects: { type: 'Point', coordinates: [p.lon, p.lat] }, limit: 3,
  query: { platform: { eq: platform } }, sortby: [{ field: 'properties.datetime', direction: 'desc' }]
}).then(d => d.features)

// The archive answers slowly without a start date. A retired satellite may
// have crossed a place less often in its last weeks, so look back further.
async function catalogue(collection, name, p, end) {
  const since = new Date(end ? Date.parse(end) - 120 * 864e5 : Date.now() - 40 * 864e5).toISOString()
  // Each GRD image is stored twice. The cloud-optimized copy is smaller.
  const copy = name.includes('GRDH') ? " and contains(Name,'_COG')" : ''
  const filter = `Collection/Name eq '${collection}' and startswith(Name,'${name}')${copy} and ContentDate/Start gt ${since} and OData.CSC.Intersects(area=geography'SRID=4326;POINT(${p.lon} ${p.lat})')`
  const query = new URLSearchParams({ $filter: filter, $orderby: 'ContentDate/Start desc', $top: 3, $expand: 'Assets' })
  return (await json('https://catalogue.dataspace.copernicus.eu/odata/v1/Products?' + query)).value
}

// A laser track is a thin line, so accept files that pass within about 50 km.
function around(p) {
  const wide = Math.min(180, 0.45 / Math.max(0.05, Math.cos(p.lat * Math.PI / 180)))
  return [Math.max(-180, p.lon - wide), Math.max(-90, p.lat - 0.45), Math.min(180, p.lon + wide), Math.min(90, p.lat + 0.45)]
    .map(v => v.toFixed(2)).join()
}

// Each source returns up to three files that cover the place, newest first.
const sources = {
  async nasa(p, name, wanted = /\.(nc4?|h5|hdf5?)$/i, narrow = false, version) {
    const query = new URLSearchParams({ short_name: name, ...(version && { version }), ...(narrow ? { bounding_box: around(p) } : { point: p.lon + ',' + p.lat }), sort_key: '-start_date', page_size: 3 })
    const { feed } = await json('https://cmr.earthdata.nasa.gov/search/granules.json?' + query)
    return feed.entry.map(g => {
      const links = (g.links || []).filter(l => !l.inherited && ['nasa.gov', 'asf.alaska.edu', 'ssec.wisc.edu'].some(host => archiveUrl(l.href, host)))
      const previews = links.filter(l => /browse#$/.test(l.rel) && /\.(png|jpe?g)(\?|$)/.test(l.href) && !/protected/.test(l.href))
      return {
        time: g.time_start, size: g.granule_size && megabytes(Number(g.granule_size)),
        link: links.find(l => /\/data#$/.test(l.rel) && wanted.test(l.href.split('?')[0]))?.href,
        preview: previews.find(l => /thumb/.test(l.href))?.href || previews[0]?.href
      }
    })
  },
  async sentinel2(p, platform) {
    return (await stac('https://earth-search.aws.element84.com/v1', 'sentinel-2-c1-l2a', platform, p)).map(f => ({
      time: f.properties.datetime, cloud: f.properties['eo:cloud_cover'],
      link: archiveUrl(f.assets.visual?.href, 'amazonaws.com'), preview: archiveUrl(f.assets.thumbnail?.href, 'amazonaws.com')
    }))
  },
  async landsat(p, band, label, platform) {
    const host = 'https://planetarycomputer.microsoft.com/api/'
    return (await stac(host + 'stac/v1', 'landsat-c2-l2', platform, p)).filter(f => archiveUrl(f.assets[band]?.href, 'blob.core.windows.net')).map(f => ({
      time: f.properties.datetime, cloud: f.properties['eo:cloud_cover'], sign: host + 'sas/v1/sign?href=' + encodeURIComponent(f.assets[band].href),
      preview: f.assets.red && host + 'data/v1/item/preview.png?' + new URLSearchParams([['collection', 'landsat-c2-l2'], ['item', f.id], ['assets', 'red'], ['assets', 'green'], ['assets', 'blue'],
        ['color_formula', 'gamma RGB 2.7, saturation 1.5, sigmoidal RGB 15 0.55'], ['max_size', '256']])
    }))
  },
  async maap(p, collection, asset, type) {
    const query = new URLSearchParams({ ...(type && { productType: type }), limit: 3, bbox: around(p) })
    const { features } = await json('https://catalog.maap.eo.esa.int/catalogue/collections/' + collection + '/items?' + query)
    return features.map(f => {
      const file = f.assets[asset]
      return { time: f.properties.datetime, size: file?.['file:size'] && megabytes(file['file:size'] / 1e6),
        link: archiveUrl(file?.href, 'maap.eo.esa.int'), preview: archiveUrl(f.assets.thumbnail?.href, 'maap.eo.esa.int') }
    })
  },
  async copernicus(p, collection, name, end) {
    return (await catalogue(collection, name, p, end)).map(f => ({
      time: f.ContentDate.Start, size: megabytes(f.ContentLength / 1e6), name: f.Name, page: copernicus(p),
      preview: archiveUrl(f.Assets?.find(a => a.Type === 'QUICKLOOK')?.DownloadLink, 'dataspace.copernicus.eu')
    }))
  }
}

export async function newest(record, place) {
  const [source, ...options] = record.newest
  // Round coordinates before sending them to an external archive.
  const files = await sources[source]({ lat: Number(place.lat.toFixed(2)), lon: Number(place.lon.toFixed(2)) }, ...options)
  return files.filter(f => f.link || f.sign || f.page)
}

// Sign Landsat links on demand because they expire.
export async function signed(url) {
  const result = archiveUrl((await json(url)).href, 'blob.core.windows.net')
  if (!result) throw new Error('No Landsat download available')
  return result
}
