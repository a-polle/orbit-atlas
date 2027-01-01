import { locate, trajectory, freshness, epoch, refreshOrbits } from './orbits.js'
import { color } from './catalog.js'
import { initEarth } from './earth-gl.js'
import { coverageLayer, otherSwaths, minutes, pathHours } from './coverage.js'
import { swath } from './missions.js'
import { sunPoint, strips } from './passes.js'

let project = () => null
export const projectPlace = (lat, lon) => project(lat, lon)
let turn = () => {}
let setClock = () => {}
// Show the globe at another time, or at the present with null.
export const showAt = date => setClock(date)
export const turnTo = place => turn(place)

const coord = (value, pos, neg) => Math.abs(value).toFixed(2) + '°' + (value < 0 ? neg : pos)
const coordinates = point => coord(point.lat, 'N', 'S') + '  ' + coord(point.lon, 'E', 'W')

// Both renderers use an orthographic projection. The 2D fallback reduces
// resolution during drags to keep the globe responsive.
const tau = Math.PI * 2
const rad = Math.PI / 180
const width = 4096, height = width / 2
const clamp = (x, low, high) => Math.min(high, Math.max(low, x))
const saturate = x => clamp(x, 0, 1)

async function picture(name) {
  const image = new Image()
  image.src = './art/' + name + '.webp'
  await image.decode()
  return image
}

function pixels(image) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  // The cloud map is smaller than the others.
  ctx.drawImage(image, 0, 0, width, height)
  return ctx.getImageData(0, 0, width, height).data
}

function stars(canvas) {
  const c = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio, 2)
  const w = canvas.clientWidth, h = canvas.clientHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  c.scale(dpr, dpr)
  let seed = 123456
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < w * h / 510; i++) {
    const x = rand() * w, y = rand() * h, size = rand() ** 6
    c.fillStyle = 'rgba(205,225,255,' + (0.22 + rand() * 0.62) + ')'
    c.shadowBlur = size > 0.85 ? 5 : 0
    c.shadowColor = '#79baff'
    c.beginPath()
    c.arc(x, y, 0.33 + size * 0.77, 0, tau)
    c.fill()
  }
}

// Direction to the Sun as seen on the globe: right, up and toward the viewer.
export function sunlight(lon, lat, date = new Date()) {
  const sun = sunPoint(date), dx = (sun.lon - lon) * rad
  const s = Math.sin(sun.lat * rad), c = Math.cos(sun.lat * rad), sy = Math.sin(lat * rad), cy = Math.cos(lat * rad)
  return [c * Math.sin(dx), s * cy - c * sy * Math.cos(dx), s * sy + c * cy * Math.cos(dx)]
}

