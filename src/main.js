import { createWorld } from './world.js'
import { createSound } from './sound.js'
import { Game, stops, moves, formatTime } from './level.js'
import { lines } from './dialogue.js'

const $ = (selector) => document.querySelector(selector)
const el = (id) => document.getElementById(id)
const show = (id, value) => {
  if (el(id).hidden === Boolean(value)) el(id).hidden = !value
}
const set = (node, text) => {
  if (node.textContent !== String(text)) node.textContent = text
}
const sound = createSound(),
  game = new Game(sound)
const arrows = { left: '←', right: '→', up: '↑', down: '↓' }
let ready = false,
  muted = false,
  failed = false
const keys = new Set(),
  holds = new Map(),
  stick = { x: 0, y: 0, id: null }
function release() {
  keys.clear()
  holds.clear()
  document.querySelectorAll('.pressed').forEach((node) => node.classList.remove('pressed'))
  Object.assign(stick, { x: 0, y: 0, id: null })
  $('#stick span').style.transform = 'none'
}
function perform(key) {
  if (!ready) return
  if (key === 'full') {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else document.documentElement.requestFullscreen?.().catch(() => {})
    return
  }
  if (key === 'mute') {
    muted = !muted
    sound.setMuted(muted)
    $('#speaker').setAttribute('href', muted ? '#quiet' : '#sound')
    const btn = $('[data-key=mute]')
    btn.title = muted ? '打开声音（M）' : '静音（M）'
    btn.setAttribute('aria-label', btn.title)
    return
  }
  if (game.s.mode === 'menu' && !['enter', 'space', 'use'].includes(key)) return
  sound.unlock()
  if (key === 'restart') {
    if (game.s.paused) game.pause()
    game.start()
    release()
  } else if (key === 'pause') {
    release()
    game.pause()
  } else if (!game.s.paused) {
    if (key === 'enter' && game.s.mode === 'win') release()
    game.press(key)
  }
}
const mapping = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ShiftLeft: 'run',
  ShiftRight: 'run',
  Enter: 'enter',
  NumpadEnter: 'enter',
  Space: 'space',
  KeyE: 'use',
  KeyF: 'exit',
  Escape: 'pause',
  KeyP: 'pause',
  KeyM: 'mute',
}
window.addEventListener('keydown', (e) => {
  if (!ready || e.ctrlKey || e.metaKey || e.altKey) return
  const key = mapping[e.code]
  if (!key) return
  if (e.code === 'Enter' && document.activeElement?.matches('button:focus-visible') && !e.repeat) {
    e.preventDefault()
    const btn = document.activeElement
    btn.blur()
    btn.click()
    return
  }
  e.preventDefault()
  if (e.repeat) return
  if (game.s.paused && key === 'enter') return perform('pause')
  if (!game.s.paused) keys.add(key)
  perform(key)
})
window.addEventListener('keyup', (e) => keys.delete(mapping[e.code]))
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b || !ready) return
  b.blur()
  if (b.dataset.choice != null && !game.s.paused) return game.choose(Number(b.dataset.choice))
  if (b.dataset.key) perform(b.dataset.key)
})
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button[data-hold]')
  if (!b || !ready || game.s.paused) return
  e.preventDefault()
  b.setPointerCapture(e.pointerId)
  holds.set(e.pointerId, b.dataset.hold)
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  document.addEventListener(type, (e) => {
    holds.delete(e.pointerId)
    if (e.pointerId === stick.id) {
      Object.assign(stick, { x: 0, y: 0, id: null })
      $('#stick span').style.transform = 'none'
    }
  })
}
function drag(e) {
  if (stick.id !== e.pointerId) return
  const r = el('stick').getBoundingClientRect(),
    radius = r.width * 0.34
  const x = e.clientX - r.left - r.width * 0.5,
    y = e.clientY - r.top - r.height * 0.5
  const len = Math.max(radius, Math.hypot(x, y))
  stick.x = x / len
  stick.y = -y / len
  $('#stick span').style.transform = 'translate(' + stick.x * radius + 'px,' + -stick.y * radius + 'px)'
}
el('stick').onpointerdown = (e) => {
  if (stick.id !== null) return
  el('stick').setPointerCapture(e.pointerId)
  stick.id = e.pointerId
  drag(e)
}
el('stick').onpointermove = drag
window.addEventListener('blur', release)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ready && !game.s.paused) perform('pause')
})
window.addEventListener('contextmenu', (e) => e.preventDefault())
const holdButtons = [...document.querySelectorAll('button[data-hold]')]
function readInput() {
  const touch = new Set(holds.values())
  const held = (key) => keys.has(key) || touch.has(key)
  for (const btn of holdButtons) btn.classList.toggle('pressed', held(btn.dataset.hold))
  const x = held('right') - held('left') + stick.x
  let y = held('up') - held('down') + stick.y
  if (touch.has('run') && !x && !y) y = 1
  return { x, y, run: held('run') || Math.hypot(stick.x, stick.y) > 0.88, brake: held('brake') }
}

