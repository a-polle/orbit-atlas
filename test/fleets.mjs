import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { productKey, swath, sunset } from '../dist/missions.js'
import { allProducts, byKey, fieldsFor, keysFor, otherMatches, select } from '../dist/catalog.js'
import { accessLabel, catalogRecord, fleets } from '../dist/fleets.js'
import { launches, needsReview, launchCard } from '../dist/launches.js'
import { readLink, viewLink } from '../dist/links.js'
import { epoch, install, locate } from '../dist/orbits.js'
import { nearbyKm, passes } from '../dist/passes.js'
import seed from '../dist/elements.json' with { type:'json' }

install(seed)

const commercial = (f = {}, q = '', saved) => select(f,q,saved,undefined,'commercial').list

test('the default catalog includes free plume data and each paid fleet has one row', () => {
  assert.ok(!select().list.some(m => m.commercial))
  assert.equal(select({},'Tanager').list[0].provider, 'Carbon Mapper')
  assert.deepEqual(commercial(),fleets)
  assert.equal(new Set(allProducts.map(productKey)).size,allProducts.length)
  assert.equal(new Set(fleets.map(m => m.norad)).size,8)
  assert.deepEqual(commercial({},'Tanager'),[])
  assert.equal(commercial({},'Pleiades Neo')[0].name,'Pléiades Neo')
  assert.equal(commercial({},'Flock 4J-1')[0].id,'planetscope')
  assert.equal(commercial({},'Maxar')[0].craft,'Legion 1')
  const saved = new Set(['iceye','tanager_1'])
  assert.deepEqual(commercial({},'',saved),[byKey('iceye')])
  assert.deepEqual(select({},'',saved).list,[byKey('tanager_1')])
})

