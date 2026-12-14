// Browser-local score and Foley. Only the twenty spoken lines are recordings.
import v01 from '../assets/audio/01.mp3'
import v02 from '../assets/audio/02.mp3'
import v03 from '../assets/audio/03.mp3'
import v04 from '../assets/audio/04.mp3'
import v05 from '../assets/audio/05.mp3'
import v06 from '../assets/audio/06.mp3'
import v07 from '../assets/audio/07.mp3'
import v08 from '../assets/audio/08.mp3'
import v09 from '../assets/audio/09.mp3'
import v10 from '../assets/audio/10.mp3'
import v11 from '../assets/audio/11.mp3'
import v12 from '../assets/audio/12.mp3'
import v13 from '../assets/audio/13.mp3'
import v14 from '../assets/audio/14.mp3'
import v15 from '../assets/audio/15.mp3'
import v16 from '../assets/audio/16.mp3'
import v17 from '../assets/audio/17.mp3'
import v18 from '../assets/audio/18.mp3'
import v19 from '../assets/audio/19.mp3'
import v20 from '../assets/audio/20.mp3'

const voices = [
  null,
  v01,
  v02,
  v03,
  v04,
  v05,
  v06,
  v07,
  v08,
  v09,
  v10,
  v11,
  v12,
  v13,
  v14,
  v15,
  v16,
  v17,
  v18,
  v19,
  v20,
]
const frequency = (note) => 440 * 2 ** ((note - 69) / 12)

// One bar per row. Each note is [sixteenth, MIDI pitch]. Let the rests breathe.
const melody = [
  [
    [0, 67],
    [3, 70],
    [4, 72],
    [6, 74],
    [10, 77],
    [12, 74],
  ],
  [
    [2, 72],
    [5, 70],
    [7, 67],
    [10, 62],
  ],
  [
    [0, 65],
    [3, 67],
    [6, 70],
    [8, 72],
    [11, 74],
    [14, 70],
  ],
  [
    [0, 67],
    [5, 62],
    [8, 67],
  ],
  [
    [0, 74],
    [2, 77],
    [3, 79],
    [8, 82],
    [11, 79],
    [14, 77],
  ],
  [
    [1, 74],
    [4, 72],
    [7, 70],
    [10, 67],
  ],
  [
    [0, 65],
    [2, 67],
    [6, 70],
    [8, 72],
    [10, 77],
    [12, 74],
  ],
  [
    [0, 70],
    [2, 67],
    [7, 62],
    [10, 67],
  ],
]

