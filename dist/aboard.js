import { products } from './missions.js'

// Other Earth-observing sensors on each satellite, from its WMO OSCAR page.
// Active satellites list only sensors with data from late 2026, or, for
// GOSAT-2, an active status in OSCAR. Positioning, relay and space weather
// instruments are left out, and so are sensors with their own product here.
export const aboard = {
  noaa_21: ['ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)'],
  noaa_20: ['ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)', 'CERES (reflected sunlight and heat)'],
  aqua: ['AIRS (temperature, humidity and gases)', 'AMSU-A (temperature, partly working)', 'CERES (reflected sunlight and heat)'],
  geo_kompsat_2b: ['GOCI-II (ocean color)'],
  goes_19: ['GLM (lightning)'],
  gosat_2: ['TANSO-CAI-2 (clouds and aerosols)'],
  nisar: ['S-SAR (second radar, from ISRO)'],
  gpm_core_observatory: ['GMI (rain and snow over a wider strip)'],
  sentinel_3a: ['SRAL (sea level)'],
  sentinel_3b: ['SRAL (sea level)'],
  swot: ['Poseidon-3C (sea level below the track)'],
  pace: ['HARP2 and SPEXone (aerosols and clouds)'],
  meteosat_12: ['LI (lightning)'],
  earthcare: ['CPR (cloud radar)', 'MSI (cloud images)'],
  snpp: ['ATMS and CrIS (temperature and humidity)', 'OMPS (ozone)', 'CERES (reflected sunlight and heat)'],
  terra: ['ASTER (detailed images and heat)', 'MISR (aerosols from nine angles)', 'MOPITT (carbon monoxide)', 'CERES (reflected sunlight and heat)'],
  landsat_5: ['MSS (images with larger pixels)'],
  envisat: ['ASAR (radar images)', 'SCIAMACHY, MIPAS and GOMOS (gases)', 'AATSR (sea temperature)', 'RA-2 (sea level)'],
  alos: ['AVNIR-2 (color images)', 'PRISM (elevation)'],
  calipso: ['IIR (thin clouds)', 'WFC (cloud images)'],
  trmm: ['TMI (rain over a wider strip)', 'VIRS (cloud images)', 'LIS (lightning)', 'CERES (reflected sunlight and heat, 1998 only)']
}

// Everything besides the sensor on the card, first those with their own product.
export function otherSensors(m) {
  const own = new Map(products.filter(x => x.id === m.id && x.sensor !== m.sensor).map(x => [x.sensor,x.instrument]))
  return [...[...own].map(([name,text]) => ({ names: [name], text, own: true })), ...(aboard[m.id] || []).map(entry => {
    const [, names, text] = entry.match(/^(.+?) \((.+)\)$/)
    return { names: names.split(/, | and /), text }
  })]
}