test('every paid product has an icon, a provider and an orbit for its example spacecraft', () => {
  const icons = readFileSync(new URL('../dist/lib/icons.svg',import.meta.url),'utf8')
  for (const m of fleets) {
    assert.equal(byKey(m.id),m)
    const record = seed.records.find(r => r.NORAD_CAT_ID === m.norad)
    assert.ok(record.OBJECT_NAME.startsWith(m.craft.toUpperCase().replace('É','E')),m.name)
    assert.ok(Math.abs(locate(m,epoch(m)).altitude - m.altitude) < 65,m.name)
    assert.ok(icons.includes(`<symbol id="${m.symbol}"`),m.name)
    assert.equal(m.image,undefined)
    for (const url of [m.data,m.source,...m.research.map(([,url]) => url),catalogRecord(m)]) assert.match(url,/^https:\/\//)
    assert.equal(m.agencies[m.provider],m.data)
    if (m.samples || m.trialSamples) {
      assert.match(m.samples || m.trialSamples,/^https:\/\//)
      assert.ok(m.terms)
    }
    assert.equal(m.swath,undefined)
    assert.equal(swath(m),'Varies by scene')
    assert.equal(sunset(m),'Unknown')
  }
})

test('fleet filters use only available products and preserve sample restrictions', () => {
  for (const [field,,choices] of fieldsFor('commercial')) {
    for (const [value] of choices) assert.ok(commercial({[field]:String(value)}).length,field)
  }
  for (const measure of keysFor('commercial')) assert.ok(commercial({measures:[measure]}).length)
  const free = commercial({samples:'yes'})
  assert.deepEqual(free.map(m=>m.id),['pleiades_neo','iceye','capella','umbra','terrasar_x'])
  for (const m of free) assert.equal(accessLabel(m),'Paid, free samples')
  assert.equal(accessLabel(byKey('worldview_legion')),'Paid')
  for (const id of ['planetscope','skysat']) {
    const m = byKey(id)
    assert.equal(accessLabel(m),'Paid, trial samples')
    assert.match(m.trialSamples,/planet-sandbox-data/)
    assert.match(m.terms,/monitoring credits/)
    assert.deepEqual(commercial({samples:'yes'},m.name),[])
  }
  assert.deepEqual(commercial({tech:'Radar',km:'0.0005',sort:'fine'}).map(m=>m.name),['Umbra','Capella'])
  assert.deepEqual(commercial({country:'Finland',measures:['flood','seaIce'],all:true}),[byKey('iceye')])
  assert.equal(commercial({agency:'Planet'}).length,2)
})

test('search offers the other catalogs even if a sensor already matches', () => {
  for (const q of ['Maxar','Finland']) assert.deepEqual(otherMatches('open',q),[{key:'commercial',count:1}])
  assert.deepEqual(otherMatches('commercial','Sentinel'),[
    {key:'open',count:select({},'Sentinel').count},{key:'upcoming',count:1}
  ])
  assert.ok(select({},'FLEX').list.length)
  for (const q of ['FLEX','JPSS-4','JPSS4','CO₂M-A','Sentinel-3C']) {
    assert.deepEqual(otherMatches('open',q),[{key:'upcoming',count:1}])
  }
  assert.deepEqual(otherMatches('open','FLEX',new Set(['iceye'])),[])
  assert.deepEqual(otherMatches('open','Maxar',new Set(['iceye'])),[])
  assert.deepEqual(otherMatches('open','Finland',new Set(['iceye'])),[{key:'commercial',count:1}])
  assert.deepEqual(otherMatches('open','   '),[])
  assert.deepEqual(otherMatches('upcoming','nonsense'),[])
})

test('shared launches open the right card without place, passes or orbit', () => {
  assert.equal(readLink('#collection=upcoming').collection,'upcoming')
  for (const launch of launches) {
    const hash = viewLink('',{launch,place:{lat:1,lon:1},passes:true})
    assert.equal(hash,'#collection=upcoming&satellite=' + launch.id)
    const view = readLink(hash + '&open=passes&at=5,9')
    assert.equal(view.launch,launch)
    assert.equal(view.passes,false)
    assert.equal(view.place,undefined)
    assert.equal(view.product,undefined)
  }
  assert.equal(readLink('#collection=upcoming&satellite=missing').unknown,true)
})

test('shared commercial views retain the catalog, relevant filters and spacecraft', () => {
  const filters = {samples:'yes',tech:'Radar',km:'0.001',measures:['flood']}
  const product = byKey('iceye')
  const view = readLink(viewLink('',{product,filters,passes:true,place:{name:'Bremen',lat:53.08,lon:8.8}}))
  assert.equal(view.product,product)
  assert.equal(view.collection,'commercial')
  assert.deepEqual(view.filters,filters)
  assert.equal(view.passes,true)
  assert.equal(view.place.name,'Bremen')
  assert.equal(readLink(viewLink('',{collection:'commercial',passes:true})).collection,'commercial')
  assert.deepEqual(readLink('#collection=commercial&year=2030&measures=methane').filters,{})
  assert.equal(readLink('#collection=commercial&satellite=himawari_9').collection,undefined)
})

test('commercial passes use distance from the pin without assuming a sensor width', () => {
  const m = byKey('iceye'), from = epoch(m), at = new Date(+from + 600000)
  const pin = locate(m,at)
  const result = passes(m,pin,locate,{from})
  assert.equal(nearbyKm,500)
  assert.ok(result.passes.some(p => Math.abs(p.time - at) < 1000 && p.km < 2))
  assert.ok(result.passes.every(p => p.km <= nearbyKm))
  assert.ok(result.miss.km > nearbyKm)
})

test('a missed launch estimate requires review and never creates a spacecraft or download', () => {
  const planned = launches.filter(m => !m.launched)
  assert.equal(planned.length,3)
  assert.equal(launches.length - planned.length,5)
  for (const m of launches) {
    assert.match(m.source,/^https:\/\/(www\.esa\.int|www\.eumetsat\.int|database\.eohandbook\.com)\//)
    assert.equal(byKey(m.id),undefined)
    assert.equal(epoch(m),null)
    if (m.launched) assert.equal(needsReview(m,Date.UTC(2030,0,1)),false)
    else {
      const boundary = Date.parse(m.review)
      assert.equal(needsReview(m,boundary - 1),false)
      assert.equal(needsReview(m,boundary),true)
    }
    const card = launchCard(m,{icon:()=>'', link:url=>url, controls:''})
    assert.ok(card.includes(m.source) && card.includes('Checked 1 January 2027'))
    assert.doesNotMatch(card,/data-action="data"|Next over/)
  }
})
