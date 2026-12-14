import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  bank,
  tex,
  shadow,
  box,
  mat,
  lit,
  place,
  ball,
  V,
  rng,
  clip,
  mix,
  ss,
  PI,
  TAU,
  sin,
  cos,
} from './lib.js'
const font = '"PingFang SC", "Helvetica Neue",sans-serif'
const roadSign = (name, english, arrow) =>
  tex(1024, 416, (c, w, h) => {
    c.fillStyle = '#00549c'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 8
    c.strokeStyle = 'white'
    c.strokeRect(12, 12, w - 24, h - 24)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fff'
    c.font = '700 152px ' + font
    c.fillText(name, w * 0.6, 157, 700)
    c.font = '600 54px ' + font
    c.fillText(english, w * 0.6, 307, 685)
    c.font = '700 224px sans-serif'
    c.fillText(arrow, 157, 205)
  })
const badge = (caption, ink = '#fff', back = '#0e368d', size = 96) =>
  tex(512, 146, (c, w, h) => {
    c.fillStyle = back
    c.fillRect(0, 0, w, h)
    c.fillStyle = c.strokeStyle = ink
    c.lineWidth = 5
    c.strokeRect(8, 8, w - 16, h - 16)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + size + 'px ' + font
    c.fillText(caption, 256, 80, 467)
  })
const redLamp = 0xff2724,
  cream = 0xffe7bb