export function initGlobe({ preview, pin, icon, onPlace, measure }) {
  const stage = document.querySelector('#stage')
  const space = document.querySelector('#space')
  const gpu = initEarth(document.querySelector('#earth'), () => schedule())
  const earth = document.querySelector('#earth')
  const paths = document.querySelector('#paths')
  const pins = document.querySelector('#markers')
  const panel = document.querySelector('#planet')
  const maps = {}
  let lon = 22, lat = 29, zoom = 1, size = 1, drawId
  let missions = [], active, locked, drag, orbitMode = true, shown = null, usual = 1
  const clock = () => shown || new Date()
  const nodes = new Map()

  function draw(fast) {
    if (!maps.land) return
    const limit = gpu ? 2700 : fast ? 420 : 1350
    const n = Math.max(1, Math.round(Math.min(size * Math.max(1.25, devicePixelRatio), limit)))
    const sun = sunlight(lon, lat, clock())
    if (gpu) return gpu.draw(lon, lat, n, sun)
    const { land, clouds, night } = maps
    if (earth.width !== n) earth.width = earth.height = n
    const ctx = earth.getContext('2d')
    const image = ctx.createImageData(n, n)
    const out = image.data, sy = Math.sin(lat * rad), cy = Math.cos(lat * rad)
    const offset = width * (0.5 + lon / 360)
    for (let j = 0; j < n; j++) {
      const y = 1 - (2 * j + 1) / n, squared = 1 - y * y
      for (let i = 0; i < n; i++) {
        const x = (2 * i + 1) / n - 1
        if (x * x > squared) continue
        const z = Math.sqrt(squared - x * x)
        const u = (Math.floor(offset + Math.atan2(x, z * cy - y * sy) * width / tau)) & (width - 1)
        const v = Math.min(height - 1, Math.floor(height * (0.5 - Math.asin(y * cy + z * sy) / Math.PI)))
        const p = (v * width + u) * 4, k = (j * n + i) * 4
        const light = sun[0] * x + sun[1] * y + sun[2] * z
        const dusk = saturate((light + 0.1) * 5)
        const day = 0.17 + (0.17 + 0.68 * Math.sqrt(Math.max(0, light))) * dusk
        const haze = (1 - z) ** 3 * (0.24 + 0.76 * dusk)
        const rim = (1 - z) ** 10 * (0.45 + 0.55 * dusk)
        const cloud = saturate((clouds[p] - 12) * 0.0051)
        const lights = Math.max(0, night[p] - 23) * (1 - dusk) * 1.48
        const sea = land[p + 2] > land[p] * 1.3
        const b = (sea ? 30 : 4) + land[p + 2] * (sea ? 0.89 : 0.95)
        const shade = (1 - cloud * 0.92) * day
        const white = cloud * (day * 210 + 11)
        out[k] = 3 + land[p] * 0.89 * shade + white + lights + 40 * haze + 115 * rim
        out[k+1] = 9 + (land[p+1] * 0.99 + (sea ? 24 : 3)) * shade + white + lights * 0.72 + 116 * haze + 155 * rim
        out[k+2] = 22 + b * shade + white + lights * 0.34 + 219 * haze + 168 * rim + 16 * day
        out[k+3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  }

  function schedule(fast = false) {
    cancelAnimationFrame(drawId)
    drawId = requestAnimationFrame(() => draw(fast))
  }

  const readout = document.querySelector('#about')
  const fix = document.querySelector('#fix')
  const viewArea = document.querySelector('#viewArea')
  const footprint = document.querySelector('#footprint')
  const cone = document.querySelector('#cone')
  const past = document.querySelector('#past')
  const pastTitle = `Show where the satellite flew in the past ${pathHours} hours, with times in UTC`
  const coverage = coverageLayer(locate), others = otherSwaths(locate)
  const enabled = button => button.getAttribute('aria-pressed') === 'true'
  for (const button of [footprint,cone,past]) {
    button.onclick = () => {
      button.setAttribute('aria-pressed',!enabled(button))
      tracks()
    }
  }
  const samples = new Map()
  let flyId, delay, follow = false, lastFollow = 0
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

  function camera() {
    const w = stage.clientWidth, h = stage.clientHeight
    const center = panel.offsetTop, radius = size / 2
    const sy = Math.sin(lat * rad), cy = Math.cos(lat * rad)
    function screen(latitude, longitude, height = 0) {
      const d = (longitude - lon) * rad
      const y = Math.sin(latitude * rad), c = Math.cos(latitude * rad)
      const x = c * Math.sin(d), z = c * Math.cos(d)
      const depth = y * sy + z * cy
      // Compress only geostationary distance. At full scale its radius would
      // exceed six Earth radii and the marker would usually be off screen.
      const orbitRadius = 1 + Math.min(height / 6371, 0.29)
      const dx = x * orbitRadius, dy = (z * sy - y * cy) * orbitRadius
      const inFront = depth >= 0 || dx*dx + dy*dy >= 1
      const px = w / 2 + dx * radius, py = center + dy * radius
      return { x:px, y:py, depth, inFront, visible:inFront && px>=0 && py>=0 && px<=w && py<=h }
    }
    return { w,h,center,radius,screen }
  }
  project = (latitude, longitude) => camera().screen(latitude,longitude)

  function place(e) {
    if (!onPlace) return
    const {w,center,radius} = camera()
    const rect = stage.getBoundingClientRect()
    const x = (e.clientX - rect.left - w/2)/radius, y = (center - (e.clientY - rect.top))/radius
    if (x*x + y*y > 1) return
    const z = Math.sqrt(1 - x*x - y*y), sy = Math.sin(lat * rad), cy = Math.cos(lat * rad)
    const latitude = Math.asin(y*cy + z*sy)/rad
    const longitude = lon + Math.atan2(x,z*cy - y*sy)/rad
    onPlace(latitude, ((longitude % 360 + 540) % 360) - 180)
  }

  function drawLine(ctx, m, frame, now) {
    let ring = samples.get(m.norad)
    if (!ring || Math.abs(now - ring.time) >= 15000) {
      ring = {time:now, points:trajectory(m,now)}
      samples.set(m.norad,ring)
    }
    const rotation = (now - ring.time) * 360 / 86164090
    const selected = active === m
    ctx.beginPath()
    let pen = false
    for (const p of ring.points) {
      const q = frame.screen(p.lat,p.lon - rotation,p.altitude)
      if (q.inFront) {
        if (pen) ctx.lineTo(q.x,q.y)
        else ctx.moveTo(q.x,q.y)
      }
      pen = q.inFront
    }
    ctx.lineWidth = selected ? 1.7 : 0.85
    ctx.strokeStyle = selected ? '#52deff' : 'rgba(194,219,251,.31)'
    ctx.shadowBlur = selected ? 7 : 0
    ctx.shadowColor = '#00bfff'
    ctx.stroke()
  }

  function tracks() {
    const now = clock(), frame = camera()
    const { w, h, screen } = frame, dpr = Math.min(2,devicePixelRatio)
    if (paths.width !== Math.floor(w*dpr) || paths.height !== Math.floor(h*dpr)) {
      paths.width = w*dpr
      paths.height = h*dpr
    }
    const ctx = paths.getContext('2d')
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.clearRect(0,0,w,h)
    // Past 24 h already fills the globe, so the other swaths make room for it.
    if (orbitMode && !shown && enabled(footprint) && (past.hidden || !enabled(past))) {
      others(ctx,frame,missions.filter(m => m !== active),now,m => color(measure(m)))
    }
    let lines = 0
    const visible = []
    let selected, selectedPoint
    for (const m of missions) {
      const node = nodes.get(m.id)
      const point = (m === active || (orbitMode && !shown && !m.ended)) && locate(m,now)
      if (!point) { node.hidden = true; continue }
      const q = screen(point.lat,point.lon,point.altitude)
      if (m === active) {
        selected = q
        selectedPoint = point
      } else if (q.inFront && lines < 5) {
        drawLine(ctx,m,frame,now)
        lines++
      }
      // Give the selected marker priority when two satellites overlap.
      node.hidden = !q.visible
      if (node.hidden) continue
      visible.push([node,q,m])
      node.style.left = q.x + 'px'
      node.style.top = q.y + 'px'
      node.classList.toggle('flip', q.x > w - 155)
      node.classList.toggle('below', q.y < 108 || (m === active && q.y > frame.center+30 && q.y < h-120))
      node.classList.toggle('current',m === active)
      node.setAttribute('aria-pressed',m === active && locked)
      const symbol = locked && m === active ? 'pin' : 'satellite'
      if (node.dataset.symbol !== symbol) {
        node.querySelector('span').innerHTML = icon(symbol) + (m.craft || m.name)
        node.dataset.symbol = symbol
      }
    }
    viewArea.hidden = !selectedPoint
    footprint.hidden = cone.hidden = Boolean(active?.ended || active?.monthly || active?.commercial)
    past.hidden = Boolean(active?.geo)
    if (selectedPoint) {
      if (active.pointing) {
        const km = Math.round(strips(active, selectedPoint.altitude)[0][1])
        const label = 'Reach ±' + km + ' km'
        const span = footprint.querySelector('span')
        if (span.textContent !== label) span.textContent = label
      }
      drawLine(ctx,active,frame,now)
      coverage(ctx,frame,active,now,selectedPoint,selected,!footprint.hidden && enabled(footprint),!cone.hidden && enabled(cone),!active.geo && enabled(past))
      const ground = screen(selectedPoint.lat,selectedPoint.lon)
      if (ground.visible && selected.visible) {
        ctx.shadowBlur = 0
        ctx.beginPath()
        ctx.moveTo(selected.x,selected.y)
        ctx.lineTo(ground.x,ground.y)
        ctx.strokeStyle = '#a7f4ffb3'
        ctx.lineWidth = 1
        ctx.setLineDash([3,3])
        ctx.stroke()
        ctx.setLineDash([])
      }
      for (const [node,q,m] of visible) {
        if (m !== active && Math.hypot(q.x-selected.x,q.y-selected.y) < 15) node.hidden = true
      }
    }
    const health = freshness(active, now)
    const time = epoch(active)
    const coords = selectedPoint ? coordinates(selectedPoint) : ''
    const title = !active ? 'No matching orbit' : active.reentered ? 'No longer in orbit' :
      !selectedPoint ? 'Orbit unavailable' : active.ended ? 'Retired, still in orbit' : health === 'aging' ? 'Older estimate' : 'Live estimate'
    readout.dataset.health = selectedPoint ? health : 'off'
    readout.querySelector('b').textContent = title
    readout.querySelector('span').textContent = coords
    readout.title = time ? 'Elements from ' + time.toISOString().slice(0,16).replace('T',' ') + ' UTC. View orbit details' : 'View orbit details'
    fix.disabled = !selectedPoint
    fix.setAttribute('aria-pressed',follow)
    fix.setAttribute('aria-label',fix.title = follow ? 'Stop following' : 'Follow satellite')
    const height = document.querySelector('#liveHeight')
    if (height && selectedPoint) height.textContent = Math.round(selectedPoint.altitude).toLocaleString('en-US') + ' km'
    stage.dispatchEvent(new Event('globeview'))
  }

  function stopFollow() {
    clearTimeout(delay)
    cancelAnimationFrame(flyId)
    flyId = null
    follow = false
  }

  function bringIntoView(center = false) {
    const now = new Date(), p = locate(active,now)
    if (!p) return
    const frame = camera()
    const pos = frame.screen(p.lat,p.lon,p.altitude)
    // Keep the marker under the pointer while the user is selecting it.
    if (!center && nodes.get(active.id)?.matches(':hover, :focus-visible')) return
    const inView = pos.visible && pos.depth > 0.55 && pos.x > 30 && pos.x < frame.w - 35 && pos.y < frame.h - 110 && pos.y > 65
    let target = p, offset = 0
    if (!center) {
      if (inView && (cone.hidden || !enabled(cone) || (active.geo && pos.depth < 0.94))) return
      offset = (active.geo ? 36 : 13) / Math.max(1,zoom)
      if (!active.geo) {
        // Look along the track so the scan and the spacecraft appear apart.
        // Either direction works. Prefer the one closer to the equator.
        const step = 9 * 60000 / Math.max(1,zoom)
        const sides = [-step,step].map(dt => locate(active,new Date(+now + dt))).filter(Boolean)
        const depths = sides.map(side => frame.screen(side.lat,side.lon).depth)
        if (inView && depths.length === 2 && Math.abs(depths[0] - depths[1]) > 0.4) return
        target = sides.sort((a,b) => Math.abs(a.lat) - Math.abs(b.lat))[0] || p
      }
    }
    fly(target.lat - (!center && active.geo ? 10 : 0),target.lon,offset)
  }

  function fly(toLat, toLon, offset = 0) {
    const startLon = lon, startLat = lat, start = performance.now()
    const diff = ((toLon - lon) % 360 + 540) % 360 - 180
    const targetLat = clamp(toLat,-86,86)
    const shift = diff < 0 ? offset : -offset
    const animate = tick => {
      const t = reducedMotion.matches ? 1 : clamp((tick-start)/480,0,1)
      const s = t*t*(3-2*t)
      lon = startLon + (diff + shift)*s
      lat = startLat + (targetLat-startLat)*s
      draw(t<1)
      tracks()
      flyId = t<1 ? requestAnimationFrame(animate) : null
    }
    flyId = requestAnimationFrame(animate)
  }

  turn = place => {
    stopFollow()
    fly(place.lat,place.lon)
  }

  setClock = date => {
    const switched = !date !== !shown
    shown = date
    if (!switched) return tracks()
    // Come closer to see the scan cross the pin, then return to the usual view.
    if (date) usual = zoom
    zoom = date ? 2.4 : usual
    resize()
    if (!date) bringIntoView()
  }

  fix.onclick = () => {
    const start = !follow
    stopFollow()
    follow = start
    if (start) bringIntoView(true)
    tracks()
  }
  function tick() {
    if (document.hidden || drag || flyId || shown) return
    if (follow && Date.now() - lastFollow >= 4000) {
      const point = locate(active)
      if (point) {
        lon = point.lon
        lat = point.lat
        schedule()
      } else follow = false
      lastFollow = Date.now()
    }
    tracks()
  }
  setInterval(tick,1000)
  function refresh() {
    if (!document.hidden) refreshOrbits(() => {
      samples.clear()
      tracks()
    })
  }
  setInterval(refresh,3600000)
  // Keep day and night on the globe up to date.
  setInterval(() => schedule(),60000)
  document.addEventListener('visibilitychange', () => { tick(); refresh() })
  refresh()

  function resize() {
    const compact = matchMedia('(max-width: 930px)').matches
    const tall = compact ? 0.73 : document.body.classList.contains('expanded') ? 0.88 : 0.76
    size = zoom * Math.min(stage.clientWidth * (compact ? 0.76 : 0.925), (stage.clientHeight - (compact ? 0 : 30)) * tall)
    panel.style.width = size + 'px'
    tracks()
    schedule()
  }

  new ResizeObserver(resize).observe(stage)
  const sky = document.querySelector('#sky')
  new ResizeObserver(() => stars(sky)).observe(sky)
  // Show the land as soon as it arrives, then add clouds and city lights.
  if (!gpu) maps.clouds = maps.night = new Uint8Array(width * height * 4)
  const load = (name, file) => picture(file).then(image => {
    if (gpu) gpu.set(name, image)
    maps[name] = gpu ? true : pixels(image)
    schedule()
  })
  load('land', 'earth').catch(() => panel.classList.add('fallback'))
  load('clouds', 'clouds').catch(() => {})
  load('night', 'night').catch(() => {})

  function zoomTo(value) {
    zoom = clamp(value, 0.7, shown ? 3 : 1.7)
    resize()
  }
  const adjust = scale => zoomTo(zoom * scale)

  space.addEventListener('wheel', e => {
    e.preventDefault()
    adjust(e.deltaY > 0 ? 0.94 : 1.06)
  }, { passive: false })

  // One finger turns the globe and two fingers zoom. Markers cover much of a
  // small globe, so a touch on a marker selects it or, once it moves, turns the globe.
  const fingers = new Map()
  let pinch = null, swiped = false
  const spread = () => {
    const [a, b] = fingers.values()
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }

  function hold() {
    stopFollow()
    for (const id of fingers.keys()) space.setPointerCapture(id)
    space.classList.add('drag')
  }

  function release(e) {
    if (!fingers.delete(e.pointerId)) return
    pinch = null
    const [rest] = fingers.values()
    // After a pinch, the finger that stays down turns the globe.
    drag = rest ? { ...rest, lon, lat, moved:true } : null
    if (rest) return
    space.classList.remove('drag')
    schedule()
  }

  space.onpointerdown = e => {
    if (e.isPrimary) {
      fingers.clear()
      pinch = null
      swiped = false
    }
    const marker = e.pointerType !== 'mouse' && Boolean(e.target.closest('.marker'))
    if (e.button !== 0 || fingers.size > 1 || (!marker && e.target.closest('button'))) return
    fingers.set(e.pointerId, { x:e.clientX, y:e.clientY })
    drag = { x:e.clientX, y:e.clientY, lon, lat, marker }
    if (fingers.size > 1) {
      pinch = { spread:spread(), zoom }
      drag.moved = swiped = true
    }
    if (!marker || pinch) hold()
  }
  space.onpointermove = e => {
    const finger = fingers.get(e.pointerId)
    if (!finger) return
    finger.x = e.clientX
    finger.y = e.clientY
    if (pinch) return zoomTo(pinch.zoom * spread() / pinch.spread)
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < (drag.marker ? 10 : 5)) return
      drag.moved = swiped = true
      hold()
    }
    lon = drag.lon - (e.clientX - drag.x) * 145 / size
    lat = clamp(drag.lat + (e.clientY - drag.y) * 145 / size, -85, 85)
    schedule(true)
    tracks()
  }
  space.onpointerup = e => {
    if (fingers.has(e.pointerId) && !drag.moved && !drag.marker) place(e)
    release(e)
  }
  space.onpointercancel = release
  // Moving the capture from a marker to the globe does not end the touch.
  space.onlostpointercapture = e => { if (e.target === space) release(e) }
  // A swipe that ends on a marker does not select it.
  space.addEventListener('click', e => {
    if (swiped && e.detail) e.stopPropagation()
  }, true)
  space.onkeydown = e => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    stopFollow()
    lon += (e.key === 'ArrowRight' ? 10 : e.key === 'ArrowLeft' ? -10 : 0)
    lat = clamp(lat + (e.key === 'ArrowUp' ? 10 : e.key === 'ArrowDown' ? -10 : 0), -85, 85)
    tracks()
    schedule()
  }
  document.querySelector('#zoomIn').onclick = () => adjust(1.14)
  document.querySelector('#zoomOut').onclick = () => adjust(1/1.14)
  document.querySelector('#reset').onclick = () => { stopFollow(); lon = 22; lat = 29; zoom = 1; resize() }
  document.querySelector('#orbits').onclick = e => {
    orbitMode = !orbitMode
    e.currentTarget.setAttribute('aria-pressed', orbitMode)
    tracks()
  }
  return (list, current, pinned) => {
    const changed = current?.id !== active?.id
    if (changed) stopFollow()
    active = current
    past.title = current?.ended || current?.monthly || current?.commercial ? pastTitle : pastTitle + '. Turn on the swath to shade what the sensor could see'
    if (current && !current.ended && !current.commercial) {
      footprint.querySelector('span').textContent = current.area || current.nadir ? swath(current) : current.geo ? 'Disk view' : 'Swath ' + swath(current)
      footprint.title = current.pointing ? 'How far ' + current.sensor + ' can aim on either side of the track' :
        current.geo ? 'Estimated viewing area for ' + current.sensor :
        'Estimated coverage for ' + current.sensor + ' from ' + minutes + ' minutes ago to ' + minutes + ' minutes ahead'
    }
    locked = pinned
    if (list !== missions) {
      missions = list
      pins.replaceChildren()
      nodes.clear()
      for (const m of missions) {
        const node = document.createElement('button')
        node.className = 'marker'
        node.style.setProperty('--tone', color(measure(m)))
        node.setAttribute('aria-label', (m.craft || m.name) + ' orbit')
        node.innerHTML = '<i></i><span></span>'
        // A short wait, so crossing a marker on the way to a button changes nothing.
        let wait
        node.onpointerenter = e => { if (e.pointerType === 'mouse') wait = setTimeout(() => { if (node.isConnected && !node.hidden) preview(m) },250) }
        node.onpointerleave = () => clearTimeout(wait)
        node.onfocus = () => preview(m)
        node.onclick = () => pin(m)
        nodes.set(m.id,node)
        pins.append(node)
      }
    }
    tracks()
    if (changed && current) delay = setTimeout(() => bringIntoView(), pinned ? 0 : 190)
  }
}
