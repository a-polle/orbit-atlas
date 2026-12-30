import { missions, products, date, age, status, orbit, sunset, altitude, wmo, productKey, swath, lighting } from './missions.js'
import { symbolFor, measureName, select, matchingMeasure, byKey, color, label } from './catalog.js'
import { filterDialog, categories } from './filters.js'
import { initGlobe, projectPlace } from './globe.js'
import { initPlanner } from './planner.js'
import { initData } from './dataview.js'
import { epoch, locate, freshness } from './orbits.js'
import { gpLink } from './orbit-data.js'

const $ = selector => document.querySelector(selector)
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="./lib/icons.svg#' + name + '"/></svg>'
document.querySelectorAll('[data-icon]').forEach(node => node.outerHTML = icon(node.dataset.icon))
const button = (label, action, symbol, on = false) =>
  `<button class="square ${action}" title="${label}" aria-label="${label}" aria-pressed="${on}" data-action="${action}">${icon(symbol)}</button>`
const image = m => `<img class="craft ${m.id}" src="./art/${m.image}" alt="${m.name} spacecraft illustration, ${m.credit}">`
const link = (url, name) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}${icon('external-link')}</a>`
const metric = (symbol, name, value) => `<div class="metric">${icon(symbol)}<div><small>${name}</small><strong>${value}</strong></div></div>`
const mobile = matchMedia('(max-width: 930px)')
const modal = $('#modal')
const panel = $('#details')
const prefs = new Map()
let active, list = [], groups, pinned = false, savedOnly = false
let filters = {}, toastTimer
function read(key) {
  try { return new Set(JSON.parse(localStorage.getItem('atlas.' + key) || '[]').filter(byKey)) }
  catch { return new Set() }
}
const saved = read('saved'), compared = read('compare')
function toast(text) {
  $('#notice').textContent = text
  $('#notice').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => $('#notice').hidden = true, 2400)
}
function toggle(set, id) {
  if (set.has(id)) set.delete(id)
  else set.add(id)
  const key = set === saved ? 'saved' : 'compare'
  try { localStorage.setItem('atlas.' + key, JSON.stringify([...set])) }
  catch { toast('Storage unavailable. Changes last until reload.') }
  if (savedOnly && set === saved) render()
  else update()
}
mobile.addEventListener('change', () => panel.classList.toggle('sheet',mobile.matches && pinned))
const clock = () => $('#utc').textContent = new Date().toISOString().slice(11, 19) + ' UTC'
clock()
setInterval(clock, 1000)

function preview(m) {
  if (pinned || active === m || mobile.matches) return
  active = m
  update()
}
function pin(m) {
  pinned = active !== m || !pinned
  active = m
  update()
  if (mobile.matches) {
    panel.classList.toggle('sheet', pinned)
    panel.scrollTop = 0
  }
}
const query = () => $('#search').value
const measure = m => matchingMeasure(m, filters, query())
const globe = initGlobe({preview, pin, icon, measure, onPlace:(lat,lon) => planner.clicked(lat,lon)})
const change = next => { filters = next; render() }
const renderFilters = categories({icon, change})
function counters() {
  for (const [key, set] of [['saved', saved],['compare', compared]]) {
    const badge = $('#' + key + ' span')
    badge.hidden = !set.size
    badge.textContent = set.size
  }
}

// Start with a mission in view, keeping the original Europe/Africa framing.
const initial = missions.find(m => {
  const p = locate(m)
  return p && !m.geo && p.lat > -8 && p.lat < 64 && p.lon > -14 && p.lon < 58
}) || missions[0]
function render(keepScroll = false) {
  const scroll = keepScroll ? $('#list').scrollTop : 0
  const result = select(filters,query(),savedOnly ? saved : null,prefs)
  list = result.list
  groups = result.groups
  if (!filters.sort && !savedOnly && !query() && !filters.measures?.length) {
    const first = list.findIndex(m => m.id === initial.id)
    if (first > 0) list.unshift(...list.splice(first,1))
  }
  if (!list.includes(active)) {
    const same = list.find(m => m.id === active?.id)
    active = same || list[0]
    if (!same) { pinned = false; panel.classList.remove('sheet') }
  }
  $('#total').textContent = list.length
  $('h1').firstChild.textContent = savedOnly ? 'Saved ' : 'Satellites '
  renderFilters(filters)
  for (const key of ['saved','explore']) {
    const b = $('#' + key)
    if ((key === 'saved') === savedOnly) b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  }
  $('#list').innerHTML = list.map(m => `
    <div class="row" data-id="${m.id}">
      <button class="mission" aria-label="Pin ${m.name}">
        <span class="thumb">${image(m)}</span>
        <span class="rowtext"><b>${m.name}</b><span>${m.sensor} · ${label(m,measure(m))}</span></span>
      </button>
      ${button('Save ' + m.name,'save','bookmark',saved.has(m.id))}
    </div>`).join('') || `<div class="empty">${icon(savedOnly ? 'bookmark' : 'search')}
      <b>${savedOnly && !saved.size ? 'No saved satellites' : 'No matches'}</b>
      <p>${savedOnly && !saved.size ? 'Bookmark a satellite to keep it here.' : 'Try a different search or clear the filters.'}</p>
      <button class="outline" data-action="clear">Show all satellites</button></div>`
  for (const [i,row] of document.querySelectorAll('.row').entries()) {
    const m = list[i]
    row.onpointermove = e => { if (e.pointerType === 'mouse') preview(m) }
    row.querySelector('.mission').onfocus = () => preview(m)
    row.querySelector('.mission').onclick = () => pin(m)
    row.querySelector('.save').onclick = () => toggle(saved, m.id)
  }
  $('#list').scrollTop = scroll
  update()
}

function chip(m) {
  const key = measure(m), choices = groups.get(m.id)
  const options = choices.length < 2 ? '' : icon('chevron-down') +
    `<select id="product" aria-label="Data product">${choices.map(x =>
      `<option value="${productKey(x)}" ${x === m ? 'selected' : ''}>${x.sensor} · ${label(x)}</option>`).join('')}</select>`
  return `<span class="chip" style="color:${color(key)}">${icon(symbolFor(key))}${label(m,key)}${options}</span>`
}

function update() {
  counters()
  for (const row of document.querySelectorAll('.row')) {
    const selected = row.dataset.id === active?.id
    row.classList.toggle('selected',selected)
    row.querySelector('.mission').setAttribute('aria-pressed',selected && pinned)
    row.querySelector('.save').setAttribute('aria-pressed',saved.has(row.dataset.id))
  }
  panel.hidden = !active
  if (!active) { globe(list,active,pinned); return }
  const m = active
  const focus = panel.contains(document.activeElement) && document.activeElement.dataset.action
  const point = locate(m)
  panel.innerHTML = `
    <div class="hero">
      ${image(m)}
      <span class="status ${m.ended ? 'archive' : ''}">${status(m)}</span>
      ${button(pinned ? 'Unpin preview' : 'Pin preview','pin',pinned ? 'pin-off' : 'pin',pinned)}
      <button class="square closeMobile" data-action="closeDetail" aria-label="Close preview">${icon('x')}</button>
    </div>
    <div class="body">
      <div class="between"><h2>${m.name}</h2>${button('Save ' + m.name,'save','bookmark',saved.has(m.id))}</div>
      <p class="agency">${m.agency}</p>
      <div class="payload"><span>${icon('radio')}${m.sensor}</span>${chip(m)}</div>
      <div class="metrics">
        ${metric('refresh-cw',m.cycle === 'Track repeat' ? 'Track repeat' : 'Frequency',m.frequency)}
        ${metric('scan','Resolution',m.pixel)}
        ${metric('orbit',point ? 'Est. altitude' : 'Nominal alt.',point ? '<span id="liveHeight"></span>' : altitude(m))}
        ${metric('clock-3',m.ended ? 'To data end' : 'Time in orbit',age(m))}
      </div>
      <div class="dates">
        <div>Launched<b>${date(m.launch)}</b></div>
        <div>${m.ended ? 'Sensor ended' : 'Est. end of life'}<b>${sunset(m)}</b></div>
        ${planner.next(m)}
      </div>
      <div class="actions">
        <button class="primary" data-action="data">${icon('download')}Get data</button>
        <button class="outline" data-action="compare" aria-pressed="${compared.has(productKey(m))}">
          ${compared.has(productKey(m)) ? icon('check') + 'Added' : icon('plus') + 'Compare'}</button>
      </div>
    </div>`
  globe(list,active,pinned)
  if ($('#product')) $('#product').onchange = e => {
    prefs.set(m.id,e.target.value)
    render(true)
    $('#product')?.focus({preventScroll:true})
  }
  if (focus) panel.querySelector('[data-action="' + focus + '"]')?.focus({preventScroll:true})
}

function show(title, content, wide = false) {
  planner.cancel()
  modal.classList.toggle('wide',wide)
  modal.innerHTML = `<div class="between heading"><h2 id="dialogTitle">${title}</h2><button class="square" aria-label="Close" data-action="dismiss">${icon('x')}</button></div>` + content
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}

// The part of the data window that describes the sensor and its sources.
const details = m => `<p>${m.instrument}. ${m.note} ${m.swathNote || ''}</p>
  <dl>${[['Product',m.product],['Uses',m.measures.map(measureName).join(', ')],['Coverage',m.coverage],
    ['Swath',swath(m)],['Lighting',lighting(m)],['Observation',m.frequency + ' · ' + m.cycle],
    ['Orbit',orbit(m)],['Launch',date(m.launch)],[m.ended?'Sensor ended':'Estimated end',sunset(m)]]
      .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  <div class="sources">${link(m.data,m.provider)}${link(wmo(m),'Orbit and dates · WMO OSCAR')}${link(m.source,'Sensor or product details')}${link(m.reference,'Mission notes')}${m.swathSource ? link(m.swathSource,'Swath width') : ''}</div>
  <p class="fine">Spacecraft illustration © ${m.credit}.</p>`
const planner = initPlanner({locate,epoch,icon,show,modal,listed:()=>list,refresh:()=>{ update(); mark() },notify:toast})
const data = initData({icon,show,modal,planner,productKey,details})

function mark() {
  const place = planner.place(), node = $('#homemark')
  const at = place && projectPlace(place.lat,place.lon)
  node.hidden = !at?.visible
  if (node.hidden) return
  node.style.left = at.x + 'px'
  node.style.top = at.y + 'px'
  node.title = place.name
}
$('#stage').addEventListener('globeview',mark)

function orbitInfo() {
  if (!active) return guide()
  const m = active, t = epoch(m), now = new Date(), point = locate(m,now)
  const time = value => value.toISOString().slice(0,19).replace('T',' ') + ' UTC'
  const hours = t ? Math.round((now-t)/3600000) : null
  const ageText = hours < 0 ? 'Future epoch' : hours < 1 ? 'Under 1 hour old' : hours + ' hours old'
  const rows = [['Orbit',orbit(m)],['Nominal altitude',altitude(m)]]
  if (t) rows.push(['Catalog ID',m.norad],['Elements epoch',time(t)],['Age',ageText])
  if (point) rows.push(['Position at',time(now)],['Latitude',point.lat.toFixed(3)+'°'],['Longitude',point.lon.toFixed(3)+'°'],['Altitude',point.altitude.toFixed(1)+' km'])
  const explain = m.ended ? 'This archive has no current orbit.' :
    !point ? 'A recent orbit is unavailable. Positions are hidden after 14 days.' :
    'The marker shows an SGP4 prediction from published orbital elements. The dotted line points to the ground below the spacecraft. Use the crosshair to follow it.'
  show(m.name + ' orbit',`<div class="content">
    <p>${explain} ${freshness(m)==='aging'?'The elements are over 72 hours old. Position errors may be larger.':''}</p>
    <dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <p class="fine">${m.geo?'Geostationary height is compressed to fit the screen. ':''}The background, lighting and clouds are illustrative. Earth hides distant markers. Use the list to bring a satellite into view.</p>
    <div class="sources">${t?link(gpLink(m),'Orbital elements · CelesTrak'):''}${link(wmo(m),'Mission · WMO OSCAR')}${link('./lib/satellite.txt','Satellite.js license')}</div>
  </div>`)
}

function comparison() {
  const picks = [...compared].map(byKey)
  const options = products.filter(m=>!compared.has(productKey(m))).map(m =>
    `<option value="${productKey(m)}">${m.name} · ${label(m)}</option>`).join('')
  const specs = [
    ['Uses',m=>m.measures.map(measureName).join(', ')],['Sensor',m=>m.sensor],['Type',m=>m.tech],
    ['Frequency',m=>m.frequency],['Cycle',m=>m.cycle],['Resolution',m=>m.pixel],['Swath',swath],
    ['Coverage',m=>m.coverage],['Lighting',lighting],['Orbit',orbit],['Nominal alt.',altitude],
    ['Agency',m=>m.agency],['Launch',m=>date(m.launch)],['From launch',age],['Status',status],['End of life¹',sunset],
    ['Product',m=>link(m.data,m.product)],['Sources',m=>link(wmo(m),'Mission') + ' ' + link(m.source,'Sensor')]
  ]
  const table = `<div class="table"><table>
    <thead><tr><th>Satellite</th>${picks.map(m=>`<th><button aria-label="Remove ${m.name} ${label(m)}" data-pick="${productKey(m)}">${icon('x')}</button>${image(m)}${m.name}</th>`).join('')}</tr></thead>
    <tbody>${specs.map(([name,val])=>`<tr><th>${name}</th>${picks.map(m=>`<td>${val(m)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div><p class="fine">¹ Active mission years are lower estimates from WMO. Archive dates mark the end of instrument operation.</p>`
  show('Compare satellites',`<div class="content">
    <label class="addPick"><select aria-label="Add product" id="addPick" ${options?'':'disabled'}>
      <option value="">${options?'Add a satellite or data product':'All products added'}</option>${options}</select>${icon('chevron-down')}</label>
    ${picks.length ? table : '<p class="fine">Choose two or more products to compare measurements and coverage.</p>'}</div>`,true)
  $('#addPick').onchange = e => {
    if (!e.target.value) return
    toggle(compared,e.target.value)
    comparison()
    $('#addPick').focus()
    $('.table').scrollLeft = $('.table').scrollWidth
  }
}

function guide() {
  show('Using Orbit Atlas',`<div class="content">
    <h3>Explore the globe</h3>
    <p>Hover or focus a satellite to preview it. Click or tap to pin it, then select it again to release. Drag the globe or use the arrow keys to rotate it.</p>
    <p>Positions are calculated each second from CelesTrak elements with SGP4. Click the coordinates to check the source time. The crosshair follows the satellite. Drag to release. The orbit button hides other satellites.</p>
    <p>The globe shows up to five other orbital paths. Earth hides markers on its far side. Geostationary heights are compressed. Earth imagery and lighting are illustrative.</p>
    <p>Use the project buttons for quick searches. Open Filters to combine measurements, sensor types and mission details. A chevron on a measurement switches between products.</p>
    <h3>Plan a project</h3>
    <p>Passes estimates when each listed sensor could see a place. Search for a city, enter coordinates or pick a point on the globe. The browser saves your choice until you clear it with the × beside the place.</p>
    <p>Get data shows formats, delivery estimates and downloads. Find files and centered map links share coordinates rounded to 0.01° with the provider.</p>
    <p>Compare adds a satellite to the comparison table. Bookmarks and comparisons stay in this browser.</p>
    <p>Observation cycles describe typical coverage or track repeats. Clouds, viewing angle and scheduling can reduce usable observations. Estimated end years come from WMO OSCAR and can change.</p>
    <p class="fine">Mission records checked 30 December 2026. Earth textures from NASA Blue Marble, ${link('https://github.com/vasturiano/three-globe/tree/master/example','three-globe')} and ${link('https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets','Three.js')}. ${link('./lib/lucide.txt','Lucide icons')} · ${link('./fonts/inter.txt','Inter')} · City names from ${link('https://www.naturalearthdata.com/','Natural Earth')}</p>
  </div>`)
}
function clear() {
  $('#search').value = ''
  filters = {}
  modal.close()
  render()
}
$('#search').oninput = () => render()
$('#explore').onclick = () => { savedOnly = false; clear() }
$('#saved').onclick = () => { savedOnly = !savedOnly; clear() }
$('#compare').onclick = comparison
$('#passes').onclick = () => planner.open()
$('#filter').onclick = () => filterDialog({filters,icon,query:query(),saved:savedOnly ? saved : null,show,change,modal})
$('#help').onclick = guide
$('#about').onclick = orbitInfo
function expand() {
  const on = document.body.classList.toggle('expanded')
  const b = $('#expand')
  b.setAttribute('aria-label',b.title = on ? 'Exit expanded view' : 'Expand globe')
  b.innerHTML = icon(on ? 'minimize' : 'maximize')
}
$('#expand').onclick = expand
modal.onclick = e => {
  if (e.target === modal) {
    const rect = modal.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) modal.close()
  }
  const id = e.target.closest('[data-pick]')?.dataset.pick
  if (id) {
    toggle(compared,id)
    comparison()
    $('#addPick').focus({preventScroll:true})
  }
}
document.addEventListener('click',e => {
  const action = e.target.closest('[data-action]')?.dataset.action
  if (mobile.matches && pinned && !modal.open && !e.target.closest('#details, #modal, .row, .marker') && !action) pin(active)
  if (!action || e.target.closest('.row')) return
  if (action === 'dismiss') modal.close()
  if (action === 'clear') { if (!saved.size || e.target.closest('.empty')) savedOnly = false; clear() }
  if (action === 'pin' || action === 'closeDetail') pin(active)
  if (action === 'data') data(active)
  if (action === 'save') toggle(saved,active.id)
  if (action === 'compare') {
    toggle(compared,productKey(active))
    toast(active.name + (compared.has(productKey(active)) ? ' added to Compare' : ' removed from Compare'))
  }
})
document.addEventListener('keydown',e => {
  if (modal.open) return
  if (e.key === '/' && e.target !== $('#search') && !document.body.classList.contains('expanded')) {
    e.preventDefault()
    $('#search').focus()
  }
  if (e.key === 'Escape' && e.target !== $('#search')) {
    if (document.body.classList.contains('picking')) planner.cancel()
    else if (document.body.classList.contains('expanded')) expand()
    else if (pinned) pin(active)
  }
})
render()
