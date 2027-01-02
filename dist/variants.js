import { laads, wiki, earthdata, nasa, nier, oscar, at, guides, lpdaac, nsidc } from './sources.js'
import { legacyVariants } from './legacy.js'

// Further products of the satellites in missions.js and legacy.js. An entry names
// only what differs from the first product of its satellite.
const slstr = {
  sensor:'SLSTR', instrument:'Sea and Land Surface Temperature Radiometer', tech:'Thermal',
  swath:1470, strips:[[-485,985]], sunlit:false, pixel:'1 km', km:1,
  interval:24, frequency:'Daily', cycle:'on average at the equator', joint:undefined, together:undefined, coverage:'Global',
  swathSource:wiki+'s3-slstr-instrument',
  swathNote:'The wide scan reaches farther to the right of the flight path.'
}
const thermal = [
  {
    ...slstr, measures:['fire'], product:'SL_2_FRP',
    source:'https://metis.eumetsat.int/frp/',
    note:'SLSTR finds active fires by day and night. A 1 km pixel can contain a much smaller fire, and clouds can hide it.'
  },
  {
    ...slstr, measures:['heat'], product:'SL_2_LST', coverage:'Global land',
    source:wiki+'slstr-products',
    note:'Compare how warm a city and the fields around it are in the morning and at night. The value is the temperature of the surface under a clear sky. The air can be cooler or warmer.'
  },
  {
    ...slstr, measures:['sst'], product:'SL_2_WST', coverage:'Global waters',
    source:wiki+'slstr-products',
    note:'SLSTR measures the temperature at the very surface of the sea, by day and night. It looks at the middle of its swath from two angles, which helps to remove the effect of the air in between. Clouds leave gaps.'
  },
  {
    measures:['sea'], sensor:'SRAL', instrument:'Synthetic Aperture Radar Altimeter', tech:'Radar', product:'SR_2_WAT',
    nadir:true, swath:20, strips:undefined, sunlit:false, pixel:'300 m', km:0.3,
    interval:648, frequency:'27 days', cycle:'until the track repeats', joint:undefined, together:undefined, coverage:'Global waters',
    source:wiki+'altimetry-products', swathSource:wiki+'s3-altimetry-instruments',
    swathNote:'The altimeter measures only below its track. The “Passes” list includes a pass when the track comes within 10 km of your place.',
    note:'Sentinel-3A and 3B follow different tracks, so the gaps between the lines are smaller if you use both. The 300 m resolution applies along the track.'
  }
]

const ecostress = {
  sensor:'ECOSTRESS', instrument:'ECOsystem Spaceborne Thermal Radiometer Experiment on Space Station',
  agencies:{ NASA:nasa('ecostress'), JPL:'https://ecostress.jpl.nasa.gov/' }, wmo:'iss_ecostress',
  tech:'Thermal', launch:'2018-06-29', swath:400, strips:undefined, sunlit:false, pixel:'70 m', km:0.07, reference:nasa('ecostress'),
  swathNote:'ECOSTRESS takes images only over scheduled areas.',
  swathSource:'https://ecostress.jpl.nasa.gov/downloads/atbd/ECOSTRESS_L1_ATBD_Geolocation_2018-03-08.pdf'
}
const gedi = {
  alias:'ISS International Space Station laser vegetation', wmo:'iss_gedi', launch:'2018-12-05',
  agencies:{ NASA:nasa('gedi') }, sensor:'GEDI', instrument:'Global Ecosystem Dynamics Investigation', tech:'Lidar',
  sunlit:false, pixel:'25 m', km:0.025, swath:4.2, strips:undefined, pointing:6, coverage:'51.6° S to 51.6° N',
  swathSource:'https://gedi.umd.edu/mission/technology/', reference:'https://gedi.umd.edu/data/products/',
  swathNote:'GEDI can aim about 6° off track. Its eight laser tracks span 4.2 km. Each track samples 25 m spots about 60 m apart.'
}

// NASA product with its search page.

