import { missions, date, age, status, orbit, sunset, altitude, wmo } from './missions.js'
import { initGlobe } from './globe.js'

const $ = selector => document.querySelector(selector)
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="./lib/icons.svg#' + name + '"/></svg>'
document.querySelectorAll('[data-icon]').forEach(node => node.outerHTML = icon(node.dataset.icon))
const find = id => missions.find(m => m.id === id)
const button = (label, action, symbol, on = false) =>
  `<button class="square ${action}" title="${label}" aria-label="${label}" aria-pressed="${on}" data-action="${action}">${icon(symbol)}</button>`
const label = m => m.gases.length ? m.gases.join(' + ') : 'Fire detection'
const chip = m => m.gases.length ?
  `<span class="gas chip">${icon('cloud')}${label(m)}</span>` :
  `<span class="fire chip">${icon('flame')}Fire detection</span>`
const image = m => `<img class="craft ${m.id}" src="./art/${m.image}" alt="${m.name} spacecraft illustration, ${m.credit}">`
const link = (url, name) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}${icon('external-link')}</a>`
const metric = (symbol, name, value) => `<div class="metric">${icon(symbol)}<div><small>${name}</small><strong>${value}</strong></div></div>`
const mobile = matchMedia('(max-width: 930px)')
const modal = $('#modal')
const panel = $('#details')
let active = missions[0], pinned = false, list = missions, category = 'all', savedOnly = false
let filters = {}, toastTimer
function read(key) {
  try { return new Set(JSON.parse(localStorage.getItem('atlas.' + key) || '[]').filter(find)) }
  catch { return new Set() }
}
const saved = read('saved'), compared = read('compare')
function toast(text) {
  $('#notice').textContent = text
  $('#notice').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => $('#notice').hidden = true, 2500)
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
const globe = initGlobe({preview, pin, icon})
function counters() {
  for (const [key, set] of [['saved', saved],['compare', compared]]) {
    const badge = $('#' + key + ' span')
    badge.hidden = !set.size
    badge.textContent = set.size
  }
}
function render() {
  const query = $('#search').value.trim().toLowerCase().replaceAll('₂','2').replaceAll('₄','4')
  list = missions.filter(m => {
    const keywords = [m.name, m.alias, m.agency, m.sensor, m.instrument, m.product,
      m.gases.includes('CH₄') ? 'methane ch4' : '', m.gases.includes('CO₂') ? 'carbon dioxide co2' : '',
      m.gases.length ? 'ghg greenhouse gases' : 'fire wildfire hotspot'].join(' ').toLowerCase()
    return (!savedOnly || saved.has(m.id)) && keywords.includes(query)
      && (category === 'all' || category === (m.gases.length ? 'gas' : 'fire'))
      && (!filters.measure || (filters.measure === 'fire' ? !m.gases.length : filters.measure === 'gas' || m.gases.includes(filters.measure)))
      && (!filters.status || status(m) === filters.status)
      && (!filters.orbit || orbit(m) === filters.orbit)
      && (!filters.interval || m.interval <= Number(filters.interval))
      && (!filters.km || m.km <= Number(filters.km))
      && (!filters.year || (!m.ended && m.through >= Number(filters.year)))
  })
  if (filters.sort === 'recent') list.sort((a,b) => b.launch.localeCompare(a.launch))
  if (filters.sort === 'fast') list.sort((a,b) => a.interval - b.interval)
  if (filters.sort === 'fine') list.sort((a,b) => a.km - b.km)
  if (!list.includes(active)) { active = list[0]; pinned = false; panel.classList.remove('sheet') }
  $('#total').textContent = list.length
  $('h1').firstChild.textContent = savedOnly ? 'Saved ' : 'Satellites '
  $('#filter').classList.toggle('applied', !!Object.values(filters).filter(Boolean).length)
  for (const b of document.querySelectorAll('[data-type]')) b.setAttribute('aria-pressed',b.dataset.type === category)
  for (const key of ['saved','explore']) {
    const b = $('#' + key)
    if ((key === 'saved') === savedOnly) b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  }
  $('#list').innerHTML = list.map(m => `
    <div class="row" data-id="${m.id}">
      <button class="mission" aria-label="Pin ${m.name}">
        <span class="thumb">${image(m)}</span>
        <span class="rowtext"><b>${m.name}</b><span>${m.sensor}</span></span>
      </button>
      ${button('Save ' + m.name,'save','bookmark',saved.has(m.id))}
    </div>`).join('') || `<div class="empty">${icon(savedOnly ? 'bookmark' : 'search')}
      <b>${savedOnly && !saved.size ? 'No saved satellites' : 'No matches'}</b>
      <p>${savedOnly && !saved.size ? 'Bookmark a satellite to keep it here.' : 'Try another measurement or clear the filters.'}</p>
      <button class="outline" data-action="clear">Show all satellites</button></div>`
  for (const row of document.querySelectorAll('.row')) {
    const m = find(row.dataset.id)
    row.onpointermove = e => { if (e.pointerType === 'mouse') preview(m) }
    row.querySelector('.mission').onfocus = () => preview(m)
    row.querySelector('.mission').onclick = () => pin(m)
    row.querySelector('.save').onclick = () => toggle(saved, m.id)
  }
  update()
}
function update() {
  counters()
  for (const row of document.querySelectorAll('.row')) {
    const selected = row.dataset.id === active?.id
    row.classList.toggle('selected',selected)
    row.querySelector('.mission').setAttribute('aria-pressed',selected && pinned)
    row.querySelector('.save').setAttribute('aria-pressed',saved.has(row.dataset.id))
  }
  globe(list, active, pinned)
  panel.hidden = !active
  if (!active) return
  const m = active
  const focus = panel.contains(document.activeElement) && document.activeElement.dataset.action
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
        ${metric('orbit','Altitude',altitude(m))}
        ${metric('clock-3',m.ended ? 'To data end' : 'Time in orbit',age(m))}
      </div>
      <div class="dates">
        <div>Launched<b>${date(m.launch)}</b></div>
        <div>${m.ended ? 'Sensor ended' : 'Est. end of life'}<b>${sunset(m)}</b></div>
      </div>
      <div class="actions">
        <button class="primary" data-action="data">${icon('database')}View data</button>
        <button class="outline" data-action="compare" aria-pressed="${compared.has(m.id)}">
          ${compared.has(m.id) ? icon('check') + 'Added' : icon('plus') + 'Compare'}</button>
      </div>
    </div>`
  if (focus) panel.querySelector('[data-action="' + focus + '"]')?.focus({preventScroll:true})
}
function show(title, content, wide = false) {
  modal.classList.toggle('wide',wide)
  modal.innerHTML = `<div class="between heading"><h2 id="dialogTitle">${title}</h2><button class="square" aria-label="Close" data-action="dismiss">${icon('x')}</button></div>` + content
  if (!modal.open) modal.showModal()
}
function data(m) {
  show(m.name + ' data', `
    <div class="content">
      <h3>${m.sensor}</h3><p>${m.instrument}</p>
      <p>${m.note}</p>
      <dl>${[['Product',m.product],['Coverage',m.coverage],['Observation',m.frequency + ' · ' + m.cycle],
        ['Orbit',orbit(m)],['Launch',date(m.launch)],[m.ended?'Sensor ended':'Estimated end',sunset(m)]]
          .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="direct">${link(m.data,'Open ' + m.provider)}</div>
      <h3>Sources</h3>
      <div class="sources">${link(wmo(m),'Orbit and dates · WMO OSCAR')}${link(m.source,'Sensor or product details')}${link(m.reference,'Mission notes')}</div>
      <p class="fine">Spacecraft illustration © ${m.credit}. Product access may require a free account.</p>
    </div>`)
}
function comparison() {
  const picks = [...compared].map(find)
  const options = missions.map(m => `<button class="outline" data-pick="${m.id}" aria-pressed="${compared.has(m.id)}">${icon(compared.has(m.id) ? 'check' : 'plus')}${m.name}</button>`).join('')
  const specs = [
    ['Measurement',label],['Sensor',m=>m.sensor],['Frequency',m=>m.frequency],
    ['Cycle',m=>m.cycle],['Resolution',m=>m.pixel],['Coverage',m=>m.coverage],
    ['Orbit',orbit],['Altitude',altitude],['Launch',m=>date(m.launch)],
    ['From launch',age],['Status',status],['End of life¹',sunset],
    ['Product',m=>link(m.data,m.product)],['Sources',m=>link(wmo(m),'Mission') + ' ' + link(m.source,'Sensor')]
  ]
  const table = `<div class="table"><table>
    <thead><tr><th>Satellite</th>${picks.map(m=>`<th>${image(m)}${m.name}</th>`).join('')}</tr></thead>
    <tbody>${specs.map(([name,val])=>`<tr><th>${name}</th>${picks.map(m=>`<td>${val(m)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div><p class="fine">¹ Active mission years are lower estimates from WMO. Archive dates mark the end of instrument operation.</p>`
  show('Compare satellites',`<div class="content"><p>Select satellites to compare their measurements and coverage.</p>
    <div class="picks">${options}</div>${picks.length ? table : ''}</div>`,true)
}
function filterDialog() {
  const fields = [
    ['measure','Measurement', [['gas','Greenhouse gas'],['CH₄','Methane (CH₄)'],['CO₂','Carbon dioxide (CO₂)'],['fire','Fire detection']]],
    ['status','Availability',[['Active','Active'],['Archive','Archive only']]],
    ['interval','Observation cycle',[[1,'Hourly or faster'],[12,'12 hours or faster'],[24,'Daily or faster'],[168,'Weekly or faster']]],
    ['km','Pixel or footprint',[[0.5,'Up to 500 m'],[1,'Up to 1 km'],[3,'Up to 3 km'],[7,'Up to 7 km']]],
    ['orbit','Orbit',['Sun-synchronous','Geostationary'].map(v=>[v,v])],
    ['year','Expected through',[2027,2029,2030,2040].map(v=>[v,v])],
    ['sort','Sort by',[['recent','Newest launch'],['fast','Fastest cycle'],['fine','Finest resolution']]]
  ]
  show('Filters',`<form class="content" id="options">
    <div class="fields">${fields.map(([key,title,choices])=>`<label>${title}<span><select name="${key}">
      <option value="">${key === 'sort' ? 'Default order' : 'Any'}</option>
      ${choices.map(([value,name])=>`<option value="${value}" ${String(value)===(filters[key] || (key === 'measure' ? category : ''))?'selected':''}>${name}</option>`).join('')}
    </select>${icon('chevron-down')}</span></label>`).join('')}</div>
    <p class="fine">Cycles include ground-track repeats. A range uses the longer interval. Footprint filters use the longer dimension. Expected years are estimates.</p>
    <div class="actions"><button class="outline" type="button" data-action="clear">Reset all</button><button class="primary">Apply filters</button></div>
    </form>`)
  $('#options').onsubmit = e => {
    e.preventDefault()
    filters = Object.fromEntries(new FormData(e.target))
    category = !filters.measure ? 'all' : filters.measure === 'fire' ? 'fire' : 'gas'
    modal.close()
    render()
  }
}
function guide() {
  show('Using Orbit Atlas',`<div class="content">
    <h3>Explore the globe</h3>
    <p>Hover or focus a satellite to preview it. Click or tap to pin it, then select it again to release. Drag the globe or use the arrow keys to rotate it.</p>
    <p>Orbit lines illustrate the missions. Marker positions, path angles and the geostationary radius are schematic. The clock shows current UTC. Earth imagery is a fixed composite.</p>
    <p>Orange markers show fire detection missions. Green markers show greenhouse gas missions. Cyan highlights your selection.</p>
    <h3>Plan a project</h3>
    <p>Compare adds a satellite to the comparison table. Bookmarks and comparisons stay in this browser. Use View data for instrument details, product links and sources.</p>
    <p>Observation cycles describe typical coverage or track repeats. Clouds, viewing angle and scheduling can reduce usable observations. Estimated end years come from WMO OSCAR and can change.</p>
    <p class="fine">Mission records checked 30 December 2026. Earth textures from NASA Blue Marble, ${link('https://github.com/vasturiano/three-globe/tree/master/example','three-globe')} and ${link('https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets','Three.js')}. ${link('./lib/lucide.txt','Lucide icons')} · ${link('./fonts/inter.txt','Inter')}</p>
  </div>`)
}
function clear() {
  $('#search').value = ''
  category = 'all'
  filters = {}
  modal.close()
  render()
}
$('#search').oninput = render
$('#categories').onclick = e => {
  const type = e.target.closest('button')?.dataset.type
  if (!type) return
  category = type
  delete filters.measure
  render()
}
$('#explore').onclick = () => { savedOnly = false; clear() }
$('#saved').onclick = () => { savedOnly = !savedOnly; clear() }
$('#compare').onclick = comparison
$('#filter').onclick = filterDialog
$('#help').onclick = $('#about').onclick = guide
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
    modal.querySelector('[data-pick="' + id + '"]').focus({preventScroll:true})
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
    toggle(compared,active.id)
    toast(active.name + (compared.has(active.id) ? ' added to Compare' : ' removed from Compare'))
  }
})
document.addEventListener('keydown',e => {
  if (modal.open) return
  if (e.key === '/' && e.target !== $('#search') && !document.body.classList.contains('expanded')) {
    e.preventDefault()
    $('#search').focus()
  }
  if (e.key === 'Escape' && e.target !== $('#search')) {
    if (document.body.classList.contains('expanded')) expand()
    else if (pinned) pin(active)
  }
})
render()
