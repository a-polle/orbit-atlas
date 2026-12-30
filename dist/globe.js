// Orthographic globe. Cache the maps once and inverse-project just the visible
// hemisphere. A smaller canvas keeps pointer drags responsive on integrated GPUs.
const tau = Math.PI * 2
const rad = Math.PI / 180
const width = 4096, height = width / 2
const clamp = (x, low, high) => Math.min(high, Math.max(low, x))
const saturate = x => clamp(x, 0, 1)

async function texture(name) {
  const image = new Image()
  image.src = './art/' + name
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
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

export function initGlobe({ preview, pin, icon }) {
  const stage = document.querySelector('#stage')
  const space = document.querySelector('#space')
  const earth = document.querySelector('#earth')
  const paths = document.querySelector('#paths')
  const pins = document.querySelector('#markers')
  const panel = document.querySelector('#planet')
  let land, clouds, night, lon = 22, lat = 29, zoom = 1, size = 1, drawId
  let missions = [], active, locked, drag, orbitMode = true
  const nodes = new Map()

  function draw(fast) {
    if (!land) return
    const n = Math.max(1, Math.round(Math.min(size * Math.max(1.25, devicePixelRatio), fast ? 420 : 1350)))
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
        const light = -0.84 * x + 0.42 * y + 0.34 * z
        const dusk = saturate((light + 0.15) * 2.4)
        const day = (0.29 + 0.73 * Math.sqrt(Math.max(0, light))) * dusk
        const haze = (1 - z) ** 3 * (0.24 + 0.76 * dusk)
        const rim = (1 - z) ** 10 * (0.45 + 0.55 * dusk)
        const cloud = saturate((clouds[p + 3] - 12) * 0.0051)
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

  // Each circular orbit projects to an ellipse. The back arc is hidden by
  // the globe. Phase and tilt are schematic and the GEO radius is compressed.
  function tracks() {
    const dpr = Math.min(2, devicePixelRatio)
    const w = stage.clientWidth, h = stage.clientHeight, r = size / 2
    paths.width = w * dpr
    paths.height = h * dpr
    const c = paths.getContext('2d')
    c.scale(dpr, dpr)
    const middle = panel.offsetTop
    c.translate(w / 2, middle)
    for (const m of missions) {
      const selected = m === active, node = nodes.get(m)
      node.hidden = !selected && !orbitMode
      if (node.hidden) continue
      const [angle, tilt, phase] = m.track
      const a = angle * rad
      const radius = m.geo ? 1.33 : (6371 + m.altitude) / 6371
      function point(t) {
        const x = Math.cos(t) * radius, y = Math.sin(t) * tilt * radius
        return [(x * Math.cos(a) - y * Math.sin(a)), (x * Math.sin(a) + y * Math.cos(a))]
      }
      c.beginPath()
      let pen = false
      for (let i = 0; i <= 540; i++) {
        const [x,y] = point(tau * i / 540)
        if (i > 270 && x*x + y*y < 1) { pen = false; continue }
        if (pen) c.lineTo(x * r, y * r)
        else c.moveTo(x * r, y * r)
        pen = true
      }
      c.lineWidth = selected ? 1.7 : 0.9
      c.strokeStyle = selected ? '#52deff' : 'rgba(192,215,244,.43)'
      c.shadowBlur = selected ? 7 : 0
      c.shadowColor = '#00bfff'
      c.stroke()
      const [x,y] = point(phase * rad)
      node.style.left = w/2 + r*x + 'px'
      node.style.top = middle + r*y + 'px'
      node.classList.toggle('flip', r*x > w/2 - 145)
      node.classList.toggle('below', middle + r*y < 54)
      node.classList.toggle('current', selected)
      node.setAttribute('aria-pressed', selected && locked)
      node.querySelector('span').innerHTML = icon(locked && selected ? 'pin' : 'satellite') + m.name
    }
  }

  function resize() {
    const compact = matchMedia('(max-width: 930px)').matches
    size = zoom * Math.min(stage.clientWidth * (compact ? 0.76 : 0.925), (stage.clientHeight - (compact ? 0 : 30)) * (compact ? 0.73 : 0.76))
    panel.style.width = size + 'px'
    tracks()
    schedule()
  }

  new ResizeObserver(resize).observe(stage)
  const sky = document.querySelector('#sky')
  new ResizeObserver(() => stars(sky)).observe(sky)
  Promise.all(['earth.jpg','clouds.png','night.jpg'].map(texture)).then(maps => {
    [land, clouds, night] = maps
    schedule()
  }).catch(() => panel.classList.add('fallback'))

  function adjust(scale) {
    zoom = clamp(zoom * scale, 0.7, 1.7)
    resize()
  }

  space.addEventListener('wheel', e => {
    e.preventDefault()
    adjust(e.deltaY > 0 ? 0.94 : 1.06)
  }, { passive: false })

  space.onpointerdown = e => {
    if (e.button !== 0 || e.target.closest('button')) return
    space.setPointerCapture(e.pointerId)
    drag = { x:e.clientX, y:e.clientY, lon, lat }
    space.classList.add('drag')
  }
  space.onpointermove = e => {
    if (!drag) return
    lon = drag.lon - (e.clientX - drag.x) * 145 / size
    lat = clamp(drag.lat + (e.clientY - drag.y) * 145 / size, -85, 85)
    schedule(true)
  }
  space.onlostpointercapture = () => {
    drag = null
    space.classList.remove('drag')
    schedule()
  }
  space.onkeydown = e => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    lon += (e.key === 'ArrowRight' ? 10 : e.key === 'ArrowLeft' ? -10 : 0)
    lat = clamp(lat + (e.key === 'ArrowUp' ? 10 : e.key === 'ArrowDown' ? -10 : 0), -85, 85)
    schedule()
  }
  document.querySelector('#zoomIn').onclick = () => adjust(1.14)
  document.querySelector('#zoomOut').onclick = () => adjust(1/1.14)
  document.querySelector('#reset').onclick = () => { lon = 22; lat = 29; zoom = 1; resize() }
  document.querySelector('#orbits').onclick = e => {
    orbitMode = !orbitMode
    e.currentTarget.setAttribute('aria-pressed', orbitMode)
    tracks()
  }
  return (list, current, pinned) => {
    active = current
    locked = pinned
    if (list !== missions) {
      missions = list
      pins.replaceChildren()
      for (const m of missions) {
        const node = document.createElement('button')
        node.className = 'marker ' + (m.gases.length ? 'gas' : 'fire')
        node.setAttribute('aria-label', m.name + ' orbit')
        node.innerHTML = '<i></i><span></span>'
        node.onpointermove = e => { if (e.pointerType === 'mouse') preview(m) }
        node.onfocus = () => preview(m)
        node.onclick = () => pin(m)
        nodes.set(m,node)
        pins.append(node)
      }
    }
    tracks()
  }
}
