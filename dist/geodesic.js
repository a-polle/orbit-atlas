// Distances on the WGS 84 ellipsoid, after Vincenty (1975). Earth is flattened
// by 1/298, which moves the edge of a wide swath by several kilometers.
const rad = Math.PI / 180
const a = 6378.137, f = 1 / 298.257223563, b = a * (1 - f)

// Shared series: the length scale and the correction to the arc on the sphere.
function series(cos2) {
  const u = cos2 * (a * a - b * b) / (b * b)
  return [1 + u / 16384 * (4096 + u * (-768 + u * (320 - 175 * u))), u / 1024 * (256 + u * (-128 + u * (74 - 47 * u)))]
}
const correction = (B, s, c, m) => B * s * (m + B / 4 * (c * (2 * m * m - 1) - B / 6 * m * (4 * s * s - 3) * (4 * m * m - 3)))
const twist = (cos2, sin, arc, s, c, m) => {
  const C = f / 16 * cos2 * (4 + f * (4 - 3 * cos2))
  return (1 - C) * f * sin * (arc + C * s * (m + C * c * (2 * m * m - 1)))
}

// Returns null for points almost opposite each other, where the series fails.
export function groundDistance(p, q) {
  const U = Math.atan((1 - f) * Math.tan(p.lat * rad)), V = Math.atan((1 - f) * Math.tan(q.lat * rad))
  const su = Math.sin(U), cu = Math.cos(U), sv = Math.sin(V), cv = Math.cos(V)
  const L = Math.atan2(Math.sin((q.lon - p.lon) * rad), Math.cos((q.lon - p.lon) * rad))
  let lambda = L
  for (let i = 0; i < 50; i++) {
    const sl = Math.sin(lambda), cl = Math.cos(lambda)
    const s = Math.hypot(cv * sl, cu * sv - su * cv * cl), c = su * sv + cu * cv * cl
    if (s < 1e-15) return 0
    const arc = Math.atan2(s, c), sin = cu * cv * sl / s, cos2 = 1 - sin * sin
    const m = cos2 > 1e-12 ? c - 2 * su * sv / cos2 : 0
    const last = lambda
    lambda = L + twist(cos2, sin, arc, s, c, m)
    if (Math.abs(lambda - last) < 1e-12) {
      const [A, B] = series(cos2)
      return b * A * (arc - correction(B, s, c, m))
    }
  }
  return null
}

// The point a distance away in a direction, in radians clockwise from north.
export function travel(from, direction, km) {
  const U = Math.atan((1 - f) * Math.tan(from.lat * rad)), su = Math.sin(U), cu = Math.cos(U)
  const sd = Math.sin(direction), cd = Math.cos(direction)
  const start = Math.atan2(su, cu * cd), sin = cu * sd, cos2 = 1 - sin * sin
  const [A, B] = series(cos2)
  let arc = km / (b * A), s, c, m
  for (let i = 0; i < 20; i++) {
    s = Math.sin(arc); c = Math.cos(arc); m = Math.cos(2 * start + arc)
    const next = km / (b * A) + correction(B, s, c, m)
    const change = Math.abs(next - arc)
    arc = next
    if (change < 1e-12) break
  }
  s = Math.sin(arc); c = Math.cos(arc); m = Math.cos(2 * start + arc)
  const lat = Math.atan2(su * c + cu * s * cd, (1 - f) * Math.hypot(sin, su * s - cu * c * cd))
  const lambda = Math.atan2(s * sd, cu * c - su * s * cd)
  const lon = from.lon + (lambda - twist(cos2, sin, arc, s, c, m)) / rad
  return { lat: lat / rad, lon: lon - 360 * Math.round(lon / 360) }
}

function surface({ lat, lon }) {
  const s = Math.sin(lat * rad), c = Math.cos(lat * rad), n = a / Math.sqrt(1 - f * (2 - f) * s * s)
  return [n * c * Math.cos(lon * rad), n * c * Math.sin(lon * rad), n * (1 - f) ** 2 * s]
}

// Direction from one point to a nearby one. Works close to the poles too.
export function heading(here, next) {
  const [x, y, z] = surface(next).map((v, i) => v - surface(here)[i])
  const s = Math.sin(here.lat * rad), c = Math.cos(here.lat * rad), sl = Math.sin(here.lon * rad), cl = Math.cos(here.lon * rad)
  const east = y * cl - x * sl, north = z * c - s * (x * cl + y * sl)
  return Math.hypot(east, north) < 1e-9 ? null : Math.atan2(east, north)
}
