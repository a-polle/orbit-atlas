import { firms, laads, earthdata, nasa, oscar, at, guides, lpdaac, sister } from './sources.js'

// The scanner of the first three Landsats. The pixels were 79 m apart.
const mss = {
  id:'landsat_1', wmo:'landsat_1_erts', family:'Landsat 1/2/3', norad:6126, name:'Landsat 1', alias:'L1 Landsat-1 MSS ERTS-1',
  agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-1', NASA: nasa('landsat-1') },
  image:'landsat2.webp', credit:'NASA', pictured:'Landsat 2', artSource: nasa('landsat-3'), launch:'1972-07-23', ended:'1978-01-07', altitude:907,
  sensor:'MSS', instrument:'Multispectral Scanner', tech:'Optical', measures:['land','forest','water'],
  swath:185, sunlit:true, pixel:'79 m', km:0.079, interval:432, frequency:'18 days', cycle:'until the track repeats', together:'9 days with Landsat 2 from 1975', coverage:'Global land',
  product:'LM01 Level-1', provider:'USGS EarthExplorer', data:'https://earthexplorer.usgs.gov/',
  source:'https://landsat.gsfc.nasa.gov/the-multispectral-scanner-system/', reference:'https://www.usgs.gov/landsat-missions/landsat-1', swathSource:oscar+'mss',
  note:'See how a coast, a forest or a city looked in the 1970s. The scanner had two visible and two infrared bands but no blue one, so colors look different. About half of the files are misplaced by several pixels. Files with L1TP in the name are placed accurately.'
}

// Radar altimeters on the track that Sentinel-6 follows today.
const topex = {
  id:'topex_poseidon', family:'TOPEX/Poseidon and Jason-1/2', norad:22076, name:'TOPEX/Poseidon', alias:'TOPEX altimeter altimetry sea surface height waves',
  agencies: { NASA: nasa('topex-poseidon'), CNES: 'https://cnes.fr/en/projects/jason' },
  image:'topex.webp', credit:'NASA / JPL', artSource:'https://www.jpl.nasa.gov/missions/topex-poseidon/', launch:'1992-08-10', ended:'2005-10-04', altitude:1336, inclined:true,
  sensor:'NRA', instrument:'NASA Radar Altimeter, used in turn with the French Poseidon', tech:'Radar', measures:['sea'],
  swath:20, nadir:true, sunlit:false, swathNote:'The altimeter measured only below its track, and neighboring tracks are about 315 km apart at the equator.',
  pixel:'≈ 6 km', km:6, interval:238, frequency:'10 days', cycle:'until the track repeats', coverage:'66° S to 66° N',
  provider:'NASA Earthdata', ...at('TOPEX_POSEIDON_GDR_F'), source:'https://doi.org/10.5067/TPXPS-GDRF1', reference:'https://www.jpl.nasa.gov/missions/topex-poseidon/', swathSource:oscar+'nra',
  note:'The record of global sea level starts with this satellite. Jason-1, Jason-2, Jason-3 and Sentinel-6 followed on the same track, and TOPEX itself moved to another one in August 2002. For trends, use the weekly maps that join all of them, because each altimeter reads slightly higher or lower than the others.'
}

// Ozone maps from four satellites with the same kind of sensor, three of them here.
const toms = {
  id:'nimbus_7', family:'Nimbus-7, Meteor-3, Earth Probe', norad:11080, name:'Nimbus-7', alias:'TOMS ozone hole',
  agencies: { NASA: nasa('nimbus') },
  image:'nimbus7.webp', credit:'NASA', artSource:'https://commons.wikimedia.org/wiki/File:Nimbus_rendering.jpg', launch:'1978-10-24', ended:'1993-05-06', altitude:947,
  sensor:'TOMS', instrument:'Total Ozone Mapping Spectrometer', tech:'Spectrometer', measures:['ozone'], swath:3000, sunlit:true,
  pixel:'1° × 1.25°', km:139, interval:24, frequency:'Daily', cycle:'one global map', coverage:'Global',
  provider:'NASA Earthdata', ...at('TOMSN7L3'), source:'https://doi.org/10.5067/TOMS/N7/8300', reference: nasa('nimbus'), swathSource:oscar+'toms',
  note:'These maps confirmed the ozone hole over Antarctica in the 1980s and show how it grew. The sensor needed sunlight, so the polar night is empty. Aura and Sentinel-5P measure ozone today.'
}

