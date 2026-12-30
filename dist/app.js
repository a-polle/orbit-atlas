import { missions, products, date, age, status, orbit, sunset, today, altitude, wmo, productKey, rowKey, swath, lighting } from './missions.js'
import { symbolFor, measureName, select, matchingMeasure, byKey, color, label, sisters, rowName } from './catalog.js'
import { filterDialog, categories } from './filters.js'
import { initGlobe, projectPlace, turnTo } from './globe.js'
import { initPlanner } from './planner.js'
import { initData } from './dataview.js'
import { epoch, locate, freshness } from './orbits.js'
import { gpLink } from './orbit-data.js'
import { minutes } from './coverage.js'
import { fullDiskLimit } from './passes.js'

const $ = selector => document.querySelector(selector)
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="./lib/icons.svg#' + name + '"/></svg>'
document.querySelectorAll('[data-icon]').forEach(node => node.outerHTML = icon(node.dataset.icon))
const button = (label, action, symbol, on = false) =>
  `<button class="square ${action}" title="${label}" aria-label="${label}" aria-pressed="${on}" data-action="${action}">${icon(symbol)}</button>`
const image = m => `<img class="craft ${m.id}" src="./art/${m.image}" alt="${m.pictured || m.name}, ${m.photo ? 'photograph' : 'illustration'} by ${m.credit}">`
const link = (url, name) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}${icon('external-link')}</a>`
const agencies = m => Object.entries(m.agencies).map(([name,url]) => link(url,name)).join(' / ')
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
  catch { toast('Your browser can’t save changes. They’ll last until you reload.') }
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

// Prefer a satellite already visible over Europe or Africa when the page opens.
const initial = select().list.find(m => {
  const p = locate(m)
  return p && !m.geo && !m.ended && p.lat > -8 && p.lat < 64 && p.lon > -14 && p.lon < 58
}) || missions[0]
function render(keepScroll = false) {
  const scroll = keepScroll ? $('#list').scrollTop : 0
  const result = select(filters,query(),savedOnly ? saved : null,prefs)
  list = result.list
  groups = result.groups
  if (!filters.sort && !savedOnly && !query() && !filters.measures?.length) {
    const first = list.findIndex(m => rowKey(m) === rowKey(initial))
    if (first > 0) list.unshift(...list.splice(first,1))
  }
  if (!list.includes(active)) {
    const same = active && list.find(m => rowKey(m) === rowKey(active))
    active = same || list[0]
    if (!same) { pinned = false; panel.classList.remove('sheet') }
  }
  $('#total').textContent = result.count
  $('h1').firstChild.textContent = savedOnly ? 'Saved ' : 'Satellites '
  renderFilters(filters)
  for (const key of ['saved','explore']) {
    const b = $('#' + key)
    if ((key === 'saved') === savedOnly) b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  }
  const retired = list.find(m => m.ended)
  $('#list').innerHTML = list.map(m => `${m === retired ? `
    <h2 class="legacy">Legacy missions<span>Archive only</span></h2>` : ''}
    <div class="row" data-id="${m.id}">
      <button class="mission" aria-label="Pin ${rowName(groups.get(rowKey(m)))}">
        <span class="thumb">${image(m)}</span>
        <span class="rowtext"><b>${rowName(groups.get(rowKey(m)))}</b><span>${m.sensor} · ${label(m,measure(m))}</span></span>
      </button>
      ${button('Save ' + m.name,'save','bookmark',saved.has(m.id))}
    </div>`).join('') || `<div class="empty">${icon(savedOnly ? 'bookmark' : 'search')}
      <b>${savedOnly && !saved.size ? 'No saved satellites' : 'No matching satellites'}</b>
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
  suggestPlaces()
}