function flat(map, props = {}) {
  return new T.MeshBasicMaterial({ map, ...props })
}
function decal(p, x, y, z, w, h, m, a = 0) {
  const obj = place(p, new T.Mesh(new T.PlaneGeometry(w, h), m), x, y, z)
  obj.rotation.y = a
  return obj
}
const lightTex = tex(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [u, a] of [
    [0, 1],
    [0.12, 0.63],
    [0.24, 0.28],
    [0.52, 0.09],
    [1, 0],
  ])
    g.addColorStop(u, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const flare = (c, opacity = 1) =>
  flat(lightTex, { color: c, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
const black = flat(lightTex, { color: 0x040916, transparent: true, opacity: 0.99, depthWrite: false })
function carDecals(p, len, tailH, whiteHead, redGlow, redWash, plate, dir) {
  if (plate) {
    decal(p, 0, 0.603, len + 0.018, 0.529, 0.156, plate)
    decal(p, 0, 0.6, -len - 0.016, 0.507, 0.151, plate, PI)
  }
  let sh = decal(p, 0, 0.013, 0, 4.92, 10.22, black)
  sh.rotation.x = -PI / 2
  for (const s of [-1, 1]) {
    const x = 0.69 * s
    const glow = decal(p, x, tailH, len + 0.021, 1.14, 0.67, redGlow)
    let spill = decal(p, x, 0.021, len + 0.25, 1.34, 3.08, redWash)
    spill.rotation.x = -PI / 2
    if (whiteHead) {
      const lamp = decal(p, x, tailH - 0.17, -len - 0.053, 1.62, 1.13, whiteHead, PI)
      let cone = decal(p, x, 0.021, -len - 0.51, 2.75, 4.02, whiteHead)
      cone.rotation.x = -PI / 2
    }
  }
}
function mainTaxi(scene) {
  const root = place(scene, new T.Group()),
    car = place(root, bank.taxi.scene.clone(true))
  car.rotation.y = PI
  const red = lit(0xbe2028),
    wheels = [],
    glow = flare(redLamp, 0.6),
    wash = flare(redLamp, 0.32)
  const paint = mat(0xffffff, { roughness: 0.234, metalness: 0.22 })
  paint.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 wp;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n wp=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    s.fragmentShader =
      'varying vec3 wp;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
   float strip=smoothstep(.484,.498,wp.y)*(1.-smoothstep(.857,.875,wp.y));
   vec3 p=mix(vec3(.012,.173,.53),vec3(1.0,.56,.019),strip);
   diffuseColor.rgb=p; `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
     float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     float q=fract(.055*wp.z+.26*wp.x);
     float sLight=smoothstep(.88,1.,sin(wp.z*.29+wp.x*.52));
     totalEmissiveRadiance=p*(.08+.20*rim)+vec3(.145,.103,.047)*sLight*(.4+rim*1.5);`,
        )
  }
  car.traverse((o) => {
    if (!o.isMesh) return
    let m = o.material.name
    if (/^checker|door_panel/.test(o.name)) {
      o.visible = false
      return
    }
    if (m.includes('paint_body') || m === 'paint') o.material = paint
    if (m.includes('light_rear') || m.includes('lamp_red')) o.material = red
    if (m.includes('light_front')) o.material = lit(cream)
    if (m.includes('backlight') || m === 'glass')
      o.material = mat(0x142237, { roughness: 0.21, metalness: 0.28 })
    if (o.name.startsWith('wheel_') && !wheels.includes(o.parent)) wheels.push(o.parent)
  })
  car.updateMatrixWorld(true)
  const axes = []
  for (const o of wheels) {
    let b = new T.Box3().setFromObject(o, true),
      c = b.getCenter(V())
    if (b.max.x - b.min.x > 0.7) continue
    const pivot = place(root, new T.Group(), ...c)
    pivot.attach(o)
    axes.push(pivot)
  }
  const plate = flat(badge('京B·32618')),
    logo = flat(badge('出 租  TAXI', '#013b66', '#fff8d6', 90))
  carDecals(root, 2.536, 0.871, flare(cream, 0.37), glow, wash, plate)
  decal(root, 0, 1.582, 0.429, 0.812, 0.151, logo)
  decal(root, 0, 1.58, 0.114, 0.812, 0.151, logo, PI)
  box(root, 0, 1.579, 0.265, 0.864, 0.176, 0.321, lit(0xd9f6eb))
  box(root, 0, 0.762, 2.535, 1.07, 0.022, 0.013, lit(0xd4d2bd))
  box(root, 0, 0.423, 2.526, 1.66, 0.045, 0.026, lit(0x25394a))
  box(root, 0, 0.898, 2.531, 0.134, 0.048, 0.013, lit(0xd9d9cd))
  for (let i of [-1, 1])
    decal(
      root,
      0.943 * i,
      0.668,
      -0.033,
      0.696,
      0.195,
      flat(badge('北京出租', '#024081', '#eebe47')),
      (i * PI) / 2,
    )
  const trim = lit(0x27384a),
    chrome = lit(0xd9e0df)
  box(root, 0, 0.609, 2.541, 0.564, 0.188, 0.015, trim)
  box(root, 0, 0.479, 2.542, 1.56, 0.014, 0.019, trim)
  box(root, 0, 0.36, 2.429, 1.658, 0.155, 0.214, trim)
  box(root, 0, 0.336, 2.541, 1.38, 0.015, 0.013, chrome)
  box(root, 0, 0.836, 2.538, 0.226, 0.065, 0.009, trim)
  box(root, 0, 0.829, 2.549, 0.176, 0.023, 0.009, chrome)
  for (let s of [-1, 1]) {
    box(root, s * 0.681, 0.887, 2.524, 0.415, 0.018, 0.019, trim)
    box(root, s * 0.672, 0.847, 2.52, 0.371, 0.021, 0.018, chrome)
    box(root, s * 0.71, 0.39, 2.53, 0.226, 0.026, 0.018, red)
    box(root, s * 0.361, 0.681, 2.532, 0.128, 0.025, 0.019, chrome)
    box(root, s * 0.726, 0.706, 2.521, 0.062, 0.016, 0.022, trim)
    box(root, s * 0.513, 0.636, 2.532, 0.012, 0.276, 0.013, trim)
  }
  for (let i = 0; i < 7; i++)
    box(root, 0, 1.132 + i * 0.041, 1.68 - i * 0.085, 1.136, 0.007, 0.019, lit(0x374650))
  let brake = lit(0x69131f)
  box(root, 0, 1.202, 1.539, 0.402, 0.032, 0.077, brake)
  shadow(root, 0, 0, 3.52, 7.91)
  return function (t, z, lateral, braking) {
    const power = braking ? 1 : ss(t, 4.54, 4.68),
      bump = ss(t, 4.54, 5.18) * (1 - ss(t, 5.65, 5.92))
    const d = Math.max(0, t - 5.68)
    root.position.set(lateral + 0.05 * sin(1.5 * Math.min(t, 5.5)), 0.007 * sin(2.2 * z), z)
    car.rotation.x = -0.021 * bump + 0.013 * Math.exp(-7 * d) * sin(17 * d)
    axes.forEach((a) => (a.rotation.x = z / 0.334))
    red.color.setRGB(0.29 + power * 1.38, 0.009 + power * 0.034, 0.007 + power * 0.019)
    brake.color.copy(red.color)
    glow.opacity = 0.46 + 0.72 * power
    wash.opacity = 0.23 + power * 0.57
  }
}
// Bake the scene's nested wheel and body transforms once. Only body panels vary per instance.
function convoy(scene, random) {
  const groups = {}
  const tint = [
    0xe6e4e0, 0x404a5d, 0x8090a5, 0x1f2735, 0x9c2234, 0x104e68, 0xcbced4, 0x505569, 0xaa926a, 0xdee0e5,
  ]
  const redGlow = flare(redLamp, 0.79),
    redWash = flare(redLamp, 0.43),
    white = flare(cream, 0.91)
  const plates = Array.from({ length: 12 }, (_, i) =>
    flat(badge('京' + ['N', 'K', 'A', 'Q'][i % 4] + '·' + (12375 + 6334 * i))),
  )
  let decals = new T.Group(),
    opposing = new T.Group()
  scene.add(opposing)
  function push(x, z, reverse, n, ground = 0) {
    let k = n || ['wagon', 'suv', 'sedan', 'wagon', 'suv'][Math.floor(random() * 5)],
      len = { wagon: 2.35, suv: 2.325, sedan: 2.45 }[k]
    let rs = 0.943 + random() * 0.074
    const group = reverse ? opposing : decals
    let g = place(group, new T.Group(), x, ground, z)
    g.scale.setScalar(rs)
    g.rotation.y = (reverse ? PI : 0) + 0.025 * (random() - 0.5)
    let c = tint[Math.floor(random() * tint.length)]
    g.updateMatrix()
    let id = (reverse ? 'r' : 'f') + k
    ;(groups[id] ??= []).push({ m: g.matrix.clone(), color: c })
    carDecals(
      g,
      len,
      k === 'suv' ? 1.095 : 0.932,
      reverse ? white : null,
      redGlow,
      redWash,
      plates[Math.floor(random() * 12)],
    )
  }
  // Distant vehicles only need a silhouette and a pair of lights.
  const windowMat = lit(0x22334b),
    brakeMat = lit(redLamp),
    headMat = lit(cream),
    paintMat = tint.map((c) => mat(c))
  function distant(parent, x, z, reverse = false) {
    const paint = paintMat[Math.floor(random() * paintMat.length)],
      h = 0.42 + random() * 0.32
    box(parent, x, 0.59, z, 1.94, 0.82, 4.6, paint)
    box(parent, x, 1 + h / 2, z, 1.77, h, 2.74, windowMat)
    box(parent, x, 1 + h, z, 1.74, 0.08, 2.47, paint)
    for (let side of [-1, 1])
      box(
        parent,
        x + side * 0.71,
        0.77,
        z + (reverse ? -2.31 : 2.31),
        0.42,
        0.17,
        0.04,
        reverse ? headMat : brakeMat,
      )
  }
  for (let i = -1; i < 3; i++) {
    let z = [6, -6.43, 5.7, 17][i + 1]
    for (let j = 0; j < 30; j++) {
      const x = [-4.24, 0, 4.24, 7.5][i + 1] + (random() - 0.5) * 0.14
      if (j < 7) push(x, z, false, j < 1 ? 'suv' : null)
      else distant(decals, x, z)
      z -= 5.72 + 0.79 * random()
    }
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 24; j++) distant(opposing, -8.05 - i * 3.51, -250 + j * 14.8 + i * 3.8, true)
  }
  for (let side of [-1, 1])
    for (let j = 0; j < 6; j++) {
      let x = side < 0 ? -24 : 18,
        z = 20 - j * 12.51
      if (side === -1 && z < -78 && z > -103) continue
      push(x + 2.22, z, false, 'sedan', -9.9)
      push(x - 2.22, z - 4, false, 'wagon', -9.9)
    }
  for (let [id, entries] of Object.entries(groups)) {
    let model = bank[id.substring(1)].scene,
      parts = [[], [], [], []]
    model.updateMatrixWorld(true)
    model.traverse((o) => {
      if (!o.isMesh) return
      let name = o.material.name || ''
      if (
        /interior|card_|headliner|steering|pillar|belt|caliper|mirror_glass|repeater|liner|wipers|headrest|washer|disc/.test(
          o.name,
        )
      )
        return
      let p =
        /paint/.test(name) && !name.includes('rim')
          ? 0
          : /lamp_red|rear|lens_red/.test(name)
            ? 2
            : /light_front|projector|^lens$/.test(name)
              ? 3
              : 1
      const g = o.geometry.clone()
      for (let key of ['position', 'normal']) {
        const a = o.geometry.attributes[key]
        if (!a) continue
        const v = new T.Float32BufferAttribute(new Float32Array(a.count * 3), 3)
        for (let j = 0; j < a.count; j++) v.setXYZ(j, a.getX(j), a.getY(j), a.getZ(j))
        g.setAttribute(key, v)
      }
      g.applyMatrix4(o.matrixWorld)
      for (let a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a)
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      if (p === 1) {
        let c = name === 'glass' ? new T.Color(0x162539) : o.material.color || new T.Color(0x282d3b),
          cols = new Float32Array(g.attributes.position.count * 3)
        for (let i = 0; i < cols.length; i += 3) c.toArray(cols, i)
        g.setAttribute('color', new T.BufferAttribute(cols, 3))
      }
      parts[p].push(g)
    })
    parts.forEach((gs, k) => {
      if (!gs.length) return
      let body = new T.InstancedMesh(
        mergeGeometries(gs),
        [
          new T.MeshLambertMaterial({ color: 0xffffff }),
          new T.MeshLambertMaterial({ vertexColors: true }),
          lit(0xff2822),
          lit(0xfff3cd),
        ][k],
        entries.length,
      )
      entries.forEach(({ m, color }, i) => {
        body.setMatrixAt(i, m.clone().multiply(new T.Matrix4().makeRotationY(PI)))
        if (!k) body.setColorAt(i, new T.Color(color))
      })
      ;(id[0] === 'f' ? scene : opposing).add(body)
    })
  }
  batch(scene, decals)
  const move = new T.Group()
  for (let obj of [...opposing.children]) if (!obj.isInstancedMesh) move.add(obj)
  batch(opposing, move)
  return (t) => (opposing.position.z = (t * 7.03) % 14.8)
}
function batch(parent, g) {
  const bins = new Map()
  g.updateMatrixWorld(true)
  g.traverse((o) => {
    if (!o.isMesh) return
    if (!bins.has(o.material)) bins.set(o.material, [])
    let geo = o.geometry.clone().applyMatrix4(o.matrixWorld)
    bins.get(o.material).push(geo.index ? geo.toNonIndexed() : geo)
  })
  for (let [m, gs] of bins) parent.add(new T.Mesh(mergeGeometries(gs), m))
}
function city(scene, r) {
  const g = new T.Group(),
    stripe = lit(0xb2bed0),
    gold = lit(0xf0b66a),
    edge = lit(0x677586),
    roof = lit(0x243747),
    glass = lit(0x1c3240)
  const steel = lit(0x67798b),
    concrete = mat(0x545968),
    head = lit(0xfff1c1),
    orange = lit(0xffab3b),
    lampGlow = flare(0xffddb2, 0.65),
    tail = lit(0xff3333)
  function beam(a, b, w, m) {
    let A = V(...a),
      B = V(...b),
      dir = A.clone().sub(B),
      p = A.add(B).multiplyScalar(0.5)
    box(g, p.x, p.y, p.z, w, w, dir.length() + 0.02, m).quaternion.setFromUnitVectors(
      V(0, 0, 1),
      dir.normalize(),
    )
  }
  const ground = tex(1024, 1024, (c, w, h) => {
    const img = c.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * w + x)
        let v =
          (r() + r() - 1) * 28 +
          3 * cos(((17 * x) / w) * TAU) +
          1.6 * sin(x * 1.8) +
          1.3 * sin(0.044 * x + 0.003 * y)
        img.data[i] = 48 + v
        img.data[i + 1] = 50 + v
        img.data[i + 2] = 62 + v
        img.data[i + 3] = 255
      }
    c.putImageData(img, 0, 0)
  })
  ground.wrapS = ground.wrapT = T.RepeatWrapping
  ground.repeat.set(3, 32)
  ground.anisotropy = 8
  box(g, -3.55, -0.92, -66, 27.54, 1.8, 350, concrete)
  let asphalt = decal(g, -3.55, 0, -66, 27.55, 350, flat(ground))
  asphalt.rotation.x = -PI / 2
  box(g, 0, -10.9, -26, 360, 0.3, 395, roof)
  for (let j = 0; j < 16; j++) {
    const z = 96 - j * 21
    for (let x of [-11.5, 2.6]) {
      box(g, x, -5.8, z, 1.46, 10, 1.68, concrete)
      box(g, x, -2.34, z, 9.65, 1.09, 2.03, concrete)
    }
  }
  for (let x of [-12.8, -9.48, -1.75, 1.75, 5.25])
    for (let i = 0; i < 44; i++) box(g, x, 0.007, 97 - i * 7, 0.129, 0.012, 3.24, stripe)
  for (let x of [-16.43, -6.63, -5.12, 8.92])
    box(g, x, 0.009, -59, 0.142, 0.014, 322, x === -6.63 || x === -5.12 ? gold : stripe)
  for (let x of [-17.04, -5.86, 9.65]) {
    box(g, x, 0.292, -58, 0.492, 0.58, 330, concrete)
    box(g, x, 0.75, -58, 0.192, 0.132, 330, edge)
    box(g, x, 1.014, -58, 0.152, 0.096, 330, edge)
    for (let i = 0; i < 76; i++) {
      let z = 99 - i * 4.19
      box(g, x, 0.75, z, 0.144, 0.58, 0.126, edge)
      box(g, x, 0.623, z, 0.239, 0.071, 0.087, orange)
    }
  }
  const arrow = flat(
    tex(256, 720, (c, w, h) => {
      c.fillStyle = '#d8d8dd'
      c.beginPath()
      for (let [x, y] of [
        [128, 6],
        [248, 268],
        [163, 224],
        [163, 709],
        [93, 709],
        [93, 224],
        [8, 268],
      ])
        c.lineTo(x, y)
      c.closePath()
      c.fill()
    }),
    { transparent: true, depthWrite: false },
  )
  for (let x of [-3.5, 0, 3.5, 7])
    for (let z of [49, 23, -36, -71, -120]) decal(g, x, 0.018, z, 1.01, 5.2, arrow).rotation.x = -PI / 2
  for (let x of [-17.04, -5.86, 9.65])
    for (let i = 0; i < 14; i++) {
      let z = 93 - i * 21.45
      beam([x, 0.18, z], [x, 7.62, z], 0.114, edge)
      for (let s of x === -5.86 ? [-1, 1] : [x > 0 ? -1 : 1]) {
        beam([x, 7.37, z], [x + s * 1.43, 8.11, z], 0.082, edge)
        box(g, x + s * 1.67, 8.09, z, 0.94, 0.16, 0.34, steel)
        box(g, x + s * 1.67, 7.99, z, 0.81, 0.047, 0.31, head)
        decal(g, x + s * 1.67, 7.98, z + 0.18, 3.35, 3.35, lampGlow)
        decal(g, x + s * 1.67, 0.032, z, 6, 10, flare(0xffcd80, 0.075)).rotation.x = -PI / 2
      }
    }
  const directions = [
    [35.5, ['东三环', 'E. 3rd Ring Rd', '↑'], ['三里屯', 'Sanlitun', '↗']],
    [-31.5, ['三元桥', 'Sanyuan Qiao', '↑'], ['工体北路', 'Gongti Bei Lu', '↗']],
    [-113, ['东三环', 'E. 3rd Ring Rd', '↑'], ['三里屯', 'Sanlitun', '↗']],
  ]
  for (let [z, l, h] of directions) {
    for (let x of [-5.69, 9.55]) beam([x, 0.3, z], [x, 7.65, z], 0.162, edge)
    for (let d of [5.82, 7.28]) box(g, 1.93, d, z, 15.67, 0.15, 0.194, steel)
    for (let j = 0; j < 14; j++)
      beam([-5.65 + 1.07 * j, 5.84, z], [-4.59 + 1.07 * j, 7.36, z], 0.074, steel)
    for (let [i, sign] of [l, h].entries()) {
      let x = -1.61 + i * 7.08
      box(g, x, 6.65, z + 0.112, 6.84, 2.65, 0.133, edge)
      decal(g, x, 6.65, z + 0.197, 6.78, 2.59, flat(roadSign(...sign)))
      for (let p of [-1, 1]) box(g, x + p * 1.96, 8.04, z + 0.16, 0.489, 0.067, 0.19, head)
    }
  }
  // Moving headlights, ramps and the commercial streets below the expressway.
  for (let side of [-1, 1]) {
    const x = side < 0 ? -24 : 18
    box(g, x, -10.03, -45, 11, 0.18, 327, concrete)
    for (let h = 0; h < 40; h++) {
      let z = 98 - h * 7.52
      if (side === -1 && z < -81 && z > -102) continue
      box(g, x, -9.91, z, 0.16, 0.02, 3.1, stripe)
      box(g, x + side * 6, -7.87, z, 0.31, 6, 0.26, roof)
      place(g, new T.Mesh(new T.IcosahedronGeometry(2.9 + r(), 1), matTree), x + side * 6, -5.32, z)
    }
  }
  const cladding = Array.from({ length: 7 }, (_, k) =>
    flat(
      tex(512, 1024, (c, w, h) => {
        const grd = c.createLinearGradient(0, 0, w, h)
        grd.addColorStop(
          0,
          ['#335475', '#593a54', '#503f57', '#37445e', '#224260', '#6b7478', '#485e78'][k],
        )
        grd.addColorStop(0.52, '#1e2c43')
        grd.addColorStop(1, '#121b2a')
        c.fillStyle = grd
        c.fillRect(0, 0, w, h)
        for (let j = 0; j < 42; j++) {
          const y = j * 24.5,
            v = r()
          c.fillStyle = '#0c1729'
          c.fillRect(0, y, w, 3)
          for (let i = 0; i < 26; i++) {
            c.fillStyle = ['#ffe3a0', '#e8d1ab', '#f6af70', '#89cdff'][Math.floor(r() * 4)]
            c.globalAlpha = v * r() ** 2.4
            c.fillRect(20 * i + 1, y + 5, 17, 15)
            if (r() > 0.66) {
              c.globalAlpha = 0.63
              c.fillRect(20 * i + 1, y + 4, 17, 2)
            }
            c.globalAlpha = 1
          }
        }
      }),
    ),
  )
  const crown = [gold, lit(0x70b7f4), lit(0xd66085), stripe]
  function tower(x, z, w, h, m, s) {
    const y = h * 0.5 - 10
    box(g, x, y, z, w, h, w, m)
    box(g, x, h - 10, z, w + 0.02, 0.36, w + 0.02, crown[s])
    box(g, x, h - 9.51, z, w * 0.88, 0.7, w * 0.86, roof)
    box(g, x + 0.27 * w, h - 9.11, z - 0.18 * w, w * 0.29, 2.19, w * 0.27, edge)
    for (let sign of [-1, 1]) box(g, x + sign * w * 0.5, y, z + w * 0.5, 0.083, h, 0.083, crown[s])
  }
  for (let i = 0; i < 18; i++)
    for (let s of [-1, 1]) {
      if (!(s < 0 && i >= 10 && i <= 14))
        tower(
          (37 + 7 * r()) * s - (s === -1 ? 5 : 0),
          93 - i * 14.48,
          10 + r() * 4,
          19 + 18 * r(),
          cladding[(i + 1) % 5],
          i % 4,
        )
      tower((57 + 5 * r()) * s, 99 - i * 15.3, 15, 19 + 35 * r(), cladding[i % 5], (i + 2) % 4)
      tower((80 + 8 * r()) * s, 99 - i * 17, 14, 24 + 42 * r(), cladding[(i + 3) % 5], i % 4)
    }
  for (let i = 0; i < 15; i++)
    tower(-104 + 14 * i, -189 + r() * 12, 14.1, 17 + r() * 30, cladding[i % 5], i % 4)
  for (let i = -8; i < 9; i++)
    tower(17 * i, -232 - 9 * r(), 18, 33 + 27 * r(), cladding[Math.abs(i) % 6], Math.abs(i) % 4)
  box(g, 0, -5, -280, 360, 60, 36, cladding[4])
  // CCTV headquarters. Two inclined towers and the overhanging connection.
  const cctvX = -32,
    cctvZ = -95
  const cctv = flat(
    tex(512, 1024, (c, w, h) => {
      c.drawImage(cladding[6].map.image, 0, 0)
      c.strokeStyle = '#b2b7ad'
      c.lineWidth = 5
      for (let i = -10; i < 16; i++) {
        c.beginPath()
        c.moveTo(0, i * 112)
        c.lineTo(w, i * 112 + 810)
        c.stroke()
        c.beginPath()
        c.moveTo(0, i * 112)
        c.lineTo(w, i * 112 - 810)
        c.stroke()
      }
    }),
  )
  function section(x, y, z, xx, yy, zz, w, d, m) {
    const geo = new T.BoxGeometry(w, yy - y, d)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      let q = p.getY(i) > 0 ? 1 : 0
      p.setXYZ(i, cctvX + p.getX(i) + mix(x, xx, q), mix(y, yy, q), cctvZ + p.getZ(i) + mix(z, zz, q))
    }
    g.add(new T.Mesh(geo, m))
  }
  section(-10.1, -10, -3, -4.2, 32, 2, 8.8, 9.2, cctv)
  section(10.6, -10, 7, 6.66, 26, 2, 7.6, 8.5, cctv)
  section(-1.7, 21, 1.15, -1.5, 31.9, 2, 14.15, 9.1, cctv)
  section(6, 21, 2.5, 6, 26, 2, 9.77, 9.1, cctv)
  section(0, -10, 3, 0, -3, 3, 29, 18, cladding[3])
  box(g, -24, -7.48, -82.88, 11.16, 5.17, 0.26, lit(0x10182c))
  box(g, -24, -4.76, -82.74, 11.53, 0.254, 0.44, edge)
  for (let j = 0; j < 6; j++) box(g, -28.33 + 1.74 * j, -5.38, -82.67, 1.11, 0.113, 0.14, head)
  beam([-40.6, 32, -88.4], [-26.5, 32, -88.4], 0.18, gold)
  beam([-21.45, 26, -88.3], [-26.5, 32, -88.4], 0.19, gold)
  // CITIC Tower, flute-shaped double curvature and ribbed crown.
  const radius = (u) => 6.7 + 3.5 * (2 * u - 1.09) ** 2
  let zt = -140,
    xt = 20,
    high = 67
  let zuntex = flat(
    tex(512, 2048, (c, w, h) => {
      c.drawImage(cladding[5].map.image, 0, 0, w, h / 2)
      c.drawImage(cladding[6].map.image, 0, h / 2, w, h / 2)
      for (let i = 0; i < 64; i++) {
        c.fillStyle = i % 3 ? '#9cabbb4d' : '#293b51'
        c.fillRect(i * 8, 0, 2.1, h)
        c.fillStyle = '#ffd480'
        c.fillRect(i * 8, 0, 3.5, 116)
      }
      c.fillStyle = '#ffdca2'
      c.fillRect(0, 0, w, 14)
    }),
  )
  let geo = new T.CylinderGeometry(1, 1, high, 48, 48, true),
    p = geo.attributes.position,
    uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    let a = p.getX(i),
      b = p.getZ(i),
      u = p.getY(i) / high + 0.5
    const f = radius(u) / (Math.abs(a) ** 5 + Math.abs(b) ** 5) ** 0.2
    p.setXYZ(i, xt + a * f, high * u - 10, zt + b * f)
    uv.setX(i, 4 * uv.getX(i))
  }
  zuntex.map.wrapS = T.RepeatWrapping
  g.add(new T.Mesh(geo, zuntex))
  for (let i = 0; i < 6; i++) {
    let a = tau(i)
    box(g, xt + cos(a) * 7.5, 57.16, zt + sin(a) * 7.5, 0.26, 0.33, 0.22, tail)
  }
  function tau(i) {
    return (i * TAU) / 6
  }
  batch(scene, g)
}
const matTree = mat(0x233e33)
export function traffic(scene, camera) {
  const random = rng(92701),
    taxi = mainTaxi(scene),
    move = convoy(scene, random)
  city(scene, random)
  const v0 = 38 / 3.6,
    v1 = 52 / 3.6,
    b = 4.55,
    a = 3.1,
    c = 5.7
  const distance = (t) =>
    v0 * Math.min(t, a) +
    v0 * clip(t - a, 0, b - a) +
    ((v1 - v0) * clip(t - a, 0, b - a) ** 2) / (2 * (b - a)) +
    v1 * clip(t - b, 0, c - b) -
    (v1 * clip(t - b, 0, c - b) ** 2) / (2 * (c - b))
  return (t, lateral, braking, clock) => {
    const z = distance(c) - distance(t)
    taxi(t, z, lateral, braking)
    move(clock)
    const push = ss(t, 3.1, 4.55),
      brake = ss(t, 4.55, 5.7),
      age = Math.max(t - c, 0),
      bounce = Math.exp(-5 * age) * sin(16 * age)
    let x, y, d, tx, ty, tz
    if (t < 7) {
      const settle = ss(t, 0.2, 3.37)
      x = mix(2.39, 0.28, settle) + 0.15 * sin(t * 1.95)
      y = 2.19 + 0.52 * settle + 0.25 * push - 0.49 * brake + 0.09 * bounce
      d = z + 7.84 + 0.88 * push - 1.64 * brake - 0.36 * bounce
      tx = 0
      ty = 1.63 + 0.21 * settle - 0.46 * brake
      tz = z - 2.64
      camera.fov = 50.5 + push * 6.4 - brake * 10.3 + 2.5 * bounce
    } else {
      const u = clip((t - 7) / 6),
        e = ss(u, 0, 1),
        lift = u * (2 - u)
      x = 0.38 - 14.12 * e
      y = 2.46 + 20.99 * lift
      d = 7.08 + 9.74 * lift
      tx = 0
      ty = 1.38 + 3.82 * u
      tz = -2.64 - 47.58 * e
      camera.fov = 46.6 + 16.3 * lift
    }
    const follow = 1 - ss(t, 7, 10)
    const portrait = ss(camera.aspect, 1.2, 0.5)
    camera.fov += portrait * 13
    camera.position.set(
      x * (1 - portrait * 0.7 * follow) + lateral * 0.88 * follow,
      y,
      d + portrait * 1.35 * follow,
    )
    camera.lookAt(tx + lateral * follow, ty, tz)
    camera.rotateZ(0.0035 * sin(t * 6.52) * (1 - brake) + bounce * 0.01)
    camera.updateProjectionMatrix()
  }
}