const ers = {
  id:'ers_2', family:'ERS-1/2', norad:23560, name:'ERS-2', alias:'European Remote Sensing Satellite SAR radar',
  agencies: { ESA: 'https://earth.esa.int/eogateway/missions/ers' },
  image:'ers2.webp', credit:'ESA', artSource:'https://earth.esa.int/eogateway/missions/ers', launch:'1995-04-21', ended:'2011-07-04', reentered:'2024-02-21', altitude:785,
  sensor:'AMI', instrument:'Active Microwave Instrument, used as an imaging radar', tech:'Radar', measures:['flood','seaIce','forest','land'],
  swath:100, sunlit:false, pixel:'30 m', km:0.03, interval:840, frequency:'35 days', cycle:'until the track repeats', coverage:'Selected regions',
  product:'SAR_IMP_1P', provider:'ESA', data:'https://earth.esa.int/eogateway/catalog/ers-1-2-sar-im-precision-l1-sar_imp_1p-',
  source:'https://earth.esa.int/eogateway/catalog/ers-1-2-sar-im-precision-l1-sar_imp_1p-', reference:'https://earth.esa.int/eogateway/missions/ers', swathSource:oscar+'ami_sar',
  note:'Radar images from before Sentinel-1, for example of floods, sea ice and coasts. The radar was only switched on within view of a ground station, so some regions have hundreds of images and others none. Images are not on a map grid, so open them in SNAP.'
}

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
      image:'terra.webp', credit:'NASA', launch:'1999-12-18', ended:'2026-12-01', altitude:705,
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
      note:'Sentinel-1A took radar images from the same tracks and angles from October 2014 to June 2026. That makes it a good choice for comparing coasts, forests and lakes over many years. Calm water looks dark in the images, so floods stand out.'
    }),
    sister(sentinel1, {
      ...old, id:'sentinel_1b', family:'Sentinel-1A/B', norad:41456, name:'Sentinel-1B', alias:'S1B',
      launch:'2016-04-25', ended:'2021-12-23', together:'6 days with 1A',
      note:'Sentinel-1B stopped sending images after a power failure on 23 December 2021. Until then it flew six days apart from Sentinel-1A, so together they show changes from week to week. Calm water looks dark in the images, so floods stand out.'
    }),
    sister(landsat, {
      ...old, id:'landsat_7', family:'Landsat 4/5/7', norad:25682, name:'Landsat 7', alias:'L7 Landsat-7 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-7', NASA: nasa('landsat-7') },
      image:'ls7.jpg', launch:'1999-04-15', ended:'2024-01-19', together:'8 days with Landsat 5 until 2011', artSource: nasa('landsat-7'), reference: nasa('landsat-7'),
      sensor:'ETM+', instrument:'Enhanced Thematic Mapper Plus', product:'LE07 Level-2 SR',
      note:'A mirror that corrected the scan lines failed on 31 May 2003. Images after that date, called SLC-off, have striped gaps that cover about 22% of each scene. From May 2022 on, Landsat 7 flew lower and off its usual track.'
    }),
    sister(landsat, {
      ...old, id:'landsat_5', family:'Landsat 4/5/7', norad:14780, name:'Landsat 5', alias:'L5 Landsat-5 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-5', NASA: nasa('landsat-5') },
      image:'ls5.webp', launch:'1984-03-01', ended:'2012-05-05', together:'8 days with Landsat 7 from 1999', artSource: nasa('landsat-5'), reference: nasa('landsat-5'),
      sensor:'TM', instrument:'Thematic Mapper', product:'LT05 Level-2 SR',
      note:'Compare these images with Landsat 8 or 9 to see how a coast, city or forest has changed since 1984. Some regions have few images, because Landsat 5 could only send them while a ground station was in view. Regular imaging stopped in November 2011, and only a few scenes are from 2012.'
    }),
    sister(landsat, {
      ...old, id:'landsat_4', family:'Landsat 4/5/7', norad:13367, name:'Landsat 4', alias:'L4 Landsat-4 NDVI NBR',
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-4', NASA: nasa('landsat-4') },
      image:'ls5.webp', pictured:'Landsat 5', launch:'1982-07-16', ended:'1993-11-18', reentered:'2025-10-08', together:'8 days with Landsat 5 from 1987', artSource: nasa('landsat-5'), reference:'https://www.usgs.gov/landsat-missions/landsat-4',
      sensor:'TM', instrument:'Thematic Mapper', product:'LT04 Level-2 SR',
      note:'Landsat 4 was the first satellite with 30 m pixels in this archive, two years before Landsat 5. Its radio link and part of its power supply failed within a year. There are almost no images from 1984 to 1986, and most are from 1988 and 1989.'
    }),
    mss,
    sister(mss, {
      id:'landsat_2', norad:7615, name:'Landsat 2', alias:'L2 Landsat-2 MSS ERTS-B', launch:'1975-01-22', ended:'1982-03-12', altitude:908, pictured:undefined,
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-2', NASA: nasa('landsat-2') }, reference:'https://www.usgs.gov/landsat-missions/landsat-2', together:'9 days with Landsat 3 from 1978', product:'LM02 Level-1'
    }),
    sister(mss, {
      id:'landsat_3', norad:10702, name:'Landsat 3', alias:'L3 Landsat-3 MSS', launch:'1978-03-05', ended:'1983-03-31', altitude:915,
      agencies: { USGS: 'https://www.usgs.gov/landsat-missions/landsat-3', NASA: nasa('landsat-3') }, reference:'https://www.usgs.gov/landsat-missions/landsat-3', together:'9 days with Landsat 2', product:'LM03 Level-1',
      note:'Landsat 3 was the last Landsat that carried only the early scanner with 79 m pixels. From 1980 on, the left third of many images is damaged. About half of the files are misplaced by several pixels. Files with L1TP in the name are placed accurately.'
    }),
    {
      id:'noaa_19', norad:33591, name:'NOAA-7 to NOAA-19', craft:'NOAA-19', alias:'NOAA AVHRR POES TIROS Pathfinder NOAA-9 NOAA-11 NOAA-14 NOAA-15 NOAA-16 NOAA-17 NOAA-18',
      agencies: { NOAA: 'https://www.ospo.noaa.gov/operations/poes/' },
      image:'noaa19.webp', credit:'NASA', photo:true, pictured:'NOAA-19', artSource:'https://images.nasa.gov/details/KSC-2009-1380', launch:'2009-02-06', ended:'2013-12-31', altitude:870,
      sensor:'AVHRR', instrument:'Advanced Very High Resolution Radiometer', tech:'Optical',
      measures:['crops','drought'], swath:2900, sunlit:true, pixel:'0.05° (≈ 5.5 km)', km:5.5,
      interval:24, frequency:'Daily', cycle:'one global map', coverage:'Global land',
      product:'NOAA NDVI record, version 5', provider:'NOAA Open Data', data:'https://noaa-cdr-ndvi-pds.s3.amazonaws.com/index.html#data/',
      source:'https://www.ncei.noaa.gov/products/climate-data-records/normalized-difference-vegetation-index', reference:'https://www.ospo.noaa.gov/operations/poes/', swathSource:oscar+'avhrr_3',
      note:'The longest daily record of how green the land is. It joins seven satellites that carried the same kind of sensor. Each of them drifted to a later time of day as it aged, which changes the light. Since 2014, VIIRS continues the record in the same archive.'
    },
    {
      id:'envisat', norad:27386, name:'Envisat', alias:'Environmental Satellite MERIS algae phytoplankton turbidity chlorophyll',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/envisat' },
      image:'envisat.jpg', credit:'ESA', launch:'2002-03-01', ended:'2012-04-08', altitude:785,
      artSource: 'https://earth.esa.int/eogateway/missions/envisat',
      sensor:'MERIS', instrument:'Medium Resolution Imaging Spectrometer', tech:'Optical',
      measures:['ocean','quality'], swath:1150, sunlit:true, pixel:'300 m', km:0.3,
      interval:72, frequency:'3 days', cycle:'to cover the globe', coverage:'Global waters',
      product:'MERIS_L2_FRS_OC', provider:'NASA Earthdata', data:earthdata+'MERIS_L2_FRS_OC',
      source:'https://earth.esa.int/eogateway/instruments/meris', reference:'https://earth.esa.int/eogateway/missions/envisat',
      note:'MERIS is the forerunner of the camera on Sentinel-3. Contact with Envisat was lost on 8 April 2012. At about eight metric tons, it is one of the largest pieces of debris in orbit.'
    },
    ers,
    sister(ers, {
      id:'ers_1', norad:21574, name:'ERS-1', launch:'1991-07-17', ended:'2000-03-10', reentered:undefined, pictured:'ERS-2',
      note:'ERS-1 was the first European radar satellite. In 1995 and 1996 it flew one day ahead of ERS-2, and pairs from those months are still used to map elevation and the movement of ice. Its orbit changed several times before that, with repeats of 3, 35 and 168 days. From June 1996 on it was only a backup.'
    }),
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
      id:'jers_1', wmo:'jers', norad:21867, name:'JERS-1', alias:'Fuyo-1 L-band SAR',
      agencies: { JAXA: 'https://global.jaxa.jp/projects/sat/jers1/index.html' },
      image:'jers1.webp', credit:'JAXA', artSource:'https://global.jaxa.jp/projects/sat/jers1/index.html', launch:'1992-02-11', ended:'1998-10-08', reentered:'2001-12-03', altitude:568,
      sensor:'SAR', instrument:'Synthetic Aperture Radar in the L-band', tech:'Radar', measures:['forest','flood','land'],
      swath:75, sunlit:false, pixel:'18 m', km:0.018, interval:1056, frequency:'44 days', cycle:'until the track repeats', coverage:'Selected regions',
      product:'JERS-1.SAR.PRI', provider:'ESA', data:'https://earth.esa.int/eogateway/catalog/jers-1-sar-level-1-precision-image',
      source:'https://earth.esa.int/eogateway/catalog/jers-1-sar-level-1-precision-image', reference:'https://www.eoportal.org/satellite-missions/jers-1', swathSource:oscar+'sar_jers',
      note:'The long waves of this radar pass through leaves, so clearings and flooded forest stand out. ESA’s archive holds only what its own ground stations received, mostly Europe, North Africa, Greenland and the Arctic seas. The Americas, Australia and nearly all of East Asia are missing.'
    },
    {
      id:'radarsat_1', norad:23710, name:'RADARSAT-1', alias:'RADARSAT C-band SAR Arctic',
      agencies: { CSA: 'https://www.asc-csa.gc.ca/eng/satellites/radarsat1/' },
      image:'radarsat1.webp', credit:'Canadian Space Agency', artSource:'https://www.asc-csa.gc.ca/eng/satellites/radarsat1/', launch:'1995-11-04', ended:'2013-03-29', altitude:798,
      sensor:'SAR', instrument:'Synthetic Aperture Radar in the C-band', tech:'Radar', measures:['seaIce','flood','land'],
      swath:500, swathNote:'The width depends on the mode, from 45 km with 8 m pixels to 500 km with 100 m pixels.', sunlit:false, pixel:'8–100 m', km:0.1, interval:576, frequency:'24 days', cycle:'until the track repeats', coverage:'Selected regions',
      product:'Radarsat-1-L1-COG', provider:'Canadian government', data:'https://registry.opendata.aws/radarsat-1/',
      source:'https://registry.opendata.aws/radarsat-1/', reference:'https://www.eoportal.org/satellite-missions/radarsat-1', swathSource:'https://www.eoportal.org/satellite-missions/radarsat-1',
      note:'Canada built this radar to watch sea ice. About a third of its images are open here without an account. Most show Canada, Alaska and the Arctic, and some Antarctica. There are few images before 1998, and other regions have gaps of years.'
    },
    topex,
    sister(topex, {
      id:'jason_1', norad:26997, name:'Jason-1', alias:'Jason altimeter altimetry sea surface height waves', launch:'2001-12-07', ended:'2012-03-03', altitude:1336,
      agencies: { NASA: nasa('jason-1'), CNES: 'https://cnes.fr/en/projects/jason' }, image:'jason1.webp', artSource:'https://photojournal.jpl.nasa.gov/catalog/PIA04237',
      sensor:'Poseidon-2', instrument:'Poseidon-2 radar altimeter', ...at('JASON-1_L2_OST_GPR_E'), source:'https://doi.org/10.5067/J1GPR-NC00E', reference:'https://www.eoportal.org/satellite-missions/jason-1', swathSource:oscar+'poseidon_2',
      note:'Jason-1 continued the sea level record of TOPEX/Poseidon. In early 2009 it moved to a track between those of Jason-2. In May 2012 it went to a lower orbit to map the sea floor, which shapes the height of the sea surface. This product ends before that.'
    }),
    sister(topex, {
      id:'jason_2', norad:33105, name:'Jason-2', alias:'Jason OSTM altimeter altimetry sea surface height waves', launch:'2008-06-20', ended:'2019-10-01', altitude:1336,
      agencies: { NOAA: 'https://www.ncei.noaa.gov/products/jason-satellite-products', NASA: 'https://sealevel.nasa.gov/missions/jason-2', CNES: 'https://cnes.fr/en/projects/jason', EUMETSAT: 'https://www.eumetsat.int/our-satellites/jason-series' }, image:'jason2.webp', artSource:'https://photojournal.jpl.nasa.gov/catalog/PIA18158',
      sensor:'Poseidon-3', instrument:'Poseidon-3 radar altimeter', product:'OSTM/Jason-2 GDR', provider:'NOAA NCEI', data:'https://www.ncei.noaa.gov/products/jason-satellite-products',
      source:'https://www.ncei.noaa.gov/products/jason-satellite-products', reference:'https://www.eumetsat.int/our-satellites/jason-series', swathSource:oscar+'poseidon_3',
      note:'Jason-2 carried the sea level record from 2008 until Jason-3 took over in 2016. It then moved to a track between those of Jason-3, and in July 2017 to a lower orbit. Use the years before October 2016 for a record on one track.'
    }),
    {
      id:'orbview_2', wmo:'orbview_2_seastar', norad:24883, name:'SeaWiFS', alias:'OrbView-2 SeaStar chlorophyll phytoplankton',
      agencies: { NASA: nasa('seawifs') },
      image:'seawifs.webp', credit:'NASA', artSource: nasa('seawifs'), launch:'1997-08-01', ended:'2010-12-11', altitude:705,
      sensor:'SeaWiFS', instrument:'Sea-viewing Wide Field-of-view Sensor on OrbView-2', tech:'Optical', measures:['ocean','quality'],
      swath:1502, sunlit:true, pixel:'4.5 km', km:4.5, interval:48, frequency:'2 days', cycle:'to cover the globe', coverage:'Global waters',
      provider:'NASA Earthdata', ...at('SeaWiFS_L2_GAC_OC'), source:'https://oceancolor.gsfc.nasa.gov/about/missions/seawifs/', reference:'https://oceancolor.gsfc.nasa.gov/about/missions/seawifs/',
      note:'The long daily record of ocean color starts here. It shows where phytoplankton grew, for example during the strong El Niño of 1997 and 1998. Files are missing for months in 2008 and 2009. Some regions also have files with 1.1 km pixels, called SeaWiFS_L2_MLAC_OC.'
    },
    {
      id:'proba_v', family:'SPOT-4 and Proba-V', norad:39159, name:'Proba-V', alias:'PROBA VGT SPOT-VEGETATION',
      agencies: { ESA: 'https://earth.esa.int/eogateway/missions/proba-v' },
      image:'probav.webp', credit:'ESA', artSource:'https://earth.esa.int/eogateway/missions/proba-v', launch:'2013-05-07', ended:'2020-06-30', altitude:820,
      sensor:'VGT-P', instrument:'Vegetation instrument, a smaller version of the one on SPOT', tech:'Optical', measures:['crops','drought'],
      swath:2250, sunlit:true, pixel:'333 m', km:0.333, interval:240, frequency:'10 days', cycle:'one map', coverage:'Global land',
      product:'PROBAV_S10_TOC_NDVI_333M', provider:'Terrascope', data:'https://stacbrowser.terrascope.be/collections/terrascope-probav-s10-toc-ndvi-333m-cog-v2',
      source:'https://docs.terrascope.be/DataProducts/PROBA-V/ProductsOverview.html', reference:'https://earth.esa.int/eogateway/missions/proba-v', swathSource:'https://www.eoportal.org/satellite-missions/proba-v',
      note:'These maps show how green the land was, in steps of ten days that leave out most clouds. Proba-V could not correct its orbit, so it passed earlier and earlier in the morning toward the end. Sentinel-3 continues these maps.'
    },
    {
      id:'spot_4', family:'SPOT-4 and Proba-V', norad:25260, name:'SPOT-4', alias:'SPOT VEGETATION VGT SPOT-5',
      agencies: { CNES: 'https://cnes.fr/en/projects/spot' },
      image:'probav.webp', credit:'ESA', pictured:'Proba-V', artSource:'https://earth.esa.int/eogateway/missions/proba-v', launch:'1998-03-24', ended:'2014-05-31', altitude:832,
      sensor:'VEGETATION', instrument:'Vegetation instrument on SPOT-4 and SPOT-5', tech:'Optical', measures:['crops','drought'],
      swath:2200, sunlit:true, pixel:'1 km', km:1, interval:240, frequency:'10 days', cycle:'one map', coverage:'Global land',
      product:'SPOT-VGT S10 NDVI', provider:'Terrascope', data:'https://stacbrowser.terrascope.be/collections/terrascope-spotvgt-s10-ndvi-v2',
      source:'https://stacbrowser.terrascope.be/collections/terrascope-spotvgt-s10-ndvi-v2', reference:'https://www.eoportal.org/satellite-missions/proba-v', swathSource:oscar+'vegetation',
      note:'Sixteen years of vegetation maps in steps of ten days. They come from SPOT-4 and, since the start of 2003, from SPOT-5. The marker shows SPOT-4. For a single field, Landsat has more detail but far fewer dates.'
    },
    {
      id:'grace', wmo:'grace_a', norad:27391, name:'GRACE', alias:'Gravity Recovery and Climate Experiment aquifer groundwater',
      agencies: { NASA: nasa('grace'), GFZ: 'https://www.gfz.de/' },
      image:'grace1.webp', credit:'NASA / JPL', artSource:'https://photojournal.jpl.nasa.gov/catalog/PIA04236', launch:'2002-03-17', ended:'2017-06-29', reentered:'2018-03-10', altitude:485, inclined:true,
      sensor:'HAIRS', instrument:'K-band ranging system, measured the distance between the two satellites', tech:'Gravity', measures:['storage','ice','drought'],
      swath:null, monthly:true, sunlit:false, swathNote:'GRACE took no pictures. Two satellites about 220 km apart measured the distance between them, which changes with the gravity below.',
      pixel:'≈ 300 km', km:300, interval:720, frequency:'Monthly', cycle:'one global map', coverage:'Global land',
      provider:'NASA Earthdata', ...at('TELLUS_GRAC_L3_JPL_RL06_LND_v04'), source:'https://doi.org/10.5067/TELND-3AJ64', reference: nasa('grace'), swathSource:oscar+'hairs',
      note:'GRACE showed how much groundwater India and California were losing. Each map holds all water together, so subtract snow, lakes and soil moisture to get the groundwater. About 20 months are missing, most of them after 2011. For a record until today, use the file of GRACE-FO, which includes these years.'
    },
    {
      id:'calipso', norad:29108, name:'CALIPSO', alias:'Cloud-Aerosol Lidar and Infrared Pathfinder profile',
      agencies: { NASA: nasa('calipso'), CNES: 'https://cnes.fr/en/projects/calipso' },
      image:'calipso.jpg', credit:'NASA, with CloudSat behind it', launch:'2006-04-28', ended:'2023-06-30', altitude:705,
      artSource: nasa('calipso'),
      sensor:'CALIOP', instrument:'Cloud-Aerosol Lidar with Orthogonal Polarization', tech:'Lidar',
      measures:['aerosol','cloud'], swath:20, nadir:true, sunlit:false, pixel:'5 km', km:5,
      interval:384, frequency:'16 days', cycle:'until the track repeats', coverage:'Global tracks',
      product:'CAL_LID_L2_05kmAPro', provider:'NASA Earthdata', data:earthdata+'CAL_LID_L2_05kmAPro-Standard-V5-00',
      source:'https://www.eoportal.org/satellite-missions/calipso', reference:nasa('calipso'),
      note:'CALIPSO recorded the height of smoke, dust and cloud layers for 17 years. EarthCARE uses a laser of another wavelength, so its values cannot simply be added to this record. The 5 km resolution applies along the track. The 16-day repeat applies until September 2018, when the orbit was lowered.'
    },
    {
      id:'cloudsat', norad:29107, name:'CloudSat', alias:'A-Train cloud radar profile',
      agencies: { NASA: nasa('cloudsat') },
      image:'cloudsat.webp', credit:'NASA / JPL', artSource:'https://photojournal.jpl.nasa.gov/catalog/PIA03011', launch:'2006-04-28', ended:'2023-12-20', altitude:705,
      sensor:'CPR', instrument:'Cloud Profiling Radar', tech:'Radar', measures:['cloud','storm'],
      swath:20, nadir:true, sunlit:false, swathNote:'The radar measured only below its track.', pixel:'1.4 × 3.5 km', km:3.5, interval:384, frequency:'16 days', cycle:'until the track repeats', coverage:'Global tracks',
      provider:'NASA Earthdata', ...at('CLDSAT_2B_GEOPROF'), source:'https://www.cloudsat.cira.colostate.edu/data-products/2b-geoprof', reference: nasa('cloudsat'), swathSource:oscar+'cpr_cloudsat',
      note:'The radar of CloudSat saw through clouds and showed their layers, rain and snow. The echo of the ground hides the lowest kilometer or so. After a battery failure in April 2011 it paused for six months and then measured only in daylight. For trends, NASA recommends 2B-GEOPROF-CS. EarthCARE continues with a more sensitive radar.'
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
      note:'Together with ICESat-2, these heights show how much a glacier or ice sheet has thinned since 2003. The two satellites count height from slightly different zero levels, about 0.7 m apart, so convert one of them first. Their tracks also differ, so compare only spots that lie close together.'
    },
    {
      id:'quikscat', norad:25789, name:'QuikSCAT', alias:'SeaWinds scatterometer',
      agencies: { NASA: nasa('quikscat') },
      image:'quikscat.webp', credit:'NASA / JPL', artSource:'https://www.jpl.nasa.gov/missions/quick-scatterometer-quikscat/', launch:'1999-06-19', ended:'2009-11-21', altitude:803,
      sensor:'SeaWinds', instrument:'SeaWinds scatterometer', tech:'Radar', measures:['wind','storm'],
      swath:1800, sunlit:false, pixel:'12.5 km', km:12.5, interval:24, frequency:'Daily', cycle:'over about 90% of the oceans', coverage:'Global waters',
      provider:'NASA Earthdata', ...at('QSCAT_LEVEL_2B_OWV_COMP_12_KUSST_LCRES_4.1'), source:'https://doi.org/10.5067/QSX12-L2B41', reference:'https://www.eoportal.org/satellite-missions/quikscat', swathSource:oscar+'seawinds',
      note:'QuikSCAT measured the wind over the sea for ten years. The antenna stopped turning on 23 November 2009. Rain disturbs this radar more than the one on Metop, so use the rain flag, above all in tropical storms.'
    },
    {
      id:'sac_d', norad:37673, name:'Aquarius', alias:'SAC-D Aquarius salinity',
      agencies: { NASA: nasa('aquarius') },
      image:'aquarius.webp', credit:'NASA / JPL', artSource:'https://photojournal.jpl.nasa.gov/catalog/PIA13971', launch:'2011-06-10', ended:'2015-06-07', altitude:661,
      sensor:'Aquarius', instrument:'Aquarius, a radiometer and a radar on the Argentine satellite SAC-D', tech:'Microwave radiometer', measures:['salinity'],
      swath:390, sunlit:false, pixel:'≈ 100 km', km:100, interval:168, frequency:'7 days', cycle:'until the track repeats', coverage:'Global waters',
      provider:'NASA Earthdata', ...at('AQUARIUS_L2_SSS_V5'), source:'https://doi.org/10.5067/AQR50-2SOCS', reference: nasa('aquarius'), swathSource:oscar+'aquarius',
      note:'Aquarius measured the salt content of the sea surface, for example where the Amazon flows into the Atlantic. Single values are noisy, so average them over a month. Values near coasts and in cold water are less certain. SMAP has continued this record since 2015 with more detail.'
    },
    toms,
    sister(toms, {
      id:'meteor_3', wmo:'meteor_3_5', norad:21655, name:'Meteor-3', alias:'Meteor-3-5 TOMS ozone hole', launch:'1991-08-15', ended:'1994-11-24', altitude:1200, inclined:true,
      image:'toms.webp', pictured:'Earth Probe', artSource: nasa('toms-ep'), ...at('TOMSM3L3'), frequency:'Daily', cycle:'with long gaps', source:'https://doi.org/10.5067/TOMS/M3/8300', reference: nasa('toms-ep'),
      note:'NASA’s ozone sensor flew on this Soviet weather satellite. Its orbit drifted through all times of day. For several weeks at a time the Sun stood too low for good values, so four of ten days have no map.'
    }),
    sister(toms, {
      id:'earth_probe', wmo:'toms_earth_probe', norad:23940, name:'Earth Probe', alias:'TOMS-EP ozone hole', launch:'1996-07-02', ended:'2005-12-14', altitude:750,
      agencies: { NASA: nasa('toms-ep') }, image:'toms.webp', artSource: nasa('toms-ep'), ...at('TOMSEPL3'), source:'https://doi.org/10.5067/TOMS/EP/8300', reference: nasa('toms-ep'),
      note:'Earth Probe resumed the ozone maps in July 1996, after twenty months without any. Until December 1997 it flew at 500 km, so its maps have gaps between the orbits. Its mirror aged, so do not use the years from 2002 on for trends. Aura has continued the maps since October 2004.'
    })
  ]
}

