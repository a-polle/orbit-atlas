import { firms, laads, earthdata, nasa, sister, alike, searchEarthdata, landsatFiles, olderBands, terms, python, gis, table } from './sources.js'

// Retired satellites with a free archive. The end date is the last day with
// data in that archive. Re-entry dates come from the CelesTrak catalog.
export function legacyMissions(viirs, sentinel1, landsat) {
  const old = { through:undefined, swathNote:undefined, swathSource:undefined }
  return [
    {
      ...viirs, id: 'snpp', norad:37849, name: 'Suomi NPP', alias: 'SNPP', image: 'suomi.webp',
      agencies: {
        NOAA: 'https://www.nesdis.noaa.gov/news/noaa-deorbit-the-suomi-npp-satellite-after-more-15-years-service',
        NASA: nasa('suomi-npp')
      },
      artSource: nasa('suomi-npp'),
      credit: 'NASA', launch: '2011-10-28', ended: '2026-11-02', reentered: '2026-12-12',
      product: 'VNP14IMGTML', data: firms + 'download/',
      note: 'The data ended on 2 November 2026. For later fires, choose NOAA-20 or NOAA-21, which carry the same sensor.',
      source: laads + 'VNP14IMG', reference: 'https://science.nasa.gov/mission/suomi-npp/'
    },
    {
      id:'terra', norad:25994, name:'Terra', alias:'EOS AM-1 MOD14',
      agencies: { NASA: nasa('terra') },
      image:'terra.webp', credit:'NASA', launch:'1999-12-18', ended:'2026-12-01', altitude:690,
      artSource: nasa('terra'),
      sensor:'MODIS', instrument:'Moderate Resolution Imaging Spectroradiometer', tech:'Thermal',
      measures:['fire'], swath:2330, sunlit:false, pixel:'1 km', km:1,
      interval:12, frequency:'Twice daily', cycle:'once by day, once by night', coverage:'Global',
      product:'MCD14ML', provider:'NASA FIRMS', data:firms+'download/',
      source:laads+'MOD14', reference:'https://mcst.gsfc.nasa.gov/news/terra-modis-end-science',
      note:'Terra recorded fires for more than 26 years, usually in the late morning and evening. Aqua passes in the afternoon and at night, so do not mix the two when you compare years. NASA turned off MODIS on Terra on 1 December 2026.'
    },
    sister(sentinel1, {
      ...old, id:'sentinel_1a', family:'Sentinel-1A/B', norad:39634, name:'Sentinel-1A', alias:'S1A',
      launch:'2014-04-03', ended:'2026-06-29', together:'6 days with 1B until 2021',
      note:'Sentinel-1A took radar images with the same geometry from October 2014 to June 2026. That makes it a good choice for comparing coasts, forests and lakes over many years. Calm water looks dark in the images, so floods stand out.'
    }),
    sister(sentinel1, {
      ...old, id:'sentinel_1b', family:'Sentinel-1A/B', norad:41456, name:'Sentinel-1B', alias:'S1B',
      launch:'2016-04-25', ended:'2021-12-23', together:'6 days with 1A',
      note:'Sentinel-1B stopped sending images after a power failure on 23 December 2021. Until then it flew six days apart from Sentinel-1A, so together they show changes from week to week. Calm water looks dark in the images, so floods stand out.'
    }),
    sister(landsat, {
      ...old, id:'landsat_7', family:'Landsat 5/7', norad:25682, name:'Landsat 7', alias:'L7 Landsat-7 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-7', NASA: nasa('landsat-7') },
      image:'ls7.jpg', launch:'1999-04-15', ended:'2024-01-19', together:'8 days with Landsat 5 until 2011', artSource: nasa('landsat-7'), reference: nasa('landsat-7'),
      sensor:'ETM+', instrument:'Enhanced Thematic Mapper Plus', product:'LE07 Level-2 SR',
      note:'A mirror that corrected the scan lines failed on 31 May 2003. Images after that date, called SLC-off, have striped gaps that cover about 22% of each scene.'
    }),
    sister(landsat, {
      ...old, id:'landsat_5', family:'Landsat 5/7', norad:14780, name:'Landsat 5', alias:'L5 Landsat-5 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-5', NASA: nasa('landsat-5') },
      image:'ls5.webp', launch:'1984-03-01', ended:'2012-05-05', together:'8 days with Landsat 7 from 1999', artSource: nasa('landsat-5'), reference: nasa('landsat-5'),
      sensor:'TM', instrument:'Thematic Mapper', product:'LT05 Level-2 SR',
      note:'Compare these images with Landsat 8 or 9 to see how a coast, city or forest has changed since 1984. Some regions have few images, because Landsat 5 sent them straight to the ground stations in view. Regular imaging stopped in November 2011.'
    }),
    {
      id:'envisat', norad:27386, name:'Envisat', alias:'Environmental Satellite MERIS algae phytoplankton turbidity chlorophyll',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/envisat' },
      image:'envisat.jpg', credit:'ESA', launch:'2002-03-01', ended:'2012-04-08', altitude:774,
      artSource: 'https://earth.esa.int/eogateway/missions/envisat',
      sensor:'MERIS', instrument:'Medium Resolution Imaging Spectrometer', tech:'Optical',
      measures:['ocean','quality'], swath:1150, sunlit:true, pixel:'300 m', km:0.3,
      interval:72, frequency:'3 days', cycle:'to cover the globe', coverage:'Global waters',
      product:'MERIS_L2_FRS_OC', provider:'NASA Earthdata', data:earthdata+'MERIS_L2_FRS_OC',
      source:'https://earth.esa.int/eogateway/instruments/meris', reference:'https://earth.esa.int/eogateway/missions/envisat',
      note:'MERIS is the forerunner of the camera on Sentinel-3. Contact with Envisat was lost on 8 April 2012. At about eight tonnes it is one of the largest pieces of debris in orbit.'
    },
    {
      id:'alos', norad:28931, name:'ALOS', alias:'Daichi PALSAR L-band',
      agencies: { JAXA: 'https://global.jaxa.jp/projects/sat/alos/' },
      image:'alos.jpg', credit:'JAXA', launch:'2006-01-24', ended:'2011-04-21', altitude:692,
      artSource: 'https://global.jaxa.jp/projects/sat/alos/',
      sensor:'PALSAR', instrument:'Phased Array type L-band Synthetic Aperture Radar', tech:'Radar',
      measures:['deformation','forest','flood','land'], swath:70, sunlit:false, pixel:'10 m', km:0.01,
      interval:1104, frequency:'46 days', cycle:'until the track repeats', coverage:'Selected regions',
      product:'PALSAR Level 1.1', provider:'Alaska Satellite Facility', data:'https://search.asf.alaska.edu/#/?dataset=ALOS',
      source:'https://www.earthdata.nasa.gov/data/instruments/palsar', reference:'https://global.jaxa.jp/projects/sat/alos/',
      note:'The long radar waves of PALSAR pass through leaves, so they can show ground movement even under forests. Its archive covers the 2008 Wenchuan and the 2011 Tohoku earthquakes. The values shown apply to its fine mode.'
    },
    {
      id:'calipso', norad:29108, name:'CALIPSO', alias:'Cloud-Aerosol Lidar and Infrared Pathfinder profile',
      agencies: { NASA: nasa('calipso'), CNES: 'https://cnes.fr/en/projects/calipso' },
      image:'calipso.jpg', credit:'NASA, with CloudSat behind it', launch:'2006-04-28', ended:'2023-06-30', altitude:689,
      artSource: nasa('calipso'),
      sensor:'CALIOP', instrument:'Cloud-Aerosol Lidar with Orthogonal Polarization', tech:'Lidar',
      measures:['aerosol','cloud'], swath:20, nadir:true, sunlit:false, pixel:'5 km', km:5,
      interval:384, frequency:'16 days', cycle:'until the track repeats', coverage:'Global tracks',
      product:'CAL_LID_L2_05kmAPro', provider:'NASA Earthdata', data:earthdata+'CAL_LID_L2_05kmAPro-Standard-V5-00',
      source:'https://www.eoportal.org/satellite-missions/calipso', reference:nasa('calipso'),
      note:'CALIPSO recorded the height of smoke, dust and cloud layers for 17 years. EarthCARE carries a laser of another wavelength, so the two records do not simply continue each other. The 5 km resolution applies along the track. The 16-day repeat applies until September 2018, when the orbit was lowered.'
    },
    {
      id:'trmm', norad:25063, name:'TRMM', alias:'Tropical Rainfall Measuring Mission typhoon hurricane',
      agencies: { NASA: nasa('trmm'), JAXA: 'https://global.jaxa.jp/projects/sat/trmm/' },
      image:'trmm.jpg', credit:'NASA', launch:'1997-11-27', ended:'2015-04-01', reentered:'2015-06-16', altitude:402, inclined:true,
      artSource: nasa('trmm'),
      sensor:'PR', instrument:'Precipitation Radar', tech:'Radar',
      measures:['rain','storm'], swath:247, sunlit:false, pixel:'5 km', km:5,
      interval:null, frequency:'Variable', cycle:'differs by place', coverage:'36° S to 36° N',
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
      interval:null, frequency:'Variable', cycle:'campaigns of about a month', coverage:'Global tracks',
      product:'GLAH06', provider:'NASA Earthdata', data:earthdata+'GLAH06',
      source:'https://nsidc.org/data/glah06/versions/34', reference:nasa('icesat'),
      note:'Together with ICESat-2, these heights show how much a glacier or ice sheet has thinned since 2003. Their reference surfaces are about 0.7 m apart, so convert the heights first. Their tracks differ too, so compare only spots close together.'
    }
  ]
}

