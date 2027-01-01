import { age, altitude, clouds, date, frequency, lighting, orbit, productKey, status, sunset, swath, wmo } from './missions.js'
import { allProducts, byKey, label, measureName } from './catalog.js'
import { access, accountText, years } from './access.js'
import { accessLabel, catalogRecord } from './fleets.js'
import { passTime } from './orbits.js'

const missing = 'Not stated'

// A row without any value is left out, and so is a row without a difference if
// the reader asks for that.
export function comparisonRows(picks, differences, { link, agencies }) {
  const fact = value => m => { const a = access[productKey(m)]; return a && value(a, m) || missing }
  const rows = [
    ['Used for', m => m.measures.map(measureName).join(', ')],
    ['Product', m => link(m.data,m.product)], ['Available', fact(years)],
    ['Sensor', m => m.sensor], ['Type', m => m.tech],
    ['Resolution', m => m.pixel], ['Frequency', frequency], ['Usual pass time', m => passTime(m) || missing],
    ['Swath width', swath], ['Coverage', m => m.coverage], ['Lighting', lighting], ['Sees through clouds', clouds],
    ['Typical delay', fact((a,m) => m.ended ? 'Archive' : a.arrives)], ['Typical file size', fact(a => a.size)],
    ['File format', fact(a => a.format)], ['Sign-up', fact(a => a.accountNote || accountText[a.account])], ['Terms of use', fact(a => a.terms && link(a.terms[1],a.terms[0]))],
    ...(picks.some(m => m.commercial) ? [['Access', accessLabel], ['Orbit shown', m => m.craft || m.name]] : []),
    ['Orbit', orbit], ['Usual altitude', altitude], ['Agency', agencies],
    ['Launched', m => date(m.launch)], ['Time in orbit', age], ['Status', status], ['Planned until or last data', m => m.commercial ? missing : sunset(m)],
    ['Sources', m => link(m.commercial ? catalogRecord(m) : wmo(m),'Mission') + ' ' + link(m.source,'Sensor')]
  ]
  return rows.map(([title,value]) => [title,picks.map(m => value(m))])
    .filter(([,values]) => values.some(v => v !== missing))
    .filter(([,values]) => !differences || picks.length < 2 || new Set(values).size > 1)
}

export function initComparison({compared,toggle,icon,image,link,agencies,show,modal}) {
  let differences = false
  return function open() {
    const picks = [...compared].map(byKey)
    const left = allProducts.filter(m => !compared.has(productKey(m)))
    const options = [['Active', m => !m.ended && !m.commercial], ['Retired', m => m.ended], ['Commercial', m => m.commercial]].map(([title, belongs]) => {
      const list = left.filter(belongs)
      return list.length ? `<optgroup label="${title}">${list.map(m => `<option value="${productKey(m)}">${m.name}: ${m.commercial ? m.product + ' (paid)' : label(m)}</option>`).join('')}</optgroup>` : ''
    }).join('')
    const table = () => `<div class="table"><table>
      <thead><tr><th>Satellite</th>${picks.map(m => `<th><button aria-label="Remove ${m.name} ${label(m)}" data-pick="${productKey(m)}">${icon('x')}</button>${image(m,true)}${m.name}</th>`).join('')}</tr></thead>
      <tbody>${comparisonRows(picks,differences,{link,agencies}).map(([name,values]) => `<tr><th>${name}</th>${values.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div><p class="fine">End years of active missions are the earliest ones planned.</p>`
    show('Compare satellites',`<div class="content comparison">
      <div class="tools"><label class="addPick"><select aria-label="Add product" id="addPick" ${options ? '' : 'disabled'}>
        <option value="">${options ? 'Add a satellite or product' : 'All products added'}</option>${options}</select>${icon('chevron-down')}</label>
        ${picks.length > 1 ? `<label class="match"><input type="checkbox" id="differences" ${differences ? 'checked' : ''}>Differences only</label>` : ''}</div>
      ${picks.length ? table() : '<p class="fine">Add two satellites to see them side by side.</p>'}</div>`,'wide')
    modal.querySelector('#addPick').onchange = e => {
      if (!e.target.value) return
      toggle(compared,e.target.value)
      open()
      modal.querySelector('#addPick').focus()
      const box = modal.querySelector('.table')
      box.scrollLeft = box.scrollWidth
    }
    const box = modal.querySelector('#differences')
    if (box) box.onchange = () => {
      const left = modal.querySelector('.table').scrollLeft
      differences = box.checked
      open()
      modal.querySelector('.table').scrollLeft = left
      modal.querySelector('#differences').focus()
    }
  }
}
