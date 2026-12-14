import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, kickDuration, moves, stops } from '../src/level.js'

// Run the public input loop at 60 Hz, without a renderer or a browser audio device.
const dt = 1 / 60
function setup() {
  const events = { say: [], fx: [], scene: [], pause: [] }
  const sound = { stopVoice() {} }
  for (const name of Object.keys(events)) sound[name] = (value) => events[name].push(value)
  const game = new Game(sound)
  return { game, events }
}

function advance(game, seconds, input) {
  for (let i = 0; i < Math.ceil(seconds / dt); i++) game.update(dt, input)
}

function until(game, done, input = () => ({})) {
  for (let i = 0; i < 15 / dt && !done(); i++) game.update(dt, input())
  assert.ok(done(), 'Timed out at ' + stops[game.s.scene].name + ' / ' + game.s.mode)
}

function waitFor(game, mode) {
  until(game, () => game.s.mode === mode)
}

function skipTalk(game) {
  assert.equal(game.s.mode, 'talk')
  for (let i = 0; i < 8 && game.s.mode === 'talk'; i++) game.press('enter')
  assert.notEqual(game.s.mode, 'talk')
}

function meet(game, collect = false) {
  waitFor(game, 'walk')
  const { s } = game
  const runTo = (x, z) => {
    const distance = () => Math.hypot(x - s.x, z - s.z)
    until(
      game,
      () => distance() < 0.1,
      () => ({
        x: (x - s.x) / distance(),
        y: (s.z - z) / distance(),
        run: true,
      }),
    )
  }
  if (collect) {
    for (const coin of s.coins) runTo(coin.x, coin.z)
    assert.equal(s.coins.length, 0)
  }
  runTo(s.target.x, s.target.z + 1)
  assert.ok(game.near)
  game.press('use')
}

function reachKick(game) {
  game.press('enter')
  skipTalk(game)
  meet(game)
  game.press('use')
  skipTalk(game)
  meet(game)
  skipTalk(game)
  assert.equal(game.s.mode, 'kick')
}

function reachDrive(game) {
  reachKick(game)
  advance(game, kickDuration * 0.8)
  game.press('space')
  waitFor(game, 'talk')
  skipTalk(game)
  waitFor(game, 'talk')
  skipTalk(game)
  assert.equal(game.s.mode, 'drive')
}

function steadyStop(game) {
  const before = game.s.points
  until(
    game,
    () => game.s.drive >= 0.72,
    () => ({ y: 1 }),
  )
  assert.ok(game.roadSpeed > 0)
  until(
    game,
    () => game.s.mode === 'jam',
    () => ({ brake: true }),
  )
  assert.equal(game.roadSpeed, 0)
  assert.equal(game.s.flags.goodBrake, true)
  assert.equal(game.s.points, before + 100)
  advance(game, 0.4, { brake: true })
  assert.equal(game.s.points, before + 100)
}

test('完整路线：收齐京钱、吃糖葫芦、满分踢毽和跳舞、听完对白并重新开局', () => {
  const { game, events } = setup()
  game.press('enter')
  waitFor(game, 'walk')
  // Give both street lines time to play before approaching the vendor.
  advance(game, 1.7, { y: 1, run: true })
  advance(game, 5)
  meet(game, true)
  const { s } = game
  assert.equal(s.mode, 'vendor')
  const beforeSnack = s.points
  game.press('down')
  game.press('use')
  waitFor(game, 'vendor')
  assert.equal(s.flags.snack, true)
  assert.equal(s.points, beforeSnack + 50)
  assert.equal(game.options.length, 1)
  game.press('use')
  meet(game, true)
  waitFor(game, 'kick')
  const beforeKick = s.points
  advance(game, kickDuration * 0.8)
  game.press('space')
  assert.equal(s.flags.perfectKick, true)
  assert.equal(s.points, beforeKick + 150)
  waitFor(game, 'drive')
  steadyStop(game)
  until(game, () => s.line === 0)
  game.press('exit')
  meet(game, true)
  assert.equal(s.mode, 'square')
  game.press('down')
  game.press('enter')
  assert.equal(s.mode, 'dance')
  const beforeDance = s.points
  for (const key of moves) game.press(key)
  assert.equal(s.flags.perfectDance, true)
  assert.equal(s.points, beforeDance + 90)
  assert.equal(game.options.length, 1)
  game.press('enter')
  waitFor(game, 'ring')
  game.press('use')
  meet(game, true)
  waitFor(game, 'grand')
  game.press('use')
  waitFor(game, 'win')
  assert.deepEqual(events.scene, [0, 1, 2, 3, 4])
  assert.deepEqual(
    [...new Set(events.say)].sort((a, b) => a - b),
    Array.from({ length: 20 }, (_, i) => i + 1),
  )
  assert.equal(s.count, 12)
  assert.equal(events.fx.filter((fx) => fx === 'collect').length, 12)
  const earned = 4 * 100 + 12 * 25 + 50 + 150 + 100 + 90
  assert.equal(s.points, earned + 500 + Math.max(0, 150 - Math.floor(s.elapsed)))
  assert.equal(events.fx.at(-1), 'win')
  game.press('enter')
  assert.equal(game.s.scene, 0)
  assert.equal(game.s.line, 1)
  assert.equal(game.s.count, 0)
  assert.equal(game.s.points, 0)
  assert.deepEqual(game.s.flags, {})
})

