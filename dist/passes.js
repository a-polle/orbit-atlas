import { groundDistance, heading, travel } from './geodesic.js'

// locate(mission, date) gives the point directly below the satellite.
// Coordinates are in degrees and distances in kilometers.
const rad = Math.PI / 180
const earth = 6371.0088
const minute = 60000
const day = 1440 * minute

export const fullDiskLimit = 80
export const lowSun = 20

const vector = ({ lat, lon }) => {
  const c = Math.cos(lat * rad)
  return [c * Math.cos(lon * rad), c * Math.sin(lon * rad), Math.sin(lat * rad)]
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = a => Math.hypot(...a)

// On a sphere, for a quick search and for geostationary views. atan2 avoids
// loss of precision near 0° and 180°.
export function distance(a, b) {
  const p = vector(a), q = vector(b)
  return earth * Math.atan2(length(cross(p, q)), dot(p, q))
}

// Angle at the ground between straight up and the satellite.
export function viewZenith(km, altitude) {
  const angle = km / earth
  return Math.atan2(Math.sin(angle), Math.cos(angle) - earth / (earth + altitude)) / rad
}

// Solar elevation without refraction, after the Astronomical Almanac's low
// precision formulas. The error stays near 0.01 degrees between 1950 and 2050.
// The point on Earth where the Sun is overhead.
export function sunPoint(date) {
  const n = (date - Date.UTC(2000, 0, 1, 12)) / day
  const g = (357.528 + 0.9856003 * n) * rad
  const ecliptic = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
  const tilt = (23.439 - 4e-7 * n) * rad
  const declination = Math.asin(Math.sin(tilt) * Math.sin(ecliptic))
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic))
  const lon = ascension / rad - 280.46061837 - 360.98564736629 * n
  return { lat: declination / rad, lon: lon - 360 * Math.round(lon / 360) }
}

export function sunElevation(place, date) {
  const sun = sunPoint(date)
  return Math.asin(Math.sin(place.lat * rad) * Math.sin(sun.lat * rad) +
    Math.cos(place.lat * rad) * Math.cos(sun.lat * rad) * Math.cos((sun.lon - place.lon) * rad)) / rad
}

// Distances on the ground, positive to the right of travel. For an instrument
// that can aim at targets, intersect its outermost line of sight with Earth.
export function strips(m, altitude = m.altitude) {
  if (!m.pointing) return m.strips || [[-m.swath / 2, m.swath / 2]]
  const angle = m.pointing * rad
  const limit = earth * (Math.asin((1 + altitude / earth) * Math.sin(angle)) - angle)
  return [[-limit, limit]]
}

// Invert viewZenith to draw the same boundary the pass planner uses.
export function diskAngle(altitude) {
  const limit = fullDiskLimit * rad
  return limit - Math.asin(earth / (earth + altitude) * Math.sin(limit))
}

// Follow the shortest path on the ground, at a right angle to the flight.
export function scanAt(m, here, next, { date, spacing = 120 } = {}) {
  const ahead = heading(here, next)
  if (ahead === null) return []
  const sun = date && (m.sunlit || m.nightOnly) ? vector(sunPoint(date)) : null
  const point = km => travel(here, ahead + Math.PI / 2, km)
  return strips(m, here.altitude).map(([a,b]) => {
    if (sun) {
      const unfit = km => wrongLight(m, dot(vector(point(km)), sun))
      const left = unfit(a), right = unfit(b)
      if (left && right) return []
      if (left !== right) {
        // Halve the interval until the edge of daylight is exact to a millimeter.
        let low = a, high = b
        while (high - low > 1e-6) {
          const middle = (low + high) / 2
          if (unfit(middle) === left) low = middle
          else high = middle
        }
        if (left) a = high
        else b = low
      }
    }
    const count = Math.max(1, Math.ceil((b - a) / spacing))
    return Array.from({length:count + 1}, (_,i) => point(a + (b - a) * i / count))
  })
}

// Some sensors need daylight and night light images need darkness.
const wrongLight = (m, sun) => m.nightOnly ? sun > 0 : Boolean(m.sunlit) && sun <= 0

// A nearby commercial orbit is a distance search. It says nothing about the sensor's aim.
export const nearbyKm = 500
const gap = (offset, m, altitude) => m.commercial ? Math.max(0, Math.abs(offset) - nearbyKm) :
  Math.min(...strips(m, altitude).map(([a, b]) => Math.max(a - offset, offset - b, 0)))
const reach = m => m.commercial ? nearbyKm : Math.max(...strips(m).flat().map(Math.abs))

// Distance from the track with its sign. Compares two moments one second apart
// in the frame that turns with the Earth, as the ground track does.
function offsetAt(m, place, time, locate) {
  const here = locate(m, new Date(time)), next = locate(m, new Date(time + 1000))
  if (!here || !next) return null
  const side = dot(cross(vector(here), vector(next)), vector(place)) > 0 ? -1 : 1
  return { here, offset: side * (groundDistance(here, place) ?? distance(here, place)) }
}

