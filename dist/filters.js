import { topics, topic, symbolFor, fieldsFor, keysFor, mainFilters, select, measureName } from './catalog.js'

const area = name => keysFor('open').filter(key => topic(key) === name)
const same = (a,b) => a.length === b.length && a.every(key => b.includes(key))
export function categories({icon, change}) {
  const bar = document.querySelector('#categories')
  const applied = document.querySelector('#applied')
  const trigger = document.querySelector('#filter')
  const topicsBar = '<button data-type="all">All</button>' +
    Object.entries(topics).map(([id,[title,symbol,tone]]) =>
      `<button data-type="${id}" style="--tone:${tone}">${icon(symbol)}${title}</button>`).join('')
  const fleetBar = '<button data-type="all">All</button><button data-type="Optical">Optical</button><button data-type="Radar">Radar</button><button data-type="samples" aria-label="Free samples" title="Free samples">Samples</button>'
  return (filters,collection) => {
    const commercial = collection === 'commercial'
    if (bar.dataset.collection !== collection) {
      bar.dataset.collection = collection
      bar.innerHTML = commercial ? fleetBar : topicsBar
      bar.setAttribute('aria-label', commercial ? 'Imagery and samples' : 'Topic')
    }
    const selected = filters.measures || []
    let grouped = false
    for (const b of bar.children) {
      if (commercial) {
        const type = b.dataset.type
        const on = type === 'all' ? !filters.tech && !filters.samples : type === 'samples' ? !!filters.samples : filters.tech === type
        b.setAttribute('aria-pressed',on)
        b.onclick = () => change({...filters,...(type === 'all' ? {tech:'',samples:''} :
          type === 'samples' ? {samples:on ? '' : 'yes'} : {tech:on ? '' : type})})
        continue
      }
      const subset = area(b.dataset.type)
      const on = same(selected,subset)
      b.setAttribute('aria-pressed',on)
      if (on) grouped = true
      b.onclick = () => change({...filters,measures:on ? [] : subset,all:false})
    }
    const active = fieldsFor(collection).filter(([key]) => filters[key] && !(commercial && ['tech','samples'].includes(key)))
    const count = active.length + (grouped ? 0 : selected.length)
    trigger.classList.toggle('applied',!!count)
    trigger.innerHTML = icon('sliders-horizontal') + 'Filters' + (count ? ' (' + count + ')' : '')
    applied.hidden = !count
    if (!count) return
    const labels = active.map(([id,title,choices]) => title + ': ' + choices.find(([v]) => String(v) === filters[id])?.[1])
    if (!grouped) labels.unshift(...selected.map(measureName))
    applied.innerHTML = `<button class="summary">${labels.join('  /  ')}</button><button class="remove" aria-label="Clear filters">${icon('x')}</button>`
    applied.firstChild.onclick = () => trigger.click()
    applied.lastChild.onclick = () => change({})
  }
}

export function filterDialog({filters, icon, query, saved, show, change, modal, collection}) {
  const commercial = collection === 'commercial'
  const fields = fieldsFor(collection), keys = keysFor(collection)
  const selected = filters.measures || []
  const sensorFields = fields.filter(field => !mainFilters.includes(field))
  const inputs = list => `<div class="fields">${list.map(([key,title,choices])=>`<label>${title}<span><select name="${key}">
          <option value="">${key==='sort'?'Default order':'Any'}</option>
          ${choices.map(([v,name])=>`<option value="${v}" ${String(v)===filters[key]?'selected':''}>${name}</option>`).join('')}
        </select>${icon('chevron-down')}</span></label>`).join('')}</div>`
  show('Filters', `<form id="options">
    <div class="filterBody">
      <div class="between"><h3>What do you want to study?</h3>
        <label class="match"><input type="checkbox" name="all" ${filters.all?'checked':''}>Match all</label></div>
      <div class="measures">${keys.map(key => {
        const [title,,tone] = topics[topic(key)]
        return `<label style="--tone:${tone}" title="${title}"><input type="checkbox" name="measure" value="${key}" ${selected.includes(key)?'checked':''}>
          <span>${icon(symbolFor(key))}${measureName(key)}</span></label>`
      }).join('')}</div>
      ${commercial ? `<h3 class="dataHead">Imagery and access</h3>${inputs(fields)}
        <p class="fine">Detail refers to the product on the card. It may describe a processed pixel size or detail in one direction. Launch dates refer to the satellite shown.</p>` :
      `<h3 class="dataHead">Data and country</h3>${inputs(mainFilters)}
      <details ${sensorFields.some(([key])=>filters[key])?'open':''}><summary>Sensor and orbit ${icon('chevron-down')}</summary>
        ${inputs(sensorFields)}
        <p class="fine">Frequency counts sister satellites such as Sentinel-2B and 2C together. Where a resolution has two numbers, the larger one counts. A pass may bring no image, for example under clouds. End years of active missions are estimates.</p>
      </details>`}
    </div>
    <footer class="between"><button type="button" id="resetFilters">Reset filters</button>
    <button class="primary" id="apply"></button></footer>
  </form>`, 'options')
  const form = modal.querySelector('form')
  const apply = form.querySelector('#apply')
  const body = form.querySelector('.filterBody')
  const more = form.querySelector('details')
  const read = () => {
    const data = new FormData(form)
    const values = Object.fromEntries(fields.map(([key])=>[key,data.get(key)]))
    const chosen = data.getAll('measure')
    return {...values,measures:chosen,all:chosen.length > 1 && data.has('all')}
  }
  function update() {
    const single = new FormData(form).getAll('measure').length < 2
    form.querySelector('.match').hidden = single
    if (single) form.querySelector('[name=all]').checked = false
    const { count: n, retired } = select(read(),query,saved,undefined,collection), active = n - retired
    apply.textContent = !n ? 'No matches' : commercial ? `Show ${n} ${n === 1 ? 'fleet' : 'fleets'}` : !active ? `Show ${retired} retired` :
      `Show ${active}${retired ? ` active, ${retired} retired` : active === 1 ? ' satellite' : ' satellites'}`
    apply.disabled = !n
  }
  if (more) more.ontoggle = () => {
    if (more.open && body.scrollHeight > body.clientHeight) body.scrollTop = more.offsetTop - body.offsetTop
  }
  form.onchange = update
  form.querySelector('#resetFilters').onclick = () => {
    for (const box of form.querySelectorAll('input')) box.checked = false
    for (const select of form.querySelectorAll('select')) select.value = ''
    update()
  }
  form.onsubmit = e => {
    e.preventDefault()
    if (apply.disabled) return
    modal.close()
    change(read())
  }
  update()
}