// What each archive holds, in the form that access.js describes.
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
  const like = (key, changes) => alike(records[key] || active[key], changes)
  const retired = { hours: undefined, arrives: undefined }
  return {
    ...records,
    terra: like('snpp', { gives: 'Historical records of where and when MODIS on Terra and Aqua detected fires, including brightness and radiative power.', from: '2000-11-01', to: '2026-12-01', version: '6.1', doi: [['10.5067/FIRMS/MODIS/MCD14ML', 'NASA’s page behind this link is missing at the moment']], ee: 'FIRMS', validation: undefined }),
    sentinel_1a: like('sentinel_1c', { ...retired, from: '2014-10-03', to: '2026-06-29', search: { name: 'S1A_IW_GRDH' } }),
    sentinel_1b: like('sentinel_1c', { ...retired, from: '2016-09-26', to: '2021-12-23', search: { name: 'S1B_IW_GRDH' } }),
    landsat_5: like('landsat_7', { from: '1984-03-05', to: '2012-05-05', doi: '10.5066/P9IAXOVV', ee: 'LANDSAT/LT05/C02/T1_L2', search: { platform: 'landsat-5' } }),
    'sentinel_1a:IW SLC': like('sentinel_1c:IW SLC', { ...retired, from: '2014-10-04', to: '2026-06-29', search: { name: 'S1A_IW_SLC' } }),
    'sentinel_1b:IW SLC': like('sentinel_1c:IW SLC', { ...retired, from: '2016-08-20', to: '2021-12-23', search: { name: 'S1B_IW_SLC' } })
  }
}