// Maps that both NOAA-20 and NOAA-21 deliver. The number in the product name tells them apart.
const daylight = { tech:'Optical', sunlit:true, coverage:'Global land', together:undefined, pixel:'500 m', km:0.5 }
const greenery = n => [{
  ...daylight, measures:['crops','drought'], ...at(`VJ${n}13A1`), interval:192, frequency:'8 days', cycle:'each map covers 16 days',
  source:lpdaac+'VNP13_User_Guide_ATBD_V2.1.2.pdf',
  note:'See how green the land is through the seasons, anywhere in the world. Each map takes the best view of every pixel from 16 days, which removes most clouds. For single fields, Sentinel-2 shows more detail.'
}, {
  ...daylight, measures:['leaf','crops'], ...at(`VJ${n}15A2H`), interval:192, frequency:'8 days', cycle:'one map',
  source:lpdaac+'VNP15_User_Guide.pdf',
  note:'Leaf area index is the area of leaves above each square meter of ground. Crop, water and carbon models use it. In dense forest the signal levels off, so high values are less certain.'
}, {
  ...daylight, measures:['snow'], ...at(`VJ${n}10A1`), interval:24, frequency:'Daily', cycle:'in daylight', pixel:'375 m', km:0.375,
  source:nsidc+'multi_vnp10a1-v002-userguide.pdf',
  note:'Each pixel has a value from 0 to 100 for how strongly it looks like snow. The value is not the share of ground that snow covers. Clouds and the polar night leave gaps.'
}]

const oco3 = {
  alias:'ISS International Space Station Orbiting Carbon Observatory 3', wmo:'iss_oco_3', launch:'2019-05-04', through:2030,
  agencies:{ NASA:nasa('oco-3'), JPL:'https://ocov3.jpl.nasa.gov/' },
  sensor:'OCO-3', instrument:'Three high-resolution grating spectrometers', tech:'Spectrometer', sunlit:true,
  pixel:'1.6 × 2.2 km', km:2.2, swath:10, strips:undefined, interval:null, frequency:'Variable', cycle:'differs by place', coverage:'52° S to 52° N',
  reference:nasa('oco-3'), swathSource:guides+'OCO/OCO2_V11.2_OCO3_V11_L2_Data_Users_Guide_250304.pdf',
  swathNote:'The strip below the station is about 10 km wide. A movable mirror can also scan an area of about 80 by 80 km, such as a city.'
}

// JAXA gives each product of AMSR2 and AMSR3 its own page.
const amsr2 = name => {
  const product = 'GCOM-W_AMSR2_L2_' + name, page = 'https://eolp.jaxa.jp/' + product + '.html'
  return { product, provider:'JAXA G-Portal', data:page, source:page }
}
const amsr3 = name => {
  const product = 'GOSAT-GW_AMSR3_L2_' + name, page = 'https://eolp.jaxa.jp/' + product + '.html'
  return { product, data:page, source:page, coverage:'Global waters', interval:72, frequency:'1–3 days', cycle:'to cover the globe' }
}

// What the lightning mapper on GOES sees, 52° north and south and about 60° to either side.
const flashes = (lon, share) => ({
  measures:['lightning','storm'], sensor:'GLM', instrument:'Geostationary Lightning Mapper', tech:'Lightning imager', product:'GLM-L2-LCFA',
  frequency:'Continuous', cycle:undefined, interval:1/180, pixel:'8 km', km:8, area:[[-52,lon-60],[-52,lon+60],[52,lon+60],[52,lon-60]],
  source:'https://www.nesdis.noaa.gov/our-satellites/currently-flying/goes-east-west/geostationary-lightning-mapper-glm',
  swathNote:'The camera sees lightning up to about 52° north and south.',
  note:'GLM sees lightning from above, by day and night, even when a flash stays inside a cloud. ' + share + ' Pixels are 8 km wide directly below the satellite and 14 km wide at the edge.'
})