const ctx = el('radar').getContext('2d')
function radar(s) {
  const c = ctx,
    X = (x) => 144 + x * 17,
    Y = (z) => Math.max(39, Math.min(253, 188 + (z - s.z) * 10))
  function circle(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fill()
  }
  c.clearRect(0, 0, 288, 288)
  c.save()
  circle(144, 144, 138, '#0b1524da')
  c.clip()
  c.fillStyle = '#283a4d'
  for (let i = -4; i < 5; i++) {
    const y = 188 + i * 72 - ((s.z * 10) % 72)
    c.fillRect(0, y, 78, 62)
    c.fillRect(210, y, 78, 62)
  }
  c.fillStyle = '#47505a'
  c.fillRect(87, 0, 114, 288)
  c.strokeStyle = '#ffcf31'
  c.lineWidth = 5
  c.setLineDash([8, 7])
  c.beginPath()
  c.moveTo(X(s.x), 188)
  c.lineTo(X(s.target.x), Y(s.target.z))
  c.stroke()
  c.setLineDash([])
  for (const coin of s.coins) if (Math.abs(coin.z - s.z) < 12) circle(X(coin.x), Y(coin.z), 6, '#ffef89')
  circle(X(s.target.x), Y(s.target.z), 13, '#392305')
  circle(X(s.target.x), Y(s.target.z), 9, '#ffcb00')
  c.lineWidth = 6
  c.strokeStyle = '#e9ebf2'
  c.beginPath()
  c.arc(144, 144, 135, 0, 2 * Math.PI)
  c.stroke()
  c.translate(X(s.x), 188)
  c.rotate(Math.PI - s.heading)
  c.fillStyle = '#fff'
  c.strokeStyle = '#172532'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(0, -23)
  c.lineTo(16, 14)
  c.lineTo(0, 8)
  c.lineTo(-16, 14)
  c.closePath()
  c.stroke()
  c.fill()
  c.restore()
}