// Offer to turn the globe when the search text is also the name of a place.
async function suggestPlaces(submit = false) {
  const box = $('#goto'), text = query(), found = await planner.find(text)
  if (query() !== text) return
  box.hidden = !found.length
  box.replaceChildren()
  for (const { title, country, place } of found) {
    const button = document.createElement('button')
    button.innerHTML = `${icon('map-pin')}<span>Go to <b></b> on the map</span>${icon('chevron-right')}`
    button.querySelector('b').textContent = country ? title + ', ' + country : title
    button.onclick = () => {
      $('#search').value = ''
      render()
      planner.choose(place)
      toast('Passes set for ' + title)
    }
    box.append(button)
  }
  if (submit && (found[0]?.exact || !list.length)) box.firstChild?.click()
}

// Switch between satellites that carry the same sensor.
function family(m) {
  const group = sisters(m,groups.get(rowKey(m)))
  return group.length < 2 ? '' : `<div class="family" role="group" aria-label="Satellites with this sensor">${
    group.toSorted((a,b) => a.name.localeCompare(b.name)).map(x =>
      `<button data-sister="${productKey(x)}" aria-label="${x.name}" title="${x.name}" aria-pressed="${x === m}">${x.name.split(/[- ]/).at(-1)}</button>`).join('')}</div>`
}

