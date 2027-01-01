import { missions, date, age, status, orbit, sunset, today, altitude, wmo, frequency, productKey, rowKey, swath, lighting } from './missions.js'
import { allProducts, symbolFor, measureName, select, otherMatches, matchingMeasure, byKey, currentKey, color, label, sisters, rowName, sensorFound, period } from './catalog.js'
import { accessLabel, catalogRecord } from './fleets.js'
import { launchRows, launchCard } from './launches.js'
import { otherSensors, alsoMeasures } from './aboard.js'
import { filterDialog, categories } from './filters.js'
import { initGlobe, projectPlace, showAt, turnTo } from './globe.js'
import { initPlanner } from './planner.js'
import { initReplay } from './replay.js'
import { initData } from './dataview.js'
import { initComparison } from './comparison.js'
import { access, since } from './access.js'
import { epoch, locate, freshness, passTime, loadOrbits } from './orbits.js'
import { gpLink } from './orbit-data.js'
import { checked } from './sources.js'
import { minutes } from './coverage.js'
import { fullDiskLimit } from './passes.js'
import { viewLink, readLink } from './links.js'

await loadOrbits()

const $ = selector => document.querySelector(selector)
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="./lib/icons.svg#' + name + '"/></svg>'
document.querySelectorAll('[data-icon]').forEach(node => node.outerHTML = icon(node.dataset.icon))
$('#controls').hidden = $('#about').hidden = false
const button = (label, action, symbol, on = false) =>
  `<button class="square ${action}" title="${label}" aria-label="${label}" aria-pressed="${on}" data-action="${action}">${icon(symbol)}</button>`
const image = (m, small) => m.commercial ? `<span class="missionIcon ${m.tech.toLowerCase()}">${icon(m.symbol)}</span>` :
  `<img class="craft ${m.id}" src="./art/${small ? 'small/' + m.image.replace(/\.\w+$/,'.webp') : m.image}" ${small ? 'loading="lazy"' : ''} alt="${m.pictured || m.name}, ${m.photo ? 'photograph' : 'illustration'} by ${m.credit}">`
