import { access, accountText, newest, signed } from './access.js'
import { accessLabel, catalogRecord } from './fleets.js'

const escape = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
const when = value => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'

export function initData({ icon, show, modal, planner, productKey, details }) {
  const outside = (url, text, symbol, kind = 'outline') =>
    `<a class="${kind} go" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${icon(symbol)}${text}</a>`

  function imagery(m) {
    show(m.name + ' imagery', `<div class="content dataview">
      <p class="gives">${m.note}</p>
      <div class="actions">${outside(m.data,m.provider + ' ordering','external-link','primary')}
        ${m.trialSamples ? outside(m.trialSamples,'Trial samples','external-link') :
          m.samples ? outside(m.samples,'Free samples','download') : ''}</div>
      ${m.terms ? `<p class="terms">${m.terms} Paid imagery has separate terms.</p>` : ''}
      <dl class="facts">
        <div><dt>Access</dt><dd>${accessLabel(m)}</dd></div>
        <div><dt>Product</dt><dd>${m.product}</dd></div>
        <div><dt>Sensor</dt><dd>${m.instrument}</dd></div>
        <div><dt>Orbit shown</dt><dd>${m.craft}</dd></div>
      </dl>
      <div class="sources">
        ${m.research ? outside(m.research,'Scientific use through DLR','external-link','') : ''}
        ${outside(m.source,'Product details','external-link','')}
        ${outside(catalogRecord(m),'Spacecraft at CelesTrak','external-link','')}
      </div>
    </div>`)
  }

  function open(m) {
    if (m.commercial) return imagery(m)
    const a = access[productKey(m)], place = planner.place()
    const facts = [['File format', a.format], ['Software', a.opens.join(', ')], ['Sign-up', a.accountNote || accountText[a.account]],
      ['Typical delay', a.arrives], ['Typical file size', a.size], [m.ended || a.format?.startsWith('CSV') ? 'Archive' : 'Data since', a.since]].filter(([, value]) => value)
    show(m.name + ' data', `<div class="content dataview">
      <p class="gives">${a.gives}</p>
      <div class="actions">${a.files.map(([text, address], i) => [text, typeof address === 'function' ? address(place) : address, i]).map(([text, url, i]) => outside(url, text, /\.csv$/.test(url) ? 'download' : 'database', i ? 'outline' : 'primary')).join('')}
        ${a.map ? outside(a.map(place), 'View on map', 'map') : ''}</div>
      <dl class="facts">${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${a.newest ? `<section class="newest"><h3>${place ? (m.ended ? 'Last files for ' : 'Recent files for ') + escape(place.name) : 'Find files for a place'}</h3><div id="newest">
        ${place ? `<button class="outline" id="find">${icon('search')}Find files</button><p class="fine">The archive receives your coordinates rounded to 0.01° (about 1 km).</p>` :
          `<button class="outline" id="choose">${icon('map-pin')}Choose a place</button>`}</div></section>` : ''}
      <details><summary>Sensor details and sources</summary>${details(m)}
        <p class="fine">File sizes and delays are estimates based on provider guides and files checked on 30 December 2026.</p></details>
    </div>`)
    const find = modal.querySelector('#find'), choose = modal.querySelector('#choose')
    if (find) find.onclick = () => list(m, a, place)
    if (choose) choose.onclick = () => planner.open(() => open(m))
  }

  async function list(m, a, place) {
    const box = modal.querySelector('#newest')
    box.innerHTML = '<p>Searching the archive…</p>'
    let files
    try { files = await newest(a, place) }
    catch { files = null }
    if (!box.isConnected) return
    if (!files?.length) {
      box.innerHTML = `<p>${files ? (m.ended ? 'No matching files found here. Try the full archive.' : 'No recent files cover this place.') : 'The search failed. Try again or open the archive directly.'}</p><button class="outline">Try again</button>`
      box.querySelector('button').onclick = () => list(m, a, place)
      return
    }
    const action = f => f.link ? outside(f.link, 'Download', 'download') :
      f.sign ? `<button class="outline go" data-sign="${escape(f.sign)}">${icon('download')}${a.newest[2]}</button>` :
      f.page ? outside(f.page, 'Open map', 'map') : ''
    const [archive, collection] = a.newest
    const signIn = archive === 'nasa' ? (a.newest[3] ? 'The search covers about 50 km around your pin. ' : '') + 'Sign in with a free NASA Earthdata account to download.'
      : archive === 'maap' ? (collection === 'BiomassLevel1b' ? 'Check that the image covers your pin. ' : 'The search covers about 50 km around your pin. ') + 'Sign in with a free ESA account to download.'
      : 'Paste the file name into the map’s search box. Downloads need a free Copernicus account.'
    box.innerHTML = `<ul>${files.map(f => `<li>
      ${f.preview ? `<img src="${escape(f.preview)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="nopreview">${icon('database')}</span>`}
      <div><b>${when(f.time)}</b><span>${[f.size, f.cloud != null && Math.round(f.cloud) + '% cloud cover'].filter(Boolean).join(', ')}</span>
        ${f.name ? `<code>${escape(f.name)}</code>` : ''}</div>${action(f)}</li>`).join('')}</ul>
      ${a.account === 'Free' ? `<p class="fine">${signIn}</p>` : ''}`
    for (const image of box.querySelectorAll('img')) image.onerror = () => { image.outerHTML = `<span class="nopreview">${icon('database')}</span>` }
    for (const b of box.querySelectorAll('[data-sign]')) b.onclick = async () => {
      b.disabled = true
      try {
        const url = await signed(b.dataset.sign)
        if (b.isConnected && modal.open) location.assign(url)
      } catch { b.textContent = 'Try again' }
      b.disabled = false
    }
  }
  return open
}
