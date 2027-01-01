import { firms, laads, wiki, earthdata, nasa, nier } from './sources.js'

// Further products of the satellites in missions.js and legacy.js. An entry names
// only what differs from the first product of its satellite.
const slstr = {
  sensor:'SLSTR', instrument:'Sea and Land Surface Temperature Radiometer', tech:'Thermal',
  swath:1470, strips:[[-485,985]], sunlit:false, pixel:'1 km', km:1,
  interval:24, frequency:'Daily', cycle:'on average at the equator', joint:undefined, together:undefined, coverage:'Global',
  swathSource:wiki+'s3-slstr-instrument',
  swathNote:'The wide scan reaches farther to the right of the flight path. Each satellite averages one pass a day at the equator.'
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
  }
]

const gedi = {
  alias:'ISS International Space Station laser vegetation', wmo:'iss_gedi', launch:'2018-12-05',
  agencies:{ NASA:nasa('gedi') }, sensor:'GEDI', instrument:'Global Ecosystem Dynamics Investigation', tech:'Lidar',
  sunlit:false, pixel:'25 m', km:0.025, swath:4.2, strips:undefined, pointing:6, coverage:'51.6° S to 51.6° N',
  swathSource:'https://gedi.umd.edu/mission/technology/', reference:'https://gedi.umd.edu/data/products/',
  swathNote:'GEDI can aim about 6° off track. Its eight laser tracks span 4.2 km. Each track samples 25 m spots about 60 m apart, with gaps between them.'
}