function chip(m) {
  const key = measure(m), choices = groups.get(rowKey(m)).filter(x => x.id === m.id)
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
      ${m.pictured ? link(m.artSource,'Pictured · ' + m.pictured) : ''}
      <span class="status ${m.ended ? 'archive' : ''}">${status(m)}</span>
      ${button(pinned ? 'Unpin preview' : 'Pin preview','pin',pinned ? 'pin-off' : 'pin',pinned)}
      <button class="square closeMobile" data-action="closeDetail" aria-label="Close preview">${icon('x')}</button>
    </div>
    <div class="body">
      <div class="between"><h2>${m.name}</h2>${button('Save ' + m.name,'save','bookmark',saved.has(m.id))}</div>
      <p class="agency">${agencies(m)}</p>
      ${family(m)}
      <div class="payload"><span>${icon('radio')}${m.sensor}</span>${chip(m)}</div>
      <div class="metrics">
        ${metric('refresh-cw',m.cycle === 'Track repeat' ? 'Track repeat' : 'Frequency',m.frequency)}
        ${metric('scan','Resolution',m.pixel)}
        ${metric('orbit',point ? 'Est. altitude' : 'Nominal alt.',point ? '<span id="liveHeight"></span>' : altitude(m))}
        ${metric('clock-3',m.ended ? 'Mission length' : 'Time in orbit',age(m))}
      </div>
      <div class="dates">
        <div>${m.id === 'iss' ? m.sensor + ' launched' : 'Launched'}<b>${date(m.launch)}</b></div>
        <div>${m.ended ? 'Observations ended' : 'Expected end'}<b>${sunset(m)}</b></div>
        ${m.ended ? `<div>Spacecraft today<b>${today(m)}</b></div>` : ''}
        ${planner.next(m)}
      </div>
      <div class="actions">
        <button class="primary" data-action="data">${icon('download')}Get data</button>
        <button class="outline" data-action="compare" aria-pressed="${compared.has(productKey(m))}">
          ${compared.has(productKey(m)) ? icon('check') + 'Added' : icon('plus') + 'Compare'}</button>
      </div>
    </div>`
  globe(list,active,pinned)
  for (const b of panel.querySelectorAll('[data-sister]')) b.onclick = () => {
    prefs.set(rowKey(m),b.dataset.sister)
    render(true)
    panel.querySelector('[data-sister][aria-pressed=true]')?.focus({preventScroll:true})
  }
  if ($('#product')) $('#product').onchange = e => {
    prefs.set(rowKey(m),e.target.value)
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

const details = m => `<p>${m.note}${m.swathNote ? ' ' + m.swathNote : ''}</p>
  <dl>${[['Instrument',m.instrument],['Product',m.product],['Uses',m.measures.map(measureName).join(', ')],['Coverage',m.coverage],
    ['Swath width',swath(m)],['Lighting',lighting(m)],['Frequency',m.frequency + ' · ' + m.cycle],
    ['Orbit',orbit(m)],['Launched',date(m.launch)],[m.ended?'Observations ended':'Expected end',sunset(m)]]
      .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  <div class="sources">${link(m.data,m.provider)}${link(wmo(m),'Orbit and dates · WMO OSCAR')}${link(m.source,'Sensor or product details')}${link(m.reference,'Mission notes')}${m.swathSource ? link(m.swathSource,'Swath width') : ''}</div>
  <p class="fine">${m.photo ? 'Photograph' : 'Illustration'}${m.pictured ? ' of ' + m.pictured : ''} · ${link(m.artSource,m.credit)}</p>`
const planner = initPlanner({locate,epoch,icon,show,modal,listed:()=>list,sisters:m=>sisters(m,groups.get(rowKey(m)) || [m]),nameOf:m=>rowName(sisters(m,groups.get(rowKey(m)) || [m])),refresh:()=>{ update(); mark() },notify:toast,turn:turnTo})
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
  const ageText = hours < 0 ? 'Future reference time' : hours < 1 ? 'Less than an hour' : hours === 1 ? '1 hour' : hours + ' hours'
  const rows = [['Orbit',orbit(m)],['Nominal altitude',altitude(m)]]
  rows.push(['NORAD ID',m.norad])
  if (t) rows.push(['Orbit reference time',time(t)],['Age of orbit data',ageText])
  if (point) rows.push(['Position at',time(now)],['Latitude',point.lat.toFixed(2)+'°'],['Longitude',point.lon.toFixed(2)+'°'],['Altitude',Math.round(point.altitude).toLocaleString('en-US')+' km'])
  if (m.reentered) rows.push(['Re-entry',date(m.reentered)])
  const explain = m.reentered ? 'This satellite has re-entered the atmosphere. Its data are still in the archive.' :
    !point ? 'The orbit record is missing or older than 14 days, so the globe shows no position.' :
    m.ended ? 'This satellite is retired but still circles Earth. The marker shows its estimated position.' :
    'The marker shows the estimated position, and the dotted line points to the ground directly below.'
  const area = m.area ? `The green outline is the area ${m.sensor} scans by day, as far as the satellite is at least ${90 - fullDiskLimit}° above the horizon. Passes uses the same limit.` : m.geo ? `The green outline shows where the satellite is at least ${90 - fullDiskLimit}° above the horizon (${fullDiskLimit}° from straight overhead). Passes uses the same limit.`
    : `The bright line is the scan now. The shaded strip is what ${m.sensor} can see from ${minutes} minutes ago to ${minutes} minutes ahead. ${m.swathNote || ''}`
  show(m.name + ' orbit',`<div class="content">
    <p>${explain} ${freshness(m)==='aging'?'The orbit record is over 72 hours old, so the position is less certain.':''}</p>
    ${point && !m.ended ? `<p>${area} The cone only shows the viewing direction. Pointing, daylight and schedules decide what is really recorded.</p>` : ''}
    <dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${point ? `<p class="fine">${m.geo?'This satellite is drawn closer to Earth than it is, to fit the screen. ':'The gold line is the path of the past 24 hours, calculated from the current orbit record. '}Positions come from CelesTrak data, the SGP4 model and your device’s clock. Air drag and maneuvers can change an orbit between updates.</p>` : ''}
    <div class="sources">${t?link(gpLink(m),'Orbital elements · CelesTrak'):''}${m.reentered?link('https://celestrak.org/satcat/table-satcat.php?CATNR=' + m.norad,'Re-entry · CelesTrak'):''}${link(wmo(m),'Mission · WMO OSCAR')}${link(m.swathSource || m.reference,m.sensor + ' · Sensor details')}${link('./lib/satellite.txt','Satellite.js license')}</div>
  </div>`)
}

function comparison() {
  const picks = [...compared].map(byKey)
  const options = products.filter(m=>!compared.has(productKey(m))).map(m =>
    `<option value="${productKey(m)}">${m.name} · ${label(m)}</option>`).join('')
  const specs = [
    ['Uses',m=>m.measures.map(measureName).join(', ')],['Sensor',m=>m.sensor],['Type',m=>m.tech],
    ['Frequency',m=>m.frequency],['Cycle',m=>m.cycle],['Resolution',m=>m.pixel],['Swath width',swath],
    ['Coverage',m=>m.coverage],['Lighting',lighting],['Orbit',orbit],['Nominal altitude',altitude],
    ['Agency',agencies],['Launched',m=>date(m.launch)],['Mission duration',age],['Status',status],['Mission end¹',sunset],
    ['Product',m=>link(m.data,m.product)],['Sources',m=>link(wmo(m),'Mission') + ' ' + link(m.source,'Sensor')]
  ]
  const table = `<div class="table"><table>
    <thead><tr><th>Satellite</th>${picks.map(m=>`<th><button aria-label="Remove ${m.name} ${label(m)}" data-pick="${productKey(m)}">${icon('x')}</button>${image(m)}${m.name}</th>`).join('')}</tr></thead>
    <tbody>${specs.map(([name,val])=>`<tr><th>${name}</th>${picks.map(m=>`<td>${val(m)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div><p class="fine">¹ Active missions: earliest expected end according to WMO. Retired missions: end of observations.</p>`
  show('Compare satellites',`<div class="content">
    <label class="addPick"><select aria-label="Add product" id="addPick" ${options?'':'disabled'}>
      <option value="">${options?'Add a satellite or data product':'All products added'}</option>${options}</select>${icon('chevron-down')}</label>
    ${picks.length ? table : '<p class="fine">Add two satellites to see them side by side.</p>'}</div>`,true)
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
    <h3>Find a satellite</h3>
    <p>Search by name, or open <b>Filters</b> and choose what you want to measure. For floods on cloudy days, choose <b>Floods</b> and the sensor type <b>Radar</b>.</p>
    <p>Click or tap a satellite to pin it, and again to unpin it. On a keyboard, use Tab and Enter. The arrow beside a sensor switches to its other products.</p>
    <h3>Follow an orbit</h3>
    <p>Drag the globe or use the arrow keys to turn it. The crosshair follows a satellite until you drag again.</p>
    <p>The buttons above Earth show the sensor’s coverage, its viewing cone and the path of the <b>past 24 h</b>. The gold path fades with age and has the hours in UTC. Retired satellites are under <b>Legacy missions</b>.</p>
    <p>Positions update every second. Click the coordinates below Earth to see how they are estimated.</p>
    <p class="fine">Compared with ${link('https://registry.opendata.aws/s1-orbits/','Copernicus orbit records')} of Sentinel-1C and 1D from 27–30 December 2026, 31,015 positions were off by 0.48 km (median) and at most 1.48 km. Other satellites and dates can differ more.</p>
    <h3>Passes and data</h3>
    <p>Type a country into the search and choose <b>Go to</b> to mark a point near its middle. For an exact place, enter a city or coordinates in <b>Passes</b>. Clouds and schedules mean that not every pass brings an image.</p>
    <p><b>Get data</b> has the downloads. If you search for files or open a map for your place, the provider receives its coordinates, rounded to 0.01° (about 1 km).</p>
    <p>Bookmarks, comparisons and your last place stay in your browser. The × beside the place in <b>Passes</b> deletes it.</p>
    <h3>Who runs this</h3>
    <p>Alexander Polle, University of Bremen and Hokkaido University. Orbit Atlas is independent of the space agencies.</p>
    <p class="fine">Catalog checked 30 December 2026. Earth maps from NASA Blue Marble, ${link('https://github.com/vasturiano/three-globe/tree/master/example','three-globe')} and ${link('https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets','Three.js')}. ${link('./lib/lucide.txt','Lucide icons')} · ${link('./fonts/inter.txt','Inter')} · Cities and countries from ${link('https://www.naturalearthdata.com/','Natural Earth')}</p>
  </div>`)
}
function clear() {
  $('#search').value = ''
  filters = {}
  modal.close()
  render()
}
$('#search').oninput = () => render()
$('#search').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) suggestPlaces(true) }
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
  // Switching spacecraft redraws the panel before this click reaches the document.
  if (mobile.matches && pinned && !modal.open && !action && !e.composedPath().includes(panel) &&
      !e.target.closest('#modal, #viewArea, #controls button:not(#expand), .row, .marker')) pin(active)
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
