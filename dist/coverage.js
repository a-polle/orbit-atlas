import { diskAngle, scanAt } from './passes.js'

// Each row is a cross-track scan at a different time on the rotating Earth.
export const minutes = 3
const interval = 30
export function groundTrack(m, now, locate) {
  const rows = []
  for (let seconds = -60 * minutes; seconds <= 60 * minutes; seconds += interval) {
    const t = +now + seconds * 1000
    const here = locate(m, new Date(t)), next = locate(m, new Date(t + 1000))
    if (!here || !next) continue
    const scans = scanAt(m,here,next)
    if (scans.length) rows.push({seconds, scans})
  }
  return rows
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

function drawDisk(ctx, frame, point, apex, area, rays) {
  const disk = diskRim(apex.depth,diskAngle(point.altitude))
  if (!disk) return
  const {radius, w, center} = frame
  const dx = apex.x-w/2, dy = apex.y-center
  ctx.translate(w/2,center)
  if (Math.hypot(dx,dy) > 0.1) ctx.rotate(Math.atan2(dy,dx))
  const rim = disk.rim.map(p => ({x:p.x*radius, y:p.y*radius}))
  const arc = line(rim)
  if (area) {
    const cap = new Path2D(arc)
    if (disk.limb) cap.arc(0,0,radius,disk.limb,-disk.limb,true)
    const shade = ctx.createRadialGradient(0,0,0,0,0,radius)
    shade.addColorStop(0,'#37efbd12')
    shade.addColorStop(1,'#37efbd38')
    ctx.fillStyle = shade
    ctx.fill(cap)
  }
  if (rays) {
    const inset = Math.floor(rim.length / 4)
    cone(ctx,{x:Math.hypot(dx,dy),y:0,inFront:apex.inFront},rim.slice(inset,-inset),true)
  }
  stroke(ctx,arc,'#7fffe2eb',1.6)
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
        const strip = line([...a,...b.toReversed()])
        strip.closePath()
        band.addPath(strip)
        for (const side of [0,-1]) {
          edges.moveTo(a.at(side).x,a.at(side).y)
          edges.lineTo(b.at(side).x,b.at(side).y)
        }
      }
      const first = rows.find(row => row.length), last = rows.findLast(row => row.length)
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

export function coverageLayer(locate) {
  let cache
  return (ctx, frame, m, now, point, apex, area, rays) => {
    if (!area && !rays) return
    ctx.save()
    ctx.lineCap = 'round'
    ctx.shadowBlur = 0
    if (m.geo) drawDisk(ctx,frame,point,apex,area,rays)
    else {
      if (cache?.mission !== m || Math.abs(now - cache.time) >= 1000) {
        cache = {mission:m, time:now, track:groundTrack(m,now,locate)}
      }
      drawSwath(ctx,frame,cache.track,apex,area,rays)
    }
    ctx.restore()
  }
}
