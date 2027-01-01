import { nearbyKm, passes, fixedView, outOfReach, switchedOff, usable, sunElevation, parsePlace } from './passes.js'

const nextDays = 3, reachDays = 13, hour = 3600000, day = 24 * hour
const memory = 'atlas.place', zoneMemory = 'atlas.zone'
const zones = { utc: 'UTC', local: undefined }
const degrees = (value, letters) => Math.abs(value).toFixed(2) + '° ' + letters[value < 0 ? 1 : 0]
const position = p => degrees(p.lat, 'NS') + ', ' + degrees(p.lon, 'EW')
const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const escape = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')

function stored() {
  try {
    const p = JSON.parse(localStorage.getItem(memory))
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) return null
    return { name: String(p.name).replace(/[\r\n]/g, ' '), lat: p.lat, lon: p.lon }
  } catch { return null }
}

function storedZone() {
  try { return localStorage.getItem(zoneMemory) === 'utc' ? 'utc' : 'local' } catch { return 'local' }
}

export function initPlanner({ locate, epoch, icon, show, modal, listed, sisters = m => [m], nameOf = m => m.name, useOf = () => '', refresh, notify, shareLink, turn = () => {}, watch = () => {}, initialPlace = stored() }) {
  let place = initialPlace, borrowed = false, jump = false, after = null, zone = storedZone(), only = '', ahead = nextDays, picking = false, names, cache = new Map()

  const time = (date, options = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) =>
    date.toLocaleString('en-GB', { ...options, timeZone: zones[zone] })
  const zoneName = () => zone === 'utc' ? 'UTC' : 'your time'

  // Products on the same satellite can need opposite lighting. Recalculate
  // when the product or orbit changes, or when a predicted pass has elapsed.
  function chances(m, days) {
    const from = new Date()
    const key = [m.id, m.product, +epoch(m), Math.floor(from / hour * 4), days].join()
    const saved = cache.get(key)
    if (saved && !(saved.passes?.[0]?.time <= from)) return saved
    if (cache.size > 200) cache.clear()
    let result
    if (m.ended) result = { ended: true }
    else if (switchedOff(m, place)) result = { off: true }
    else if (m.geo) result = { fixed: fixedView(m, place, locate, from) }
    else if (!m.commercial && outOfReach(m, place, locate, from)) result = { out: true }
    else {
      result = passes(m, place, locate, { from, days }) || {}
      if (result.passes && !result.passes.some(usable)) {
        const more = days < reachDays ? passes(m, place, locate, { from: result.until, days: reachDays - days }) : null
        result.later = more?.passes.find(usable)
        result.miss = [result.miss, more?.miss].filter(Boolean).sort((a, b) => a.missed - b.missed)[0]
        result.until = more?.until || result.until
        result.light = [...result.passes, ...(more?.passes || [])].some(p => p.unfit)
      }
    }
    cache.set(key, result)
    return result
  }

  // Combine the satellites that carry the same sensor. Each pass keeps its own.
  function together(m, days = nextDays) {
    const group = sisters(m).filter(x => !x.ended)
    if (group.length < 2) return chances(m, days)
    const all = group.map(x => ({ m: x, ...chances(x, days) })).filter(r => r.passes)
    if (!all.length) return chances(m, days)
    const early = (a, b) => a.time - b.time
    const passes = all.flatMap(r => r.passes.map(p => ({ ...p, by: r.m }))).sort(early)
    const later = passes.some(usable) ? undefined : all.filter(r => r.later).map(r => ({ ...r.later, by: r.m })).sort(early)[0]
    return { passes, later, light: all.some(r => r.light), miss: all.map(r => r.miss).filter(Boolean).sort((a, b) => a.missed - b.missed)[0],
      until: new Date(Math.min(...all.map(r => r.until))) }
  }

  // Positions get less certain with the age of the orbit record. A miss within
  // this cautious margin (2 km plus 0.5 km per day) counts as possible.
  function possible(m, { miss }) {
    if (!miss || m.commercial) return ''
    const days = Math.max(0, miss.time - epoch(m)) / day
    return miss.missed <= 2 + days / 2 ? 'Possible ' + time(miss.time, { day: 'numeric', month: 'short' }) : ''
  }

  function next(m) {
    if (!place || m.ended || m.monthly) return ''
    const result = together(m), { fixed, passes: list, later, until, light, off, out } = result
    if (!fixed && !list && !off && !out) return ''
    const pass = list?.find(usable) || later
    const text = off ? 'Radar off here' : out ? 'Out of view' : fixed ? (!fixed.visible ? 'Out of view' : m.sunlit ? 'In view by day' : 'Always in view') :
      pass ? time(pass.time) + (zone === 'utc' ? ' UTC' : ' your time') + (pass.by && pass.by !== m ? ' <small>' + pass.by.name + '</small>' : '') :
        !light && possible(m, result) || (!light ? 'None before ' : m.nightOnly ? 'No night pass before ' : 'No daylight pass before ') + time(until, { day: 'numeric', month: 'short' })
    return `<div class="nextPass"><span>${fixed ? '' : m.commercial ? 'Pass near ' : 'Next over '}${escape(place.name)}</span><b>${text}</b></div>`
  }

  function shade(start, end) {
    const stops = [], step = 10 * 60000
    let from = null
    const share = t => ((t - start) / (end - start) * 100).toFixed(2)
    for (let t = start; t <= end; t += step) {
      const night = sunElevation(place, new Date(t)) <= 0
      if (night && from === null) from = t
      if ((!night || t + step > end) && from !== null) {
        stops.push(`<i class="night" style="left:${share(from)}%;width:${(share(t) - share(from)).toFixed(2)}%"></i>`)
        from = null
      }
    }
    return stops.join('')
  }

  // Midnights in the chosen time zone.
  function midnights(start, end) {
    const found = []
    const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zones[zone] })
    for (let t = Math.ceil(start / (hour / 4)) * hour / 4; t < end; t += hour / 4) if (clock(t) === '00:00') found.push(t)
    return found
  }

  function rowNote(m, result) {
    if (result.off) return 'Radar off over this region'
    if (result.out) return 'Out of view'
    if (result.fixed) return result.fixed.visible ? '' : 'Out of view'
    if (!result.passes) return 'No orbit data'
    if (result.passes.some(usable)) return ''
    if (result.later) return 'Next ' + time(result.later.time)
    if (result.light) return `No ${m.nightOnly ? 'night' : 'daylight'} pass before ${time(result.until, { day: 'numeric', month: 'short' })}${useOf(m) && `<span> (${useOf(m)})</span>`}`
    const near = result.miss, none = 'None before ' + time(result.until, { day: 'numeric', month: 'short' })
    const maybe = possible(m, result)
    if (maybe) return `${maybe}<span>, passes close to the edge of the scan</span>`
    // A larger distance only means that the nearer passes are in the wrong light.
    return near?.missed < 500 && !m.commercial ? `${none}<span>, closest pass misses by ${Math.round(near.missed)} km</span>` : none
  }

  function rows() {
    return listed().filter(m => !m.ended && !m.monthly).map(m => ({ m, name: m.craft || nameOf(m), result: together(m, ahead) }))
  }

  function table(all) {
    const list = all.filter(({ m }) => !only || m.id === only).flatMap(({ m, result }) =>
      [...(result.passes || []).filter(usable), ...(result.later ? [result.later] : [])].map(pass => ({ m: pass.by || m, pass })))
    return list.sort((a, b) => a.pass.time - b.pass.time)
  }

  function save(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type }))
    const a = Object.assign(document.createElement('a'), { href: url, download: name })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const file = end => 'passes-' + place.lat.toFixed(2) + '_' + place.lon.toFixed(2) + end
  const stamp = date => date.toISOString().replace(/[-:]|\.\d+/g, '')
  const csv = list => {
    const nearby = list.some(({m}) => m.commercial)
    const header = 'satellite,sensor,product,time_utc,track_distance_km,track_side,view_zenith_deg,sun_elevation_deg,orbit_record_utc'
    const rows = list.map(({ m, pass }) => {
      const fields = [m.craft || m.name, m.sensor, m.product, pass.time.toISOString(), pass.km.toFixed(3), pass.side,
        pass.zenith.toFixed(3), pass.sun.toFixed(3), epoch(m).toISOString()]
      if (nearby) fields.push(m.commercial ? `Within ${nearbyKm} km. No image confirmed.` : '')
      return fields.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')
    })
    return [header + (nearby ? ',pass_note' : ''), ...rows].join('\r\n') + '\r\n'
  }
  const calendar = list => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orbit Atlas//Passes//EN',
    ...list.flatMap(({ m, pass }) => ['BEGIN:VEVENT', 'UID:' + m.id + '-' + stamp(pass.time) + '-' + place.lat.toFixed(2) + place.lon.toFixed(2) + '@orbit-atlas',
      'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(pass.time), 'DURATION:PT1M',
      'SUMMARY:' + (m.craft ? m.craft + ' near ' : m.name + ' over ') + place.name.replace(/([,;\\])/g, '\\$1'),
      'DESCRIPTION:' + (m.commercial ? 'Nearby pass only. No image confirmed. ' : '') + m.sensor + '\\, view angle ' + Math.round(pass.zenith) + '°\\, sun ' + Math.round(pass.sun) + '°', 'END:VEVENT']),
    'END:VCALENDAR'].join('\r\n') + '\r\n'

  function results() {
    const box = modal.querySelector('#planned')
    if (!box) return
    // Without a place the window is small, so the suggestions may reach past its edge.
    modal.classList.toggle('bare', !place)
    if (!place) {
      box.innerHTML = ''
      return
    }
    // Let the window appear before the longer searches start.
    if (!box.innerHTML) {
      box.innerHTML = '<p>Calculating passes…</p>'
      setTimeout(results, 30)
      return
    }
    const start = Date.now(), end = start + ahead * day, all = rows()
    // Another satellite of the same row may stand for it now, for example Sentinel-2A for 2C.
    if (only) only = all.find(({ m, result }) => result.passes && (m.id === only || sisters(m).some(x => x.id === only)))?.m.id || ''
    const share = t => ((t - start) / (end - start) * 100).toFixed(2) + '%'
    const list = table(all)
    const excluded = all.filter(({ result }) => result.passes?.some(p => p.unfit))
    const light = excluded.every(({ m }) => m.sunlit) ? 'Too dark' :
      excluded.every(({ m }) => m.nightOnly) ? 'Too bright' : 'Too bright or too dark'
    const days = midnights(start, end)
    const notes = all.filter(({ m }) => !only || m.id === only).flatMap(({ m, name }) => {
      const group = sisters(m), shared = group.every(x => x.swathNote === m.swathNote)
      return shared ? [{ name, swathNote: m.swathNote }] : group
    }).filter(m => m.swathNote)
    const old = all.flatMap(({ m }) => sisters(m)).filter(m => !m.ended).map(epoch).filter(Boolean).sort((a, b) => a - b)[0]
    const age = old ? (start - old) / day : 0
    box.innerHTML = `
      <div class="between where"><div><h3>${escape(place.name)}<button id="forget" aria-label="Clear place" title="Clear place">${icon('x')}</button></h3>${place.name === position(place) ? '' : '<span>' + position(place) + '</span>'}</div>
        <label>Times in <span><select id="zone"><option value="utc">UTC</option><option value="local" ${zone === 'local' ? 'selected' : ''}>Your time zone</option></select>${icon('chevron-down')}</span>
          <span><select id="days" aria-label="Days shown">${[nextDays, 7, reachDays].map(n => `<option value="${n}" ${n === ahead ? 'selected' : ''}>Next ${n} days</option>`).join('')}</select>${icon('chevron-down')}</span></label></div>
      ${age > 7 ? `<p class="stale">${icon('triangle-alert')}The oldest orbit record is ${Math.floor(age)} days old. Pass times may be off by several minutes. A narrow scan could miss your place.</p>` : ''}
      <div class="timeline ${ahead > nextDays ? 'long' : ''}" aria-hidden="true">
        <div class="shades">${shade(start, end)}${days.map(t => `<i class="midnight" style="left:${share(t)}"></i>`).join('')}</div>
        <div class="line axis"><span></span><div>${days.filter(t => ahead === nextDays || end - t > ahead * day * 0.07).map(t => `<b style="left:min(${share(t)}, 100% - 44px)">${time(new Date(t), { weekday: 'short', day: 'numeric' })}</b>`).join('')}</div></div>
        ${all.map(({ m, name, result }) => `<div class="line" data-row="${m.id}"><span title="${name}">${name}</span><div>${
          result.fixed?.visible ? '<i class="always"></i>' : rowNote(m, result) ? `<em>${rowNote(m, result)}</em>` :
          result.passes.map(p => `<i class="tick ${p.unfit ? 'unfit' : ''}" style="left:${share(p.time)}"></i>`).join('')}</div></div>`).join('')}
        <div id="tip" hidden></div>
      </div>
      <div class="key"><span><i class="tick"></i>Pass</span>${excluded.length ? `<span><i class="tick unfit"></i>${light}</span>` : ''}<span><i class="day"></i>Day</span></div>
      <div class="between passhead"><h3>Passes</h3><div>
        <label><span><select id="only" aria-label="Satellite"><option value="">All satellites in the list</option>${all.filter(({ result }) => result.passes).map(({ m, name }) => `<option value="${m.id}" ${m.id === only ? 'selected' : ''}>${name}</option>`).join('')}</select>${icon('chevron-down')}</span></label>
        <button class="outline" id="csv" ${list.length ? '' : 'disabled'}>CSV</button><button class="outline" id="ics" ${list.length ? '' : 'disabled'}>Calendar</button><button class="outline" id="link" title="Copy a link to this place and selection">Copy link</button></div></div>
      ${list.length ? `<div class="table"><table><thead><tr><th>Time (${zoneName()})</th><th>Satellite</th><th>Sun</th><th>View angle</th><th>From ground track</th><th></th></tr></thead><tbody>
        ${list.map(({ m, pass }, i) => `<tr><th>${time(pass.time)}</th><td>${m.craft || m.name}</td><td>${Math.round(pass.sun)}°${pass.low ? ' <small>low</small>' : pass.sun < 0 ? ' <i>night</i>' : ''}</td><td>${Math.round(pass.zenith)}°</td><td>${Math.round(pass.km)} km ${pass.side}</td><td><button data-watch="${i}" aria-label="Watch ${m.craft || m.name}, ${time(pass.time)}">${icon('play')}Watch</button></td></tr>`).join('')}
        </tbody></table></div>` : !all.length && listed().some(m => m.monthly)
          ? '<p>GRACE-FO provides monthly gravity maps. A single pass cannot measure water storage.</p>'
          : '<p>No passes are expected for this selection.</p>'}
      ${notes.length ? `<details><summary>Where each sensor looks</summary><dl>${notes.map(m => `<div><dt>${m.name}</dt><dd>${m.swathNote}</dd></div>`).join('')}</dl></details>` : ''}
      <p class="fine">${all.some(({m}) => m.commercial) ? 'Check the provider’s archive or order a scene to confirm coverage.' : 'A pass means the sensor could see this place. Clouds, viewing direction and schedules affect what it records.'} Times farther ahead are less certain.</p>
      <p class="fine">${all.some(({m}) => m.commercial) ? '' : 'Each row uses the product chosen on the satellite’s card. '}The Sun column gives its height above the horizon. “Low” marks a Sun below 20° for sensors that need daylight. At a view angle of 0° the satellite is overhead. The ground track runs directly below it.${old ? ' The oldest orbit record is from ' + old.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC.' : ''}</p>`
    box.querySelector('#forget').onclick = () => {
      place = null
      only = ''
      cache.clear()
      if (!borrowed) try { localStorage.removeItem(memory) } catch { notify('Browser storage unavailable') }
      refresh()
      results()
      modal.querySelector('.placeform input').focus()
    }
    box.querySelector('#zone').onchange = e => {
      zone = e.target.value
      try { localStorage.setItem(zoneMemory, zone) } catch {}
      results(); refresh(); box.querySelector('#zone').focus()
    }
    box.querySelector('#days').onchange = e => {
      ahead = Number(e.target.value)
      box.innerHTML = ''
      results()
      // The longer search starts after the message is on screen.
      setTimeout(() => box.querySelector('#days')?.focus(), 40)
    }
    for (const b of box.querySelectorAll('[data-watch]')) b.onclick = () => replay(list[b.dataset.watch])
    box.querySelector('#only').onchange = e => { only = e.target.value; results(); box.querySelector('#only').focus() }
    box.querySelector('#csv').onclick = () => save(file('.csv'), 'text/csv', csv(list))
    box.querySelector('#ics').onclick = () => save(file('.ics'), 'text/calendar', calendar(list))
    box.querySelector('#link').onclick = e => shareLink(e.target, place, all.find(({ m }) => m.id === only)?.m)
    hover(box.querySelector('.timeline'), all, start, end)
    if (jump) {
      // Keep the place in view when the first pass already fits on screen.
      const head = box.querySelector('.passhead')
      const first = box.querySelector('tbody tr') || head.nextElementSibling
      if (first.getBoundingClientRect().bottom > modal.getBoundingClientRect().bottom) head.scrollIntoView()
    }
    jump = false
  }

  const replay = ({ m, pass }) => watch({ m, pass, place, clock: date =>
    time(date, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' + zoneName() })

  // Snap to the nearest pass so narrow marks are easy to select.
  function hover(line, all, start, end) {
    const tip = line.querySelector('#tip')
    let near = null
    line.onpointerleave = () => { tip.hidden = true; near = null }
    // A tap only shows the note. The table has a button for touch screens.
    line.onclick = e => { if (near && e.pointerType === 'mouse') replay(near) }
    line.onpointermove = line.onpointerdown = e => {
      const row = e.target.closest('[data-row]'), entry = row && all.find(({ m }) => m.id === row.dataset.row)
      const track = row?.querySelector('div').getBoundingClientRect(), list = entry?.result.passes
      const x = track && e.clientX - track.left
      const pass = list?.length && !rowNote(entry.m, entry.result) && x >= 0 ? list.reduce((a, b) =>
        Math.abs((a.time - start) / (end - start) * track.width - x) < Math.abs((b.time - start) / (end - start) * track.width - x) ? a : b) : null
      const fixed = entry?.result.fixed
      near = pass && { m: pass.by || entry.m, pass }
      line.classList.toggle('ready', Boolean(near))
      tip.hidden = !pass && !fixed?.visible
      if (tip.hidden) return
      tip.innerHTML = pass ? `<b>${time(pass.time)}</b>${entry.m.craft || (pass.by || entry.m).name}<br>${Math.round(pass.km)} km ${pass.side} of the ground track<br>View angle ${Math.round(pass.zenith)}°, Sun ${Math.round(pass.sun)}°` :
        `<b>${entry.m.sunlit ? 'In view by day' : 'Always in view'}</b>${entry.m.name}<br>View angle ${Math.round(fixed.zenith)}°<br>Frequency: ${entry.m.frequency}`
      const base = line.getBoundingClientRect()
      const at = track.left - base.left + (pass ? (pass.time - start) / (end - start) * track.width : x)
      tip.style.left = Math.min(Math.max(at - tip.offsetWidth / 2, 0), base.width - tip.offsetWidth) + 'px'
      const top = row.offsetTop - tip.offsetHeight - 6
      tip.style.top = (top < 0 ? row.offsetTop + row.offsetHeight + 6 : top) + 'px'
    }
  }

  // A place that came with a link is not remembered, so it never replaces the user's own.
  function choose(p, keep = true) {
    cache.clear()
    borrowed = !keep
    place = { name: p.name || position(p), lat: p.lat, lon: p.lon }
    if (keep) try { localStorage.setItem(memory, JSON.stringify(place)) }
    catch { notify('Your browser can’t save this place. Reloading will clear it.') }
    refresh()
    turn(place)
  }

  async function places() {
    names ||= fetch('./places.json').then(r => r.ok ? r.json() : Promise.reject()).catch(() => { names = null; return [] })
    return names
  }

  // Country rows have no parent. Passes use the coordinates of a single point.
  const target = ([name, country, lat, lon]) =>
    ({ name: country || name.startsWith('Central') ? name : 'Central ' + name.replace(/^The /, ''), lat, lon })

  // Prefer exact names over prefixes, so Enter on Niger never selects Nigeria.
  async function find(query, forPasses = false) {
    const wanted = plain(query.trim()).replace(/^the /, '').replace(/^us$/, 'usa').replace(/^uk$/, 'united kingdom')
    if (wanted.length < (forPasses ? 2 : 3)) return []
    const exact = [], prefixes = []
    for (const row of await places()) {
      const [name, country, , , alias] = row
      const words = [plain(name).replace(/^the /, ''), ...plain(alias || '').split('|')]
      if (words.includes(wanted)) exact.push(row)
      else if ((forPasses || !country) && words.some(word => word.startsWith(wanted))) prefixes.push(row)
    }
    return [...exact, ...prefixes].slice(0, forPasses ? 6 : 2).map(row => ({
      title: row[0], country: row[1], place: target(row), exact: exact.includes(row)
    }))
  }

  async function suggest(input, list) {
    const query = input.value.trim(), point = parsePlace(query)
    if (point) {
      list.innerHTML = `<button type="button" role="option">${icon('crosshair')}${position(point)}</button>`
      list.firstChild.onclick = () => take(point)
    } else {
      const match = await find(query, true)
      if (input.value.trim() !== query || !input.isConnected) return
      list.innerHTML = match.map(({title, country}) => `<button type="button" role="option">${icon('map-pin')}${escape(title)}<small>${escape(country || 'Country or region')}</small></button>`).join('') ||
        (query.length > 1 ? '<p>No matching place. Try coordinates such as 43.06, 141.35.</p>' : '')
      list.querySelectorAll('button').forEach((b, i) => b.onclick = () => take(match[i].place))
    }
    list.hidden = !list.innerHTML
    function take(p) {
      choose(p)
      input.value = ''
      list.hidden = true
      finish()
    }
  }

  function finish() {
    const done = after
    after = null
    if (done) done()
    else results()
  }

  // With a satellite from a link, start at its passes.
  function open(done = null, satellite) {
    cancel()
    after = done
    if (satellite !== undefined) { only = satellite; jump = Boolean(satellite) }
    show(done ? 'Choose a place' : 'Satellite passes', `<div class="content planner">
      <form class="placeform"><label class="search">${icon('search')}<input type="search" placeholder="City, region or coordinates" aria-label="City, country, region or coordinates" autocomplete="off"></label>
        <button type="button" class="outline" id="here">${icon('crosshair')}Where I am</button>
        <button type="button" class="outline" id="pick">${icon('globe')}Pick on globe</button>
        <div id="found" role="listbox" hidden></div></form>
      ${!done && listed().some(m => m.commercial) ? `<p class="nearby">One satellite per fleet. A pass brings its ground track within ${nearbyKm} km of your place. It does not mean the sensor can see the site or that an image was taken.</p>` : ''}
      ${done ? '' : '<div id="planned"></div>'}</div>`, 'wide')
    const input = modal.querySelector('.placeform input'), found = modal.querySelector('#found')
    // Without the passes the window is small, so the suggestions may reach past its edge.
    modal.classList.toggle('bare', Boolean(done))
    // On a touch screen the keyboard would cover the two other buttons.
    if (done && matchMedia('(hover:hover)').matches) input.focus()
    input.oninput = () => suggest(input, found)
    input.onkeydown = e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); found.querySelector('button')?.focus() }
    }
    found.onkeydown = e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); e.target.nextElementSibling?.focus() }
      if (e.key === 'ArrowUp') { e.preventDefault(); (e.target.previousElementSibling || input).focus() }
    }
    modal.querySelector('.placeform').onsubmit = async e => {
      e.preventDefault()
      const query = input.value
      await suggest(input, found)
      if (input.value === query && input.isConnected && modal.open) found.querySelector('button')?.click()
    }
    modal.querySelector('#pick').onclick = () => {
      picking = true
      document.body.classList.add('picking')
      modal.close()
      notify('Click a place on the globe', true)
    }
    const here = modal.querySelector('#here')
    here.hidden = !navigator.geolocation || !isSecureContext
    here.onclick = () => {
      const previous = place
      here.disabled = true
      navigator.geolocation.getCurrentPosition(({ coords }) => {
        here.disabled = false
        if (!modal.open || !here.isConnected || place !== previous) return
        choose({ name: 'My place', lat: coords.latitude, lon: coords.longitude })
        finish()
      }, () => {
        here.disabled = false
        if (!modal.open || !here.isConnected || place !== previous) return
        found.innerHTML = '<p>Your position is not available. Search for a city or enter coordinates.</p>'
        found.hidden = false
      }, { timeout: 10000 })
    }
    // Close suggestions and messages with a click anywhere else.
    modal.querySelector('.planner').onpointerdown = e => { if (!e.target.closest('.placeform')) found.hidden = true }
    results()
  }

  function clicked(lat, lon) {
    if (!picking) return false
    cancel()
    choose({ lat, lon })
    if (after) finish()
    else open()
    return true
  }
  function cancel() {
    if (picking) notify('')
    picking = false
    document.body.classList.remove('picking')
  }

  function again() {
    open(null, only)
    jump = true
  }

  return { open, again, next, clicked, cancel, find, choose, place: () => place }
}