export function createSound() {
  let ctx, master, score, foley, engine, motor, noise, string
  let area = 0,
    muted = false,
    paused = false,
    line,
    serial = 0
  let step = 0,
    nextBeat = 0,
    nextFoot = 0,
    previousSpeed = -1,
    timer
  const cache = new Map()
  const bus = (level, destination = master) => {
    const gain = ctx.createGain()
    gain.gain.value = level
    gain.connect(destination)
    return gain
  }
  const fade = (param, target, seconds) => {
    param.cancelScheduledValues(ctx.currentTime)
    param.setTargetAtTime(target, ctx.currentTime, seconds)
  }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    if (!ctx) {
      try {
        ctx = new Audio()
      } catch {
        return
      }
      master = bus(muted ? 0 : 0.88, ctx.destination)
      score = bus(0.65)
      foley = bus(0.72)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      // Attack-rich upper partials for a short, bright plucked string.
      string = ctx.createPeriodicWave(
        new Float32Array(8),
        Float32Array.of(0, 1, 0.48, 0.22, -0.17, 0.1, -0.07, 0.04),
      )
      engine = bus(0, foley)
      motor = ctx.createOscillator()
      motor.type = 'triangle'
      motor.frequency.value = 60
      motor.connect(engine)
      motor.start()
      timer = setInterval(schedule, 55)
      nextBeat = ctx.currentTime + 0.07
    }
    if (!paused && ctx.state !== 'running') ctx.resume().catch(() => {})
  }

  function setMuted(value) {
    muted = !!value
    if (ctx) fade(master.gain, muted ? 0 : 0.88, 0.015)
  }

  function pause(value) {
    paused = !!value
    if (!ctx) return
    if (paused) ctx.suspend().catch(() => {})
    else unlock()
  }

  function scene(index) {
    area = index
    if (!ctx) return
    previousSpeed = -1
    fade(engine.gain, 0, 0.04)
    nextFoot = ctx.currentTime
  }

  function stopVoice() {
    serial++
    if (!line) return
    fade(line.gain.gain, 0, 0.006)
    line.source.stop(ctx.currentTime + 0.03)
    line = undefined
    fade(score.gain, 0.65, 0.12)
  }

  async function say(id) {
    stopVoice()
    if (!ctx || !voices[id]) return
    const request = serial
    try {
      if (!cache.has(id)) {
        // Decode the embedded MP3 in memory, including when run via file://.
        const base64 = voices[id].split(',')[1]
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
        cache.set(id, ctx.decodeAudioData(bytes.buffer))
      }
      const buffer = await cache.get(id)
      if (request !== serial) return
      const source = ctx.createBufferSource()
      source.buffer = buffer
      const gain = bus(1)
      source.connect(gain)
      line = { source, gain }
      fade(score.gain, 0.19, 0.025)
      source.onended = () => {
        gain.disconnect()
        if (request !== serial) return
        line = undefined
        fade(score.gain, 0.65, 0.16)
      }
      source.start()
    } catch {
      // Codec support is optional. The game still supplies subtitles.
      cache.delete(id)
    }
  }

  function envelope(source, target, t, duration, volume, attack) {
    const node = bus(0, target)
    node.gain.setValueAtTime(0, t)
    node.gain.linearRampToValueAtTime(volume, t + attack)
    node.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    source.connect(node)
  }

  function tone(output, t, hz, length, volume, type = 'sine', end = hz, attack = 0.005) {
    const osc = ctx.createOscillator()
    if (type === 'string') osc.setPeriodicWave(string)
    else osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length * 0.48)
    envelope(osc, output, t, length, volume, attack)
    osc.start(t)
    osc.stop(t + length)
  }

  function puff(output, t, hz, length, volume, end = hz) {
    const source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + length)
    filter.Q.value = 0.85
    source.connect(filter)
    envelope(filter, output, t, length, volume, 0.003)
    source.start(t, Math.random() * 0.36, length)
  }

  function beat(t, i) {
    const bar = (i >> 4) % 8
    const slot = i % 16
    const dance = area === 3
    const bass = frequency([31, 39, 41, 31, 43, 39, 41, 31][bar])
    const note = melody[bar].find(([at]) => at === slot)
    if (note) {
      const f = frequency(note[1])
      tone(score, t, f * 1.035, 0.54, 0.086, 'string', f)
      tone(score, t + 0.005, f * 2, 0.13, 0.028)
      tone(score, t + 0.205, f, 0.38, 0.021, 'string')
      puff(score, t, 1750, 0.065, 0.03)
    }
    if (slot === 0 || slot === 6 || slot === 10) {
      tone(score, t + 0.015, slot === 6 ? bass * 1.5 : bass, 0.81, 0.108, 'triangle')
    }
    if (dance ? slot % 4 === 0 : [0, 6, 11].includes(slot)) {
      tone(score, t, 178, 0.26, 0.19, 'sine', 47, 0.002)
      puff(score, t, 630, 0.064, 0.1)
    }
    if (slot % 8 === 4) {
      tone(score, t, 1030, 0.088, 0.06, 'triangle', 686)
      puff(score, t, 1990, 0.195, 0.09)
      if (bar % 2) tone(score, t + 0.044, 1300, 0.058, 0.043, 'triangle', 950)
    }
    if (slot % 2 === 0) puff(score, t, 6900, slot === 14 ? 0.17 : 0.076, slot % 4 ? 0.044 : 0.027)
  }

  function schedule() {
    if (!ctx || paused || ctx.state !== 'running') return
    const t = ctx.currentTime
    if (nextBeat < t) nextBeat = t + 0.01
    const dt = 15 / ([112, 106, 114, 122, 112][area] || 112)
    while (nextBeat < t + 0.15) {
      if (!muted) beat(nextBeat + (step % 2 ? dt * 0.07 : 0), step)
      nextBeat += dt
      step = (step + 1) % 128
    }
  }

  function fx(name) {
    if (!ctx || paused || muted) return
    const t = ctx.currentTime
    const notes = (pitches, spacing = 0.082, volume = 0.137, length = 0.39) =>
      pitches.forEach((pitch, j) => tone(foley, t + j * spacing, frequency(pitch), length, volume, 'string'))
    switch (name) {
      case 'tap':
        puff(foley, t, 2300, 0.058, 0.17)
        tone(foley, t, 560, 0.074, 0.1, 'sine', 360)
        break
      case 'call':
        notes([76, 81, 88, 81], 0.09, 0.125, 0.22)
        break
      case 'start':
        notes([55, 62, 67, 70, 74], 0.071, 0.14, 0.47)
        break
      case 'collect':
        notes([74, 82, 86], 0.067)
        break
      case 'kick':
        puff(foley, t, 1930, 0.12, 0.27, 600)
        tone(foley, t, 373, 0.108, 0.18, 'triangle', 174)
        notes([79, 86], 0.074, 0.095)
        break
      case 'miss':
        notes([62, 58, 55], 0.08, 0.125, 0.21)
        break
      case 'win':
        notes([55, 62, 67, 70, 74, 79, 82, 86], 0.085, 0.16, 0.91)
        for (const pitch of [67, 74, 79]) tone(foley, t + 0.74, frequency(pitch), 1.6, 0.1)
        puff(foley, t + 0.73, 5400, 0.48, 0.108)
        break
      case 'brake':
        tone(foley, t, 910, 0.46, 0.091, 'triangle', 377, 0.03)
        puff(foley, t, 1930, 0.54, 0.186, 490)
        break
      case 'go':
        notes([67, 74, 79], 0.049, 0.12)
        break
      case 'turn':
        notes([70, 74], 0.05, 0.095, 0.22)
        break
      case 'hint':
        notes([74, 79], 0.12, 0.107, 0.44)
        break
      case 'horn':
        for (const hz of [350, 440]) tone(foley, t, hz, 0.37, 0.116, 'string', hz * 0.97, 0.024)
        break
    }
  }

  function move(speed, driving) {
    if (!ctx || paused) return
    const t = ctx.currentTime
    const v = Math.min(35, Math.abs(Number(speed) || 0))
    const rpm = driving ? Math.round(v * 2) : -1
    if (rpm !== previousSpeed) {
      fade(motor.frequency, 58 + v * 4.6, 0.09)
      fade(engine.gain, driving ? 0.042 + Math.min(0.048, v * 0.003) : 0, 0.055)
      previousSpeed = rpm
    }
    if (muted || driving || v < 0.25 || nextFoot > t) return
    const fast = v > 2.5
    puff(foley, t, fast ? 1360 : 920, 0.097, fast ? 0.094 : 0.063, 390)
    tone(foley, t, 147 + Math.random() * 27, 0.113, fast ? 0.078 : 0.055, 'sine', 58)
    nextFoot = t + Math.max(0.25, 0.53 - 0.052 * v)
  }

  function dispose() {
    clearInterval(timer)
    stopVoice()
    cache.clear()
    ctx?.close().catch(() => {})
    ctx = undefined
  }

  return { unlock, setMuted, pause, scene, say, stopVoice, fx, move, dispose }
}
