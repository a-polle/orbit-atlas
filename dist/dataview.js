// The data window: what a product gives, how to download it, and the newest
// files that cover the chosen place.
import { access, accountText, newest, signed } from './access.js'

const escape = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
const when = value => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'

export function initData({ icon, show, modal, planner, productKey, details }) {
  const outside = (url, text, symbol, kind = 'outline') =>
    `<a class="${kind} go" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${icon(symbol)}${text}</a>`

  function open(m) {
    const a = access[productKey(m)], place = planner.place()
    const facts = [['File format', a.format], ['Opens in', a.opens.join(', ')], ['Account', a.accountNote || accountText[a.account]],
      ['Arrives', a.arrives], ['File size', a.size], ['Data since', a.since]].filter(([, value]) => value)
    show(m.name + ' data', `<div class="content dataview">
      <p class="gives">${a.gives}</p>
      <div class="actions">${a.files.map(([text, address], i) => [text, typeof address === 'function' ? address(place) : address, i]).map(([text, url, i]) => outside(url, text, /\.csv$/.test(url) ? 'download' : 'database', i ? 'outline' : 'primary')).join('')}
        ${a.map ? outside(a.map(place), 'View on map', 'map') : ''}</div>
      <dl class="facts">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${a.newest ? `<section class="newest"><h3>Newest files${place ? ' over ' + escape(place.name) : ' for a place'}</h3><div id="newest">
        ${place ? `<button class="outline" id="find">${icon('search')}Find files</button><p class="fine">This sends the coordinates, rounded to about 1 km, to the data archive.</p>` :
          `<button class="outline" id="choose">${icon('map-pin')}Choose a place</button>`}</div></section>` : ''}
      <details><summary>Sensor details and sources</summary>${details(m)}</details>
    </div>`)
    const find = modal.querySelector('#find'), choose = modal.querySelector('#choose')
    if (find) find.onclick = () => list(a, place)
    if (choose) choose.onclick = () => planner.open(() => open(m))
  }

  async function list(a, place) {
    const box = modal.querySelector('#newest')
    box.innerHTML = '<p>Searching the archive</p>'
    let files
    try { files = await newest(a, place) }
    catch { files = null }
    if (!box.isConnected) return
    if (!files?.length) {
      box.innerHTML = `<p>${files ? 'No recent files cover this place.' : 'The archive did not answer. Try again or use the button above.'}</p>`
      return
    }
    const action = f => f.link ? outside(f.link, 'Download', 'download') :
      f.sign ? `<button class="outline go" data-sign="${escape(f.sign)}">${icon('download')}${a.newest[2]}</button>` :
      f.page ? outside(f.page, 'Open map', 'map') : ''
    box.innerHTML = `<ul>${files.map(f => `<li>
      ${f.preview ? `<img src="${escape(f.preview)}" alt="" loading="lazy">` : `<span class="nopreview">${icon('database')}</span>`}
      <div><b>${when(f.time)}</b><span>${[f.size, f.cloud != null && Math.round(f.cloud) + '% cloud in the scene'].filter(Boolean).join(', ')}</span>
        ${f.name ? `<code>${escape(f.name)}</code>` : ''}</div>${action(f)}</li>`).join('')}</ul>
      ${a.account === 'Free' ? '<p class="fine">Downloading asks for the free account.</p>' : ''}`
    for (const image of box.querySelectorAll('img')) image.onerror = () => { image.outerHTML = `<span class="nopreview">${icon('database')}</span>` }
    for (const b of box.querySelectorAll('[data-sign]')) b.onclick = async () => {
      b.disabled = true
      try { location.assign(await signed(b.dataset.sign)) }
      catch { b.textContent = 'Not available' ; return }
      b.disabled = false
    }
  }
  return open
}
