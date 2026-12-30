// Public general perturbations (GP) records in CCSDS OMM field names.
// Request the three small groups, then just the missing catalog numbers.
export const hour = 3_600_000
const base = 'https://celestrak.org/NORAD/elements/gp.php?'
const groups = ['resource', 'weather', 'science']

export const gpLink = m => base + 'CATNR=' + m.norad + '&FORMAT=csv'
export const epochMs = record => Date.parse(record.EPOCH.replace(/Z?$/, 'Z'))
const numeric = ['MEAN_MOTION','ECCENTRICITY','INCLINATION','RA_OF_ASC_NODE',
  'ARG_OF_PERICENTER','MEAN_ANOMALY','NORAD_CAT_ID','BSTAR','MEAN_MOTION_DOT','MEAN_MOTION_DDOT',
  'ELEMENT_SET_NO','EPHEMERIS_TYPE','REV_AT_EPOCH']

export function validRecord(r) {
  return r && typeof r.EPOCH === 'string' && Number.isFinite(epochMs(r)) &&
    numeric.every(k => Number.isFinite(r[k])) &&
    r.MEAN_MOTION > 0.9 && r.MEAN_MOTION < 17 && r.ECCENTRICITY >= 0 && r.ECCENTRICITY < 0.1 &&
    r.INCLINATION >= 0 && r.INCLINATION <= 180
}

export function readGP(text, ids) {
  const [header,...rows] = text.trim().split(/\r?\n/)
  const keys = header.split(',')
  if (!keys.includes('NORAD_CAT_ID') || !keys.includes('EPOCH')) throw Error('Unexpected GP format')
  return rows.flatMap(row => {
    const values = row.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    if (values.length !== keys.length) return []
    const record = Object.fromEntries(keys.map((key,i) => {
      const value = values[i].replace(/^"|"$/g,'')
      return [key, numeric.includes(key) && value !== '' ? Number(value) : value]
    }))
    return ids.includes(record.NORAD_CAT_ID) && validRecord(record) ? [record] : []
  })
}

// Never replace a good record with a missing, older or mismatched record.
export function combine(records, updates, now = Date.now()) {
  return records.map(old => {
    const r = updates.find(o => validRecord(o) && old.NORAD_CAT_ID === o.NORAD_CAT_ID &&
      old.OBJECT_ID === o.OBJECT_ID && epochMs(o) > epochMs(old) && epochMs(o) <= now + 6 * hour)
    return r || old
  })
}

async function request(query, ids) {
  const response = await fetch(base + query + '&FORMAT=csv', {
    signal: AbortSignal.timeout(18000), redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer'
  })
  if (!response.ok) throw Error('GP response ' + response.status)
  return readGP(await response.text(), ids)
}

export async function fetchGP(records) {
  const missing = new Set(records.map(r => r.NORAD_CAT_ID))
  const updates = []
  for (const group of groups) {
    if (!missing.size) break
    const packet = await request('GROUP=' + group, [...missing])
    for (const r of packet) missing.delete(r.NORAD_CAT_ID)
    updates.push(...packet)
  }
  // A retired satellite can leave a group while its individual record stays current.
  for (const id of missing) {
    const packet = await request('CATNR=' + id, [id])
    if (!packet.length) throw Error('No matching elements for ' + id)
    updates.push(...packet)
  }
  return { checked: new Date().toISOString(), records: combine(records, updates) }
}
