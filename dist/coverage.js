import { diskAngle, distance, fullDiskLimit, scanAt, strips, viewZenith } from './passes.js'

// Each row is a cross-track scan at a different time on the rotating Earth.
export const minutes = 3
const interval = 30
// With lit on, it leaves out the parts where the light is wrong for the sensor.
export function groundTrack(m, now, locate, lit = false) {
  const rows = []
  for (let seconds = -60 * minutes; seconds <= 60 * minutes; seconds += interval) {
    const t = +now + seconds * 1000
    const here = locate(m, new Date(t)), next = locate(m, new Date(t + 1000))
    if (!here || !next) continue
    const scans = scanAt(m,here,next,lit ? {date:new Date(t)} : {})
    if (scans.length) rows.push({seconds, scans})
  }
  return rows
}

// Where the satellite passed over the ground, one point per minute. The hour
// marks fall on full hours UTC.
export const pathHours = 24
export function pastPath(m, now, locate) {
  const end = Math.floor(now / 60000) * 60000, points = []
  for (let i = pathHours * 60; i >= 0; i--) {
    const point = locate(m, new Date(end - i * 60000))
    if (point) points.push({ ...point, time: end - i * 60000 })
  }
  return points
}

// The scans along that path. Leave out the parts where the light is wrong for
// the sensor. A point every 500 km is enough to follow the curve of Earth.
export function pastSwath(m, points, locate) {
  return points.map(p => {
    const next = locate(m,new Date(p.time + 1000))
    const scans = next ? scanAt(m,p,next,{date:new Date(p.time),spacing:480}) : []
    return { time: p.time, scans }
  })
}

// Wide swaths are drawn to scale. Narrow ones get a minimum width, because
// 10 km is less than a pixel on the globe.
const thinnest = 6
const middle = points => [(points[0].x + points.at(-1).x) / 2, (points[0].y + points.at(-1).y) / 2]
function drawPastSwath(ctx, frame, m, rows, now) {
  // Very wide swaths overlap all over the globe, so each one is fainter.
  const widths = strips(m).map(([a,b]) => b - a)
  const shade = Math.max(...widths) > 900 ? 0.09 : 0.24
  const steps = 12, span = pathHours * 3600000 / steps, start = now - pathHours * 3600000
  const bands = Array.from({length:steps}, () => ({ wide: new Path2D(), thin: new Path2D() }))
  const seen = rows.map(row => ({ time: row.time, scans: row.scans.map(scan =>
    scan.map(p => frame.screen(p.lat,p.lon)).filter(p => p.depth >= 0)
  ) }))
  for (let j = 1; j < seen.length; j++) {
    const before = seen[j-1], row = seen[j]
    if (row.time - before.time > 60000) continue
    const band = bands[Math.min(steps - 1,Math.max(0,Math.floor((row.time - start) / span)))]
    for (const [i,points] of row.scans.entries()) {
      const last = before.scans[i]
      if (!last?.length || !points.length) continue
      if (widths[i] / 6371 * frame.radius < thinnest) {
        band.thin.moveTo(...middle(last))
        band.thin.lineTo(...middle(points))
      } else {
        const strip = line([...last,...[...points].reverse()])
        strip.closePath()
        band.wide.addPath(strip)
      }
    }
  }
  ctx.save()
  ctx.lineCap = 'butt'
  for (const [step,{wide,thin}] of bands.entries()) {
    const color = alpha => `rgba(255,196,107,${(alpha * (0.3 + 0.7 * (step / (steps - 1)) ** 2)).toFixed(3)})`
    ctx.fillStyle = color(shade)
    ctx.fill(wide)
    stroke(ctx,thin,color(0.38),thinnest)
  }
  ctx.restore()
}

function drawPast(ctx, frame, points, here, now) {
  const seen = points.map(p => ({ ...frame.screen(p.lat,p.lon), time: p.time }))
  seen.push({ ...here, time: +now })
  // The path fades with age. A gap opens where it goes behind Earth.
  const steps = 12, span = pathHours * 3600000 / steps
  for (let step = 0; step < steps; step++) {
    const path = new Path2D(), from = now - pathHours * 3600000 + step * span
    let pen = false
    for (const p of seen) {
      if (p.time < from - 60000 || p.time > from + span) continue
      if (p.depth >= 0) pen ? path.lineTo(p.x,p.y) : path.moveTo(p.x,p.y)
      pen = p.depth >= 0
    }
    stroke(ctx,path,`rgba(255,196,107,${(0.16 + 0.7 * (step / (steps - 1)) ** 2).toFixed(2)})`,step === steps - 1 ? 1.7 : 1.1)
  }
  // Label the last few hours, where the marks are still easy to follow.
  ctx.font = '600 11px Inter, sans-serif'
  ctx.textBaseline = 'middle'
  for (const p of seen) {
    if (p.time % 3600000 || p.time < now - 6 * 3600000 || p.depth < 0.15) continue
    ctx.beginPath()
    ctx.arc(p.x,p.y,2.6,0,7)
    ctx.fillStyle = '#ffd08a'
    ctx.fill()
    const text = new Date(p.time).toISOString().slice(11,16)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#06101dd9'
    ctx.strokeText(text,p.x+7,p.y)
    ctx.fillText(text,p.x+7,p.y)
  }
}

