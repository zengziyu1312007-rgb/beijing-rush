import { lines } from './dialogue.js'

// Coordinates are in metres. Walking towards a landmark means decreasing z.
export const stops = [
  {
    name: '前门大街',
    area: '东城',
    goal: '找糖葫芦摊主打听爷爷',
    person: '摊主',
    start: [0, 26],
    to: [2.52, 3.46],
    coins: [
      [-1.3, 21],
      [1.4, 15.8],
      [0.4, 9.2],
    ],
  },
  {
    name: '天坛公园',
    area: '东城',
    goal: '找踢毽子的大妈问路',
    person: '踢毽大妈',
    start: [-0.61, 19.25],
    to: [1.05, 1.96],
    coins: [
      [0.15, 15.2],
      [-1.7, 11],
      [1, 6.6],
    ],
  },
  {
    name: '东三环',
    area: '朝阳',
    goal: '打车去三里屯',
    person: '三里屯',
    start: [0, 0],
    to: [0, 0],
    coins: [],
  },
  {
    name: '三里屯',
    area: '朝阳',
    goal: '去广场打听蓝褂儿大爷',
    person: '领舞姑娘',
    start: [-0.82, 20.2],
    to: [0.67, 4.26],
    coins: [
      [1.18, 16.8],
      [-1, 12.6],
      [1.8, 8.5],
    ],
  },
  {
    name: '鸟巢',
    area: '朝阳',
    goal: '追上爷爷，交出钥匙',
    person: '爷爷',
    start: [-1.04, 20.5],
    to: [0.59, 6.18],
    coins: [
      [-0.55, 17],
      [1.84, 13.4],
      [-0.9, 9.7],
    ],
  },
]
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const lerp = (a, b, t) => a + (b - a) * t
const distance = (s, o) => Math.hypot(o.x - s.x, o.z - s.z)
const roadLength = 74
export const moves = ['left', 'right', 'up', 'left', 'up', 'right']
export const kickDuration = 1.85
export function formatTime(n) {
  const v = Math.floor(n)
  return [Math.floor(v / 60), v % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

export class Game {
  constructor(sound) {
    this.audio = sound
    this.reset()
  }
  reset() {
    this.audio.stopVoice()
    this.s = {
      scene: 0,
      t: 0,
      time: 0,
      elapsed: 0,
      actionTime: 0,
      points: 0,
      count: 0,
      mode: 'menu',
      flags: {},
      line: 0,
      notice: '',
      ttl: 0,
      chain: 0,
      errors: 0,
      menuIndex: 0,
      braking: false,
      drive: 0,
      heading: Math.PI,
      kick: 0,
      shuttle: null,
      action: 'menu',
      run: false,
      speed: 0,
      paused: false,
      coins: [],
    }
    this.place(0)
    this.s.coins = []
    this.mode('menu', 'menu')
  }
  place(i) {
    const s = this.s,
      l = stops[i]
    Object.assign(s, {
      scene: i,
      time: 0,
      x: l.start[0],
      z: l.start[1],
      heading: Math.PI,
      speed: 0,
      run: false,
      braking: false,
      drive: 0,
      kick: 0,
      shuttle: null,
      noteTime: 0,
      notice: '',
      ttl: 0,
      target: { x: l.to[0], z: l.to[1] },
      coins: l.coins.map(([x, z], id) => ({ x, z, id })),
      line: 0,
    })
    this.mode('walk')
  }
  mode(mode, action = 'idle') {
    Object.assign(this.s, { mode, action, actionTime: 0, menuIndex: 0, run: false, speed: 0 })
  }
  get dist() {
    return distance(this.s, this.s.target)
  }
  get near() {
    return this.s.mode === 'walk' && this.dist < 2.76
  }
  get windowStart() {
    return Math.max(0.47, 0.725 - 0.085 * this.s.errors)
  }
  get power() {
    return clamp(this.s.actionTime / kickDuration)
  }
  get roadSpeed() {
    return Math.round(this.s.speed * 3.6)
  }
  get options() {
    const s = this.s
    switch (s.mode) {
      case 'vendor':
        return s.flags.snack ? ['问问蓝褂儿大爷去哪了'] : ['打听爷爷', '先来串糖葫芦']
      case 'square':
        return s.flags.danced ? ['打听爷爷'] : ['打听爷爷', '跟大伙儿跳一段']
      case 'grand':
        return ['您怎么来的？', '爷爷，快拿好钥匙！']
      default:
        return []
    }
  }
  toast(text, ms = 1.6) {
    this.s.notice = text
    this.s.ttl = ms
  }
  talk(ids, after, action = 'talk') {
    this.mode('talk', action)
    this.queue = [...ids]
    this.after = after
    this.nextLine()
  }
  nextLine() {
    const s = this.s
    this.audio.stopVoice()
    s.line = this.queue.shift() || 0
    if (s.line) {
      this.audio.say(s.line)
      s.remaining = lines[s.line][2] + 0.16
    } else this.after()
  }
  background(id) {
    this.audio.stopVoice()
    this.s.line = id
    this.s.remaining = lines[id][2] + 0.12
    this.audio.say(id)
  }
  start() {
    this.reset()
    this.place(0)
    this.audio.scene(0)
    this.audio.fx('call')
    this.talk([1, 2], () => this.mode('walk'), 'call')
  }
  finish() {
    this.mode('win', 'win')
    const s = this.s
    s.points += 500 + Math.max(0, 150 - Math.floor(s.elapsed))
    this.audio.fx('win')
  }
  travel() {
    const s = this.s
    s.points += 100
    s.line = 0
    s.ttl = 0
    this.audio.stopVoice()
    this.mode('travel')
    this.audio.fx('go')
  }
  arrive() {
    const i = this.s.scene + 1
    this.place(i)
    this.audio.scene(i)
    if (i === 2) this.talk([9, 10], () => this.mode('drive'))
  }
  pause() {
    const s = this.s
    if (s.mode === 'win' || s.mode === 'menu') return
    s.paused = !s.paused
    this.audio.pause(s.paused)
  }
  trigger() {
    const s = this.s
    this.audio.stopVoice()
    s.line = 0
    s.ttl = 0
    this.audio.fx('tap')
    switch (s.scene) {
      case 0:
        this.mode('vendor', 'talk')
        break
      case 1:
        s.x = -0.61
        s.z = 4.02
        s.heading = Math.PI - 0.67
        this.talk([6], () => this.mode('kick', 'kick'))
        break
      case 3:
        this.mode('square', 'talk')
        break
      case 4:
        this.talk([14], () => this.mode('grand', 'talk'))
        break
    }
  }
  choose(index) {
    if (!this.options[index]) return
    const s = this.s
    this.audio.fx('tap')
    if (s.mode === 'vendor') {
      if (index === 1) {
        s.flags.snack = true
        s.points += 50
        this.toast('冰糖葫芦到手  +50', 3.5)
        this.talk([3], () => this.mode('vendor', 'talk'))
      } else this.talk([4, 5], () => this.travel())
    } else if (s.mode === 'square') {
      if (index === 1) {
        s.flags.danced = true
        s.chain = 0
        this.mode('dance', 'dance')
        this.audio.fx('start')
      } else
        this.talk([12], () => {
          this.mode('ring')
          this.audio.fx('call')
        })
    } else if (s.mode === 'grand') {
      const ending = () => this.talk([17, 18], () => this.finish(), 'win')
      if (index === 1) ending()
      else this.talk([15, 16], ending)
    }
  }
  press(key) {
    const s = this.s
    if (key === 'pause') {
      this.pause()
      return
    }
    if (s.paused) return
    const confirm = ['use', 'space', 'enter'].includes(key)
    if (s.mode === 'menu' || s.mode === 'win') {
      if (confirm) this.start()
      return
    }
    if (s.mode === 'dance') {
      if (!['left', 'right', 'up', 'down'].includes(key)) return
      if (key === moves[s.chain]) {
        s.chain++
        s.points += 15
        this.audio.fx('kick')
        if (s.chain === moves.length) {
          s.flags.perfectDance = true
          this.mode('square', 'talk')
          this.toast('舞步完成  +90')
        }
      } else {
        this.audio.fx('miss')
        this.toast('看准亮起的方向', 0.7)
      }
      return
    }
    if (this.options.length) {
      if (key === 'up' || key === 'down') {
        s.menuIndex = (s.menuIndex + 1) % this.options.length
        this.audio.fx('turn')
      }
      if (confirm) this.choose(s.menuIndex)
      return
    }
    if (s.mode === 'talk' && confirm) {
      this.nextLine()
      return
    }
    if (s.mode === 'walk' && confirm) {
      if (this.near) this.trigger()
      else {
        this.toast('再靠近一点儿')
        this.audio.fx('hint')
      }
      return
    }
    if (s.mode === 'kick' && confirm) {
      if (this.power >= this.windowStart && this.power <= 0.997) {
        s.flags.perfectKick = s.errors === 0
        s.points += s.flags.perfectKick ? 150 : 80
        this.mode('caught', 'kick')
        s.kick = 0.94
        this.audio.fx('kick')
        this.toast(s.flags.perfectKick ? '一脚接住  +150' : '好脚法！  +80', 1.3)
      } else this.miss()
      return
    }
    if (s.mode === 'drive' && key === 'use') {
      this.audio.fx('horn')
      this.toast('师傅，劳驾快点儿！')
    }
    if (s.mode === 'jam' && (confirm || key === 'exit')) this.travel()
    if (s.mode === 'ring' && confirm) this.talk([13], () => this.travel(), 'call')
  }
  miss() {
    const s = this.s
    s.errors++
    s.shuttle = null
    this.mode('miss', 'kick')
    this.audio.fx('miss')
    this.toast(s.errors < 2 ? '差一点儿，再来！' : '再试试，绿区变宽了', 1.08)
  }
  walk(dt, input) {
    const s = this.s,
      i = s.scene,
      l = stops[i]
    let { x = 0, y = 0 } = input
    const m = Math.hypot(x, y)
    if (m > 1) {
      x /= m
      y /= m
    }
    const speed = input.run ? 5.2 : 2.82
    const oldX = s.x,
      oldZ = s.z
    s.z = clamp(s.z - y * dt * speed, l.to[1] + 0.75, l.start[1] + 0.5)
    s.x = clamp(s.x + x * dt * speed, -3, i === 0 && s.z < 4.5 ? 2.7 : 3)
    if (m > 0.02) {
      s.flags.moved = true
      let a = Math.atan2(x, -y) - s.heading
      s.heading += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 14)
    }
    s.speed = Math.hypot(s.x - oldX, s.z - oldZ) / dt
    s.run = s.speed > 3.3
    s.action = s.speed > 0.15 ? 'walk' : 'idle'
    s.coins = s.coins.filter((c) => {
      if (distance(s, c) > 0.84) return true
      s.count++
      s.points += 25
      this.audio.fx('collect')
      this.toast('京钱  +25', 0.77)
      return false
    })
    if (i === 0) {
      if (s.z < 18 && !s.flags.street) {
        s.flags.street = true
        this.background(19)
      }
      if (s.z < 9 && !s.flags.hawker) {
        s.flags.hawker = true
        this.background(3)
      }
      if (this.near && s.line === 19) {
        this.audio.stopVoice()
        s.line = 0
      }
    }
    if (m > 0.2 && s.speed < 0.12 && !this.near && s.z < l.to[1] + 0.8)
      this.toast(s.x < s.target.x ? '往右边找找' : '往左边找找', 0.55)
  }
  drive(dt, input) {
    const s = this.s
    const brake = input.y < -0.12 || input.brake
    const prev = s.speed
    s.speed = clamp(prev + dt * (brake ? -24 : input.y > 0.08 ? 8.3 * input.y : -3.5), 0, 14.45)
    s.x = clamp(s.x + input.x * dt * 2.6, -1.82, 1.82)
    if (brake && !s.braking && prev > 1) this.audio.fx('brake')
    s.braking = brake
    s.drive = clamp(s.drive + (dt * s.speed) / roadLength)
    if (s.drive > 0.59 && !s.flags.honk) {
      s.flags.honk = true
      this.audio.fx('horn')
    }
    if (brake && s.drive >= 0.66 && s.drive < 0.99 && s.speed <= 0.2) {
      s.flags.goodBrake = true
      s.points += 100
    } else if (s.drive < 1) return
    s.drive = 1
    s.braking = true
    this.mode('jam')
    this.audio.fx('brake')
    this.toast(s.flags.goodBrake ? '稳稳刹停  +100' : '堵死了，师傅帮你踩了刹车', 2.4)
    this.background(11)
  }
  update(dt, input = {}) {
    const s = this.s
    if (s.paused || dt <= 0) return
    s.t += dt
    s.time += dt
    s.actionTime += dt
    s.ttl = Math.max(0, s.ttl - dt)
    if (s.mode === 'menu' || s.mode === 'win') return
    s.elapsed += dt
    if (s.line) {
      s.remaining -= dt
      if (s.remaining <= 0) {
        if (s.mode === 'talk') this.nextLine()
        else if (s.line === 19 && !s.flags.hawker) this.background(20)
        else s.line = 0
      }
    }
    switch (s.mode) {
      case 'walk':
        this.walk(dt, input)
        break
      case 'drive':
        this.drive(dt, { x: input.x || 0, y: input.y || 0, brake: input.brake })
        break
      case 'travel':
        if (s.actionTime > 0.9) this.arrive()
        break
      case 'kick': {
        const p = clamp(this.power / 0.92)
        s.shuttle = [lerp(0.77, -0.16, p), 0.66 + 5.35 * p * (1 - p), lerp(2.56, 3.53, p)]
        if (this.power >= 1) this.miss()
        break
      }
      case 'miss':
        if (s.actionTime >= 1.1) this.mode('kick', 'kick')
        break
      case 'caught': {
        const p = clamp(s.actionTime / 0.97)
        s.kick = clamp(1 - (s.actionTime - 0.14) * 3.2)
        s.shuttle = [lerp(-0.16, -2.08, p), 0.66 + 6.4 * p * (1 - p), lerp(3.53, 1.4, p)]
        if (p === 1) {
          s.shuttle = null
          s.kick = 0
          this.talk([7, 8], () => this.travel())
        }
        break
      }
      case 'dance':
        if (s.actionTime > 9) {
          this.toast('好身手，歇会儿吧！')
          this.mode('square', 'talk')
        }
        break
    }
  }
}
