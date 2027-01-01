import { firms, earthdata, searchEarthdata, landsatFiles, olderBands, terms, python, gis, table, alike, earthdataRecord as nasa } from './sources.js'

// What each archive holds, in the form that access.js describes.
const land = 'https://modis-land.gsfc.nasa.gov/MODLAND_val.html'
export function legacyAccess(active) {
  const records = {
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
      files: searchEarthdata('MERIS_L2_FRS_OC'), search: { archive: 'nasa', id: 'MERIS_L2_FRS_OC' }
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
      files: searchEarthdata('CAL_LID_L2_05kmAPro-Standard-V5-00'), search: { archive: 'nasa', id: 'CAL_LID_L2_05kmAPro-Standard-V5-00', line: true }
    },
    trmm: {
      kind: 'Map', level: 2, gives: 'Vertical profiles of rain along the path of the radar.',
      format: 'HDF5', opens: python, account: 'Free', size: '630 MB per orbit',
      from: '1997-12-07', to: '2015-04-01', version: '7', doi: '10.5067/GPM/PR/TRMM/2A/07', terms: terms.nasa,
      files: searchEarthdata('GPM_2APR'), search: { archive: 'nasa', id: 'GPM_2APR', line: true }
    },
    icesat: {
      kind: 'Points', level: '1B', gives: 'Surface heights of laser spots about 65 m wide, one about every 170 m along the track.',
      format: 'HDF5', opens: python, account: 'Free', size: '2 MB',
      from: '2003-02-20', to: '2009-10-11', version: '34', doi: '10.5067/ICESAT/GLAS/DATA109', terms: terms.nasa,
      files: searchEarthdata('GLAH06'), search: { archive: 'nasa', id: 'GLAH06', line: true }
    }
  }
  // Maps in tiles of about 10 by 10 degrees, and world maps with one file for a day.
  const tile = { kind: 'Map', level: 3, format: 'HDF4', search: { version: '061', file: /\.hdf$/ } }
  const world = { format: 'HDF4', level: 3, kind: 'Map', size: '0.1 MB', version: '8', search: { version: '008', globe: true, file: /_v8\.HDF$/ } }
  const image = { kind: 'Image', level: 1, account: 'Free', terms: terms.esa, opens: ['SNAP', ...python] }
  Object.assign(records, {
    landsat_1: {
      kind: 'Image', level: 1, gives: 'Images in two visible and two infrared bands, on a 60 m grid and not corrected for haze.',
      format: 'GeoTIFF', opens: gis, account: 'None', accountNote: 'Not needed for single bands below', size: '5–10 MB per band',
      from: '1972-07-25', to: '1978-01-07', version: 'Collection 2', doi: '10.5066/P9AF14YV', terms: terms.usgs, ee: ['LANDSAT/LM01/C02/T2', 'nearly all scenes'],
      files: [landsatFiles[0], ['About the copy at Microsoft', 'https://planetarycomputer.microsoft.com/dataset/landsat-c2-l1']],
      search: { archive: 'landsat', id: 'landsat-c2-l1', platform: 'landsat-1', bands: [['green', 'Green'], ['red', 'Red'], ['nir08', 'Near infrared']] }
    },
    noaa_19: {
      kind: 'Map', level: 3, gives: 'Daily world maps of the vegetation index NDVI, with a quality flag for each pixel.',
      format: 'NetCDF', opens: python, account: 'None', size: '60 MB', from: '1981-06-24', to: '2013-12-31', gap: ['1994-09-16', '1994-12-30'], version: '5', doi: '10.7289/V5ZG6QH9', terms: [terms.noaa[0], 'https://registry.opendata.aws/noaa-cdr-terrestrial/'], ee: 'NOAA/CDR/AVHRR/NDVI/V5',
      files: [['Open archive', 'https://noaa-cdr-ndvi-pds.s3.amazonaws.com/index.html#data/']], id: ['Folder at Amazon', 's3://noaa-cdr-ndvi-pds/data/']
    },
    'noaa_19:Pathfinder SST, version 5.3': {
      kind: 'Map', level: 3, gives: 'World maps of sea surface temperature on a 4 km grid, two for each day, with a quality level for each pixel.',
      format: 'NetCDF', opens: python, account: 'None', size: '40 MB', from: '1981-08-25', to: '2023-12-31', version: '5.3', doi: '10.7289/v52j68xx', terms: terms.noaa, ee: 'NOAA/CDR/SST_PATHFINDER/V53',
      files: [['Open archive', 'https://www.ncei.noaa.gov/data/oceans/pathfinder/Version5.3/L3C/']]
    },
    'snpp:VNP46A4': nasa('VNP46A4', {
      ...tile, gives: 'One map per year of the average brightness at night, on a grid of about 500 m.',
      format: 'HDF5', size: '120–150 MB per tile', from: '2012-01-01', to: '2025-12-31', version: '2', doi: '10.5067/VIIRS/VNP46A4.002', search: { version: '2', file: /\.h5$/ }
    }),
    'snpp:VNP13A1': nasa('VNP13A1', {
      ...tile, gives: 'Maps of the vegetation indices NDVI and EVI on a 500 m grid, with the day on which each pixel was seen.',
      format: 'HDF5', size: '7 MB per tile', from: '2012-01-17', to: '2026-10-24', version: '2', doi: '10.5067/VIIRS/VNP13A1.002', ee: 'NASA/VIIRS/002/VNP13A1', series: 'VNP13A1', search: { version: '002', file: /\.h5$/ },
      validation: 'https://viirsland.gsfc.nasa.gov/Val/VI_Val.html'
    }),
    'terra:MOD13Q1': nasa('MOD13Q1', {
      ...tile, gives: 'Maps of the vegetation indices NDVI and EVI on a 250 m grid, with the day on which each pixel was seen.',
      size: '5 MB per tile', from: '2000-02-18', to: '2026-11-17', version: '6.1', doi: '10.5067/MODIS/MOD13Q1.061', ee: 'MODIS/061/MOD13Q1', series: 'MOD13Q1', validation: land
    }),
    'terra:MOD11A1': nasa('MOD11A1', {
      ...tile, gives: 'Daily maps of land surface temperature on a 1 km grid, with the time and the angle of each view.',
      size: '0.2–3 MB per tile', from: '2000-02-24', to: '2026-12-01', version: '6.1', doi: '10.5067/MODIS/MOD11A1.061', ee: 'MODIS/061/MOD11A1', series: 'MOD11A1', validation: land
    }),
    'terra:MOD16A2GF': nasa('MOD16A2GF', {
      ...tile, level: 4, gives: 'Maps of evapotranspiration in kilograms of water per square meter, summed over 8 days. The last map of a year covers 5 or 6 days.',
      size: '1 MB per tile', from: '2000-01-01', to: '2025-12-27', version: '6.1', doi: '10.5067/MODIS/MOD16A2GF.061', ee: 'MODIS/061/MOD16A2GF', series: 'MOD16A2GF', validation: land
    }),
    'terra:MOD10A1': nasa('MOD10A1', {
      ...tile, gives: 'Daily maps of snow on a 500 m grid. Clouds, night and water have their own codes.',
      format: 'HDF5', size: '0.1–10 MB per tile', from: '2000-02-24', to: '2026-11-30', version: '7', doi: '10.5067/84NIJJLNHWTZ', ee: ['MODIS/061/MOD10A1', 'version 6.1'], series: ['MOD10A1', 'version 6.1'], search: { version: '7', file: /\.h5$/ }
    }),
    'terra:AST_L1T': nasa('AST_L1T', {
      kind: 'Image', level: 1, gives: 'Images on a map grid, in three bands of visible and near infrared light, six of shortwave infrared until April 2008 and five of heat until January 2026. Scenes at night have only the heat bands.',
      format: 'GeoTIFF', opens: gis, size: '5–60 MB', from: '2000-03-04', to: '2026-11-29', version: '4', doi: '10.5067/ASTER/AST_L1T.004', search: { version: '004', file: /_(VNIR|TIR)\.tif$/ }
    }),
    'terra:MOP02J': nasa('MOP02J', {
      kind: 'Points', gives: 'The total amount of carbon monoxide and its amount at ten heights, for each pixel. One file holds a whole day.',
      format: 'HDF5', size: '160–380 MB', from: '2000-03-03', to: '2025-01-31', gap: ['2001-05-07', '2001-08-24'], version: '10', doi: '10.5067/TERRA/MOPITT/MOP02J_L2.010', search: { globe: true, file: /\.he5$/ }
    }),
    'terra:MIL2ASAE': nasa('MIL2ASAE', {
      kind: 'Map', gives: 'How much light the particles block, and the share of small, large and non-round ones.',
      size: '20–40 MB per orbit', from: '2000-03-01', to: '2022-10-12', version: '3', doi: '10.5067/TERRA/MISR/MIL2ASAE_L2.003', search: { version: '003' }
    }),
    'envisat:ENVISAT.ASA.WSM_1P': {
      ...image, gives: 'Radar images with 150 m pixels. One file is a strip about 400 km wide.',
      format: 'Envisat N1', size: 'Depends on the length of the strip', from: '2002-10-28', to: '2012-04-08', doi: '10.5270/EN1-4c37krv',
      files: [['Product page', 'https://earth.esa.int/eogateway/catalog/envisat-asar-ws-medium-resolution-l1-asa_wsm_1p-']],
      search: { archive: 'maap', id: 'ENVISAT.ASA.WSM_1P', asset: 'enclosure_n1', exact: true }
    },
    ers_2: {
      ...image, gives: 'Radar images with 30 m resolution. One file covers about 100 by 100 km.',
      format: 'Envisat E2', size: '125 MB', from: '1995-05-01', to: '2011-07-04',
      files: [['Product page', 'https://earth.esa.int/eogateway/catalog/ers-1-2-sar-im-precision-l1-sar_imp_1p-']],
      search: { archive: 'maap', id: 'SAR_IMP_1P', asset: 'enclosure_e2', exact: true }
    },
    'ers_2:GOME_MINDS_NO2': nasa('GOME_MINDS_NO2', {
      kind: 'Map', gives: 'The amount of nitrogen dioxide in the lower atmosphere above each pixel.',
      size: '0.5 MB per orbit', from: '1995-06-30', to: '2003-06-22', version: '1.1', doi: '10.5067/MEASURES/MINDS/DATA202'
    }),
    jers_1: {
      ...image, gives: 'Radar images with 18 m resolution. One file covers about 75 by 75 km.',
      format: 'CEOS in a ZIP file', size: 'About 50 MB', from: '1992-07-13', to: '1998-10-08', version: '1.0', doi: '10.5270/JE1-408s1ur',
      files: [['Product page', 'https://earth.esa.int/eogateway/catalog/jers-1-sar-level-1-precision-image']],
      search: { archive: 'maap', id: 'JERS-1.SAR.PRI', asset: 'enclosure_zip', exact: true }
    },
    radarsat_1: {
      kind: 'Image', level: 1, gives: 'Radar images that open directly in map software. The resolution depends on the mode.',
      format: 'GeoTIFF', opens: gis, account: 'None', size: '45–120 MB', from: '1996-03-04', to: '2013-03-29', terms: terms.canada,
      files: [['About the archive', 'https://registry.opendata.aws/radarsat-1/']], search: { archive: 'canada', id: 'Radarsat-1-L1-COG', days: 6300 }
    },
    topex_poseidon: nasa('TOPEX_POSEIDON_GDR_F', {
      kind: 'Points', gives: 'Sea surface height, wave height and wind speed along the track, about one point per second.',
      size: '5 MB', from: '1992-10-13', to: '2005-10-04', version: 'F', doi: '10.5067/TPXPS-GDRF1', search: { line: true }
    }),
    jason_1: nasa('JASON-1_L2_OST_GPR_E', {
      kind: 'Points', gives: 'Sea surface height, wave height and wind speed along the track, about one point per second.',
      size: '0.2 MB', from: '2002-01-15', to: '2012-03-03', version: 'E', doi: '10.5067/J1GPR-NC00E', search: { line: true }
    }),
    jason_2: {
      kind: 'Points', level: 2, gives: 'Sea surface height, wave height and wind speed along the track, about one point per second.',
      format: 'NetCDF', opens: python, account: 'None', from: '2008-07-04', to: '2019-10-01', terms: terms.noaa,
      files: [['Open NOAA page', 'https://www.ncei.noaa.gov/products/jason-satellite-products']], id: ['NOAA accession', '0043269']
    },
    orbview_2: nasa('SeaWiFS_L2_GAC_OC', {
      kind: 'Map', gives: 'Maps of ocean color, chlorophyll and the clarity of the water.',
      size: '2–10 MB', from: '1997-09-04', to: '2010-12-11', version: '2022.0', doi: '10.5067/ORBVIEW-2/SeaWiFS/L2/GAC/OC/2022.0', search: { version: '2022.0' }
    }),
    proba_v: {
      kind: 'Map', level: 3, gives: 'Maps of the vegetation index NDVI, one every ten days, in tiles of 10 by 10 degrees.',
      format: 'GeoTIFF', opens: gis, account: 'Free', size: '11 MB', from: '2013-10-16', to: '2020-06-30', version: '2', doi: '10.71570/ebq9-q955', terms: ['Free, the data policy of Proba-V applies', 'https://proba-v.vgt.vito.be/en/data-policy'],
      files: [['Open Terrascope', 'https://stacbrowser.terrascope.be/collections/terrascope-probav-s10-toc-ndvi-333m-cog-v2']],
      search: { archive: 'terrascope', id: 'terrascope-probav-s10-toc-ndvi-333m-cog-v2', asset: 'NDVI', picture: 'preview' }
    },
    spot_4: {
      kind: 'Map', level: 3, gives: 'Maps of the vegetation index NDVI, one every ten days, in files for whole continents.',
      format: 'HDF4', opens: python, account: 'Free', size: '45–80 MB', from: '1998-04-01', to: '2014-05-31', version: '3', doi: '10.71570/623a-8t25', terms: ['Free to download, VITO and CNES keep the rights', 'https://docs.terrascope.be/DataProducts/SPOT-VGT/SPOT-VGT_terms_of_use.pdf'],
      files: [['Open Terrascope', 'https://stacbrowser.terrascope.be/collections/terrascope-spotvgt-s10-ndvi-v2']],
      search: { archive: 'terrascope', id: 'terrascope-spotvgt-s10-ndvi-v2', asset: 'NDV', picture: 'QL' }
    },
    grace: nasa('TELLUS_GRAC_L3_JPL_RL06_LND_v04', {
      kind: 'Map', level: 3, gives: 'Monthly maps of how much water the land gained or lost, in meters of water, on a 1° grid.',
      format: 'NetCDF or GeoTIFF', opens: gis, size: '5 MB', from: '2002-04-04', to: '2017-06-29', version: 'RL06v04', doi: '10.5067/TELND-3AJ64', search: { globe: true }
    }),
    cloudsat: nasa('CLDSAT_2B_GEOPROF', {
      kind: 'Points', gives: 'Profiles of cloud and rain up to about 25 km, with a value every 240 m.',
      size: '3–5 MB per orbit', from: '2006-06-02', to: '2023-12-20', gap: ['2020-08-27', '2021-12-15'], version: 'R06', doi: '10.5067/CLDSAT_2B_GEOPROF/P_R06', search: { line: true }
    }),
    quikscat: nasa('QSCAT_LEVEL_2B_OWV_COMP_12_KUSST_LCRES_4.1', {
      kind: 'Map', gives: 'Wind speed and direction at 10 m above the sea, with flags for rain and ice.',
      size: '20 MB per orbit', from: '1999-10-27', to: '2009-11-21', version: '4.1', doi: '10.5067/QSX12-L2B41'
    }),
    sac_d: nasa('AQUARIUS_L2_SSS_V5', {
      kind: 'Map', gives: 'Salinity at the sea surface along the three beams of the sensor.',
      format: 'HDF5', size: '13 MB per orbit', from: '2011-08-25', to: '2015-06-07', version: '5', doi: '10.5067/AQR50-2SOCS', search: { file: /_V5\.0$/ }
    }),
    nimbus_7: nasa('TOMSN7L3', { ...world, gives: 'Daily world maps of the total amount of ozone, in Dobson units.', from: '1978-11-01', to: '1993-05-06', doi: '10.5067/TOMS/N7/8300' }),
    meteor_3: nasa('TOMSM3L3', { ...world, gives: 'Daily world maps of the total amount of ozone, in Dobson units.', from: '1991-08-22', to: '1994-11-24', doi: '10.5067/TOMS/M3/8300' }),
    earth_probe: nasa('TOMSEPL3', { ...world, gives: 'Daily world maps of the total amount of ozone, in Dobson units.', from: '1996-07-22', to: '2005-12-14', doi: '10.5067/TOMS/EP/8300' }),
    'nimbus_7:CZCS_L2_OC': nasa('CZCS_L2_OC', {
      kind: 'Map', gives: 'Maps of ocean color and chlorophyll, in strips of a few minutes.',
      size: '20–40 MB', from: '1978-10-30', to: '1986-06-22', version: '2022.0', doi: '10.5067/NIMBUS-7/CZCS/L2/OC/2022.0', search: { version: '2022.0' }
    })
  })
  const like = (key, changes) => alike(records[key] || active[key], changes)
  const retired = { hours: undefined, arrives: undefined }
  const hot = {
    kind: 'Map', gives: 'A map of how hot the ground surface was when Landsat passed over. Clouds look cold. The QA_PIXEL band marks them.',
    search: { bands: [['lwir', 'Temperature']], numbers: undefined }
  }
  return {
    ...records,
    terra: like('snpp', { gives: 'Historical records of where and when MODIS on Terra and Aqua detected fires, including brightness and radiative power.', from: '2000-11-01', to: '2026-12-01', version: '6.1', doi: [['10.5067/FIRMS/MODIS/MCD14ML', 'NASA’s page behind this link is missing at the moment']], ee: 'FIRMS', validation: undefined }),
    sentinel_1a: like('sentinel_1c', { ...retired, from: '2014-10-03', to: '2026-06-29', search: { name: 'S1A_IW_GRDH' } }),
    sentinel_1b: like('sentinel_1c', { ...retired, from: '2016-09-26', to: '2021-12-23', search: { name: 'S1B_IW_GRDH' } }),
    landsat_2: like('landsat_1', { from: '1975-01-24', to: '1982-03-12', ee: ['LANDSAT/LM02/C02/T2', 'nearly all scenes'], search: { platform: 'landsat-2' } }),
    landsat_3: like('landsat_1', { from: '1978-03-07', to: '1983-03-31', ee: ['LANDSAT/LM03/C02/T2', 'nearly all scenes'], search: { platform: 'landsat-3' } }),
    landsat_4: like('landsat_7', { from: '1982-08-22', to: '1993-11-18', doi: '10.5066/P9IAXOVV', ee: 'LANDSAT/LT04/C02/T1_L2', search: { platform: 'landsat-4' } }),
    'landsat_7:LE07 Level-2 ST': like('landsat_7', hot),
    'landsat_5:LT05 Level-2 ST': like('landsat_7', { ...hot, from: '1984-03-05', to: '2012-05-05', doi: '10.5066/P9IAXOVV', ee: 'LANDSAT/LT05/C02/T1_L2', search: { ...hot.search, platform: 'landsat-5' } }),
    'landsat_4:LT04 Level-2 ST': like('landsat_7', { ...hot, from: '1982-08-22', to: '1993-11-18', doi: '10.5066/P9IAXOVV', ee: 'LANDSAT/LT04/C02/T1_L2', search: { ...hot.search, platform: 'landsat-4' } }),
    ers_1: like('ers_2', { format: 'Envisat E1', from: '1991-07-27', to: '2000-03-10', search: { asset: 'enclosure_e1', days: 1500, limit: 60 } }),
    landsat_5: like('landsat_7', { from: '1984-03-05', to: '2012-05-05', doi: '10.5066/P9IAXOVV', ee: 'LANDSAT/LT05/C02/T1_L2', search: { platform: 'landsat-5' } }),
    'sentinel_1a:IW SLC': like('sentinel_1c:IW SLC', { ...retired, from: '2014-10-04', to: '2026-06-29', search: { name: 'S1A_IW_SLC' } }),
    'sentinel_1b:IW SLC': like('sentinel_1c:IW SLC', { ...retired, from: '2016-08-20', to: '2021-12-23', search: { name: 'S1B_IW_SLC' } })
  }
}
