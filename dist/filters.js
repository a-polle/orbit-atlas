import { topics, measures, topic, symbolFor, fields, mainFilters, select, measureName } from './catalog.js'

const keys = Object.keys(measures)
const area = name => keys.filter(key => topic(key) === name)
const same = (a,b) => a.length === b.length && a.every(key => b.includes(key))
export function categories({icon, change}) {
  const bar = document.querySelector('#categories')
  const applied = document.querySelector('#applied')
  const trigger = document.querySelector('#filter')
  bar.innerHTML = '<button data-type="all">All</button>' +
    Object.entries(topics).map(([id,[title,symbol,tone]]) =>
      `<button data-type="${id}" style="--tone:${tone}">${icon(symbol)}${title}</button>`).join('')
  return filters => {
    const selected = filters.measures || []
    let grouped = false
    for (const b of bar.children) {
      const subset = area(b.dataset.type)
      const on = same(selected,subset)
      b.setAttribute('aria-pressed',on)
      if (on) grouped = true
      b.onclick = () => change({...filters,measures:on ? [] : subset,all:false})
    }
    const active = fields.filter(([key]) => filters[key])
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

export function filterDialog({filters, icon, query, saved, show, change, modal}) {
  const selected = filters.measures || []
  const sensorFields = fields.filter(field => !mainFilters.includes(field))
  const inputs = (list, hint = '') => `<div class="fields">${list.map(([key,title,choices])=>`<label>${title}<span><select name="${key}">
          <option value="">${key==='sort'?'Default order':'Any'}</option>
          ${choices.map(([v,name])=>`<option value="${v}" ${String(v)===filters[key]?'selected':''}>${name}</option>`).join('')}
        </select>${icon('chevron-down')}</span></label>`).join('')}${hint}</div>`
  show('Filters', `<form id="options">
    <div class="filterBody">
      <div class="between"><h3>What do you want to measure?</h3>
        <label class="match"><input type="checkbox" name="all" ${filters.all?'checked':''}>Match all</label></div>
      <div class="measures">${keys.map(key => {
        const [title,,tone] = topics[topic(key)]
        return `<label style="--tone:${tone}" title="${title}"><input type="checkbox" name="measure" value="${key}" ${selected.includes(key)?'checked':''}>
          <span>${icon(symbolFor(key))}${measureName(key)}</span></label>`
      }).join('')}</div>
      <h3 class="dataHead">Data and country</h3>${inputs(mainFilters, '<small>Filters by where the mission’s agencies are based.</small>')}
      <details ${sensorFields.some(([key])=>filters[key])?'open':''}><summary>Sensor, coverage and orbit ${icon('chevron-down')}</summary>
        ${inputs(sensorFields)}
        <p class="fine">Filters use the longest interval and the larger pixel dimension. A repeat pass may yield no image. End years for active missions are estimates.</p>
      </details>
    </div>
    <footer class="between"><button type="button" id="resetFilters">Reset filters</button>
    <button class="primary" id="apply"></button></footer>
  </form>`)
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
    const { count: n, retired } = select(read(),query,saved), active = n - retired
    apply.textContent = !n ? 'No matches' : !active ? `Show ${retired} retired` :
      `Show ${active}${retired ? ` active, ${retired} retired` : active === 1 ? ' satellite' : ' satellites'}`
    apply.disabled = !n
  }
  more.ontoggle = () => {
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
