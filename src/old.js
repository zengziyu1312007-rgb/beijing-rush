import * as T from 'three'
// 京城，两段南城旧事。1 unit = 1m
export function old(scene, id) {
  const temple = id === 'tiantan',
    pi = Math.PI,
    tau = 2 * pi,
    cos = Math.cos,
    sin = Math.sin
  let seed = 11130
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    pick = (a) => a[Math.floor(rand() * a.length)]
  function paint(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const k = c.getContext('2d')
    draw(k, w, h)
    const m = new T.CanvasTexture(c)
    m.colorSpace = T.SRGBColorSpace
    m.anisotropy = 4
    m.wrapS = m.wrapT = T.RepeatWrapping
    m.repeat.set(rx, ry)
    return m
  }
  function grit(k, w, h, am = 24) {
    const im = k.getImageData(0, 0, w, h),
      d = im.data
    for (let i = 0; i < d.length; i += 4) {
      let v = (rand() + rand() - 1) * am
      d[i] += v
      d[i + 1] += v
      d[i + 2] += v
    }
    k.putImageData(im, 0, 0)
  }
  const m = (map, props = {}) => new T.MeshLambertMaterial({ vertexColors: false, map, ...props }),
    mb = (map, props = {}) => new T.MeshBasicMaterial({ map, vertexColors: false, ...props })
  const mat = m(null),
    lit = mb(null),
    weakglow = mb(null, {
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  const solid = new Map(),
    box = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 9, 6),
    cyl = new T.CylinderGeometry(1, 1, 1, 8),
    plane = new T.PlaneGeometry()
  const xAxis = new T.Vector3(0, 1, 0),
    M = new T.Matrix4(),
    pos = new T.Vector3(),
    sca = new T.Vector3(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    c = new T.Color()
  const mask = paint(128, 128, (k) => {
    let g = k.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.3, '#ffffffaa')
    g.addColorStop(0.8, '#ffffff17')
    g.addColorStop(1, '#ffffff00')
    k.fillStyle = g
    k.fillRect(0, 0, 128, 128)
  })
  const ao = mb(mask, { transparent: true, depthWrite: false, opacity: 0.64 }),
    glow = mb(mask, {
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.43,
      side: T.DoubleSide,
    })
  function obj(g, x, y, z, w, h, d, color = 0xffffff, material = mat, ry = 0, rx = 0, rz = 0) {
    let dct = solid.get(g)
    if (!dct) solid.set(g, (dct = new Map()))
    let list = dct.get(material)
    if (!list) dct.set(material, (list = []))
    if (ry !== null) q.setFromEuler(e.set(rx, ry, rz, 'YXZ'))
    M.compose(pos.set(x, y, z), q, sca.set(w, h, d))
    c.set(color)
    list.push(...M.elements, c.r, c.g, c.b)
  }
  function b(...r) {
    obj(box, ...r)
  }
  function o(...r) {
    obj(sphere, ...r)
  }
  function pl(x, y, z, w, h, color, material, ry = 0, rx = 0, rz = 0) {
    obj(plane, x, y, z, w, h, 1, color, material, ry, rx, rz)
  }
  function shade(x, z, w, d, v = 0x281817, y = 0.009) {
    pl(x, y, z, w, d, v, ao, 0, -pi / 2)
  }
  function blob(x, y, z, w, d, v = 0xff6f23, ry = 0) {
    pl(x, y, z, w, d, v, glow, ry)
  }
  function bar(x, y, z, X, Y, Z, r, t, ma = mat, g = cyl) {
    const dir = pos.set(X - x, Y - y, Z - z),
      L = dir.length()
    q.setFromUnitVectors(xAxis, dir.normalize())
    obj(g, (X + x) * 0.5, (Y + y) * 0.5, (Z + z) * 0.5, r, L, r, t, ma, null)
  }
  function show() {
    for (let [g, d] of solid)
      for (let [material, f] of d) {
        const n = f.length / 19,
          a = new T.InstancedMesh(g, material, n)
        for (let i = 0; i < n; i++) {
          a.setMatrixAt(i, M.fromArray(f, 19 * i))
          a.setColorAt(i, c.fromArray(f, 19 * i + 16))
        }
        a.castShadow = material.isMeshLambertMaterial && (g !== plane || material === foliage)
        a.receiveShadow = !!material.isMeshLambertMaterial
        a.frustumCulled = false
        if (material === ao) a.renderOrder = 1
        if (material === glow) a.renderOrder = 3
        scene.add(a)
      }
  }
  const white = 0xffffff,
    wood = 0x7b2117,
    red = 0xb52e12,
    dk = 0x392126,
    slate = 0x39404c,
    gold = 0xffc169,
    aqua = 0x007c88,
    blue = 0x183868,
    stone = 0xdbd1c0,
    darkStone = 0x98877c
  function bricks(tile, s, rx, ry, wall = false) {
    return paint(
      1024,
      1024,
      (k, w, h) => {
        k.fillStyle = wall ? '#342f30' : '#5d5249'
        k.fillRect(0, 0, w, h)
        let tw = w / tile,
          th = h / s
        for (let i = 0; i < s; i++)
          for (let j = -1; j < tile; j++) {
            let x = tw * (j + (i % 2) * 0.5),
              y = i * th,
              l = rand() * 24 + (wall ? 98 : 157)
            let g = k.createLinearGradient(0, y, 0, y + th)
            g.addColorStop(0, 'rgb(' + [l + 18, l + 15, l + (wall ? 9 : 4)] + ')')
            g.addColorStop(0.06, 'rgb(' + [l, l - (wall ? 0 : 4), l - (wall ? -2 : 12)] + ')')
            g.addColorStop(1, 'rgb(' + [l - 10, l - 11, l - (wall ? 7 : 17)] + ')')
            k.fillStyle = g
            k.fillRect(x + 1, y + 1, tw - 2, th - 2)
            k.fillStyle = '#fff3dc66'
            k.fillRect(x + 1, y + 1, tw - 2, 1.5)
            k.fillStyle = '#1b161550'
            k.fillRect(x + tw - 2.5, y + 1, 1.4, th - 2)
            if (rand() < 0.16) {
              k.strokeStyle = '#34211333'
              k.beginPath()
              k.moveTo(x + tw * 0.7, y + 1)
              k.lineTo(x + tw * 0.73, y + th * 0.24)
              k.lineTo(x + tw * 0.86, y + th * 0.19)
              k.lineTo(x + tw, y + th * 0.52)
              k.stroke()
            }
          }
        for (let i = 0; i < 900; i++) {
          let x = rand() * w,
            y = rand() * h,
            r = 4 + rand() * 43
          let g = k.createRadialGradient(x, y, 0.01, x, y, r)
          g.addColorStop(0, rand() < 0.5 ? '#44372421' : '#efe6c61a')
          g.addColorStop(1, '#59464400')
          k.fillStyle = g
          k.fillRect(x - r, y - r, 2 * r, 2 * r)
        }
        grit(k, w, h, wall ? 42 : 33)
      },
      rx,
      ry,
    )
  }
  const road = m(bricks(12, 20, 20, 20)),
    wall = m(bricks(14, 37, 2, 2))
  pl(0, 0, -38, 195, 195, white, road, 0, -pi / 2)
  function sign(
    text,
    bg = '#16212f',
    fg = '#ffe7a1',
    vert = false,
    litFlag = true,
    dim = 1,
    font = 'STKaiti',
  ) {
    let n = [...text].length,
      sz = 144,
      w = vert ? sz : sz * n,
      h = vert ? sz * n : sz
    const tex = paint(w, h, (k, w, h) => {
      let g = k.createLinearGradient(0, 0, vert ? w : 0, vert ? 0 : h)
      g.addColorStop(0, '#100c0b')
      g.addColorStop(0.23, bg)
      g.addColorStop(0.74, bg)
      g.addColorStop(1, '#130d0a')
      k.fillStyle = g
      k.fillRect(0, 0, w, h)
      k.strokeStyle = fg
      k.lineWidth = 3
      k.strokeRect(8, 8, w - 16, h - 16)
      k.lineWidth = 1
      k.strokeRect(14, 14, w - 28, h - 28)
      k.textAlign = 'center'
      k.textBaseline = 'middle'
      k.font = 'bold 96px ' + font + ', "Kaiti SC","Songti SC",serif'
      for (let i = 0; i < n; i++) {
        let x = vert ? w * 0.5 : sz * (i + 0.5),
          y = vert ? sz * (i + 0.5) : h * 0.5
        k.fillStyle = '#070305'
        k.fillText(text[i], x + 4, y + 6)
        k.fillStyle = fg
        k.fillText(text[i], x, y)
      }
      grit(k, w, h, 18)
    })
    return litFlag ? mb(tex) : m(tex)
  }
  const brackets = m(
    paint(768, 162, (k, w, h) => {
      k.fillStyle = '#083962'
      k.fillRect(0, 0, w, h)
      k.lineWidth = 5
      for (let i = 0; i < 6; i++) {
        k.fillStyle = i % 2 ? '#156a5e' : '#23558c'
        k.fillRect(i * 128, 0, 127, h)
        k.strokeStyle = '#c29138'
        k.strokeRect(i * 128 + 6, 6, 116, h - 12)
        k.beginPath()
        k.moveTo(12 + i * 128, 80)
        k.lineTo(64 + i * 128, 19)
        k.lineTo(116 + i * 128, 80)
        k.lineTo(64 + i * 128, 141)
        k.closePath()
        k.stroke()
        k.beginPath()
        k.arc(64 + i * 128, 80, 21, 0, tau)
        k.strokeStyle = '#edd091'
        k.stroke()
      }
      grit(k, w, h)
    }),
    { side: T.DoubleSide },
  )
  function lamp(x, y, z, r = 0.31) {
    o(x, y, z, r, r * 1.05, r, 0xff3111, lit)
    for (let j = 0; j < 8; j++) {
      const t = j * pi * 0.25
      bar(
        x + r * 0.84 * cos(t),
        y - r * 0.52,
        z + r * 0.84 * sin(t),
        x + r * 0.84 * cos(t),
        y + r * 0.52,
        z + r * 0.84 * sin(t),
        0.008,
        0xbe190d,
        lit,
      )
    }
    for (let s of [-1, 1]) obj(cyl, x, y + s * r * 0.91, z, 0.47 * r, 0.19 * r, 0.47 * r, 0xffb72d, lit)
    obj(cyl, x, y - r * 1.49, z, 0.08 * r, 1.04 * r, 0.08 * r, 0xff6e10, lit)
    blob(x, y, z + r, 6 * r, 6 * r)
    blob(x + r, y, z, 5 * r, 5 * r, 0xff5316, pi / 2)
    blob(x - r, y, z, 5 * r, 5 * r, 0xff5316, -pi / 2)
  }
  function roof(x, y, z, w, d, h, color = slate, trim = gold) {
    for (let s of [-1, 1])
      for (let i = 0; i < 8; i++) {
        let k = i / 8,
          u = (i + 1) / 8,
          ya = h * (1 - k) ** 1.55,
          yb = h * (1 - u) ** 1.55,
          wd = w * (1 - (1 - u) * 0.19),
          theta = Math.atan2(ya - yb, d / 16)
        b(
          x,
          y + (ya + yb) * 0.5,
          z + s * (k + u) * d * 0.25,
          wd,
          0.12,
          Math.hypot(ya - yb, d / 16) + 0.035,
          color,
          mat,
          0,
          s * theta,
        )
        for (let t of [-1, 1])
          bar(
            x + t * (1 - (1 - k) * 0.19) * w * 0.5,
            y + ya + 0.09,
            z + s * k * d * 0.5,
            x + t * wd * 0.5,
            y + yb + 0.09,
            z + s * u * d * 0.5,
            0.087,
            trim,
          )
      }
    b(x, y + h + 0.09, z, w * 0.86, 0.18, 0.2, trim)
    for (let s of [-1, 1]) {
      b(x, y - 0.13, z + s * d * 0.495, w, 0.14, 0.11, trim)
      for (let j = -w / 2; j < w / 2; j += 0.2)
        obj(cyl, x + j, y, z + s * d * 0.5, 0.083, 0.15, 0.083, color, mat, 0, pi / 2)
      for (let d1 of [-1, 1]) {
        o(x + d1 * w * 0.434, y + h + 0.21, z, 0.13, 0.2, 0.11, trim)
        bar(
          x + d1 * w * 0.458,
          y,
          z + s * d * 0.51,
          x + d1 * w * 0.526,
          y + 0.34,
          z + s * d * 0.51,
          0.077,
          trim,
        )
      }
    }
  }
  const foliage = m(
    paint(256, 256, (k, w, h) => {
      for (let j = 0; j < 21; j++) {
        let a = rand() * tau,
          d = 65 + rand() * 51
        k.save()
        k.translate(128, 128)
        k.rotate(a)
        k.lineWidth = 3
        k.strokeStyle = '#675735'
        k.beginPath()
        k.moveTo(0, 0)
        k.lineTo(0, -d)
        k.stroke()
        for (let i = 1; i <= 7; i++) {
          k.fillStyle = pick(['#d5dba3', '#eaffd3', '#fff1bb', '#bdc494', '#b0bc88'])
          k.beginPath()
          k.ellipse(
            ((i % 2) - 0.5) * (10 + rand() * 9),
            (-d * i) / 7,
            3 + rand() * 4,
            5 + rand() * 6,
            i % 2 === 0 ? -0.9 : 0.9,
            0,
            tau,
          )
          k.fill()
        }
        k.restore()
      }
    }),
    { side: T.DoubleSide, alphaTest: 0.44 },
  )
  const cone = new T.CylinderGeometry(0.38, 1, 1, 7)
  function tree(x, z, h, cy = false) {
    const base = cy ? 2.9 : 2.1,
      r = h * 0.032,
      X = x + (rand() - 0.5) * 1.3,
      Z = z + (rand() - 0.5) * 0.9
    shade(x, z, 7, 7)
    shade(x, z, 1.9, 1.7)
    bar(x, 0, z, X, h * 0.76, Z, r, 0x514130, mat, cone)
    for (let i = 0; i < 13; i++) {
      let a = i * 2.4,
        height = base + (h - base) * (0.25 + 0.75 * rand()),
        len = cy ? 0.7 + 2 * (1 - height / h) : 1.2 + rand() * 1.7,
        bx = X + cos(a) * len,
        bz = Z + sin(a) * len
      bar(
        x * 0.4 + X * 0.6,
        Math.max(base, height - 2.1),
        z * 0.4 + Z * 0.6,
        bx,
        height,
        bz,
        r * 0.42,
        0x4b3828,
        mat,
        cone,
      )
      for (let j = 0; j < 9; j++) {
        const u = rand() * tau,
          d = rand() * (cy ? 1 : 1.38),
          w = (cy ? 1.57 : 2.12) * (0.68 + 0.52 * rand())
        pl(
          bx + d * cos(u),
          height + 0.89 * rand() - 0.34,
          bz + d * sin(u),
          w,
          w,
          cy
            ? pick([0x2e4e32, 0x3a5734, 0x637a3d, 0x38573a])
            : pick([0x71863b, 0x97a140, 0xdb9d31, 0x56642d, 0xe1ad50]),
          foliage,
          u,
          rand() * 2.4 - 1.2,
        )
      }
    }
  }
  function leaves(yard, spread) {
    const leaf = m(
      paint(64, 64, (k) => {
        k.fillStyle = '#ffe9bd'
        k.beginPath()
        k.moveTo(32, 61)
        k.quadraticCurveTo(-4, 49, 0, 11)
        k.lineTo(17, 15)
        k.lineTo(32, 0)
        k.lineTo(48, 15)
        k.lineTo(63, 9)
        k.quadraticCurveTo(69, 51, 32, 61)
        k.fill()
      }),
      { alphaTest: 0.55 },
    )
    for (let j = 0; j < yard; j++) {
      const x = (rand() - 0.5) * spread,
        z = rand() * 52 - 25
      if (Math.abs(x) < 2 && rand() < 0.75) continue
      pl(
        x,
        0.012 + rand() * 0.008,
        z,
        0.034 + rand() * 0.06,
        0.06 + rand() * 0.12,
        pick([0xd1842a, 0xc9651a, 0x865322, 0xd1923d]),
        leaf,
        tau * rand(),
        -pi * 0.5,
      )
    }
  }
  // 天坛祈谷坛，三层汉白玉台基与攒尖蓝琉璃瓦
  function heaven() {
    const Z = -64
    const cyl96 = new T.CylinderGeometry(1, 1, 1, 96)
    const disk = (y, r, h, col, ma = mat) => obj(cyl96, 0, y, Z, r, h, r, col, ma)
    const ring = (r, y, n, fn, ph = 0) => {
      for (let j = 0; j < n; j++) {
        let a = (tau * (j + ph)) / n
        fn(r * sin(a), y, Z + r * cos(a), a, r * 2 * Math.tan(pi / n), j)
      }
    }
    const bal = (x, y, z) => {
      b(x, y + 0.67, z, 0.34, 1.34, 0.34, stone)
      b(x, y + 1.33, z, 0.46, 0.12, 0.46, white)
      o(x, y + 1.5, z, 0.19, 0.24, 0.19, stone)
    }
    for (let i = 0; i < 3; i++) {
      let r = 45.3 - i * 5.6,
        y = i * 2.02,
        n = 128 - i * 12
      disk(y + 1, r, 2, stone)
      disk(y + 0.19, r + 0.12, 0.22, darkStone)
      disk(y + 1.66, r + 0.09, 0.09, darkStone)
      disk(y + 1.94, r + 0.24, 0.19, 0xfffaee)
      ring(r - 0.24, y + 2, n, (x, Y, z, a, w) => {
        if (Math.abs(x) < 5.4 && z > Z) return
        bal(x, Y, z)
        b(x, Y + 0.53, z, w, 0.6, 0.18, stone, mat, a)
        b(x, Y + 0.93, z, w, 0.2, 0.29, white, mat, a)
        b(x, Y + 0.12, z, w, 0.24, 0.35, stone, mat, a)
      })
      for (let j = 0; j < 9; j++) {
        let z = Z + r + 4.24 - j * 0.51
        b(0, y + j * 0.224 + 0.107, z, 10.7, 0.234, 0.52, stone)
        b(0, y + j * 0.224 + 0.209, z + 0.07, 10.78, 0.048, 0.46, 0xfff9e9)
        if (j % 3 === 0) for (let s of [-1, 1]) bal(s * 5.25, y + j * 0.224 + 0.15, z)
      }
      for (let s of [-1, 1]) {
        bar(s * 5.25, y + 1, Z + r + 4.5, s * 5.25, y + 3.03, Z + r - 0.13, 0.32, stone, mat, box)
        b(s * 1.38, y + 1.21, Z + r + 2.2, 0.28, 0.32, 5.16, stone, mat, 0, 0.412)
      }
      b(0, y + 1.14, Z + r + 2.2, 2.6, 0.3, 5.1, darkStone, mat, 0, 0.412)
      for (let k = -6; k <= 6; k++) {
        const Y = y + 1.31 + k * 0.131,
          ZZ = Z + r + 2.24 - k * 0.3
        o(0.54 * sin(k * 0.9), Y, ZZ, 0.36, 0.131, 0.23, stone)
        for (let d of [-1, 1]) b(d * 1.08, Y, ZZ, 0.16, 0.099, 0.32, stone, mat, 0, 0.412)
      }
    }
    const panels = m(
      paint(240, 320, (k, w, h) => {
        k.fillStyle = '#a32a14'
        k.fillRect(0, 0, w, h)
        for (let i = 0; i < 4; i++) {
          k.fillStyle = '#3f1716'
          k.fillRect(i * 60 + 4, 6, 52, 215)
          k.fillRect(i * 60 + 4, 230, 52, 82)
          k.fillStyle = '#8b2113'
          k.fillRect(i * 60 + 9, 235, 42, 72)
        }
        k.fillStyle = '#c94621'
        for (let i = 0; i < 13; i++) k.fillRect(i * 20, 3, 3, 220)
        for (let i = 0; i < 15; i++) k.fillRect(1, i * 16, w, 3)
        grit(k, w, h)
      }),
    )
    const tiles = m(
      paint(
        512,
        256,
        (k, w, h) => {
          let colors = ['#06346b', '#0a589d', '#3c8bcc', '#11497f', '#042853']
          for (let x = 0; x < w; x += 16) {
            let g = k.createLinearGradient(x, 0, x + 16, 0)
            colors.forEach((v, i) => g.addColorStop(i * 0.25, v))
            k.fillStyle = g
            k.fillRect(x, 0, 16, h)
          }
          for (let y = 0; y < h; y += 28) {
            k.fillStyle = '#09285269'
            k.fillRect(0, y, w, 2)
          }
          grit(k, w, h, 14)
        },
        13,
        1,
      ),
      { side: T.DoubleSide },
    )
    disk(9.75, 11.8, 7.45, wood)
    ring(
      11.9,
      9.52,
      24,
      (x, y, z, a, w) => {
        pl(x, y, z, w, 6.96, white, panels, a)
        obj(cyl, 12.15 * sin(a - pi / 24), 9.9, Z + 12.15 * cos(a - pi / 24), 0.36, 7.92, 0.36, red)
      },
      0.5,
    )
    for (let [i, y, r, r1, h] of [
      [0, 15.05, 16.2, 10.5, 4.25],
      [1, 22.12, 13.76, 8.36, 4.1],
      [2, 29.14, 11.5, 0.52, 7.3],
    ]) {
      const R = r - 2.48
      disk(y - 1.56, R, 3.16, blue)
      disk(y - 0.46, r, 0.34, dk)
      disk(y - 0.24, r + 0.035, 0.17, aqua)
      disk(y - 0.06, r + 0.082, 0.1, 0x537fb1)
      disk(y - 2.43, R + 0.12, 0.15, gold)
      ring(R + 0.04, y - 1.82, 24, (x, Y, z, a, w) => pl(x, Y, z, w, 1.27, white, brackets, a), 0.5)
      ring(r - 1.37, y - 1.015, 72, (x, Y, z, a, w, j) => {
        b(x, Y, z, w * 0.45, 0.83, 2.07, j % 2 ? aqua : 0x205682, mat, a)
        b(x, Y + 0.22, z, w * 0.82, 0.23, 2.46, gold, mat, a)
        b(x, Y - 0.26, z, w * 0.87, 0.16, 1.72, 0x188582, mat, a)
      })
      let pts = []
      for (let j = 0; j <= 12; j++) {
        let u = j / 12
        pts.push(new T.Vector2(r - (r - r1) * u, h * (0.44 * u + 0.56 * u ** 1.67)))
      }
      obj(new T.LatheGeometry(pts, 96), 0, y, Z, 1, 1, 1, white, tiles)
      disk(y + h, r1 + 0.17, 0.39, blue)
      ring(r, y, 172, (x, Y, z, a) => o(x, Y, z, 0.145, 0.18, 0.15, 0x4386ba))
    }
    disk(36.39, 0.96, 0.46, gold, lit)
    o(0, 37.04, Z, 0.69, 0.75, 0.69, gold, lit)
    o(0, 37.88, Z, 0.27, 0.59, 0.27, 0xffefaa, lit)
    b(0, 21.61, Z + 13.89, 2.31, 4.1, 0.35, gold)
    pl(0, 21.61, Z + 14.08, 2.2, 3.96, white, sign('祈年殿', '#112e56', '#ffe58a', true))
    shade(0, -22, 105, 17)
    for (let s of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        let z = 24 - j * 6.2,
          x = s * (8.5 + rand() * 3.7 + Math.max(-z, 0) * 0.23)
        tree(x, z, 6.9 + rand() * 5.6, true)
        if (j % 2 === 0) {
          b(s * 6.8, 0.44, z, 1.08, 0.88, 1.03, slate)
          b(s * 6.8, 0.92, z, 1.2, 0.1, 1.16, darkStone)
          b(s * 6.8, 0.24, z, 1.21, 0.21, 1.19, darkStone)
          shade(s * 6.8, z, 2.8, 3.6)
        }
        b(s * 7.5, 0.37, z, 0.21, 0.75, 0.21, stone)
        o(s * 7.5, 0.83, z, 0.146, 0.185, 0.146, stone)
        b(s * 7.5, 0.57, z - 3.1, 0.18, 0.17, 6.2, stone)
        b(s * 7.5, 0.14, z - 3.1, 0.3, 0.28, 6.2, darkStone)
      }
      b(s * 18, 1.8, 2, 1, 3.6, 78, 0xac3420)
      b(s * 18, 3.62, 2, 1.72, 0.34, 78, blue)
      for (let j = 0; j < 2; j++) {
        let x = s * (25 + 17 * j)
        b(x, 4.5, -35, 16, 9, 8, wood)
        roof(x, 9, -35, 17, 10, 3.66, blue, aqua)
      }
      for (let j = 0; j < 3; j++) {
        let x = s * 5.9,
          z = 18 - 15 * j
        shade(x, z, 2.2, 6)
        for (let k = 0; k < 4; k++) b(x + k * 0.146 * s - 0.22 * s, 0.52, z, 0.136, 0.065, 2.45, wood)
        for (let k = 0; k < 3; k++) b(x + 0.31 * s, 0.71 + k * 0.134, z, 0.084, 0.123, 2.45, wood)
        for (let d of [-1, 1]) {
          b(x, 0.24, z + d * 0.89, 0.56, 0.48, 0.21, slate)
          b(x + 0.31 * s, 0.79, z + d * 0.89, 0.075, 0.62, 0.08, slate)
        }
      }
    }
    leaves(490, 16)
  }
  function gateway() {
    let z = -18
    for (let j = -2; j <= 2; j++) {
      let u = Math.abs(j),
        x = j === 0 ? 0 : Math.sign(j) * (u === 1 ? 7.8 : 13.68),
        w = [9.2, 6.4, 5.36][u],
        y = [8.7, 6.85, 5.62][u]
      for (let k = 0; k < 3; k++) {
        let Y = y - 1.97 + 0.67 * k
        b(x, Y, z, w, 0.67, 0.55, [blue, aqua, blue][k])
        pl(x, Y, z + 0.3, w, 0.59, white, brackets)
        b(x, Y + 0.305, z, w, 0.076, 0.68, gold)
      }
      b(x, y + 0.06, z, w + 0.74, 0.37, 1.68, 0x0e6d70)
      for (let k = -w * 0.44; k <= w * 0.48; k += 0.49) {
        b(x + k, y - 0.21, z, 0.26, 0.41, 1.43, blue)
        b(x + k, y - 0.32, z, 0.4, 0.11, 1.12, gold)
      }
      roof(x, y + 0.43, z, w + 1.1, 3.44, 1.01, 0x195846, 0xefab49)
      for (let s of [-1, 1]) {
        let X = x + s * w * 0.5
        if (j * s >= 0) {
          obj(cyl, X, y * 0.55, z, 0.31, y * 1.16, 0.31, red)
          b(X, 0.67, z, 1.06, 1.34, 1.22, stone)
          b(X, 0.12, z, 1.4, 0.24, 1.54, darkStone)
          b(X, 1.36, z, 1.22, 0.2, 1.34, darkStone)
          o(X, y * 1.13 + 0.38, z, 0.28, 0.7, 0.28, gold)
        }
        bar(x + s * (w * 0.5 - 1.65), y - 2.18, z, X, y - 3.4, z, 0.38, aqua, mat, box)
        lamp(X - s * 0.97, y - 3.2, z, 0.33)
      }
    }
    b(0, 7.55, z + 0.46, 3.9, 1.44, 0.32, gold)
    pl(0, 7.55, z + 0.64, 3.77, 1.33, white, sign('正阳桥', '#142945', '#ffde73'))
    let Z = -92
    b(0, 5.82, Z, 59, 11.64, 24, darkStone, wall)
    b(0, 11.6, Z, 59.8, 0.5, 24.6, stone)
    for (let j = -15; j <= 15; j++) b(j * 1.93, 12.09, Z + 11.46, 1.37, 1.24, 1.3, darkStone)
    b(0, 3.41, Z + 12.1, 6, 6.84, 0.23, dk)
    obj(cyl, 0, 6.82, Z + 12.1, 3, 0.24, 3, dk, mat, 0, pi / 2)
    b(0, 20.65, Z, 47, 18.22, 17, 0xc3bec1, wall)
    for (let i = 0; i < 4; i++)
      for (let j = -6; j <= 6; j++) {
        let x = 3.55 * j,
          y = 13.98 + i * 3.87
        b(x, y, Z + 8.72, 1.67, 2.12, 0.56, stone)
        b(x, y, Z + 9.09, 1.28, 1.86, 0.26, 0x161827)
      }
    for (let s of [-1, 1]) {
      b(s * 23.47, 20.58, Z + 7.3, 1.3, 17.4, 4.8, slate)
      b(s * 24.13, 21.71, Z + 9.8, 1.27, 2.3, 1.23, stone)
    }
    roof(0, 28.05, Z, 52, 22, 3.2, slate, 0x47695c)
    b(0, 30.9, Z, 39, 3.1, 14, slate)
    roof(0, 32.24, Z, 46, 19.3, 5.2, slate, 0x376858)
  }
  function street() {
    gateway()
    const windows = mb(
      paint(512, 512, (k, w, h) => {
        let g = k.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#733b19')
        g.addColorStop(0.17, '#ffc671')
        g.addColorStop(0.7, '#9a5a28')
        g.addColorStop(1, '#482415')
        k.fillStyle = g
        k.fillRect(0, 0, w, h)
        for (let j = 0; j < 4; j++) {
          let y = 167 + j * 91
          k.fillStyle = '#44170f'
          k.fillRect(0, y, 512, 11)
          for (let x = 0; x < 512; x += 27) {
            let height = rand() * 25 + 25
            k.fillStyle = pick(['#ffdd74', '#cb511c', '#b5320a', '#ffecbf', '#893318'])
            k.fillRect(x, y - height, 23, height)
            k.fillStyle = '#642304'
            k.fillRect(x + 3, y - height * 0.75, 13, 10)
            k.fillStyle = '#ffdb91'
            k.fillRect(x + 1, y - height * 0.5, 16, 4)
          }
        }
        k.fillStyle = '#371916'
        for (let i = 0; i < 6; i++) k.fillRect(102 * i, 0, 10, h)
        k.fillStyle = '#ffe5b777'
        k.beginPath()
        k.moveTo(218, 0)
        k.lineTo(30, 512)
        k.lineTo(117, 512)
        k.lineTo(305, 0)
        k.fill()
        grit(k, w, h, 25)
      }),
    )
    const restaurant = mb(
      paint(1152, 480, (k, w, h) => {
        let gradient = k.createLinearGradient(0, 0, 0, h)
        for (let [a, c] of [
          [0, '#331910'],
          [0.22, '#ffae43'],
          [0.57, '#9f4016'],
          [0.83, '#4e1e13'],
          [1, '#201113'],
        ])
          gradient.addColorStop(a, c)
        k.fillStyle = gradient
        k.fillRect(0, 0, w, h)
        k.fillStyle = '#a03311'
        k.fillRect(0, 148, w, 8)
        for (let j = 0; j < 8; j++) {
          let x = 68 + j * 147
          k.fillStyle = '#501c0f'
          k.fillRect(x - 4, 0, 7, 45)
          k.fillStyle = '#ffc674'
          k.fillRect(x - 39, 156, 73, 68)
          k.fillStyle = '#79230a'
          k.fillRect(x - 37, 159, 69, 62)
          k.fillStyle = '#e3994b'
          k.beginPath()
          k.ellipse(x, 185, 24, 24, 0, 0, tau)
          k.fill()
          k.fillStyle = '#de4c10'
          k.beginPath()
          k.ellipse(x, 66, 33, 41, 0, 0, tau)
          k.fill()
          k.fillStyle = '#ffa343'
          k.beginPath()
          k.ellipse(x, 72, 24, 33, 0, 0, tau)
          k.fill()
          k.fillStyle = '#fff6cc'
          k.beginPath()
          k.ellipse(x, 84, 17, 20, 0, 0, tau)
          k.fill()
          k.fillStyle = '#351a14'
          k.fillRect(x - 55, 336, 129, 11)
          k.fillRect(x - 42, 343, 10, 120)
          k.fillRect(x + 53, 343, 10, 120)
          if (j === 2 || j === 4 || j === 6) continue
          for (let s of [-1, 1]) {
            let X = x + 46 * s,
              y = 256 + rand() * 20
            k.fillStyle = pick(['#341912', '#261810', '#442419'])
            k.beginPath()
            k.ellipse(X, y, 19, 22, 0, 0, tau)
            k.fill()
            k.beginPath()
            k.ellipse(X, y + 61, 26, 48, -s * 0.23, 0, tau)
            k.fill()
            k.fillRect(X - 18, 329, 37, 37)
            k.fillStyle = '#371815'
            k.fillRect(X - 22 + 13 * s, 317, 46, 75)
            k.fillStyle = '#ffc374'
            k.fillRect(X - 6 - 19 * s, 324, 15, 11)
          }
        }
        k.fillStyle = '#1b1112'
        for (let j = 0; j < 8; j++) k.fillRect(j * 163, 0, 14, 480)
        k.fillRect(0, 103, 1152, 10)
        k.fillStyle = '#ffe6b241'
        for (let j = 0; j < 4; j++) {
          k.beginPath()
          k.moveTo(270 * j + 140, 0)
          k.lineTo(270 * j + 94, 0)
          k.lineTo(270 * j - 34, 480)
          k.lineTo(270 * j + 12, 480)
          k.fill()
        }
        grit(k, w, h, 20)
      }),
    )
    const lattice = m(
      paint(360, 220, (k, w, h) => {
        k.fillStyle = '#23222b'
        k.fillRect(0, 0, w, h)
        k.fillStyle = '#87472e'
        for (let i = 0; i <= 15; i++) k.fillRect(i * 24, 0, i % 3 === 0 ? 8 : 3, h)
        for (let j = 0; j < 8; j++) k.fillRect(0, j * 32, w, 4)
        k.fillStyle = '#edc688'
        for (let i = 0; i < 5; i++) k.fillRect(i * 72 + 8, 36, 63, 28)
      }),
    )
    const shops = [
      '绸缎庄',
      '小面馆',
      '茶庄',
      '烧麦馆',
      '果子铺',
      '鞋庄',
      '老北京',
      '涮羊肉',
      '爆肚',
      '北京烤鸭',
      '豆汁儿',
      '糕点',
      '京味儿',
      '老茶馆',
      '京八件',
      '大碗茶',
      '铜锅',
      '炒肝儿',
      '冰糖葫芦',
      '糖炒栗子',
    ]
    let idx = 0
    for (let s of [-1, 1]) {
      const a = (-s * pi) / 2
      for (let j = 0; j < 7; j++) {
        const z = j * 7.6 - 11,
          y = 6.38 + rand() * 1.4,
          X = s * 7.62,
          nm = shops[idx++],
          dark = j % 2 === 1 ? '#271c14' : '#5e1711'
        b(s * 12, y * 0.5, z, 8.2, y, 7.59, white, wall)
        b(X, 0.185, z, 1.46, 0.37, 7.6, darkStone)
        b(X - s * 0.43, 0.082, z, 1.39, 0.164, 7.6, darkStone)
        b(X, 1.57, z, 1.03, 2.54, 7.4, dk)
        const bistro = /烧麦|面馆|涮|爆|烤|豆汁|茶馆/.test(nm)
        pl(
          X - s * 0.53,
          1.61,
          z,
          6.86,
          2.18,
          pick([0xffdebc, white, 0xffcd9e]),
          bistro ? restaurant : windows,
          a,
        )
        b(X - s * 0.63, 0.53, z, 0.32, 0.14, 6.9, wood)
        if (j % 2 === 0) {
          b(X - s * 0.61, 1.54, z, 0.17, 2.31, 1.27, dk)
          pl(X - s * 0.714, 1.53, z, 1.26, 2.16, white, lattice, a)
          b(X - s * 0.74, 1.11, z, 0.12, 1.08, 1.19, wood)
          b(X - s * 0.823, 1.22, z + 0.025, 0.066, 0.37, 0.036, gold)
        } else {
          for (let k = -3; k <= 3; k++) b(X - s * 0.647, 1.53, z + k * 1.07, 0.11, 2.31, 0.044, wood)
          for (let k = -1; k <= 1; k++) b(X - s * 0.647, 1.54 + k * 0.69, z, 0.094, 0.042, 6.93, wood)
        }
        if (j % 3 === 1) {
          for (let k = 0; k < 8; k++)
            b(X - s * 1.06, 2.34, z + (k - 3.5) * 0.31, 0.06, 0.68, 0.296, 0x5a1722)
          for (let d of [-1, 1]) obj(cyl, X - s * 1.08, 1.34, z + d * 1.23, 0.052, 2.64, 0.052, dk)
          b(X - s * 1.03, 2.65, z, 0.074, 0.073, 2.65, gold)
        }
        if (j % 3 === 2) {
          b(X - s * 1.36, 0.73, z - 1.15, 0.12, 1.08, 0.87, dk)
          pl(
            X - s * 1.434,
            0.75,
            z - 1.15,
            0.79,
            0.99,
            white,
            sign(bistro ? '热菜' : '新品', '#661412', '#ffdb80', true),
            a,
          )
        }
        if (j === 2 || j === 5 || j === 1) {
          for (let k = -5; k <= 5; k++) {
            let Z = z + 0.56 * k
            b(X - s * 0.97, y - 2.03, Z, 0.137, 0.83, 0.071, wood)
          }
          b(X - s * 0.97, y - 1.56, z, 0.14, 0.104, 6.5, wood)
          b(X - s * 0.39, y - 2.38, z, 1.41, 0.16, 6.8, dk)
        }
        pl(X - s * 1.49, 0.023, z, 4.21, 5.88, 0xef7130, glow, 0, -pi / 2)
        for (let t = -1; t <= 1; t++) {
          pl(X - s * 0.04, y - 1.15, z + t * 2.39, 2.3, 1.82, white, lattice, a)
          obj(cyl, X - s * 0.63, 2.03, z + t * 2.41, 0.105, 3.61, 0.105, wood)
          obj(cyl, X - s * 0.63, 0.52, z + t * 2.41, 0.169, 0.42, 0.169, slate)
        }
        b(X - s * 0.41, 3.14, z, 0.8, 0.89, 7.57, wood)
        b(X - s * 0.87, 3.13, z, 0.21, 1.02, 4.03, 0xcb963a)
        pl(X - s * 1, 3.13, z, 3.96, 0.94, white, sign(nm, dark, '#ffe9a2'), a)
        for (let k = 0; k < 2; k++) {
          let Y = k === 1 ? y : 3.93
          b(X - s * 0.21, Y, z, 2.28, 0.276, 7.63, slate, mat, 0, 0, s * 0.34)
          b(X - s * 1.36, Y - 0.38, z, 0.14, 0.154, 7.63, 0x6a542c)
          b(X - s * 1.47, Y - 0.37, z, 0.041, 0.045, 7.63, 0xffd589, lit)
          for (let t = -3.7; t < 3.75; t += 0.22)
            obj(
              cyl,
              X - s * 1.24,
              Y - 0.288,
              z + t,
              0.076,
              0.49,
              0.076,
              0x464456,
              mat,
              0,
              0,
              pi / 2 + s * 0.34,
            )
        }
        if (j % 2 === (s > 0 ? 0 : 1)) {
          b(X - s * 2.16, 5.47, z + 1.84, 0.98, 3.42, 0.21, 0xf7b43e)
          pl(X - s * 2.16, 5.47, z + 1.96, 0.93, 3.37, white, sign(nm, '#881d11', '#fff2b7', true))
          b(X - s * 1.27, 7.24, z + 1.85, 2.9, 0.14, 0.14, wood)
        }
        for (let d of [-1, 1]) {
          lamp(X - s * 1.27, 2.85, z + d * 2.76, 0.31)
          obj(cyl, X, 3.24, z + d * 3.6, 0.2, 6.48, 0.2, wood)
        }
        shade(s * 6.96, z, 6.36, 15.78)
      }
      for (let z of [-9, 10, 23]) {
        tree(s * 5.16, z, z === -9 ? 4.2 : 5.16 + rand() * 1.96)
        b(s * 5.16, 0.105, z, 1.45, 0.21, 1.6, slate)
        b(s * 5.16, 0.21, z, 1.19, 0.1, 1.39, dk)
      }
      for (let z of [-14, -2, 14, 26]) {
        let x = s * 4.86
        shade(x, z, 2.55, 2.55)
        obj(cyl, x, 2.23, z, 0.06, 4.48, 0.06, slate)
        obj(cyl, x, 0.46, z, 0.153, 0.91, 0.153, dk)
        for (let i = -1; i <= 1; i++) {
          let Z = z + i * 0.472,
            Y = i === 0 ? 4.72 : 4.36
          b(x, Y - 0.26, Z, 0.31, 0.22, 0.31, slate)
          b(x, Y - 0.31, z + i * 0.25, 0.08, 0.09, 0.54, slate)
          o(x, Y, Z, 0.19, 0.25, 0.19, 0xffedb4, lit)
          blob(x, Y, Z + 0.14, 1.2, 1.2, 0xffdb84)
        }
      }
      for (let z of [-14, 14, 30]) {
        let x = s * 5.2
        if (z !== 30) continue
        b(x, 1, z, 0.56, 2, 0.28, slate)
      }
      b(s * 1.2, 0.007, 0, 0.148, 0.012, 81, 0x373537)
      b(s * 1.2, 0.015, 0, 0.064, 0.009, 81, 0xc2c0b0)
      b(s * 3.81, 0.007, 0, 0.068, 0.012, 81, 0x615343)
      for (let j = -17; j < 30; j += 0.7) {
        b(s * 1.2, 0.013, j, 0.18, 0.027, 0.046, 0x615554)
      }
      for (let j = -13; j < 33; j += 4.5) {
        let x = s * (4.8 + rand() * 0.39)
        if (Math.abs(j - 3) < 3 && s === 1) continue
        obj(cyl, x, 0.31, j, 0.081, 0.62, 0.081, slate)
        o(x, 0.62, j, 0.083, 0.087, 0.083, 0x67666b)
        obj(cyl, x, 0.52, j, 0.089, 0.046, 0.089, gold)
        shade(x, j, 0.57, 0.59)
      }
    }
    shade(3.57, 3, 3.6, 5.4)
    shade(3.64, 3, 2.2, 3.1)
    const rail = 0x77361b
    for (let d of [-1, 1])
      for (let s of [-1, 1]) {
        let x = 3.54 + d * 0.46,
          z = 3 + s * 0.85
        obj(cyl, x, 0.24, z, 0.229, 0.075, 0.229, 0x262326, mat, 0, 0, pi / 2)
        obj(cyl, x, 0.24, z, 0.149, 0.09, 0.149, 0xb98e55, mat, 0, 0, pi / 2)
        b(x, 1.47, z, 0.054, 1.85, 0.054, rail)
        obj(cyl, x, 0.24, z, 0.084, 0.115, 0.084, 0x512e20, mat, 0, 0, pi / 2)
        obj(cyl, x, 0.24, z, 0.041, 0.127, 0.041, gold, mat, 0, 0, pi / 2)
        shade(x, z, 0.41, 0.69, 0x160e10)
        for (let i = 0; i < 3; i++) b(x, 0.24, z, 0.099, 0.019, 0.302, 0x462418, mat, 0, (pi * i) / 3)
      }
    b(3.54, 0.62, 3, 0.98, 0.64, 2.1, 0x9f1b0e)
    b(3.54, 0.98, 3, 1.12, 0.093, 2.21, rail)
    let banner = sign('冰糖葫芦', '#9d1b08', '#ffea9f')
    pl(3.01, 0.634, 3, 2, 0.51, white, banner, -pi / 2)
    pl(3.54, 0.64, 4.062, 1, 0.45, white, sign('京味', '#a01b09', '#ffdda3'))
    for (let j = 0; j < 12; j++) {
      let z = 2.01 + 0.18 * j
      b(3.54, 2.41, z, 1.46, 0.096, 0.184, j % 2 === 0 ? 0xe94617 : 0xffcc80)
      b(2.832, 2.29, z, 0.046, 0.246, 0.184, j % 2 === 0 ? 0xd13c13 : 0xffc679)
      o(2.832, 2.18, z, 0.027, 0.091, 0.091, j % 2 === 0 ? 0xd13c13 : 0xffc679)
    }
    b(3.55, 2.29, 4.119, 1.41, 0.41, 0.05, wood)
    pl(3.55, 2.29, 4.15, 1.39, 0.38, white, banner)
    for (let j = 0; j < 11; j++)
      for (let i = 0; i < 3; i++) {
        let x = 3.22 + i * 0.21,
          z = 2.26 + 0.14 * j,
          dx = (i - 1) * 0.1,
          dz = (j - 5.5) * 0.017,
          H = 1.48 + rand() * 0.29
        bar(x, 1, z, x + dx, H + 0.05, z + dz, 0.008, 0xe6b87a)
        for (let k = 0; k < 6; k++) {
          let y = H - k * 0.086,
            u = (y - 1) / (H - 0.95),
            X = x + dx * u,
            Z = z + dz * u
          o(X, y, Z, 0.05, 0.049, 0.05, pick([0xff3211, 0xdb1204, 0xf52106]), mat)
          o(X - 0.037, y + 0.026, Z + 0.019, 0.011, 0.009, 0.009, 0xffcc76, lit)
        }
      }
    lamp(3.54, 1.89, 4.24, 0.194)
    leaves(384, 12)
  }
  if (temple) heaven()
  else street()
  show()
  function pigeons() {
    const birds = temple
      ? [
          [-1.62, 10.84, 0.93, 0.27],
          [-1.14, 11.94, 0.66, -0.42],
          [-2.23, 11.58, 0.8, 0.59],
          [-1.92, 12.36, 0.68, -0.53],
          [1.05, 9.48, 1.59, 0.49],
          [1.62, 9.85, 1.37, -0.42],
          [1.48, 8.7, 1.69, -0.21],
        ]
      : Array.from({ length: 14 }, (_, j) => [0, 0, 0.35 + 0.078 * j, rand() * 2 - 1])
    const n = birds.length,
      parts = 22,
      body = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), mat, n * parts),
      shadows = new T.InstancedMesh(plane, ao, n)
    body.frustumCulled = shadows.frustumCulled = false
    body.castShadow = true
    body.receiveShadow = true
    shadows.renderOrder = 2
    scene.add(body, shadows)
    const base = new T.Matrix4(),
      head = new T.Matrix4(),
      wing = new T.Matrix4(),
      end = new T.Matrix4(),
      local = new T.Matrix4(),
      H = new T.Matrix4(),
      Q = new T.Quaternion(),
      P = new T.Vector3(),
      S = new T.Vector3(),
      C = new T.Color()
    function matrix(out, x, y, z, w, h, d, ax = 0, ay = 0, az = 0) {
      return out.compose(P.set(x, y, z), Q.setFromEuler(e.set(ax, ay, az, 'YXZ')), S.set(w, h, d))
    }
    let k = 0
    function oval(parent, x, y, z, w, h, d, col, ax, ay, az) {
      H.multiplyMatrices(parent, matrix(local, x, y, z, w, h, d, ax, ay, az))
      body.setMatrixAt(k, H)
      body.setColorAt(k++, C.set(col))
    }
    const smooth = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t))
    const update = (t) => {
      k = 0
      body.visible = temple ? t < 4.55 : t < 5.35
      shadows.visible = temple && t < 4.45
      if (!body.visible) return
      for (let i = 0; i < n; i++) {
        const [X, Z, at, r] = birds[i],
          s = X < 0 ? -1 : 1,
          u = Math.max(0, t - at),
          force = temple ? smooth(u / 0.26) : 1
        const beat = t * (30 + 2.31 * r) + i * 1.6,
          wingCycle = temple ? 1 : 0.65 + 0.35 * cos(4 * t + i * 0.06),
          up = sin(beat) * wingCycle,
          streak = 1 - Math.exp(-4.3 * u)
        const x = temple ? X + s * u * streak * (2.16 + ((0.34 * i) % 1.5)) : 19 - 11 * (t - at) + r * 2
        const y = temple
          ? 0.123 + u * (1.92 + 0.52 * r) * streak + force * (0.064 * up + 0.075)
          : 13.1 + 1.14 * r - 0.75 * cos(1.53 * t + i * 0.29) + 0.043 * up
        const z = temple
          ? Z - u * streak * (4.3 + 0.56 * r)
          : -10.9 + 2.1 * cos(0.97 * t + 0.39 * i) + 3.46 * r
        const scale = temple ? 1.16 + 0.07 * r : 1.57 + 0.21 * r,
          peck = (1 - force) * Math.pow(Math.max(0, sin(t * 8 + i * 2)), 3)
        const heading = temple ? r * 1.9 * (1 - force) - s * 0.58 * force : 1.46
        const pitch = temple
          ? (0.17 - peck * 0.63) * (1 - force) + (0.59 - 0.29 * smooth(u / 0.8)) * force
          : 0.026
        matrix(base, x, y, z, scale, scale, scale, pitch, heading, force * 0.1 * sin(2 * t + i))
        const bodyColor = [0x868897, 0xc4bfba, 0xddd8bf, 0x9396a7][i % 4],
          primary = [0x394455, 0x4a4244, 0x939286, 0x283549][i % 4],
          neck = [0x25313a, 0x49383c, 0xdcdacf, 0x1e3e3a][i % 4]
        oval(base, 0, 0, 0, 0.054, 0.058, 0.111, bodyColor)
        oval(base, 0, -0.003, 0.108, 0.051, 0.012, 0.079, primary, 0.12)
        head.multiplyMatrices(
          base,
          matrix(local, 0, 0.014, -0.066, 1, 1, 1, -0.19 - 0.91 * peck - 0.27 * force),
        )
        oval(head, 0, 0.018, -0.01, 0.041, 0.06, 0.04, neck, -0.37)
        oval(head, 0, 0.068, -0.027, 0.032, 0.035, 0.037, primary)
        oval(head, 0, 0.068, -0.067, 0.009, 0.01, 0.026, 0xcca06c)
        for (let a of [-1, 1]) {
          oval(head, 0.03 * a, 0.072, -0.039, 0.004, 0.005, 0.005, 0xffb043)
          oval(base, a * 0.021, -0.063 + force * 0.045, 0.01, 0.006, 0.031, 0.005, 0xb84e38, force * 1.28)
          oval(base, a * 0.021, -0.091 + force * 0.062, -0.002, 0.008, 0.005, 0.018, 0xbb4930)
          const fold = 1 - force
          wing.multiplyMatrices(
            base,
            matrix(local, 0.028 * a, 0.014, -0.036, 1, 1, 1, 0, -a * fold * 1.41, force * up * a * 1.13),
          )
          oval(wing, 0.073 * a, 0.001, 0.019, 0.09, 0.016, 0.061, bodyColor)
          oval(wing, 0.08 * a, 0.004, 0.05, 0.056, 0.015, 0.011, primary)
          end.multiplyMatrices(
            wing,
            matrix(
              local,
              0.135 * a,
              0,
              0.001,
              1,
              1,
              1,
              0,
              -a * (0.24 + 0.16 * cos(beat)),
              a * force * 0.49 * sin(beat - 0.92),
            ),
          )
          oval(end, 0.096 * a, 0, 0.021, 0.109, 0.011, 0.04, primary)
          oval(end, 0.086 * a, 0, 0.043, 0.1, 0.01, 0.029, primary, 0, -a * 0.12)
          oval(end, 0.071 * a, 0, 0.067, 0.088, 0.009, 0.017, primary, 0, -a * 0.24)
        }
        const w = temple ? 0.5 * (1 - smooth(u / 1.5)) : 0.001
        shadows.setMatrixAt(i, matrix(local, x, 0.019, z, w + 0.001, w * 1.22 + 0.001, 1, -pi / 2, heading))
        shadows.setColorAt(i, C.set(0x281a1b))
      }
      body.count = k
      body.instanceMatrix.needsUpdate = true
      body.instanceColor.needsUpdate = true
      shadows.instanceMatrix.needsUpdate = true
      shadows.instanceColor.needsUpdate = true
    }
    update(0)
    return update
  }
  return pigeons()
}