function closest(m, place, low, high, locate) {
  const at = time => {
    const point = locate(m, new Date(time))
    return point ? groundDistance(point, place) ?? distance(point, place) : Infinity
  }
  while (high - low > 500) {
    const a = low + (high - low) / 3, b = high - (high - low) / 3
    if (at(a) < at(b)) high = b
    else low = a
  }
  return (low + high) / 2
}

// Test the sensor footprint at each closest approach. Keep the nearest miss
// for narrow swaths and stop when the orbit record expires.
export function passes(m, place, locate, { from = new Date(), days = 3, step = 2 } = {}) {
  const start = Number(from), end = start + days * day, wide = step * minute
  const found = []
  let miss = null
  const at = time => {
    const point = locate(m, new Date(time))
    return point ? distance(point, place) : null
  }
  let before = at(start - wide), now = at(start)
  if (before === null || now === null) return null
  let until = start
  for (let time = start; time <= end; time += wide) {
    const after = at(time + wide)
    if (after === null) break
    until = Math.min(time + wide, end)
    if (now < before && now <= after && now < reach(m) + 3000) {
      const moment = closest(m, place, time - wide, time + wide, locate)
      const view = moment >= start && moment <= end && offsetAt(m, place, moment, locate)
      if (view) {
        const { here, offset } = view, km = Math.abs(offset), sun = sunElevation(place, new Date(moment))
        const pass = {
          time: new Date(moment), km, side: offset > 0 ? 'right' : 'left', sun,
          zenith: viewZenith(km, here.altitude), missed: gap(offset, m, here.altitude),
          unfit: wrongLight(m, sun), low: Boolean(m.sunlit) && sun > 0 && sun < lowSun
        }
        if (!pass.missed) found.push(pass)
        else if (!pass.unfit && (!miss || pass.missed < miss.missed)) miss = pass
      }
    }
    before = now
    now = after
  }
  return { passes: found, miss, until: new Date(until) }
}

// Some orbits never come near the poles. The Space Station turns back at 51.6°.
// Two hours hold at least one full turn of every satellite that is not geostationary.
export function outOfReach(m, place, locate, from = new Date()) {
  let top = 0
  for (let i = 0; i <= 120; i++) top = Math.max(top, Math.abs(locate(m, new Date(Number(from) + i * minute))?.lat ?? 90))
  return Math.abs(place.lat) > top + reach(m) / 111 + 0.5
}

// A few radars stay off over parts of the world, which are stored as
// [south, west, north, east].
export const switchedOff = (m, p) => Boolean(m.off?.some(([south, west, north, east]) =>
  p.lat > south && p.lat < north && p.lon > west && p.lon < east))

export const usable = pass => !pass.unfit

// A geostationary satellite has a nearly fixed field of view.
export function fixedView(m, place, locate, date = new Date()) {
  const here = locate(m, date)
  if (!here) return null
  const zenith = viewZenith(distance(here, place), here.altitude)
  return { zenith, visible: zenith <= fullDiskLimit && (!m.area || within(place, m.area)), lon: here.lon }
}

// An outline can cross the date line, so look one turn further as well.
const within = ({ lat, lon }, outline) => [-360, 0, 360].some(turn => inside({ lat, lon: lon + turn }, outline))

// Count how many edges of the outline lie east of the point.
export function inside({ lat, lon }, outline) {
  let within = false
  outline.forEach(([a, x], i) => {
    const [b, y] = outline.at(i - 1)
    if (a > lat !== b > lat && lon < x + (lat - a) / (b - a) * (y - x)) within = !within
  })
  return within
}

// Accepts "43.06, 141.35", "43.06 141.35", "43.06N 141.35E" and "141.35E, 43.06N".
// 43°03'36"N becomes 43.06N.
const decimal = text => text.replace(/(\d+)\s*[°º]\s*(\d+(?:\.\d+)?)\s*['’′]\s*(?:(\d+(?:\.\d+)?)\s*(?:"|”|″|''))?/g,
  (_, d, m, s = 0) => m >= 60 || s >= 60 ? 'invalid' : (d * 3600 + m * 60 + Number(s)) / 3600 + ' ')

export function parsePlace(text) {
  text = decimal(String(text).trim().replace(/^\((.*)\)$/, '$1'))
  const parts = [...String(text).trim().toUpperCase().replaceAll('−', '-').replaceAll('°', '')
    .matchAll(/([+-]?\d+(?:\.\d+)?)\s*([NSEW])?/g)]
  if (parts.length !== 2 || !/^[\d\s.,;+\-−°NSEW]+$/i.test(text.trim())) return null
  let [a, b] = parts.map(([, number, letter]) => ({
    value: Number(number) * (/[SW]/.test(letter || '') ? -1 : 1), letter
  }))
  if (/[EW]/.test(a.letter || '') || /[NS]/.test(b.letter || '')) [a, b] = [b, a]
  if (/[EW]/.test(a.letter || '') || /[NS]/.test(b.letter || '')) return null
  if (Math.abs(a.value) > 90 || Math.abs(b.value) > 180) return null
  return { lat: a.value, lon: b.value }
}