const archive = 'https://data.eumetsat.int/product/EO:EUM:DAT:METOP:'
const iasi = {
  sensor:'IASI', instrument:'Infrared Atmospheric Sounding Interferometer', tech:'Infrared sounder', provider:'EUMETSAT Data Store',
  pixel:'12 km', km:12, swath:2130, strips:undefined, interval:12, frequency:'Twice daily', cycle:'in the morning and the evening', joint:undefined, coverage:'Global',
  swathNote:'IASI measures round spots 12 km wide, about 25 km apart.', swathSource:oscar+'iasi'
}
const metop = other => [{
  ...iasi, measures:['profile','ozone','co'], product:'IASI Level-2 IASSND02', data:archive+'IASSND02', source:archive+'IASSND02', together:'three to five times a day with ' + other,
  note:'Air temperature and humidity at many heights, which weather forecasts depend on. Profiles exist for most spots, even under clouds, but they are less accurate there. The methane and carbon dioxide values in the file are only a trial.'
}, {
  ...iasi, measures:['co'], product:'IASI Level-2 CO', data:archive+'IASIL2COX', source:archive+'IASIL2COX', together:'three to five times a day with ' + other,
  note:'Carbon monoxide shows where smoke and polluted air travel. IASI measures heat instead of sunlight, so it also works at night, when Sentinel-5P sees nothing. It cannot see through clouds. In this file QFLAG 0 marks the bad values, so leave those out.'
}, {
  measures:['ozone','air','so2','hcho'], sensor:'GOME-2', instrument:'Global Ozone Monitoring Experiment 2', tech:'Spectrometer', provider:'EUMETSAT Data Store',
  product:'GOME-2 Level-2 NTO', data:archive+'NTO', source:archive+'NTO', pixel:'40 × 80 km', km:80, swath:1920, strips:undefined, swathNote:undefined, sunlit:true, coverage:'Global',
  together:'daily with ' + other, swathSource:oscar+'gome_2',
  note:'GOME-2 has much larger pixels than Sentinel-5P. Metop passes in the morning and Sentinel-5P after noon, so together they show how the air changes in between.'
}]