function line(points) {
  const path = new Path2D()
  for (const p of points) path.lineTo(p.x,p.y)
  return path
}

function stroke(ctx, path, color, width) {
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke(path)
}

function cone(ctx, apex, rim, disk = false) {
  if (!apex.inFront || !rim.length) return
  const end = rim[Math.floor(rim.length / 2)]
  const light = ctx.createLinearGradient(apex.x,apex.y,end.x,end.y)
  light.addColorStop(0,disk ? '#67fde22b' : '#a3ffeeaf')
  light.addColorStop(1,disk ? '#50d6ff04' : '#23efccb0')
  const fan = line([apex,...rim])
  ctx.fillStyle = light
  ctx.fill(fan)
  stroke(ctx,line([rim[0],apex,rim.at(-1)]),disk ? '#a3ffee66' : '#b6ffefcd',1)
}

// A circle on Earth projects to an ellipse. In the plane of the screen,
// x points toward the satellite and z is positive on the visible hemisphere.
// Stop the ellipse at z = 0 and close the shaded area along Earth's edge.
export function diskRim(depth, angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  if (depth <= -s) return null
  const x = Math.sqrt(Math.max(0,1-depth*depth))
  const arc = depth >= s ? Math.PI : Math.acos(-c*depth/(s*x))
  const rim = Array.from({length:241},(_,i) => {
    const t = arc * (i/120 - 1)
    return {x:c*x - s*depth*Math.cos(t),y:s*Math.sin(t)}
  })
  const edge = rim.at(-1)
  return {rim, limb:depth >= s ? 0 : Math.atan2(edge.y,edge.x)}
}

function drawDisk(ctx, frame, point, apex, area, rays, outline) {
  const disk = diskRim(apex.depth,diskAngle(point.altitude))
  if (!disk) return
  const {radius, w, center} = frame
  const dx = apex.x-w/2, dy = apex.y-center
  const angle = Math.hypot(dx,dy) > 0.1 ? Math.atan2(dy,dx) : 0
  const c = radius*Math.cos(angle), s = radius*Math.sin(angle)
  const rim = disk.rim.map(p => ({x:w/2 + c*p.x - s*p.y, y:center + s*p.x + c*p.y}))
  const arc = line(rim)
  const cap = new Path2D(arc)
  if (disk.limb) cap.arc(w/2,center,radius,angle+disk.limb,angle-disk.limb,true)
  if (outline) return drawArea(ctx,frame,outline,point,apex,area,rays,cap,arc)
  if (area) {
    const shade = ctx.createRadialGradient(w/2,center,0,w/2,center,radius)
    shade.addColorStop(0,'#37efbd12')
    shade.addColorStop(1,'#37efbd38')
    ctx.fillStyle = shade
    ctx.fill(cap)
  }
  if (rays) {
    const inset = Math.floor(rim.length / 4)
    cone(ctx,apex,rim.slice(inset,-inset),true)
  }
  stroke(ctx,arc,'#7fffe2eb',1.6)
}

// Close a partially hidden scan along the curved horizon. Joining the last
// and first visible vertices directly would draw a line across the globe.
function drawArea(ctx, frame, outline, point, apex, area, rays, cap, arc) {
  const {w,center,radius,screen} = frame
  const boundary = outline.flatMap(([lat,lon],i) => {
    const [a,b] = outline.at(i-1)
    const steps = Math.ceil(Math.max(Math.abs(lat-a),Math.abs(lon-b)))
    return Array.from({length:steps}, (_,k) => {
      const p = {lat:a+(lat-a)*k/steps,lon:b+(lon-b)*k/steps}
      return {...screen(p.lat,p.lon), ...p}
    })
  })
  const points = boundary.filter(p => p.depth >= 0)
  if (points.length < 3) return
  const path = new Path2D()
  const angle = p => Math.atan2(p.y-center,p.x-w/2)
  let prev = points.at(-1)
  path.moveTo(prev.x,prev.y)
  for (const [i,p] of boundary.entries()) {
    if (p.depth < 0) continue
    if (boundary.at(i-1).depth < 0) {
      const start = angle(prev), end = angle(p)
      path.arc(w/2,center,radius,start,end,Math.sin(end-start) < 0)
    }
    path.lineTo(p.x,p.y)
    prev = p
  }
  path.closePath()
  // Intersect the scan with the same viewing-angle limit as fixedView.
  ctx.save()
  ctx.clip(cap)
  if (area) {
    ctx.fillStyle = '#37efbd30'
    ctx.fill(path)
  }
  stroke(ctx,path,'#7fffe2eb',1.6)
  ctx.restore()
  ctx.save()
  ctx.clip(path)
  stroke(ctx,arc,'#7fffe2eb',1.6)
  ctx.restore()
  if (!rays || !apex.inFront) return
  const rim = points.filter(p => viewZenith(distance(point,p),point.altitude) <= fullDiskLimit)
  if (rim.length < 2) return
  const mid = rim.reduce((s,p) => ({x:s.x+p.x/rim.length,y:s.y+p.y/rim.length}),{x:0,y:0})
  const aim = Math.atan2(mid.y-apex.y,mid.x-apex.x)
  const turn = p => (Math.atan2(p.y-apex.y,p.x-apex.x) - aim + 3*Math.PI) % (2*Math.PI)
  rim.sort((p,q) => turn(p)-turn(q))
  cone(ctx,apex,[rim[0],mid,rim.at(-1)],true)
}

