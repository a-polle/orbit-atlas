import { readFile, writeFile, rename } from 'node:fs/promises'
import { fetchGP, hour, validRecord } from '../dist/orbit-data.js'

// Serve only the finished data. A download or validation error leaves the
// previous file intact. The timer schedules the next attempt.
const target = new URL('../dist/elements.json',import.meta.url)
const pending = new URL('./elements.pending',import.meta.url)
const file = JSON.parse(await readFile(target,'utf8'))
if (!file.records?.length || !file.records.every(validRecord)) throw Error('Invalid orbit cache')

if (Date.now() - Date.parse(file.checked) < 10 * hour) {
  console.log('Fresh orbit cache from',file.checked)
} else {
  const next = await fetchGP(file.records)
  if (!next.records.every(validRecord)) throw Error('Invalid orbital update')
  await writeFile(pending, JSON.stringify(next,null,2) + '\n', {mode:0o600})
  await rename(pending, target)
  console.log('Checked',next.records.length,'orbital records at',next.checked)
}