export const variants = {
  metop_b:metop('Metop-C'), metop_c:metop('Metop-B'), goes_18:flashes(-137, 'It finds about three of four flashes, and fewer over most of the mainland United States, which lies near the edge of its view.'),
  goes_19:flashes(-75.2, 'It finds about nine of ten flashes, and fewer over the northwest of the United States.'),
  aura: [{
    measures:['ozone'], sensor:'MLS', instrument:'Microwave Limb Sounder', tech:'Microwave limb sounder', ...at('ML2O3'), pixel:'300–650 km', km:500,
    nadir:true, swath:20, sunlit:false, interval:384, frequency:'16 days', cycle:'until the track repeats', coverage:'Global tracks',
    source:'https://mls.jpl.nasa.gov/data/v6-0_data_quality_document.pdf', swathSource:oscar+'mls_eos_aura',
    swathNote:'MLS looks forward along the track, toward the edge of the atmosphere. A profile is measured every 165 km.',
    note:'Ozone at different heights, from about 10 km up to 95 km, by day and night. This shows which layer loses ozone, while OMI adds up all layers. Each value stands for a layer 2.5 to 7 km thick. Above about 75 km single profiles are too noisy, so average many.'
  }, {
    measures:['air'], ...at('OMNO2'), source:'https://doi.org/10.5067/AURA/OMI/DATA2417',
    note:'Nitrogen dioxide since October 2004 from one instrument, which makes it useful for trends over cities and industry. Something has blocked part of the view of the sensor since 2007, so leave out the values that are flagged as row anomaly. Sentinel-5P has shown more detail since 2018.'
  }],
  sentinel_3a:thermal, sentinel_3b:thermal,
  oco_2: {
    measures:['fluorescence'], ...at('OCO2_L2_Lite_SIF'), source:guides+'OCO/OCO_SIF_v11.4_Data_Users_Guide.pdf',
    note:'Plants give off a faint glow, called fluorescence, while they turn sunlight into energy. It shows how active they are. Single values are noisy and can even be negative. Average many of them, for example over a region and a month.'
  },
  aqua: [{
    measures:['crops','drought'], tech:'Optical', sunlit:true, ...at('MYD13Q1'), pixel:'250 m', km:0.25,
    interval:384, frequency:'16 days', cycle:'one map', coverage:'Global land', source:lpdaac+'MOD13_User_Guide_V61.pdf',
    note:'MODIS has mapped how green the land is since 2002, so you can compare a season with more than twenty others. Aqua has passed later in the day every year since 2022. That changes the light, so check recent trends with NOAA-20.'
  }, {
    measures:['heat'], ...at('MYD11A1'), coverage:'Global land', source:lpdaac+'MOD11_User_Guide_V61.pdf',
    note:'Daily maps of land surface temperature, one for the day and one for the night, since 2002. Clouds leave gaps. Aqua has passed later in the day every year since 2022, so its recent daytime values are not directly comparable with older ones.'
  }, {
    measures:['evaporation','drought'], tech:'Optical', sunlit:true, ...at('MYD16A2GF'), pixel:'500 m', km:0.5,
    interval:192, frequency:'8 days', cycle:'one map', coverage:'Global land', source:lpdaac+'MOD16_User_Guide_V61.pdf',
    note:'The values come from a model that combines MODIS maps with weather data. Deserts, cities and wetlands have no values. This version appears once a year and fills cloudy days better than MYD16A2. For the current year, use MYD16A2.'
  }],
  geo_kompsat_2b: {
    measures:['aerosol'], pixel:'3.5 × 8 km', product:'GEMS L2 AOD',
    source:nier+'cntnts/60/outputs/aerosol.do',
    note:'Follow dust or smoke across the region through the day. The value does not tell you how much of it is near the ground.'
  },
  noaa_21: [{
    measures:['lights'], tech:'Low-light', product:'VJ246A1_NRT', frequency:'Nightly', interval:24, together:undefined,
    pixel:'≈ 460 m', km:0.464, nightOnly:true, cycle:'one pass a night', coverage:'Global land',
    data:earthdata+'VJ246A1_NRT', provider:'NASA Earthdata', source:laads+'VJ246A1_NRT',
    note:'Night lights can reveal power outages and changes in cities. Clouds, moonlight and snow also affect brightness.'
  }, {
    measures:['aerosol'], tech:'Optical', product:'AERDB_L2_VIIRS_NOAA21', frequency:'Daily', interval:24, together:undefined,
    pixel:'6 km', km:6, sunlit:true, cycle:'in daylight', coverage:'Global',
    data:earthdata+'AERDB_L2_VIIRS_NOAA21', provider:'NASA Earthdata', source:'https://doi.org/10.5067/VIIRS/AERDB_L2_VIIRS_NOAA21.021',
    note:'Follow smoke, dust and haze around the world from day to day. Aerosol optical depth tells you how much light the particles block between the ground and space. Clouds leave gaps. Pixels are 6 km wide directly below the satellite and larger toward the edge of the swath.'
  }],
  tempo: [{
    measures:['hcho'], ...at('TEMPO_HCHO_L3'), source:'https://asdc.larc.nasa.gov/documents/tempo/guide/TEMPO_Level-2-3_trace_gas_clouds_user_guide_V2.1.pdf',
    note:'Formaldehyde forms when vapors from plants, fires and industry react in the air. TEMPO shows how it builds up during the day. The maps still contain bad values, so use the quality flag and leave out cloudy pixels. Values are too high in thick smoke. NASA calls this product provisional.'
  }, {
    measures:['ozone'], ...at('TEMPO_O3TOT_L3'), source:'https://asdc.larc.nasa.gov/documents/tempo/guide/V2.3_User_guide_O3TOT.pdf',
    note:'The total amount of ozone between the ground and space. Most of it is in the stratosphere, so the map does not show smog near the ground. NASA calls this product provisional, because its checks are not finished.'
  }],
  smap: {
    measures:['salinity'], ...at('SMAP_JPL_L2B_SSS_CAP_V5'), coverage:'Global waters', pixel:'≈ 60 km', km:60,
    source:'https://archive.podaac.earthdata.nasa.gov/podaac-ops-cumulus-docs/smap/open/docs/JPL-CAP_V5/SMAP-SSS_JPL_V5.0_Documentation.pdf',
    note:'See fresh water spread from large rivers and melting ice into the sea. Values are less certain in cold water and near the coast, and every one comes with an uncertainty. The file has a point every 25 km, but the sensor sees no details smaller than about 60 km.'
  },
  swot: [{
    measures:['level','water'], ...at('SWOT_L2_HR_LakeSP_D'), pixel:'250 × 250 m lakes', km:0.25, source:'https://doi.org/10.5067/SWOT-LAKESP-D',
    note:'The file has one entry for each lake and opens in map software. SWOT was designed for lakes larger than 250 by 250 m. The files with “Prior” in their name also say how much the stored water has changed, but that number and the uncertainties are not fully checked yet.'
  }, {
    measures:['sea'], ...at('SWOT_L2_LR_SSH_D'), pixel:'2 km', km:2, source:'https://doi.org/10.5067/SWOT-SSH-D',
    note:'Maps of the height of the sea surface on both sides of the track. They show eddies and currents that are too small for altimeters that measure only one line. Until July 2023 SWOT followed only a few tracks, and since then it has covered the globe every 21 days.'
  }],
  icesat_2: [{
    measures:['canopy','forest','height'], ...at('ATL08'), pixel:'100 m', km:0.1, source:nsidc+'atl08-v007-userguide.pdf',
    note:'Unlike GEDI on the Space Station, ICESat-2 also covers the northern forests.'
  }, {
    measures:['seaIce'], ...at('ATL10'), swathNote:'The six laser beams trace separate paths across a strip about 6.6 km wide.', pixel:'10–200 m', km:0.2, coverage:'Polar seas', source:nsidc+'atl10-v007-userguide_0.pdf',
    note:'This is how far ice and snow rise above the water, which is called freeboard. Ice thickness can be estimated from it. Values exist only where ice covers more than half of the water and the coast is at least 25 km away.'
  }, {
    measures:['level','water'], ...at('ATL13'), pixel:'From 30 m', km:0.5, source:nsidc+'atl13-v007-userguide.pdf',
    note:'Water levels of lakes, reservoirs and rivers, and of the sea within 7 km of the shore. Each value combines about 100 photons that come back from the water. That takes between 30 m and several hundred meters of track, depending on the water and the weather.'
  }],
  nisar: {
    measures:['deformation'], product:'NISAR_L2_GUNW_V1', pixel:'80 m', km:0.08,
    source:'https://nisar-docs.asf.alaska.edu/gunw/',
    note:'Each file compares two passes, most often 12 days apart, and shows how far the ground moved toward or away from the satellite, for example after an earthquake or above a drained aquifer.'
  },
  iss: [{
    ...ecostress, measures:['heat','drought'], ...at('ECO_L2T_LSTE'), source:lpdaac+'ECOL2_User_Guide_V3.pdf',
    note:'ECOSTRESS measures how hot the ground and plants are. The station passes at a different local time on each visit, so you can compare morning, afternoon and night. The launch date is that of the instrument, not of the station.'
  }, {
    measures:['minerals'], ...at('EMITL2BMIN'), source:lpdaac+'EMITL2BMIN_User_Guide_V1.pdf',
    note:'EMIT recognizes minerals in bare, dry ground, for example clays, carbonates and iron oxides. The number shows how strong the signal of a mineral is, which is not the same as its amount. Plants hide the ground below them.'
  }, {
    measures:['land','crops','minerals'], ...at('EMITL2ARFL'), source:lpdaac+'EMITL2ARFL_User_Guide_v1.pdf',
    note:'Each pixel has the reflected light in 285 narrow bands, from violet to shortwave infrared. That is enough to tell many kinds of plants, soils and rocks apart. Clouds are not marked in the file, so get the mask EMITL2AMASK as well.'
  }, {
    ...ecostress, measures:['evaporation','drought'], sunlit:true, ...at('ECO_L3T_JET'),
    source:'https://github.com/ECOSTRESS-Collection-3/ECOv003-L3T-L4T-JET/blob/main/documentation/ECOv003_L3_L4_JET_User_Guide.md',
    note:'See how much water single fields give off at the moment the station passes, along with an estimate for the time from sunrise to sunset. Four models give that estimate, and their spread shows how uncertain it is. NASA is still processing the older years again, so some are missing.'
  }, {
    ...oco3, measures:['carbon'], ...at('OCO3_L2_Lite_FP'), source:guides+'OCO/OCO2_V11.2_OCO3_V11_L2_Data_Users_Guide_250304.pdf',
    note:'OCO-3 measures carbon dioxide like OCO-2, but from the Space Station, at a different time of day on each visit. The instrument was in storage from November 2023 to July 2024, so that period has no data. The launch date is that of the instrument, not of the station.'
  }, {
    ...oco3, measures:['fluorescence'], ...at('OCO3_L2_Lite_SIF'), source:guides+'OCO/OCO_SIF_v11.4_Data_Users_Guide.pdf',
    note:'Plants give off a faint glow, called fluorescence, while they turn sunlight into energy. It shows how active they are. The station passes at different times, so you can compare morning and afternoon. Single values are noisy, so average many of them. The launch date is that of the instrument, not of the station.'
  }, {
    ...gedi, measures:['canopy','forest','height'], product:'GEDI02_A', data:earthdata+'GEDI02_A',
    source:'https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/documents/GEDI02_User_Guide_V3.pdf',
    note:'GEDI measures tree height from the time laser light takes to return from the treetops and the ground.'
  }, {
    ...gedi, measures:['biomass','forest'], product:'GEDI_L4A_AGB_Density_V3_2508', data:earthdata+'GEDI_L4A_AGB_Density_V3_2508',
    source:'https://daac.ornl.gov/GEDI/guides/GEDI_L4A_AGB_Density_V3.html',
    note:'Biomass is the dry weight of the trees and other plants on each hectare. Models estimate it from the laser heights and from plots where people measured the trees.'
  }],
  meteosat_12: [{
    measures:['fire'], product:'LSA-509 MTFRPPIXEL', provider:'LSA SAF', pixel:'1 km', km:1,
    data:'https://lsa-saf.eumetsat.int/en/data/products/fire-products/mtfrp/',
    source:'https://lsa-saf.eumetsat.int/en/news/news/release-of-mtg-fire-radiative-power-product-as-demonstration/',
    note:'The 10-minute steps show how a large fire grows and fades through the day. This is a demonstration product. Its checks are not finished and files can be missing. Pixels are 1 km wide directly below the satellite and larger toward the edge of the view.'
  }, {
    measures:['lightning','storm'], sensor:'LI', instrument:'Lightning Imager', tech:'Lightning imager', product:'LI Level-2 Lightning Flashes', coverage:'Europe, Africa, Middle East',
    swathNote:'The four cameras cover 84% of the side of Earth that the satellite faces.',
    frequency:'Continuous', cycle:undefined, pixel:'4.5 km', km:4.5, data:'https://data.eumetsat.int/product/EO:EUM:DAT:0691',
    source:oscar+'li',
    note:'Four cameras watch for lightning from above, so flashes that stay inside a cloud are included. They find about 95% of the flashes at night, but only about 70% by day. Each file lists the flashes of 10 minutes.'
  }],
  gcom_w: [{
    ...amsr2('SND'), measures:['depth','snow'], pixel:'30 km', km:30, coverage:'Global land',
    note:'One value stands for about 30 km, so the map suits plains better than mountains. The depth comes out too low in deep snow, and melting snow cannot be measured. NASA’s maps of the water stored in snow (AU_DySno), also from AMSR2, end in August 2025.'
  }, {
    measures:['soil','drought'], ...at('LPRM_AMSR2_DS_D_SOILM3'), pixel:'10 km', km:10, coverage:'Global land', source:'https://docserver.gesdisc.eosdis.nasa.gov/public/project/hydrology/README_LPRM.pdf',
    note:'The map shows how wet the soil is near the surface, measured at about 01:30 at night. The sensor itself only resolves 31 to 46 km. The finer 10 km grid comes from a calculation. Dense forest and frozen ground give no usable values.'
  }, {
    ...amsr2('SIC'), measures:['seaIce'], pixel:'15 km', km:15, coverage:'Polar seas', interval:24, frequency:'Daily', cycle:'in polar seas',
    note:'AMSR2 sees the ice through clouds and in the polar night. The University of Bremen’s maps also start in July 2012 and have a finer grid of 6.25 km.'
  }, {
    ...amsr2('SSW'), measures:['wind'], pixel:'15 km', km:15,
    note:'AMSR2 measures the wind speed even under clouds. It does not measure the direction, and there are no values where it rains. For the direction, choose Metop.'
  }, {
    measures:['rain'], ...at('GPM_2AGPROFGCOMW1AMSR2_CLIM'), pixel:'10 km', km:10, coverage:'Global', source:'https://arthurhou.pps.eosdis.nasa.gov/Documents/GPROFV08A_releasenotes.pdf',
    note:'This is the rain or snowfall at the moment of the pass, so single files do not give daily totals. AMSR2 is one of the sensors behind IMERG, NASA’s rain maps for every half hour.'
  }],
  gosat_gw: [{
    measures:['soil','drought'], product:'GOSAT-GW_AMSR3_L2_SMC', pixel:'50 km', km:50, coverage:'Global land',
    interval:72, frequency:'1–3 days', cycle:'to cover the globe',
    data:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html', source:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html',
    note:'The map shows how wet the soil is near the surface. The method does not work near coasts and large lakes or in dense forest.'
  }, {
    ...amsr3('SST'), measures:['sst'], pixel:'50 km', km:50,
    note:'Microwaves pass through clouds, so this map has far fewer gaps than the infrared maps of other satellites. The price is less detail, because one value stands for about 50 km.'
  }, {
    ...amsr3('SSW'), measures:['wind'],
    note:'AMSR3 measures the wind speed even under clouds. It does not measure the direction, and there are no values where it rains. For the direction, choose Metop.'
  }, {
    ...amsr3('SND'), measures:['depth','snow'], pixel:'30 km', km:30, coverage:'Global land',
    note:'One value stands for about 30 km, so the map suits plains better than mountains. The depth comes out too low in deep snow, and melting snow cannot be measured.'
  }],
  sentinel_5p: [{
    measures:['air'], product:'L2__NO2___', pixel:'3.5 × 5.5 km', km:5.5, data:earthdata+'S5P_L2__NO2____HiR', source:wiki+'s5p-products',
    note:'The value is a total for the lower atmosphere, not the concentration at street level. Clouds can leave gaps.'
  }, {
    measures:['aerosol'], product:'L2__AER_AI', pixel:'3.5 × 5.5 km', km:5.5, data:earthdata+'S5P_L2__AER_AI_HiR', source:wiki+'s5p-products',
    note:'The aerosol index shows where smoke, desert dust or volcanic ash absorbs ultraviolet light, even above clouds. It is not an amount. A high layer gives a stronger signal than the same smoke near the ground.'
  }, {
    measures:['co'], product:'L2__CO____', data:earthdata+'S5P_L2__CO_____HiR', source:guides+'S5P/SRON-S5P-LEV2-MA-002-Sentinel-5P-Level-2-Product-User-Manual-Carbon-Monoxide-2024-2.8.0.pdf',
    note:'Carbon monoxide comes from fires, traffic and industry. It stays in the air for weeks, so you can follow smoke across an ocean. Low clouds do not hide it, but the value then counts mainly the air above them.'
  }, {
    measures:['so2'], product:'L2__SO2___', pixel:'3.5 × 5.5 km', km:5.5, data:earthdata+'S5P_L2__SO2____HiR', source:guides+'S5P/S5P-L2-DLR-PUM-400E-Sentinel-5P-Level-2-Product-User-Manual-Sulphur-Dioxide-SO2-2024-2.8.0.pdf',
    note:'Volcanoes, coal power plants and smelters stand out as sources of sulfur dioxide. Weak sources only show in the average of many days. The main value is meant for gas near the ground. For volcanic clouds, use the separate values for heights of 1, 7 and 15 km.'
  }, {
    measures:['hcho'], product:'L2__HCHO__', pixel:'3.5 × 5.5 km', km:5.5, data:earthdata+'S5P_L2__HCHO___HiR', source:guides+'S5P/S5P-L2-DLR-PUM-400F-Sentinel-5P-Level-2-Product-User-Manual-Formaldehyde-HCHO-2022-2.4.pdf',
    note:'Formaldehyde forms when vapors from plants, fires, traffic and industry react in the air, so it shows where such vapors come from. Single pixels are noisy, so average several days or a larger area. Values are about 30% too high in clean air and 30% too low in polluted air.'
  }, {
    measures:['ozone'], product:'L2__O3____', pixel:'3.5 × 5.5 km', km:5.5, data:earthdata+'S5P_L2__O3_TOT_HiR', source:guides+'S5P/S5P-L2-DLR-PUM-400A-Sentinel-5P-Level-2-Product-User-Manual-Ozone-Total-Column-2022-2.4.pdf',
    note:'Follow the ozone hole over Antarctica. The value counts all ozone between the ground and space. It says nothing about ozone at street level.'
  }],
  pace: {
    measures:['aerosol'], product:'PACE_OCI_L2_AER_UAA', pixel:'8.4 km', km:8.4, coverage:'Global',
    data:earthdata+'PACE_OCI_L2_AER_UAA', source:'https://oceandata.sci.gsfc.nasa.gov/files/atbd/atbd-obdaac-aerosol-UAA.pdf#page=20',
    note:'Aerosol optical depth tells you how much light the particles block. Their size and how strongly they absorb help to tell smoke from dust.'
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
  note:'Use these images to measure ground motion, for example after an earthquake or above a mine. Both images must come from the same track.'
}
const [lights, haze] = variants.noaa_21
variants.noaa_20 = [
  { ...lights, product:'VJ146A1', data:earthdata+'VJ146A1', source:'https://doi.org/10.5067/VIIRS/VJ146A1.002' },
  { ...haze, product:'AERDB_L2_VIIRS_NOAA20', data:earthdata+'AERDB_L2_VIIRS_NOAA20', source:'https://doi.org/10.5067/VIIRS/AERDB_L2_VIIRS_NOAA20.021' },
  ...greenery(1),
  {
    ...daylight, measures:['burn'], ...at('VJ164A1'), interval:720, frequency:'Monthly', cycle:'one map', source:lpdaac+'VJ164A1_User_Guide_v1.2.pdf',
    note:'Each pixel shows the day of the year on which it burned, from 1 to 366. Treat farmland with caution, because burned fields are hard to map reliably. Small fires can be missed, because the sensor has 750 m pixels. The 500 m grid of the map adds no detail.'
  }, {
    measures:['sst'], ...at('VIIRS_N20-STAR-L2P-v2.80'), pixel:'750 m', km:0.75, coverage:'Global waters', together:undefined, source:'https://doi.org/10.5067/GHV20-2PO28',
    note:'Temperature of the sea surface by day and night, under a clear sky. Use only values with quality level 5, because others can contain clouds. Pixels grow to about 1.5 km at the edge of the swath.'
  }, {
    measures:['ozone'], sensor:'OMPS', instrument:'Ozone Mapping and Profiler Suite, the part that looks straight down', tech:'Spectrometer', ...at('OMPS_N20_NMTO3_L2'),
    pixel:'13 × 17 km', km:17, swath:2800, sunlit:true, interval:24, frequency:'Daily', cycle:'in daylight', together:undefined, source:'https://doi.org/10.5067/T4BRYY6L5HFD', swathSource:oscar+'omps_nadir',
    note:'The total amount of ozone between the ground and space. Look at Antarctica from September to November to see the ozone hole. The sensor needs sunlight, so the polar night stays empty.'
  }, {
    measures:['profile','ozone','co'], sensor:'CrIS', instrument:'Cross-track Infrared Sounder, used together with the microwave sounder ATMS', tech:'Infrared sounder', ...at('SNDRJ1IML2CCPRET'),
    pixel:'≈ 50 km', km:50, swath:2200, together:undefined, source:guides+'Sounder/CLIMCAPS.V2.Test.Report.pdf', swathSource:oscar+'cris',
    note:'Air temperature and water vapor at many heights, from the ground to the stratosphere, along with ozone, carbon monoxide and methane. Where the sensor sees little, the values come from a weather model, so do not use them for climate trends. For carbon monoxide, multiply the variable co_mmr_midtrop by 0.64 to correct a known error.'
  }, {
    measures:['radiation'], sensor:'CERES', instrument:'Clouds and the Earth’s Radiant Energy System', tech:'Radiometer', ...at('FLASH_TISA_NOAA20'),
    pixel:'1° (≈ 110 km)', km:110, swath:3000, interval:24, frequency:'Daily', cycle:'one global map', together:undefined, source:'https://ceres.larc.nasa.gov/data/', swathSource:oscar+'ceres',
    note:'See how much sunlight Earth reflects and how much heat it sends back to space, day by day. These fast maps are not made for climate trends, so NASA recommends its CERES EBAF record for them.'
  }
]
variants.noaa_21.push(...greenery(2))
variants.landsat_8 = { ...variants.landsat_9, sensor:'TIRS', instrument:'Thermal Infrared Sensor', product:'LC08 Level-2 ST' }
Object.assign(variants, legacyVariants)
