// Plays the minutes around a pass. One second on screen is 30 seconds in orbit.
const margin = 4 * 60000, speed = 30

export function initReplay({ icon, showAt, turn, reopen }) {
  const bar = document.querySelector('#replay')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let pass = null, now, start, end, clock, playing = false, frame, last

  function draw() {
    showAt(new Date(now))
    const text = clock(new Date(now)), slider = bar.querySelector('input'), button = bar.querySelector('#play')
    bar.querySelector('time').textContent = text
    slider.value = now - start
    slider.setAttribute('aria-valuetext', text)
    if (button.dataset.on !== String(playing)) {
      button.dataset.on = playing
      button.innerHTML = icon(playing ? 'pause' : 'play')
      button.setAttribute('aria-label', button.title = playing ? 'Pause' : 'Play')
    }
  }

  // A hidden tab gets no frames, so long gaps do not count.
  function step(tick) {
    now = Math.min(now + Math.min(tick - last, 100) * speed, end)
    last = tick
    playing = now < end
    draw()
    if (playing) frame = requestAnimationFrame(step)
  }

  function play(on) {
    cancelAnimationFrame(frame)
    playing = on
    if (on && now >= end) now = start
    last = performance.now()
    if (on) frame = requestAnimationFrame(step)
    draw()
  }

  function stop() {
    if (!pass) return
    cancelAnimationFrame(frame)
    pass = null
    playing = false
    bar.hidden = true
    document.body.classList.remove('replaying')
    showAt(null)
  }

  return {
    stop, craft: () => pass?.m,
    start(next) {
      pass = next
      clock = next.clock
      start = next.pass.time - margin
      end = +next.pass.time + margin
      now = still.matches ? +next.pass.time : start
      document.body.classList.add('replaying')
      bar.hidden = false
      bar.innerHTML = `<div class="between"><b></b><time></time></div>
        <div class="between"><button id="play"></button><input type="range" min="0" max="${2 * margin}" step="1000" aria-label="Time around the pass">
          <button class="outline" id="again">Passes</button><button class="outline" id="live">Live</button></div>`
      bar.querySelector('b').textContent = next.title
      bar.querySelector('#play').onclick = () => play(!playing)
      bar.querySelector('input').oninput = e => { now = start + Number(e.target.value); play(false) }
      bar.querySelector('#again').onclick = () => { stop(); reopen() }
      bar.querySelector('#live').onclick = stop
      turn(next.place)
      play(!still.matches)
      bar.querySelector('#play').focus({ preventScroll: true })
    }
  }
}