// Further products of these satellites, in the form that variants.js describes.
const land = { tech:'Optical', sunlit:true, coverage:'Global land' }
const surface = (product, pixel, km, more = '') => ({
  measures:['heat'], tech:'Thermal', product, pixel, km, source:'https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature',
  note:`Compare the surface temperature of cities, fields and lakes. Landsat measured heat with ${pixel} pixels and reports it on a 30 m grid. Processing also uses reflected sunlight, so there are no night images.${more}`
})
export const legacyVariants = {
  landsat_7: surface('LE07 Level-2 ST','60 m',0.06,' Since 31 May 2003 striped gaps cover about 22% of each scene.'), landsat_5: surface('LT05 Level-2 ST','120 m',0.12,' Regular imaging stopped in November 2011.'), landsat_4: surface('LT04 Level-2 ST','120 m',0.12,' Most images are from 1988 and 1989.'),
  noaa_19: {
    measures:['sst'], tech:'Thermal', sunlit:false, ended:'2023-12-31', pixel:'4 km', km:4, interval:12, frequency:'Twice daily', cycle:'one map by day, one by night', coverage:'Global waters',
    product:'Pathfinder SST, version 5.3', provider:'NOAA NCEI', data:'https://www.ncei.noaa.gov/data/oceans/pathfinder/Version5.3/L3C/', source:'https://www.ncei.noaa.gov/products/avhrr-pathfinder-sst',
    note:'Sea surface temperature since 1981, all from the same kind of sensor. Ash and gas from the volcanoes El Chichón (1982) and Pinatubo (1991) made the sea look too cold for months. Use only values with a high quality level, because clouds also look cold.'
  },
  snpp: [{
    measures:['lights'], tech:'Low-light', ...at('VNP46A4'), nightOnly:true, ended:'2025-12-31', pixel:'500 m', interval:8760, frequency:'Yearly', cycle:'one map', coverage:'Global land', source:'https://doi.org/10.5067/VIIRS/VNP46A4.002',
    note:'Night lights averaged over a year, corrected for moonlight and clouds. Compare two years to see towns grow, power return after a war or gas flares go out. New LED lamps can look darker, because the sensor does not see blue light. Daily maps are called VNP46A2.'
  }, {
    ...land, measures:['crops','drought'], ...at('VNP13A1'), ended:'2026-10-24', pixel:'500 m', km:0.5, interval:192, frequency:'8 days', cycle:'each map covers 16 days', source:lpdaac+'VNP13_User_Guide_ATBD_V2.1.2.pdf',
    note:'These maps show how green the land was from January 2012 on. NOAA-20 and NOAA-21 make the same maps today, so together they form one record. MODIS on Terra goes back to 2000 with 250 m pixels.'
  }],
  terra: [{
    ...land, measures:['crops','drought'], ...at('MOD13Q1'), ended:'2026-11-17', pixel:'250 m', km:0.25, interval:384, frequency:'16 days', cycle:'one map', source:lpdaac+'MOD13_User_Guide_V61.pdf',
    note:'The most used record of how green the land is, with the same sensor for more than 26 years. Terra has passed earlier in the morning since 2020, which changes the light. Check trends of the last years with NOAA-20.'
  }, {
    measures:['heat'], ...at('MOD11A1'), coverage:'Global land', source:lpdaac+'MOD11_User_Guide_V61.pdf',
    note:'Daily maps of land surface temperature, one for the late morning and one for the evening. Terra has passed earlier since 2020, so its last years are not directly comparable with older ones.'
  }, {
    ...land, measures:['evaporation','drought'], ...at('MOD16A2GF'), ended:'2025-12-27', pixel:'500 m', km:0.5, interval:192, frequency:'8 days', cycle:'one map', source:lpdaac+'MOD16_User_Guide_V61.pdf',
    note:'These maps show the water that soil and plants gave off in eight days. They come from a model that combines MODIS maps with weather data. Deserts, cities, wetlands and lakes have no values. The maps before 24 February 2000 use values from later weeks, because Terra had not started to measure.'
  }, {
    ...land, measures:['snow'], ...at('MOD10A1'), ended:'2026-11-30', pixel:'500 m', km:0.5, interval:24, frequency:'Daily', cycle:'in daylight', source:'https://nsidc.org/data/mod10a1/versions/7',
    note:'Each pixel has a value from 0 to 100 for how strongly it looks like snow. The value is not the share of ground that snow covers. Clouds leave gaps, and dark forest can hide snow on the ground. With 26 winters, this shows how the snow season has changed.'
  }, {
    ...land, measures:['land','minerals'], sensor:'ASTER', instrument:'Advanced Spaceborne Thermal Emission and Reflection Radiometer, from Japan', ...at('AST_L1T'), sunlit:false, ended:'2026-11-29', swath:60, swathSource:oscar+'aster',
    pixel:'15 m', km:0.015, interval:384, frequency:'16 days or less', cycle:'only on request', coverage:'Selected regions', source:'https://doi.org/10.5067/ASTER/AST_L1T.004',
    note:'Images in visible light with 15 m pixels and in five heat bands with 90 m pixels, often used in geology and for volcanoes. The six shortwave infrared bands that show minerals are good only until April 2008. The heat bands ended in January 2026.'
  }, {
    measures:['co'], sensor:'MOPITT', instrument:'Measurements of Pollution in the Troposphere, from Canada', tech:'Spectrometer', ...at('MOP02J'), ended:'2025-01-31', swath:640, swathSource:'https://terra.nasa.gov/about/terra-instruments/mopitt',
    sunlit:false, pixel:'22 km', km:22, interval:120, frequency:'5 days', cycle:'to cover the globe', coverage:'Global', source:'https://doi.org/10.5067/TERRA/MOPITT/MOP02J_L2.010',
    note:'This record of carbon monoxide covers 25 years with one sensor. It shows smoke from fires and how polluted air became cleaner in many regions. Sentinel-5P has shown more detail since 2018.'
  }, {
    measures:['aerosol'], sensor:'MISR', instrument:'Multi-angle Imaging SpectroRadiometer', tech:'Optical', ...at('MIL2ASAE'), ended:'2022-10-12', swath:380, swathSource:oscar+'misr',
    sunlit:true, pixel:'4.4 km', km:4.4, interval:216, frequency:'9 days', cycle:'to cover the globe', coverage:'Global', source:'https://doi.org/10.5067/TERRA/MISR/MIL2ASAE_L2.003',
    note:'Nine cameras look at the same place from nine angles, which tells large dust particles from small smoke particles. It also works over bright deserts. For dates after 12 October 2022, use MIL2ASAF, a preliminary version that runs from November 2017 to December 2026.'
  }],
  envisat: {
    measures:['seaIce','flood','land'], sensor:'ASAR', instrument:'Advanced Synthetic Aperture Radar, in its wide mode', tech:'Radar', product:'ENVISAT.ASA.WSM_1P', provider:'ESA',
    data:'https://earth.esa.int/eogateway/catalog/envisat-asar-ws-medium-resolution-l1-asa_wsm_1p-', source:'https://earth.esa.int/eogateway/catalog/envisat-asar-ws-medium-resolution-l1-asa_wsm_1p-', swathSource:oscar+'asar',
    swath:400, sunlit:false, pixel:'150 m', km:0.15, interval:null, frequency:'Variable', cycle:'differs by place', coverage:'Selected regions',
    note:'Wide radar images of sea ice, floods and oil on the sea, by night and through clouds. Polar seas were covered most often. Sentinel-1 has continued this since 2014 with finer pixels.'
  },
  ers_2: {
    measures:['air'], sensor:'GOME', instrument:'Global Ozone Monitoring Experiment', tech:'Spectrometer', provider:'NASA Earthdata', ...at('GOME_MINDS_NO2'), ended:'2003-06-22', swath:960, swathSource:oscar+'gome',
    sunlit:true, pixel:'40 × 320 km', km:320, interval:72, frequency:'3 days', cycle:'to cover the globe', coverage:'Global', source:'https://doi.org/10.5067/MEASURES/MINDS/DATA202',
    note:'The first maps of nitrogen dioxide in the lower atmosphere, from 1995. A pixel is as wide as a small country, so compare regions and not cities. Global files end in June 2003, after the tape recorders on board failed. Aura has continued the record since October 2004.'
  },
  nimbus_7: {
    measures:['ocean'], sensor:'CZCS', instrument:'Coastal Zone Color Scanner', tech:'Optical', ...at('CZCS_L2_OC'), ended:'1986-06-22', swath:1600, swathSource:oscar+'czcs',
    pixel:'825 m', km:0.825, interval:null, frequency:'Variable', cycle:'differs by place', coverage:'Selected regions', source:'https://doi.org/10.5067/NIMBUS-7/CZCS/L2/OC/2022.0',
    note:'The first ocean color sensor in space, built as a test. It was switched on for only about two hours a day, so some seas have many images and others almost none. Its blue band grew weaker from 1981 on, so do not use it for trends. SeaWiFS started the long daily record in 1997.'
  }
}