test('主线可跳过支线和追问，未主动刹车也能下车，到鸟巢交钥匙', () => {
  const { game, events } = setup()
  reachDrive(game)
  const { s } = game
  const points = s.points
  game.press('use')
  assert.equal(events.fx.at(-1), 'horn')
  until(
    game,
    () => s.mode === 'jam',
    () => ({ y: 1 }),
  )
  assert.equal(s.points, points)
  assert.ok(!s.flags.goodBrake)
  assert.equal(game.roadSpeed, 0)
  assert.equal(s.line, 11)
  game.press('enter')
  meet(game)
  game.press('use')
  skipTalk(game)
  assert.equal(s.mode, 'ring')
  game.press('use')
  skipTalk(game)
  meet(game)
  skipTalk(game)
  game.press('up')
  game.press('use')
  skipTalk(game)
  assert.equal(s.mode, 'win')
  assert.ok(!s.flags.snack && !s.flags.danced)
  assert.deepEqual(events.say.slice(-3), [14, 17, 18])
})

test('天坛踢毽：抢按和超时后均可重试，放宽窗口但不重复得分', () => {
  const { game, events } = setup()
  reachKick(game)
  const { s } = game
  const initial = game.windowStart
  const score = s.points
  game.press('space')
  assert.equal(s.mode, 'miss')
  game.press('space')
  assert.equal(s.errors, 1)
  waitFor(game, 'kick')
  assert.ok(game.windowStart < initial)
  waitFor(game, 'miss')
  assert.equal(s.errors, 2)
  assert.equal(s.points, score)
  assert.equal(s.shuttle, null)
  assert.equal(events.fx.filter((fx) => fx === 'miss').length, 2)
  waitFor(game, 'kick')
  advance(game, (kickDuration * (initial + game.windowStart)) / 2)
  assert.ok(game.power < initial)
  game.press('space')
  game.press('space')
  assert.equal(s.mode, 'caught')
  assert.equal(s.points, score + 80)
  assert.equal(s.flags.perfectKick, false)
  waitFor(game, 'drive')
})

test('东三环提前刹车不结束行程，继续行驶可刹停得分，舞步超时能问路', () => {
  const { game, events } = setup()
  reachDrive(game)
  const { s } = game
  const score = s.points
  advance(game, 1.2, { y: 1, x: 1 })
  advance(game, 1, { y: -1 })
  assert.equal(events.fx.at(-1), 'brake')
  assert.equal(game.roadSpeed, 0)
  assert.equal(s.mode, 'drive')
  assert.equal(s.points, score)
  steadyStop(game)
  game.press('use')
  meet(game)
  game.press('down')
  game.press('enter')
  const beforeDance = s.points
  game.press('down')
  assert.equal(s.chain, 0)
  assert.equal(s.points, beforeDance)
  game.press(moves[0])
  const partial = s.points
  assert.equal(partial, beforeDance + 15)
  advance(game, 9.2)
  assert.equal(s.mode, 'square')
  assert.ok(!s.flags.perfectDance)
  assert.equal(s.points, partial)
  game.press('use')
  waitFor(game, 'ring')
})

test('暂停冻结对白、计时、踢毽和操作，恢复后保留出脚机会', () => {
  const { game, events } = setup()
  function checkPause() {
    game.press('pause')
    assert.ok(game.s.paused)
    const snapshot = structuredClone(game.s)
    advance(game, 10, { x: 1, y: 1, run: true })
    game.press('use')
    assert.deepEqual(game.s, snapshot)
    game.press('pause')
    assert.ok(!game.s.paused)
  }
  game.press('pause')
  assert.equal(game.s.paused, false)
  game.press('enter')
  checkPause()
  skipTalk(game)
  game.press('use')
  assert.equal(game.s.mode, 'walk')
  assert.equal(events.fx.at(-1), 'hint')
  meet(game)
  checkPause()
  game.press('use')
  skipTalk(game)
  meet(game)
  skipTalk(game)
  advance(game, 0.8 * kickDuration)
  checkPause()
  game.press('use')
  assert.equal(game.s.mode, 'caught')
  assert.deepEqual(events.pause, [true, false, true, false, true, false])
})
