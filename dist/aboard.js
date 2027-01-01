import { products } from './missions.js'

// Other Earth-observing sensors on each satellite, from its WMO OSCAR page.
// Active satellites list only sensors with data from late 2026, or, for
// GOSAT-2, an active status in OSCAR. Positioning, relay and space weather
// instruments are left out. An entry for a sensor that has a product here names
// what else it measures, checked in the archives on 1 January 2027.
export const aboard = {
  noaa_21: ['VIIRS (sea temperature, vegetation, leaf area and snow)', 'ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)'],
  noaa_20: ['VIIRS (sea temperature, vegetation, leaf area and snow)', 'ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)', 'CERES (radiation that leaves Earth)'],
  aqua: ['MODIS (sea temperature, vegetation, leaf area, snow, albedo and evapotranspiration)', 'AIRS (temperature, humidity and gases)', 'AMSU-A (temperature, partly working)', 'CERES (radiation that leaves Earth)'],
  sentinel_5p: ['TROPOMI (ozone, carbon monoxide, sulfur dioxide and formaldehyde)'],
  geo_kompsat_2b: ['GEMS (ozone, sulfur dioxide and formaldehyde)', 'GOCI-II (ocean color)'],
  tempo: ['TEMPO (ozone and formaldehyde)'],
  oco_2: ['OCO-2 (plant fluorescence)'],
  goes_19: ['ABI (clouds and sea temperature)', 'GLM (lightning)'],
  gosat_2: ['TANSO-CAI-2 (clouds and aerosols)'],
  nisar: ['S-SAR (second radar, from ISRO)'],
  gpm_core_observatory: ['GMI (rain and snow over a wider strip)'],
  smap: ['SMAP radiometer (frozen ground and the salinity of the sea surface)'],
  sentinel_1a: ['C-SAR (wind and waves at sea)'],
  sentinel_1b: ['C-SAR (wind and waves at sea)'],
  sentinel_1c: ['C-SAR (wind and waves at sea)'],
  sentinel_1d: ['C-SAR (wind and waves at sea)'],
  sentinel_3a: ['SLSTR (sea temperature)', 'SRAL (sea level)'],
  sentinel_3b: ['SLSTR (sea temperature)', 'SRAL (sea level)'],
  iss: ['EMIT (minerals)', 'ECOSTRESS (evapotranspiration)'],
  icesat_2: ['ATLAS (sea ice, canopy height and lake levels)'],
  swot: ['Poseidon-3C (sea level below the track)'],
  pace: ['HARP2 and SPEXone (aerosols and clouds)'],
  gosat_gw: ['AMSR3 (snow depth and sea temperature)'],
  meteosat_12: ['LI (lightning)'],
  earthcare: ['CPR (cloud radar)', 'MSI (cloud images)', 'BBR (radiation that leaves Earth)'],
  snpp: ['ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)', 'CERES (radiation that leaves Earth)'],
  terra: ['ASTER (detailed images and heat)', 'MISR (aerosols from nine angles)', 'MOPITT (carbon monoxide)', 'CERES (radiation that leaves Earth)'],
  landsat_5: ['MSS (images with larger pixels)'],
  envisat: ['ASAR (radar images)', 'SCIAMACHY, MIPAS and GOMOS (gases)', 'AATSR (sea temperature)', 'RA-2 (sea level)'],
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