let keyframe = ''
const hints = {
  vendor: '跟摊主聊点儿什么？',
  square: '广场上正热闹',
  grand: '终于追上了！',
}
function refresh(s, stop) {
  const m = s.mode,
    menu = m === 'menu',
    win = m === 'win',
    playing = !menu && !win
  const walking = m === 'walk',
    driving = m === 'drive'
  document.body.dataset.mode = m
  document.body.dataset.scene = s.scene
  document.body.dataset.near = String(game.near)
  document.body.dataset.paused = String(s.paused)
  show('launch', menu)
  show('tools', !s.paused && m !== 'travel')
  show('pause', playing)
  show('hud', playing && m !== 'travel')
  show('full', document.fullscreenEnabled)
  show('radar', walking)
  show('controls', walking || driving)
  show('pedals', driving)
  show('sprint', walking && !game.near)
  show('road', driving)
  show('speech', !!s.line)
  if (s.line) {
    const [name, words] = lines[s.line]
    set($('#speech b'), name)
    set($('#speech span'), words)
  }
  set(el('station'), stop.name)
  set(el('progress'), '0' + (s.scene + 1) + ' / 05')
  const goal = {
    kick: '看准时机，把毽子踢回去',
    caught: '接住了！',
    miss: '稍等，再接一次',
    drive: '开往三里屯，遇堵及时刹车',
    jam: '下车步行去三里屯',
    dance: '跟着方向跳一段',
    ring: '爷爷又来电话了',
  }
  set(el('goal'), goal[m] || stop.goal)
  el('route').innerHTML = stops.map((_, i) => '<i class="' + (i <= s.scene ? 'done' : '') + '"></i>').join('')
  show('options', game.options.length > 0)
  if (game.options.length) {
    set($('#options strong'), hints[m])
    $('#options div').innerHTML = game.options
      .map(
        (label, i) =>
          '<button data-choice="' +
          i +
          '" class="' +
          (s.menuIndex === i ? 'selected' : '') +
          '">' +
          label +
          '</button>',
      )
      .join('')
  }
  const use = {
    talk: ['use', 'E', '继续'],
    drive: ['use', 'E', '鸣笛'],
    jam: ['exit', 'F', '下车'],
    ring: ['use', 'E', '接电话'],
    kick: ['space', '空格', '接毽子'],
    walk: game.near ? ['use', 'E', '对话'] : null,
  }[m]
  show('use', !!use)
  if (use) {
    el('use').dataset.key = use[0]
    el('use').innerHTML =
      '<kbd>' + use[1] + '</kbd>' + use[2] + '<svg class="chevron"><use href="#arrow"/></svg>'
  }
  show('timing', m === 'kick')
  if (m === 'kick') $('#timing i').style.left = game.windowStart * 100 + '%'
  show('dance', m === 'dance')
  if (m === 'dance') {
    $('#dance div').innerHTML = moves
      .map(
        (a, i) =>
          '<button data-key="' +
          a +
          '" class="' +
          (i === s.chain ? 'selected' : i < s.chain ? 'done' : '') +
          '">' +
          arrows[a] +
          '</button>',
      )
      .join('')
  }
  show('travel', m === 'travel')
  if (m === 'travel') {
    const next = stops[s.scene + 1]
    set($('#travel span'), next.area + '  /  下一站')
    set($('#travel b'), next.name)
  }
  show('overlay', s.paused || win)
  show('pauseMenu', s.paused)
  show('finish', win)
  if (s.paused) {
    el('manual').innerHTML = matchMedia('(pointer:coarse),(max-width:720px)').matches
      ? '拖动左边的摇杆移动，推到底就能跑。<br>靠近黄标点对话，按提示接毽子或开车。'
      : 'WASD 或方向键移动，按住 Shift 奔跑<br>E 对话或鸣笛，空格接毽子，F 下车<br>W 加速，S 刹车，上下选择，回车确认'
  }
  if (win) {
    let best = s.points
    try {
      best = Math.max(best, Number(localStorage.getItem('beijing-rush-best')) || 0)
      localStorage.setItem('beijing-rush-best', best)
    } catch {}
    set(
      el('summary'),
      formatTime(s.elapsed) + '　京钱 ' + s.count + '/12　得分 ' + s.points + '　最佳 ' + best,
    )
    const f = s.flags
    set(
      el('medals'),
      [
        '五站跑遍',
        f.snack && '糖葫芦到手',
        f.perfectKick && '一脚接住',
        f.goodBrake && '稳稳刹停',
        f.perfectDance && '舞步完成',
        s.count === 12 && '京钱全收集',
      ]
        .filter(Boolean)
        .join(' · '),
    )
  }
}
function draw(markers) {
  const s = game.s,
    stop = stops[s.scene]
  const stamp = [s.scene, s.mode, s.line, s.menuIndex, s.chain, s.paused, game.near].join('/')
  if (stamp !== keyframe) {
    refresh(s, stop)
    keyframe = stamp
  }
  set(el('time'), formatTime(s.elapsed))
  set(el('total'), s.count)
  const intro = s.mode === 'walk' && s.scene === 0 && !s.flags.moved && !game.near
  show('notice', s.ttl > 0 || intro)
  if (s.ttl > 0) set(el('notice'), s.notice)
  else if (intro)
    set(
      el('notice'),
      matchMedia('(pointer:coarse),(max-width:720px)').matches
        ? '向上推左边的摇杆，跟着黄标走'
        : '按 W 前进，跟着黄标走',
    )
  show('marker', s.mode === 'walk' && markers.npc)
  if (s.mode === 'walk') {
    radar(s)
    if (markers.npc) {
      const [x, y] = markers.npc
      const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
      const marker = el('marker')
      marker.style.left = clamp(x * 100, 15, 85) + '%'
      marker.style.top = clamp(y * 100, 21, 79) + '%'
      set(
        marker.firstElementChild,
        stop.person + (game.near ? ' · 对话' : '  ' + Math.round(game.dist) + ' m'),
      )
    }
  }
  if (s.mode === 'drive') {
    set(el('speed'), game.roadSpeed)
    $('#road i').style.width = s.drive * 100 + '%'
    set($('#road span'), s.drive > 0.66 ? '现在刹车！' : '前方拥堵 ' + Math.ceil((1 - s.drive) * 74) + ' m')
  }
  if (s.mode === 'kick') {
    $('#timing b').style.left = game.power * 100 + '%'
    el('timing').dataset.hit = String(game.power >= game.windowStart && game.power <= 0.997)
  }
  if (s.mode === 'dance') set($('#dance b'), '跟跳 · 按亮起的方向　' + Math.ceil(9 - s.actionTime) + ' s')
}

function problem(error) {
  console.error(error)
  ready = false
  failed = true
  show('boot', true)
  set($('#boot span'), '街景加载失败，请用支持 WebGL 2 的浏览器打开，并启用图形加速后刷新。')
  $('#boot i').hidden = true
}
async function init() {
  const canvas = el('street')
  canvas.addEventListener('webglcontextlost', () => problem('WebGL context lost'))
  const world = await createWorld(canvas)
  window.addEventListener('resize', world.resize)
  let last = performance.now()
  function frame(now) {
    if (failed) return
    const dt = Math.min((now - last) / 1000, 0.075)
    last = now
    try {
      const s = game.s
      if (!s.paused) game.update(dt, readInput())
      sound.move(s.speed, s.scene === 2)
      const markers = world.render(s)
      draw(markers)
      if (!ready) {
        show('boot', false)
        ready = true
      }
      requestAnimationFrame(frame)
    } catch (error) {
      problem(error)
    }
  }
  requestAnimationFrame(frame)
}
init().catch(problem)
