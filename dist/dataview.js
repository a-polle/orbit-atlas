import { access, accountText, years, dois, identifiers, indexFor, opensWith } from './access.js'
import { findFiles, inOrder, signed } from './archives.js'
import { accessLabel, catalogRecord } from './fleets.js'

const escape = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
const when = value => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'
const link = (url, text) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`
const table = rows => rows.filter(([, value]) => value).map(([name, value, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${name}</dt><dd>${value}</dd></div>`).join('')

const day = value => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function initData({ icon, show, modal, planner, productKey, details, copy, sisters, measure }) {
  const outside = (url, text, symbol, kind = 'outline') =>
    `<a class="${kind} go" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${icon(symbol)}${text}</a>`

  function imagery(m) {
    show(m.name + ' imagery', `<div class="content dataview">
      <p class="gives">${m.note}</p>
      <div class="actions">${outside(m.data,m.provider + ' ordering','external-link','primary')}
        ${m.trialSamples ? outside(m.trialSamples,'Trial samples','external-link') :
          m.samples ? outside(m.samples,'Free samples','download') : ''}</div>
      ${m.terms ? `<p class="terms">${m.terms} Paid imagery has separate terms.</p>` : ''}
      <dl class="facts">${table([['Access', accessLabel(m)], ['For research', m.research.map(([text, url]) => link(url, text)).join('<br>')], ['Product', m.product], ['Sensor', m.instrument], ['Orbit shown', m.craft]])}</dl>
      <div class="sources">
        ${outside(m.source,'Product details','external-link','')}
        ${outside(catalogRecord(m),'Satellite at CelesTrak','external-link','')}
      </div>
    </div>`)
  }

  // What the provider does not publish is named, so nobody has to look for it.
  function facts(m, a) {
    const missing = [!years(a) && 'first day with data', !a.arrives && !m.ended && 'delay', !a.size && 'file size', !a.terms && 'terms of use'].filter(Boolean)
    return table([
      ['File format', a.format], ['Software', opensWith(a)], ['Sign-up', a.accountNote || accountText[a.account]],
      ['Available', years(a)], ['Typical delay', a.arrives], ['Typical file size', a.size],
      ['Processing', 'Level ' + a.level + (a.version ? ', version ' + a.version : '')],
      ['Terms of use', a.terms && link(a.terms[1], a.terms[0])],
      ['Citation', dois(a).map(([doi, part]) => link('https://doi.org/' + doi, doi) + (part ? ` (${part})` : '')).join('<br>'), dois(a).length > 1],
      ['Time series of a point', a.series && link('https://appeears.earthdatacloud.nasa.gov/', 'NASA AppEEARS') + ', product ' + [a.series].flat().join(', ')],
      ['Not stated by the provider', missing.join(', ').replace(/^./, c => c.toUpperCase()), true]
    ])
  }

  // Active satellites with the same sensor are searched together, because any of
  // them can have the newest file. A start day leaves out those without data then.
  const family = (m, start) => m.ended ? [m] : sisters(m).filter(x => {
    const a = access[productKey(x)]
    return !x.ended && a?.search && !(start && Date.parse(a.from) > Date.parse(start) + 120 * 864e5)
  })

  function finder(m, a, place) {
    if (!place) return `<h3>Find files for a place</h3><button class="outline" id="choose">${icon('map-pin')}Choose a place</button>`
    const days = family(m).map(x => access[productKey(x)].from).filter(Boolean).sort(), last = a.to || new Date().toISOString().slice(0, 10)
    return `<div class="between"><h3>Files for ${escape(place.name)}</h3><button id="choose" class="textual">Change place</button></div>
      <form>${days.length ? `<label>From <input type="date" id="from" min="${days[0].padEnd(10, '-01')}" max="${last}"></label>` : ''}<button class="outline">${icon('search')}Find files</button></form>
      <p class="fine">${days.length ? `Leave the date empty for the ${m.ended ? 'last' : 'newest'} files. ` : ''}The archive receives your coordinates rounded to 0.01° (about 1 km).</p>
      <div id="newest"></div>`
  }

  // "about" says that the search found something without a data page on this satellite.
  function open(m, about = '') {
    if (m.commercial) return imagery(m)
    const a = access[productKey(m)], place = planner.place(), names = identifiers(a), key = measure(m), index = indexFor(a, key)
    show(m.name + ' data', `<div class="content dataview">
      ${about ? `<p class="about">${icon('info')}${about}</p>` : ''}
      <p class="gives">${a.gives}${index ? ' ' + index.text : ''}</p>
      <div class="actions">${a.files.map(([text, address], i) => [text, typeof address === 'function' ? address(place, undefined, key) : address, i]).map(([text, url, i]) => outside(url, text, /\.csv$/.test(url) ? 'download' : 'database', i ? 'outline' : 'primary')).join('')}
        ${a.map ? outside(a.map(place), 'View on map', 'map') : ''}</div>
      <p class="note">${m.note}</p>
      ${a.search ? `<section class="newest">${finder(m, a, place)}</section>` : ''}
      <dl class="facts">${facts(m, a)}</dl>
      <details><summary>Sensor details and sources</summary>${details(m, a)}</details>
      ${names.length ? `<details><summary>For scripts</summary><dl class="ids">${names.map(([name, id]) =>
        `<div><dt>${name}</dt><dd><code>${id}</code><button data-copy="${escape(id)}" aria-label="Copy ${escape(id)}">Copy</button></dd></div>`).join('')}</dl></details>` : ''}
    </div>`)
    const form = modal.querySelector('.newest form'), choose = modal.querySelector('#choose')
    if (form) form.onsubmit = e => { e.preventDefault(); list(m, a, place, form.querySelector('#from')?.value) }
    if (choose) choose.onclick = () => planner.open(() => open(m, about))
    copies(modal)
  }
  const copies = box => { for (const b of box.querySelectorAll('[data-copy]')) b.onclick = () => copy(b.dataset.copy, b) }

  // What to know before a download, in the order in which it matters.
  function advice({ archive, id, layer, line, partly }, a, early) {
    return [
      early && 'These are early files. The final ones replace them later.',
      (line || partly || archive === 'maap' && id !== 'BiomassLevel1b') && 'The search covers about 50 km around your place.',
      id === 'BiomassLevel1b' && 'Check that the image covers your place.',
      archive === 'copernicus' ? (layer ? '<b>Open map</b> shows the image of that day. ' : '') + 'To download a file, copy its name, open the Search tab of the Copernicus Browser and paste it under “Product name”. This needs a free Copernicus account.' :
        a.account === 'Free' && `Sign in with a free ${archive === 'maap' ? 'ESA' : 'NASA Earthdata'} account to download.`
    ].filter(Boolean).join(' ')
  }

  const nothing = ({ since, until }) => `No files cover this place${since ? ` between ${day(since)} and ${day(until)}. Choose another date` : ''}.`

  async function list(m, a, place, start) {
    const box = modal.querySelector('#newest'), group = family(m, start), index = indexFor(a, measure(m))
    box.innerHTML = '<p>Searching the archive…</p>'
    const results = (await Promise.all(group.map(async x => {
      const b = access[productKey(x)]
      try { return { x, ...await findFiles(index ? { ...b, search: { ...b.search, bands: index.bands } } : b, place, start) } } catch { return null }
    }))).filter(Boolean)
    if (!box.isConnected) return
    const files = inOrder(results.flatMap(({ x, files }) => files.map(f => ({ ...f, from: group.length > 1 && x.name }))), start).slice(0, 3)
    const own = results.find(r => r.x === m), ids = modal.querySelector('.ids')
    ids?.querySelector('.last')?.remove()
    if (ids && own?.address) {
      ids.insertAdjacentHTML('beforeend', `<div class="last"><dt>Address of your last search</dt><dd><code>${escape(own.address)}</code><button data-copy="${escape(own.address)}">Copy</button></dd></div>`)
      copies(ids)
    }
    if (!files.length) {
      box.innerHTML = `<p>${results.length ? nothing(own || results[0]) : 'The search failed. Try again or open the archive directly.'}</p>`
      return
    }
    const action = f => f.link ? outside(f.link, 'Download', 'download') : `<p class="bands">${f.page ? outside(f.page, 'Open map', 'map') : ''}<button class="outline go" data-copy="${escape(f.name)}">Copy name</button></p>`
    const band = b => b.sign ? `<button class="outline go" data-sign="${escape(b.sign)}">${icon('download')}${b.text}</button>` : outside(b.link, b.text, 'download')
    const note = advice(a.search, a, results.some(r => r.early))
    box.innerHTML = `<ul>${files.map(f => `<li>
      ${f.preview ? `<img src="${escape(f.preview)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="nopreview">${icon('database')}</span>`}
      <div><b>${when(f.time)}</b><span>${[f.from, f.size, f.cloud != null && Math.round(f.cloud) + '% cloud cover'].filter(Boolean).join(', ')}</span>
        ${f.name ? `<code title="${escape(f.name)}">${escape(f.name)}</code>` : ''}</div>${f.bands ? `<p class="bands">${f.bands.map(band).join('')}</p>` : action(f)}</li>`).join('')}</ul>
      ${note ? `<p class="fine">${note}</p>` : ''}`
    copies(box)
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
