import { products } from './missions.js'

// Other Earth-observing sensors on each satellite, from its WMO OSCAR page.
// Active satellites list only sensors with data from late 2026, or, for
// GOSAT-2, an active status in OSCAR. Positioning, relay and space weather
// instruments are left out. An entry for a sensor that has a product here names
// what else it measures, checked in the archives on 1 January 2027.
export const aboard = {
  noaa_21: ['VIIRS (sea temperature)', 'ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)'],
  noaa_20: ['VIIRS (albedo)'],
  aqua: ['MODIS (sea temperature, leaf area, snow and albedo)', 'AIRS (temperature, humidity and gases)', 'AMSU-A (temperature, partly working)', 'CERES (radiation that leaves Earth)'],
  geo_kompsat_2b: ['GEMS (ozone, sulfur dioxide and formaldehyde)', 'GOCI-II (ocean color)'],
  goes_19: ['ABI (clouds and sea temperature)'],
  goes_18: ['ABI (clouds and sea temperature)'],
  metop_b: ['ASCAT (soil moisture)', 'AVHRR (clouds, sea temperature and vegetation)', 'AMSU-A and MHS (temperature and humidity)', 'GRAS (temperature from GPS signals)'],
  metop_c: ['ASCAT (soil moisture)', 'AVHRR (clouds, sea temperature and vegetation)', 'AMSU-A and MHS (temperature and humidity)', 'GRAS (temperature from GPS signals)'],
  aura: ['OMI (sulfur dioxide, formaldehyde and aerosols)', 'MLS (temperature, water vapor and other gases)'],
  gosat_2: ['TANSO-CAI-2 (clouds and aerosols)'],
  nisar: ['S-SAR (second radar, from ISRO)'],
  gpm_core_observatory: ['GMI (rain and snow over a wider strip)'],
  smap: ['SMAP radiometer (frozen ground)'],
  sentinel_1a: ['C-SAR (wind and waves at sea)'],
  sentinel_1b: ['C-SAR (wind and waves at sea)'],
  sentinel_1c: ['C-SAR (wind and waves at sea)'],
  sentinel_1d: ['C-SAR (wind and waves at sea)'],
  swot: ['Poseidon-3C (sea level below the track)'],
  pace: ['HARP2 and SPEXone (aerosols and clouds)'],
  gcom_w: ['AMSR2 (water vapor and cloud water)'],
  gosat_gw: ['AMSR3 (rain and water vapor)', 'TANSO-3 (greenhouse gases)'],
  earthcare: ['CPR (cloud radar)', 'MSI (cloud images)', 'BBR (radiation that leaves Earth)'],
  snpp: ['ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)', 'CERES (radiation that leaves Earth)'],
  terra: ['CERES (radiation that leaves Earth)'],
  landsat_1: ['RBV (camera images)'],
  landsat_2: ['RBV (camera images)'],
  landsat_3: ['RBV (camera images)'],
  landsat_4: ['MSS (images with larger pixels)'],
  landsat_5: ['MSS (images with larger pixels)'],
  noaa_19: ['HIRS, AMSU-A and MHS (temperature and humidity)', 'SBUV (ozone by height)'],
  ers_2: ['ATSR-2 (sea temperature)', 'RA (sea level)'],
  ers_1: ['ATSR (sea temperature)', 'RA (sea level)'],
  jers_1: ['OPS (color images)'],
  spot_4: ['HRVIR (images with 10 and 20 m pixels)'],
  nimbus_7: ['SMMR (sea ice)', 'SBUV (ozone by height)', 'ERB (radiation that leaves Earth)'],
  envisat: ['SCIAMACHY, MIPAS and GOMOS (gases)', 'AATSR (sea temperature)', 'RA-2 (sea level)'],
  alos: ['AVNIR-2 (color images)', 'PRISM (elevation)'],
  calipso: ['IIR (thin clouds)', 'WFC (cloud images)'],
  trmm: ['TMI (rain over a wider strip)', 'VIRS (cloud images)', 'LIS (lightning)', 'CERES (radiation that leaves Earth, 1998 only)']
}

const items = text => text.split(/, | and /)
const entries = new Map(Object.entries(aboard).map(([id, list]) => [id, list.map(entry => {
  const [, names, text] = entry.match(/^(.+?) \((.+)\)$/)
  return { names: items(names), text, parts: items(text) }
})]))
export const sensorsAboard = m => entries.get(m.id) || []

// Everything besides the sensor on the card, first those with their own product.
export function otherSensors(m) {
  const all = products.filter(x => x.id === m.id), listed = all.map(x => x.sensor)
  const own = new Map(all.filter(x => x.sensor !== m.sensor).map(x => [x.sensor,x.instrument]))
  return [...[...own].map(([name,text]) => ({ names: [name], text, own: true })),
    ...sensorsAboard(m).filter(s => !listed.includes(s.names[0]))]
}
// What the sensor on the card measures besides the products listed here.
export const alsoMeasures = m => sensorsAboard(m).find(s => s.names[0] === m.sensor)?.text
