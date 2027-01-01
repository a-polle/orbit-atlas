import { json2satrec, propagate, gstime, eciToGeodetic, degreesLat, degreesLong } from './lib/satellite.js'
import { hour, combine, validRecord, epochMs, fetchGP } from './orbit-data.js'
import { request } from './request.js'

const objects = new Map()
let current = { checked: '1970-01-01', records: [] }
export function install(batch) {
  for (const record of batch.records) {
    if (!validRecord(record)) continue
    objects.set(record.NORAD_CAT_ID, {
      sat: json2satrec(record), time: epochMs(record), period: 24 * hour / record.MEAN_MOTION, node: record.RA_OF_ASC_NODE
    })
  }
  current = batch
}

// Without these records the catalog still opens, only without positions.
export async function loadOrbits() {
  try { install(await request('./elements.json', 10, 'json')) } catch {}
}

export function epoch(m) {
  const object = objects.get(m?.norad)
  return object ? new Date(object.time) : null
}

export function freshness(m, date = new Date()) {
  const start = epoch(m)
  if (!start) return 'unavailable'
  const hours = Math.abs(date - start) / hour
  return hours > 14 * 24 ? 'expired' : hours > 72 ? 'aging' : 'fresh'
}

function sample(object, date, sidereal) {
  const position = propagate(object.sat, date)?.position
  if (!position) return null
  const { latitude, longitude, height } = eciToGeodetic(position, sidereal)
  if (![latitude, longitude, height].every(Number.isFinite) || height < 0) return null
  return { lat: degreesLat(latitude), lon: degreesLong(longitude), altitude: height }
}

export function locate(m, date = new Date()) {
  const object = objects.get(m?.norad)
  if (!object || !Number.isFinite(+date) || Math.abs(date - object.time) > 14 * 24 * hour) return null
  return sample(object, date, gstime(date))
}

// A Sun-synchronous satellite crosses the equator at nearly the same solar time
// on every orbit, northbound and twelve hours later southbound. The time follows
// from the angle between its orbit plane and the mean Sun. It is in hours.
export function equatorTimes(m) {
  const object = objects.get(m?.norad)
  if (!object || m.geo || m.inclined) return null
  const days = object.time / 864e5 - 10957.5, sun = 280.46 + 0.9856474 * days
  const north = (((object.node - sun) / 15 + 12) % 24 + 24) % 24
  return [north, (north + 12) % 24].sort((a, b) => a - b)
}

const clock = hours => {
  const minutes = Math.round(hours * 12) * 5 % 1440
  return String(Math.floor(minutes / 60)).padStart(2,'0') + ':' + String(minutes % 60).padStart(2,'0')
}
export function passTime(m) {
  const times = m.ended || m.commercial ? null : equatorTimes(m)
  if (!times) return ''
  const day = hours => hours > 6 && hours < 18
  return 'About ' + times.filter(t => m.sunlit ? day(t) : m.nightOnly ? !day(t) : true).map(clock).join(' and ') + ' solar time'
}

// Freeze Earth's rotation at the display time to draw an orbit in space.
// A ground track would instead use the sidereal angle at each sample.
export function trajectory(m, date, count = 120) {
  const object = objects.get(m?.norad)
  if (!object || !locate(m,date)) return []
  const angle = gstime(date)
  const track = []
  for (let i = 0; i <= count; i++) {
    const point = sample(object, new Date(+date + (i / count - 0.5) * object.period), angle)
    if (!point) return []
    track.push(point)
  }
  return track
}

const storage = 'atlas.gp'
function cached(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

function newer(batch) {
  return Array.isArray(batch?.records) && Date.parse(batch.checked) > Date.parse(current.checked) &&
    Date.parse(batch.checked) <= Date.now() + hour
}

// The private host updates the shared file. A static deployment can fall
// back to the public feed, with one cache and request lock per origin.
export async function refreshOrbits(onUpdate) {
  const merge = batch => {
    install(current.records.length ? {checked:batch.checked, records:combine(current.records, batch.records)} : batch)
    onUpdate()
  }
  const stored = cached(storage)
  if (newer(stored)) merge(stored)
  if (Date.now() - Date.parse(current.checked) < 10 * hour) return
  try {
    const res = await fetch('./elements.json', {cache:'no-cache'})
    if (res.ok) {
      const batch = await res.json()
      if (newer(batch)) merge(batch)
    }
    if (!current.records.length || Date.now() - Date.parse(current.checked) < 24 * hour) return
    const pull = async () => {
      if (Date.now() - Number(cached(storage + '.attempt')) < 12 * hour) return
      localStorage.setItem(storage + '.attempt', String(Date.now()))
      const batch = await fetchGP(current.records,false)
      localStorage.setItem(storage, JSON.stringify(batch))
      install(batch)
      onUpdate()
    }
    if (navigator.locks) await navigator.locks.request(storage, pull)
    else await pull()
  } catch {
    // Keep using the last verified set. The UI shows age and expiry per orbit.
  }
}