export const variants = {
  sentinel_3a:thermal, sentinel_3b:thermal,
  geo_kompsat_2b: {
    measures:['aerosol'], pixel:'3.5 × 8 km', product:'GEMS L2 AOD',
    source:nier+'cntnts/60/outputs/aerosol.do',
    note:'Follow dust or smoke across the region through the day. The amount near the ground depends on the height of the layer.'
  },
  noaa_21: [{
    measures:['lights'], tech:'Low-light', product:'VJ246A1_NRT', frequency:'Nightly', interval:24, together:undefined,
    pixel:'≈ 460 m', km:0.464, nightOnly:true, cycle:'one pass a night', coverage:'Global land',
    data:earthdata+'VJ246A1_NRT', provider:'NASA Earthdata', source:laads+'VJ246A1_NRT',
    note:'Night lights can reveal power outages and changes in cities. Clouds, moonlight and snow also affect brightness. Grid points are 15 arcseconds apart, about 460 m at the equator.'
  }, {
    measures:['aerosol'], tech:'Optical', product:'AERDB_L2_VIIRS_NOAA21', frequency:'Daily', interval:24, together:undefined,
    pixel:'6 km', km:6, sunlit:true, cycle:'in daylight', coverage:'Global',
    data:earthdata+'AERDB_L2_VIIRS_NOAA21', provider:'NASA Earthdata', source:'https://doi.org/10.5067/VIIRS/AERDB_L2_VIIRS_NOAA21.021',
    note:'Follow smoke, dust and haze around the world from day to day. Aerosol optical depth tells you how much light the particles block between the ground and space. Clouds leave gaps. The 6 km pixels are directly below the satellite and grow toward the edge of the swath.'
  }],
  nisar: {
    measures:['deformation'], product:'NISAR_L2_GUNW_V1', pixel:'80 m', km:0.08,
    source:'https://nisar-docs.asf.alaska.edu/gunw/',
    note:'Each file compares two passes, most often 12 days apart, and shows how far the ground moved toward or away from the satellite, for example after an earthquake or above a drained aquifer.'
  },
  iss: [{
    measures:['heat','drought'], sensor:'ECOSTRESS', instrument:'ECOsystem Spaceborne Thermal Radiometer Experiment on Space Station',
    agencies: { NASA: nasa('ecostress'), JPL: 'https://ecostress.jpl.nasa.gov/' }, wmo:'iss_ecostress',
    tech:'Thermal', launch:'2018-06-29', swath:400, strips:undefined, sunlit:false, pixel:'70 m', km:0.07,
    swathNote:'ECOSTRESS takes images only over scheduled areas.',
    product:'ECO_L2T_LSTE', data:earthdata+'ECO_L2T_LSTE', reference:nasa('ecostress'),
    source:'https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/documents/ECOL2_User_Guide_V3.pdf',
    swathSource:'https://ecostress.jpl.nasa.gov/downloads/atbd/ECOSTRESS_L1_ATBD_Geolocation_2018-03-08.pdf',
    note:'The Space Station passes at a different local time on each visit, so you can compare morning, afternoon and night.'
  }, {
    ...gedi, measures:['canopy','forest','height'], product:'GEDI02_A', data:earthdata+'GEDI02_A',
    source:'https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/documents/GEDI02_User_Guide_V3.pdf',
    note:'GEDI measures tree height from the time laser light takes to return from the treetops and the ground.'
  }, {
    ...gedi, measures:['biomass','forest'], product:'GEDI_L4A_AGB_Density_V3_2508', data:earthdata+'GEDI_L4A_AGB_Density_V3_2508',
    source:'https://daac.ornl.gov/GEDI/guides/GEDI_L4A_AGB_Density_V3.html',
    note:'The estimates come from models that link laser heights to measurements in field plots.'
  }],
  meteosat_12: {
    measures:['fire'], product:'LSA-509 MTFRPPIXEL', provider:'LSA SAF', pixel:'1 km', km:1,
    data:'https://lsa-saf.eumetsat.int/en/data/products/fire-products/mtfrp/',
    source:'https://lsa-saf.eumetsat.int/en/news/news/release-of-mtg-fire-radiative-power-product-as-demonstration/',
    note:'The 10-minute steps show how a large fire grows and fades through the day. This is a demonstration product. Its checks are not finished and files can be missing. The 1 km pixels are directly below the satellite and grow toward the edge of the view.'
  },
  gosat_gw: {
    measures:['soil','drought'], product:'GOSAT-GW_AMSR3_L2_SMC', pixel:'50 km', km:50, coverage:'Global land',
    interval:72, frequency:'1–3 days', cycle:'to cover the globe',
    data:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html', source:'https://eolp.jaxa.jp/GOSAT-GW_AMSR3_L2_SMC.html',
    note:'The method does not work near coasts and large lakes or in dense forest.'
  },
  sentinel_5p: [{
    measures:['air'], product:'L2__NO2___', pixel:'3.5 × 5.5 km', km:5.5, data:earthdata+'S5P_L2__NO2____HiR', source:wiki+'s5p-products',
    note:'The value is a total for the lower atmosphere, not the concentration at street level. Clouds can leave gaps.'
  }, {
    measures:['aerosol'], product:'L2__AER_AI', pixel:'3.5 × 5.5 km', km:5.5, data:earthdata+'S5P_L2__AER_AI_HiR', source:wiki+'s5p-products',
    note:'The aerosol index shows where smoke, desert dust or volcanic ash absorbs ultraviolet light, even above clouds. It is not an amount. A high layer gives a stronger signal than the same smoke near the ground.'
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
  note:'Two images of the same place, taken on different days, show how far the ground moved, for example after an earthquake or above a mine. Both must come from the same track. The resolution applies before any averaging.'
}
const [lights, haze] = variants.noaa_21
variants.noaa_20 = [
  { ...lights, product:'VJ146A1', data:earthdata+'VJ146A1', source:'https://doi.org/10.5067/VIIRS/VJ146A1.002' },
  { ...haze, product:'AERDB_L2_VIIRS_NOAA20', data:earthdata+'AERDB_L2_VIIRS_NOAA20', source:'https://doi.org/10.5067/VIIRS/AERDB_L2_VIIRS_NOAA20.021' }
]
variants.landsat_8 = { ...variants.landsat_9, sensor:'TIRS', instrument:'Thermal Infrared Sensor', product:'LC08 Level-2 ST' }