function drawSwath(ctx, frame, track, apex, area, rays) {
  const now = track.findIndex(row => row.seconds === 0)
  if (now < 0) return
  const project = p => frame.screen(p.lat,p.lon)
  for (const i of track[now].scans.keys()) {
    const rows = track.map(row => row.scans[i].map(project).filter(p => p.depth >= 0))
    const scan = rows[now]
    if (area) {
      const band = new Path2D(), edges = new Path2D()
      for (let j=1; j<rows.length; j++) {
        const a = rows[j-1], b = rows[j]
        if (!a.length || !b.length || track[j].seconds - track[j-1].seconds > interval) continue
        const strip = line([...a,...[...b].reverse()])
        strip.closePath()
        band.addPath(strip)
        for (const side of [0,-1]) {
          edges.moveTo(a.at(side).x,a.at(side).y)
          edges.lineTo(b.at(side).x,b.at(side).y)
        }
      }
      const filled = rows.filter(row => row.length), first = filled[0], last = filled.at(-1)
      if (!first) continue
      const fade = ctx.createLinearGradient(first[0].x,first[0].y,last[0].x,last[0].y)
      fade.addColorStop(0,'#25ffd400')
      fade.addColorStop(0.5,'#30ffc76e')
      fade.addColorStop(1,'#25ffd400')
      ctx.fillStyle = fade
      ctx.fill(band)
      stroke(ctx,edges,fade,1.3)
    }
    if (!scan.length) continue
    if (rays) cone(ctx,apex,scan)
    const beam = line(scan)
    stroke(ctx,beam,'#00c99b85',4.5)
    stroke(ctx,beam,'#a2ffdf',1.8)
  }
}

// The present swaths of the other satellites, each in the color of its marker.
export const sweeps = m => Boolean(m.swath) && !m.geo && !m.monthly && !m.commercial && !m.ended
export function otherSwaths(locate) {
  const cache = new Map()
  return (ctx, frame, missions, now, tone) => {
    ctx.save()
    ctx.lineCap = 'butt'
    // Wide swaths go first, so they do not cover the narrow ones.
    for (const m of missions.filter(sweeps).sort((a,b) => b.swath - a.swath)) {
      let entry = cache.get(m)
      if (!entry || Math.abs(now - entry.time) >= 1000) {
        entry = {time:+now, track:groundTrack(m,now,locate,true)}
        cache.set(m,entry)
      }
      const rows = entry.track.map(row => row.scans.map(scan =>
        scan.map(p => frame.screen(p.lat,p.lon)).filter(p => p.depth >= 0)))
      const wide = new Path2D(), thin = new Path2D()
      for (const [i,[a,b]] of strips(m).entries()) {
        const narrow = (b - a) / 6371 * frame.radius < thinnest
        for (let j = 1; j < rows.length; j++) {
          const last = rows[j-1][i], next = rows[j][i]
          if (!last?.length || !next?.length || entry.track[j].seconds - entry.track[j-1].seconds > interval) continue
          if (narrow) {
            thin.moveTo(...middle(last))
            thin.lineTo(...middle(next))
          } else {
            const strip = line([...last,...[...next].reverse()])
            strip.closePath()
            wide.addPath(strip)
          }
        }
      }
      ctx.globalAlpha = 0.3
      ctx.fillStyle = tone(m)
      ctx.fill(wide)
      ctx.globalAlpha = 0.5
      stroke(ctx,thin,tone(m),thinnest)
    }
    ctx.restore()
  }
}

export function coverageLayer(locate) {
  let cache, past
  return (ctx, frame, m, now, point, apex, area, rays, path) => {
    if (!area && !rays && !path) return
    ctx.save()
    ctx.lineCap = 'round'
    ctx.shadowBlur = 0
    if (path) {
      const minute = Math.floor(now / 60000)
      if (past?.mission !== m || past.minute !== minute) past = {mission:m, minute, points:pastPath(m,now,locate)}
      if (area) drawPastSwath(ctx,frame,m,past.rows ??= pastSwath(m,past.points,locate),now)
      drawPast(ctx,frame,past.points,frame.screen(point.lat,point.lon),now)
    }
    const scan = area || rays
    if (scan && m.geo) drawDisk(ctx,frame,point,apex,area,rays,m.area)
    else if (scan) {
      if (cache?.mission !== m || Math.abs(now - cache.time) >= 1000) {
        cache = {mission:m, time:now, track:groundTrack(m,now,locate)}
      }
      drawSwath(ctx,frame,cache.track,apex,area,rays)
    }
    ctx.restore()
  }
}