const link = (url, name) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}${icon('external-link')}</a>`
const agencies = m => Object.entries(m.agencies).map(([name,url]) => link(url,name)).join(' / ')
const metric = (symbol, name, value) => `<div class="metric">${icon(symbol)}<div><small>${name}</small><strong>${value}</strong></div></div>`
const small = text => text ? `<small>${text}</small>` : ''
// On the Space Station, the date is the one of the instrument.
const launched = m => m.id === 'iss' ? m.sensor + ' launched' : 'Launched'
const mobile = matchMedia('(max-width: 930px)')
const modal = $('#modal')
const panel = $('#details')
const repository = 'https://github.com/a-polle/orbit-atlas'
const prefs = new Map()
let active, list = [], groups, pinned = false, savedOnly = false
let filters = {}, toastTimer, collection = 'open'
function read(key) {
  try { return new Set(JSON.parse(localStorage.getItem('atlas.' + key) || '[]').map(currentKey).filter(byKey)) }
  catch { return new Set() }
}
const saved = read('saved'), compared = read('compare')
function toast(text, keep = false) {
  $('#notice').textContent = text
  $('#notice').hidden = !text
  clearTimeout(toastTimer)
  if (!keep) toastTimer = setTimeout(() => $('#notice').hidden = true, 2400)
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
// On a phone the card is a sheet below the globe.
function sheet(on) {
  panel.classList.toggle('sheet',on)
  document.body.classList.toggle('card-open',on)
}
mobile.addEventListener('change', () => sheet(mobile.matches && pinned))
let catalogDay
function clock() {
  const utc = new Date().toISOString()
  $('#utc').textContent = utc.slice(11,19) + ' UTC'
  const day = utc.slice(0,10)
  if (collection === 'upcoming' && catalogDay !== day) render(true)
  catalogDay = day
}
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
    sheet(pinned)
    panel.scrollTop = 0
    if (pinned) layer()
  }
}
// Back closes an open window or card first. One history entry covers all of them.
function layer() {
  if (!history.state?.layer) history.pushState({layer:true},'')
}
let address = location.hash
addEventListener('popstate',e => {
  // Another link in the same tab is handled below.
  if (location.hash !== address) return
  if (e.state?.layer) return
  if (modal.open) modal.close()
  else if (replay.craft()) replay.stop()
  else if (document.body.classList.contains('picking')) planner.cancel()
  else if (document.body.classList.contains('expanded')) expand()
  else if (panel.classList.contains('sheet')) pin(active)
  else return history.back()
  if (panel.classList.contains('sheet')) layer()
})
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

// Start with a satellite over Europe or Africa, if possible one with a wide swath.
const nearby = select().list.filter(m => {
  const p = locate(m)
  return p && !m.geo && !m.ended && p.lat > -8 && p.lat < 64 && p.lon > -14 && p.lon < 58
})
active = nearby.find(m => m.swath >= 1000) || nearby[0] || missions[0]
function render(keepScroll = false) {
  const scroll = keepScroll ? $('#list').scrollTop : 0
  const upcoming = collection === 'upcoming', commercial = collection === 'commercial'
  const bookmarks = savedOnly ? saved : null
  const result = select(filters,query(),bookmarks,prefs,collection)
  list = result.list
  groups = result.groups
  if (!list.includes(active)) {
    const same = active && list.find(m => rowKey(m) === rowKey(active))
    active = same || list[0]
    if (!same) { pinned = false; sheet(false) }
  }
  const legacy = result.retired, activeCount = result.count - legacy
  $('#total').textContent = collection !== 'open' ? activeCount : legacy && !activeCount ? legacy + ' retired' : activeCount + ' active'
  $('h1').firstChild.textContent = savedOnly ? 'Saved ' : upcoming ? 'Launches ' : commercial ? 'Fleets ' : 'Satellites '
  document.body.dataset.collection = collection
  for (const b of $('#collections').children) {
    b.setAttribute('aria-pressed',b.dataset.collection === collection)
    b.hidden = savedOnly && b.dataset.collection === 'upcoming'
  }
  $('.lead').textContent = upcoming ? 'Launch estimates and recent missions' :
    commercial ? 'One satellite represents each fleet' : ''
  $('#passes').disabled = upcoming
  $('#passes').title = upcoming ? 'Choose Open data or Commercial to plan passes' : ''
  $('#filter').hidden = $('#categories').hidden = upcoming
  $('#search').placeholder = upcoming ? 'Mission or topic' : commercial ? 'Fleet or provider' : 'Try sea ice, NO₂ or Landsat'
  $('#wipe').hidden = !query()
  $('.top kbd').hidden = Boolean(query())
  $('#search').setAttribute('aria-label',upcoming ? 'Search launches and topics' : commercial ? 'Search fleets, providers or countries' : 'Search satellites, sensors, topics or countries')
  if (upcoming) $('#goto').hidden = $('#applied').hidden = true
  else renderFilters(filters,collection)
  for (const key of ['saved','explore']) {
    const b = $('#' + key)
    if ((key === 'saved') === savedOnly) b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  }
  const retired = list.find(m => m.ended)
  const noBookmarks = savedOnly && !query() && !Object.keys(filters).length
  const matches = otherMatches(collection,query(),bookmarks).map(({key,count}) => {
    const title = $('#collections [data-collection="' + key + '"]').textContent
    return `<button class="otherMatch" data-catalog="${key}">${count} ${count === 1 ? 'match' : 'matches'} in ${title}${icon('chevron-right')}</button>`
  }).join('')
  const rows = upcoming ? launchRows(icon,list) : list.map(m => `${m === retired ? `
    <h2 class="legacy">Retired satellites<span>${legacy}</span></h2>` : ''}
    <div class="row" data-id="${m.id}">
      <button class="mission" aria-label="Pin ${rowName(groups.get(rowKey(m)))}">
        <span class="thumb${m.commercial ? ' symbol' : ''}">${image(m,true)}</span>
        <span class="rowtext"><b>${rowName(groups.get(rowKey(m)))}</b><span>${m.commercial ? `<i>${m.tech}</i> ${m.pixel}` : rowFacts(m)}</span></span>
      </button>
      ${button('Save ' + m.name,'save','bookmark',saved.has(m.id))}
    </div>`).join('')
  const noun = upcoming ? 'launches' : commercial ? 'fleets' : 'satellites'
  $('#list').innerHTML = matches + rows || `<div class="empty">${icon(savedOnly ? 'bookmark' : 'search')}
      <b>${noBookmarks ? 'No bookmarks here' : 'No matching ' + noun}</b>
      <p>${noBookmarks ? 'Use the bookmark on a row to save it here.' : 'Try a different search or clear the filters.'}</p>
      <button class="outline" data-action="clear">Show all ${noun}</button>
      ${noBookmarks || upcoming ? '' : `<p class="fine">This catalog is a selection. ${link(repository + '/issues','Report what is missing')}</p>`}</div>`
  for (const b of document.querySelectorAll('.otherMatch')) b.onclick = () => {
    browse(b.dataset.catalog,savedOnly,query())
    $('#list .mission')?.focus({preventScroll:true})
  }
  for (const [i,row] of document.querySelectorAll('.row').entries()) {
    const m = list[i]
    row.onpointermove = e => { if (e.pointerType === 'mouse') preview(m) }
    row.querySelector('.mission').onfocus = () => preview(m)
    row.querySelector('.mission').onclick = () => pin(m)
    if (!upcoming) row.querySelector('.save').onclick = () => toggle(saved, m.id)
  }
  $('#list').scrollTop = scroll
  update()
  if (!upcoming) suggestPlaces()
}

// If the search found another sensor on board, name that one.
function rowFacts(m) {
  const found = sensorFound(m,query()), more = otherUses(m).length
  if (!found) return `<i>${m.sensor}</i> ${label(m,measure(m))}${more ? ' +' + more : ''}`
  return found.own ? `Also measures <em>${found.text}</em>` : `Also has <em>${joined(found.names)}</em> (${found.text})`
}

// "Flood Porto Alegre" names a topic and a place. Look for both parts in either order.
async function topicAndPlace(text) {
  const { text: rest, year } = period(text)
  const words = rest.trim().split(/[\s,]+/), part = (from, to) => words.slice(from,to).join(' ')
  for (let i = 1; i < words.length; i++) {
    for (const [topic, place] of [[part(0,i),part(i)],[part(i),part(0,i)]]) {
      const search = topic.replace(/ (in|at|over|near|around|for)$/i,'') + (year ? ' ' + year : '')
      const [hit] = await planner.find(place)
      if (hit?.exact && select(filters,search,null,prefs,collection).list.length) return [{ ...hit, search }]
    }
  }
  return []
}

// Say so if the data window opens for another measurement than the one searched for.
function unlisted(m) {
  const found = sensorFound(m,query())
  if (!found) return ''
  return `${found.own ? `${joined(found.names)} also measures ${found.text}` : `${m.name} also has ${joined(found.names)} for ${found.text}`}, but that is not listed here. This page is about ${lower(measureName(measure(m)))}.`
}

// Offer to turn the globe when the search text is also the name of a place.
async function suggestPlaces(submit = false) {
  const box = $('#goto'), text = query()
  let found = await planner.find(text)
  if (!found.length && !list.length) found = await topicAndPlace(text)
  if (query() !== text || collection === 'upcoming') return
  box.hidden = !found.length
  box.replaceChildren()
  // The offer already says what was found, so "No matching satellites" would be wrong.
  if (found[0]?.search) $('#list .empty').hidden = true
  for (const { title, country, place, search = '' } of found) {
    const button = document.createElement('button')
    button.innerHTML = `${icon('map-pin')}<span>${search ? 'Search for <i></i> and go to <b></b>' : 'Go to <b></b> on the globe'}</span>${icon('chevron-right')}`
    button.querySelector('b').textContent = country && country !== 'Sea' ? title + ', ' + country : title
    if (search) button.querySelector('i').textContent = search
    button.onclick = () => {
      $('#search').value = search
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
  // Sentinel-2A and 2B differ in the last part of the name. Others need the full one.
  const stems = new Set(group.map(x => x.name.replace(/[- ]?[^- ]+$/,'')))
  const short = x => stems.size > 1 || stems.has('') ? x.name : x.name.split(/[- ]/).at(-1)
  return group.length < 2 ? '' : `<div class="family" role="group" aria-label="Satellites with this sensor">${
    [...group].sort((a,b) => a.name.localeCompare(b.name)).map(x =>
      `<button data-sister="${productKey(x)}" aria-label="${x.name}" title="${x.name}" aria-pressed="${x === m}">${short(x)}</button>`).join('')}</div>`
}

const productChoices = m => groups.get(rowKey(m)).filter(x => x.id === m.id)
function chip(m) {
  const key = measure(m), choices = productChoices(m)
  const options = choices.length < 2 ? '' : icon('chevron-down') +
    `<select id="product" aria-label="Data product">${choices.map(x =>
      `<option value="${productKey(x)}" ${x === m ? 'selected' : ''}>${x.sensor}: ${label(x)}</option>`).join('')}</select>`
  return `<span class="chip${options ? ' choice' : ''}" style="color:${color(key)}">${icon(symbolFor(key))}${label(m,key)}${options}</span>`
}

const capital = text => text[0].toUpperCase() + text.slice(1)
const lower = text => text[0].toLowerCase() + text.slice(1)
const joined = names => names.length > 1 ? names.slice(0,-1).join(', ') + ' and ' + names.at(-1) : names[0]
function moreSensors(m) {
  const count = otherSensors(m).flatMap(s => s.names).length
  return count ? `<button class="more" data-action="sensors" aria-label="${count} more ${count > 1 ? 'sensors' : 'sensor'} on ${m.name}">+${count} more</button>` : ''
}
// Every use of the satellite that the label leaves out, also from its other sensors
// and products. The label of a CO₂ and CH₄ product already names both.
function otherUses(m) {
  const named = label(m,measure(m)) === 'CO₂ + CH₄' ? m.measures : [measure(m)]
  const all = m.commercial ? m.measures : allProducts.filter(x => x.id === m.id).flatMap(x => x.measures)
  return [...new Set(all)].filter(key => !named.includes(key)).map(measureName)
}
function moreUses(m) {
  const count = otherUses(m).length
  return count ? `<button class="more" data-action="uses" aria-label="${count} more ${count > 1 ? 'uses' : 'use'} of ${m.name}">+${count} more</button>` : ''
}
function sensors(m) {
  const others = otherSensors(m), row = (name, text) => `<div><dt>${name}</dt><dd>${text}</dd></div>`
  const available = others.filter(s => s.own).flatMap(s => s.names)
  const unlisted = others.filter(s => !s.own).flatMap(s => s.names)
  const visible = productChoices(m).map(x => x.sensor), further = alsoMeasures(m)
  const hint = available.every(name => visible.includes(name)) ? 'use the menu beside the sensor' : 'clear the search and filters first'
  show('Sensors on ' + m.name,`<div class="content">
    <dl>${row(m.sensor,m.instrument)}${others.map(s => row(joined(s.names),capital(s.text))).join('')}</dl>
    <p>The card shows ${m.sensor}.${available.length ? ` To see ${joined(available)}, ${hint}.` : ''}${unlisted.length ? ` Orbit Atlas has no data page for ${joined(unlisted)}.` : ''}${further ? ` ${m.sensor} also measures ${further}, which have no data page here either.` : ''}</p>
    <div class="sources">${link(wmo(m),'All instruments in the WMO satellite database (OSCAR)')}</div>
  </div>`)
}

function update() {
  // Choosing another satellite ends the playback.
  if (replay.craft() && replay.craft() !== active) replay.stop()
  counters()
  for (const row of document.querySelectorAll('.row')) {
    const selected = row.dataset.id === active?.id
    row.classList.toggle('selected',selected)
    row.querySelector('.mission').setAttribute('aria-pressed',selected && pinned)
    row.querySelector('.save')?.setAttribute('aria-pressed',saved.has(row.dataset.id))
  }
  panel.hidden = !active
  if (!active) { globe(list,active,pinned); return }
  const m = active
  const focus = panel.contains(document.activeElement) && document.activeElement.dataset.action
  const share = button('Copy link to ' + m.name,'link','link-2')
  const controls = `${button(pinned ? 'Unpin preview' : 'Pin preview','pin',pinned ? 'pin-off' : 'pin',pinned)}
      <button class="square closeMobile" data-action="closeDetail" aria-label="Close preview">${icon('x')}</button>`
  if (collection === 'upcoming') {
    globe([],null,false)
    panel.innerHTML = launchCard(m,{icon,link,controls,share})
    if (focus) panel.querySelector('[data-action="' + focus + '"]')?.focus({preventScroll:true})
    return
  }
  const point = locate(m)
  panel.innerHTML = `
    <div class="hero${m.commercial ? ' symbolHero ' + m.tech.toLowerCase() : ''}">
      ${image(m)}
      ${m.pictured ? link(m.artSource,'Pictured: ' + m.pictured) : ''}
      <span class="status ${m.ended ? 'retired' : ''}">${status(m)}</span>
      ${controls}
    </div>
    <div class="body">
      <div class="between"><h2>${m.name}</h2><span class="tools">${share}${button('Save ' + m.name,'save','bookmark',saved.has(m.id))}</span></div>
      <p class="agency">${agencies(m)}${m.commercial ? `<span class="price">${accessLabel(m)}</span>` : ''}</p>
      ${family(m)}
      <div class="payload"><span>${icon('radio')}<i>Sensor</i>${m.sensor}${moreSensors(m)}</span><span class="topic"><i>Used for</i>${chip(m)}${moreUses(m)}</span></div>
      <div class="metrics">
        ${metric('refresh-cw','Frequency',m.frequency + small(m.together))}
        ${metric('scan','Resolution',m.pixel)}
        ${metric('orbit',point ? 'Altitude now' : 'Usual altitude',point ? '<span id="liveHeight"></span>' : altitude(m))}
        ${m.commercial ? metric('clock-3','Time in orbit',age(m)) : metric('database','Data from',m.provider + small(since(access[productKey(m)])))}
      </div>
      <div class="dates">
        ${m.craft ? `<div>Orbit shown<b>${m.craft}</b></div>` : ''}
        <div>${launched(m)}<b>${date(m.launch)}</b></div>
        ${m.commercial ? '' : `<div>${m.ended ? 'Last data' : 'Planned until'}<b>${sunset(m)}</b></div>`}
        ${m.ended ? `<div>Satellite today<b>${today(m)}</b></div>` : ''}
        ${planner.next(m)}
      </div>
      <div class="actions">
        <button class="primary" data-action="data">${icon(m.commercial ? 'database' : 'download')}${m.commercial ? 'Data access' : 'Get data'}</button>
        <button class="outline" data-action="compare" aria-pressed="${compared.has(productKey(m))}">
          ${compared.has(productKey(m)) ? icon('check') + 'Added' : icon('plus') + 'Compare'}</button>
      </div>
    </div>`
  document.body.classList.toggle('twins',Boolean(panel.querySelector('.family')))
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

function show(title, content, kind = '') {
  planner.cancel()
  replay.stop()
  modal.className = kind
  modal.innerHTML = `<div class="between heading"><h2 id="dialogTitle">${title}</h2><button class="square" aria-label="Close" data-action="dismiss">${icon('x')}</button></div>` + content
  if (!modal.open) {
    modal.showModal()
    // Safari would draw a frame around the first button.
    modal.focus()
  }
  layer()
  modal.scrollTop = 0
}

const details = (m, a) => `${m.swathNote ? `<p>${m.swathNote}</p>` : ''}
  <dl>${[['Instrument',m.instrument],...(otherSensors(m).length ? [[m.ended ? 'Also carried' : 'Also on board',otherSensors(m).map(s => joined(s.names) + (s.own ? '' : ` (${s.text})`)).join(', ')]] : []),['Product',m.product],['Used for',m.measures.map(measureName).join(', ')],['Also measures',alsoMeasures(m) && capital(alsoMeasures(m)) + ' (not listed here)'],['Coverage',m.coverage],
    [m.geo ? 'View' : 'Swath width',m.area ? '' : swath(m)],['Lighting',lighting(m)],['Frequency',frequency(m)],['Usual pass time',passTime(m)],
    ['Orbit',orbit(m)],[launched(m),date(m.launch)],[m.ended ? 'Last data' : 'Planned until',sunset(m)]].filter(([,v]) => v)
      .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  <div class="sources">${link(m.data,m.provider)}${link(wmo(m),'Orbit and dates in the WMO satellite database (OSCAR)')}${link(m.source,'Sensor or product details')}${a.validation ? link(a.validation,'Validation') : ''}${link(m.reference,'Mission page')}${m.swathSource && m.swathSource !== m.source ? link(m.swathSource,m.geo ? 'Scan schedule' : 'Swath width') : ''}</div>
  <p class="fine">${m.photo ? 'Photograph' : 'Illustration'}${m.pictured ? ' of ' + m.pictured : ''} by ${link(m.artSource,m.credit)}</p>`
const page = location.origin + location.pathname
async function copy(text, from) {
  try { await navigator.clipboard.writeText(text) }
  catch { return prompt('Copy this text',text) }
  if (!modal.open) return toast('Link copied')
  const name = from.textContent
  from.textContent = 'Copied'
  from.disabled = true
  setTimeout(() => { from.textContent = name; from.disabled = false },1500)
}
const shareLink = (from, place, product) => copy(viewLink(page,{place,product,passes:true,search:query(),filters,collection}),from)
const twins = m => sisters(m,groups.get(rowKey(m)) || [m])
// Name the product in Passes if the others on the satellite need different light.
const useOf = m => !m.commercial && new Set(productChoices(m).map(lighting)).size > 1 ? label(m) : ''
const planner = initPlanner({shareLink,locate,epoch,icon,show,modal,listed:()=>list,sisters:twins,nameOf:m=>rowName(twins(m)),useOf,refresh:()=>{ update(); mark() },notify:toast,turn:turnTo,watch})
const replay = initReplay({icon,showAt,turn:turnTo,reopen:planner.again})
// Show the card of a satellite that was chosen in the data window.
const choose = m => {
  if (!groups?.get(rowKey(m))?.includes(m)) return
  prefs.set(rowKey(m),productKey(m))
  active = m
  render(true)
}
const data = initData({icon,show,modal,planner,productKey,details,copy,sisters:twins,measure,choose})
const comparison = initComparison({compared,toggle,icon,image,link,agencies,show,modal})

function watch(next) {
  const m = next.m
  modal.close()
  prefs.set(rowKey(m),productKey(m))
  active = m
  pinned = !mobile.matches
  sheet(false)
  render(true)
  replay.start({...next,title:(m.craft || m.name) + (m.commercial ? ' near ' : ' over ') + next.place.name})
  layer()
}
function mark() {
  const place = planner.place(), node = $('#homemark')
  const at = place && projectPlace(place.lat,place.lon)
  node.hidden = collection === 'upcoming' || !at?.visible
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
  const rows = [['Orbit',orbit(m)],['Usual altitude',altitude(m)]]
  rows.push(['NORAD ID',m.norad])
  if (t) rows.push(['Orbit record from',time(t)],['Age of the record',ageText])
  if (point) rows.push(['Position at',time(now)],['Latitude',point.lat.toFixed(2)+'°'],['Longitude',point.lon.toFixed(2)+'°'],['Altitude',Math.round(point.altitude).toLocaleString('en-US')+' km'])
  if (m.reentered) rows.push(['Re-entry',date(m.reentered)])
  const explain = m.reentered ? 'This satellite has re-entered the atmosphere. Its data are still in the archive.' :
    !point ? 'The orbit record is missing or older than 14 days, so the globe shows no position.' :
    m.ended ? 'This satellite is retired but still circles Earth. The marker shows its estimated position.' :
    'The marker shows the estimated position, and the dotted line points to the ground directly below.'
  const area = m.area ? `The green outline estimates ${m.sensor}’s daytime coverage. Both the map and Passes require the satellite to be at least ${90 - fullDiskLimit}° above the horizon.` : m.geo ? `The green outline shows where the satellite is at least ${90 - fullDiskLimit}° above the horizon (${fullDiskLimit}° from straight overhead). Passes uses the same limit.`
    : m.pointing ? `The shaded strip shows where ${m.sensor} could aim from ${minutes} minutes ago to ${minutes} minutes ahead. The bright line marks its current reach. ${m.swathNote}`
    : `The bright line marks the estimated scan now. The shaded strip shows possible coverage by ${m.sensor} over the last ${minutes} minutes and the next ${minutes}. ${m.swathNote || ''}`
  show((m.craft || m.name) + ' orbit',`<div class="content">
    <p>${explain} ${freshness(m)==='aging'?'The orbit record is over 72 hours old, so the position is less certain.':''}</p>
    ${m.commercial ? `<p>This track follows ${m.craft}. A pass near a site does not guarantee an image. The viewing direction depends on the order and collection plan.</p>` :
      point && m.monthly ? `<p>${m.swathNote}</p>` : point && !m.ended ? `<p>${area} The cone shows the viewing direction. What the sensor records depends on its aim, lighting and schedule.</p>` : ''}
    <dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${point ? `<p class="fine">${m.geo?'The globe draws this satellite closer to Earth to fit the screen. ':'The gold line shows the estimated ground track over the past 24 hours. '}Positions come from CelesTrak orbit records, the standard orbit model SGP4 and the clock of your device. Drag and maneuvers can change an orbit between updates.</p>` : ''}
    <div class="sources">${t?link(gpLink(m),'Orbit record at CelesTrak'):''}${m.reentered?link(catalogRecord(m),'Re-entry at CelesTrak'):''}
      ${m.commercial ? link(catalogRecord(m),'Satellite at CelesTrak') : link(wmo(m),'Mission in the WMO satellite database (OSCAR)')}
      ${link(m.swathSource || m.reference || m.source,m.sensor + ' sensor details')}${link('./lib/satellite.txt','Satellite.js license')}</div>
  </div>`)
}

function guide() {
  const terms = [
    ['Resolution','Size of the smallest area that is measured separately. Pixels in the file can be smaller.'],
    ['Swath','Strip of ground that a sensor can see during a pass'],
    ['Frequency','Usual time between two observations of the same place, or until the same track repeats. Clouds and schedules can make it longer.'],
    ['Typical delay','Time from the observation until the file is in the archive'],
    ['Processing','Level 1 holds the measured signal, level 2 a quantity for each pixel, level 3 the same on a regular grid, level 4 the result of a model']
  ]
  show('Using Orbit Atlas',`<div class="content">
    <p>Orbit Atlas lists Earth observation satellites, shows where they are now and links to their data.</p>
    <h3>Find data</h3>
    <p>Search for a satellite, a sensor or a topic such as ozone. A place can follow the topic, as in “flood Porto Alegre”. Or choose what you want to study in <b>Filters</b>. The card shows what a satellite measures and how often. <b>Get data</b> lists the format, delay, years and terms of use, and links to the archive. For most products it also finds files for a place, either the newest or the first ones from a date you choose.</p>
    <p><b>Open data</b> holds free products, with the retired satellites at the end of the list. <b>Commercial</b> shows paid imagery, with one satellite of each fleet on the globe. <b>Upcoming</b> lists planned and recent launches.</p>
    <p>Click or tap a satellite to keep its card open. The menu beside the sensor switches to its other products. <b>Compare</b> shows products side by side.</p>
    <h3>What the values mean</h3>
    <dl class="glossary">${terms.map(([name,text])=>`<div><dt>${name}</dt><dd>${text}</dd></div>`).join('')}</dl>
    <h3>Follow an orbit</h3>
    <p>Drag the globe or use the arrow keys to turn it. Scroll or pinch to zoom. The crosshair follows a satellite until you drag again.</p>
    <p>The buttons above Earth show the swath and the viewing cone. <b>Past 24 h</b> draws the path of the last day in gold, and with the swath on it also shades the area the sensor could see. The orbit button below Earth shows the swaths of the other satellites. Narrow swaths are drawn wider than they are. Day and night are real, the clouds are only a picture.</p>
    <p>Select the coordinates below Earth to see how a position is estimated.</p>
    <p class="fine">For 31,015 positions of Sentinel-1C and 1D from 27–30 December 2026, the median difference from ${link('https://registry.opendata.aws/s1-orbits/','Copernicus orbit records')} was 0.48 km. The largest was 1.48 km. Accuracy varies by satellite and date.</p>
    <h3>Passes</h3>
    <p>Search for a city or country and choose <b>Go to</b>. <b>Passes</b> lists when satellites could see that place. Clouds and schedules can still leave gaps. <b>Watch</b> plays a pass on the globe, 30 times faster than in reality. <b>Copy link</b> opens the same place, filters and satellite for someone else, with passes from the day they open it.</p>
    <p>Your browser keeps bookmarks, comparisons and the last place. Select × beside the place to clear it. When you search for files or open a map, the archive receives the coordinates rounded to 0.01° (about 1 km).</p>
    <h3>How the catalog was made</h3>
    <p>The catalog is a selection. A satellite is listed if its data are free to download and it adds a measurement, a second source or earlier years. Launch dates and orbits come from the WMO satellite database (OSCAR) and CelesTrak, and product facts from the providers and their archives. Delays are those a provider states, or were measured on the files of several days between October and December 2026. Everything was last checked on ${date(checked)}.</p>
    <p>The same catalog is available as ${link('./satellites.html','a plain page')} and as a table for scripts, ${link('./satellites.csv','satellites.csv')} or ${link('./satellites.json','satellites.json')}.</p>
    <p>Is something wrong or missing? ${link(repository + '/issues','Report a mistake')} on GitHub, where you also find the ${link(repository,'source code')}.</p>
    <h3>Who runs this</h3>
    <p>Maintained by Alexander Polle (University of Bremen and Hokkaido University). Orbit Atlas is independent of the space agencies.</p>
    <p class="fine">Earth maps from NASA Blue Marble, ${link('https://github.com/vasturiano/three-globe/tree/master/example','three-globe')} and ${link('https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets','Three.js')}. Cities and countries from ${link('https://www.naturalearthdata.com/','Natural Earth')}. Icons from ${link('./lib/lucide.txt','Lucide')}, typeface ${link('./fonts/inter.txt','Inter')}.</p>
  </div>`)
}
// Open the view that a link describes.
function follow() {
  address = location.hash
  const view = readLink(address)
  if (!view) return
  modal.close()
  if (document.body.classList.contains('expanded')) expand()
  savedOnly = false
  collection = view.collection || 'open'
  filters = view.filters
  $('#search').value = view.search
  const m = view.product || view.launch
  if (m) {
    if (view.product) prefs.set(rowKey(m),productKey(m))
    active = m
    pinned = !(mobile.matches && view.passes)
  }
  render()
  if (view.place) planner.choose(view.place,false)
  if (m) document.querySelector('.row.selected')?.scrollIntoView({block:'center'})
  sheet(mobile.matches && pinned)
  if (mobile.matches && pinned) layer()
  if (view.passes) planner.open(null,m && !m.geo && !m.ended && !m.monthly ? m.id : '')
  if (view.unknown) toast('The satellite in this link is not in the catalog.')
}
addEventListener('hashchange',follow)
function clear(search = '') {
  $('#search').value = search
  filters = {}
  modal.close()
  render()
}
$('#search').oninput = () => render()
$('#wipe').onclick = () => { $('#search').value = ''; render(); $('#search').focus() }
$('#search').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && collection !== 'upcoming') suggestPlaces(true) }
function browse(next, bookmarks = false, search = '') {
  if (next !== collection || bookmarks !== savedOnly) {
    pinned = false
    sheet(false)
    panel.scrollTop = 0
  }
  collection = next
  savedOnly = bookmarks
  clear(search)
}
for (const b of $('#collections').children) b.onclick = () => {
  if (b.dataset.collection !== collection) browse(b.dataset.collection,savedOnly)
}
$('#explore').onclick = () => browse('open')
$('#saved').onclick = () => {
  if (savedOnly) return browse(collection)
  const items = [...saved].map(byKey)
  const commercial = items.some(m => m.commercial) && (collection === 'commercial' || !items.some(m => !m.commercial))
  browse(commercial ? 'commercial' : 'open',true)
}
$('#compare').onclick = comparison
$('#passes').onclick = () => planner.open()
$('#filter').onclick = () => filterDialog({collection,filters,icon,query:query(),saved:savedOnly ? saved : null,show,change,modal})
$('#help').onclick = guide
$('#about').onclick = orbitInfo
function expand() {
  const on = document.body.classList.toggle('expanded')
  if (on) layer()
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
  if (action === 'data') data(active,unlisted(active))
  if (action === 'sensors') sensors(active)
  if (action === 'uses') {
    const list = document.createElement('span')
    list.className = 'uses'
    list.tabIndex = -1
    list.textContent = otherUses(active).join(', ')
    e.target.closest('.topic').classList.add('open')
    e.target.closest('button').replaceWith(list)
    list.focus()
  }
  if (action === 'save') toggle(saved,active.id)
  if (action === 'link') copy(viewLink(page,collection === 'upcoming' ? {launch:active} : {product:active}),e.target)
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
    else if (replay.craft()) replay.stop()
    else if (document.body.classList.contains('expanded')) expand()
    else if (pinned) pin(active)
  }
})
render()
follow()
