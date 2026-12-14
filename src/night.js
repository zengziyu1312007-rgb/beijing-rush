import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const pi = Math.PI,
  tau = 2 * pi,
  sin = Math.sin,
  cos = Math.cos,
  V = (...a) => new T.Vector3(...a)
const W = 0xffe3b0,
  D = 0x182032,
  B = 0x5af6ff,
  R = 0xff4064
export function night(scene, id) {
  let seed = 261214,
    random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const market = id === 'sanlitun',
    group = new T.Group(),
    tick = [],
    cache = new Map(),
    bins = new Map()
  scene.add(group)
  const mat = (c, b = true) => {
    if (c.isMaterial) return c
    let k = c + ':' + b
    if (!cache.has(k))
      cache.set(k, new (b ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ color: c, side: T.DoubleSide }))
    return cache.get(k)
  }
  function add(g, m) {
    if (!bins.has(m)) bins.set(m, [])
    bins.get(m).push(g)
  }
  function box(x, y, z, w, h, d, c, a = 0, lit = false) {
    add(new T.BoxGeometry(w, h, d).rotateY(a).translate(x, y, z), mat(c, lit))
  }
  const beam = (a, b, w, h, c, lit = false) => {
    let p = V(...a),
      q = V(...b),
      dir = q.clone().sub(p),
      mid = p.add(q).multiplyScalar(0.5)
    let quat = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().normalize())
    add(new T.BoxGeometry(w, h, dir.length() + 0.01).applyQuaternion(quat).translate(...mid), mat(c, lit))
  }
  function cyl(x, y, z, rt, rb, h, n, c, lit = false) {
    add(new T.CylinderGeometry(rt, rb, h, n).translate(x, y, z), mat(c, lit))
  }
  function plane(x, y, z, w, h, c, a = 0) {
    add(new T.PlaneGeometry(w, h).rotateY(a).translate(x, y, z), mat(c))
  }
  function texture(w, h, f, alpha = false) {
    const cvs = document.createElement('canvas')
    cvs.width = w
    cvs.height = h
    const ctx = cvs.getContext('2d')
    f(ctx, w, h)
    const tex = new T.CanvasTexture(cvs)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return new T.MeshBasicMaterial({ map: tex, transparent: alpha, depthWrite: !alpha, side: T.DoubleSide })
  }
  function label(txt, back = '#101820', ink = '#fff', width = 1024) {
    return texture(
      width,
      160,
      (c, w, h) => {
        if (back) {
          c.fillStyle = back
          c.fillRect(0, 0, w, h)
        }
        c.fillStyle = ink
        c.shadowColor = ink
        c.shadowBlur = 6
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '700 111px "PingFang SC","Helvetica Neue",sans-serif'
        c.fillText(txt, w / 2, 85, w * 0.91)
      },
      !back,
    )
  }
  const glow = texture(
    128,
    128,
    (c, w, h) => {
      let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      ;[0, 0.05, 0.14, 0.32, 0.65, 1].forEach((r, i) =>
        g.addColorStop(r, 'rgba(255,232,198,' + [1, 0.9, 0.42, 0.18, 0.05, 0][i] + ')'),
      )
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    },
    true,
  )
  glow.blending = T.AdditiveBlending
  function lamp(x, z, h = 4.4) {
    cyl(x, h * 0.5, z, 0.044, 0.085, h, 8, 0x526070)
    cyl(x, 0.3, z, 0.132, 0.17, 0.6, 8, 0x363747)
    cyl(x, h, z, 0.36, 0.23, 0.16, 10, 0x222836)
    cyl(x, h - 0.13, z, 0.23, 0.18, 0.12, 10, W, true)
    plane(x, h - 0.14, z + 0.2, 2.7, 2.7, glow)
  }
  const floor = new Reflector(new T.PlaneGeometry(340, 280), {
    textureWidth: 320,
    textureHeight: 180,
    multisample: 0,
    clipBias: 0.002,
  })
  floor.rotation.x = -pi / 2
  floor.camera.layers.set(9)
  floor.position.z = -34
  floor.material.vertexShader =
    'varying vec2 tile;\n' + floor.material.vertexShader.replace('vUv =', 'tile = position.xy; vUv =')
  floor.material.fragmentShader = `
  uniform sampler2D tDiffuse; varying vec4 vUv; varying vec2 tile;
  #include <logdepthbuf_pars_fragment>
  float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
  #include <logdepthbuf_fragment>
   vec2 p=tile*vec2(1.12,2.24);p.x+=mod(floor(p.y),2.)*.5;
   vec2 edge=.5-abs(fract(p)-.5);float seam=min(edge.x,edge.y);
   float block=hash(floor(p));
   float wet=vn(tile*.82)*.6+vn(tile*3.)*.4;
   float grain=vn(tile*92.);
   float k=.32+wet*.68;
   vec2 u=vUv.xy/vUv.w+vec2(vn(tile*23.)-.5,grain-.5)*(.025-.021*wet);
   vec2 v=vec2(.0009,.008)*(1.15-wet);
   vec3 r=texture2D(tDiffuse,u).rgb*.23;
   for(int i=1;i<=4;i++){r+=(texture2D(tDiffuse,u+v*float(i)).rgb+texture2D(tDiffuse,u-v*float(i)).rgb)*.096;}
   vec3 dark=vec3(.033,.042,.060)*(.4+block*.58+grain*.4);
   float skim=1.-min(1.,abs(vUv.w)*.021);
   vec3 col=dark+r*k*(.12+.43*smoothstep(.25,.86,wet))*(1.08-.34*skim);
   col*=.54+.46*smoothstep(.003,.016,seam);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
  scene.add(floor)
  const shadows = new T.Mesh(new T.PlaneGeometry(125, 125), new T.ShadowMaterial({ opacity: 0.47 }))
  shadows.rotation.x = -pi / 2
  shadows.position.y = 0.001
  shadows.receiveShadow = true
  scene.add(shadows)
  function tower(x, z, w, h) {
    let color = ['#ffdd9c', '#a8d3ff', '#e1faff', '#dba774'][Math.floor(random() * 4)]
    let m = windows[Math.floor(random() * windows.length)]
    box(x, 0.5 * h, z, w, h, w, 0x182134, 0, true)
    plane(x, 0.5 * h, z + 0.5 * w + 0.03, w, h, m)
    plane(x - Math.sign(x) * (0.5 * w + 0.03), 0.5 * h, z, w, h, m, -Math.sign(x) * pi * 0.5)
    box(x, h, z, w, 0.11, w, random() > 0.5 ? 0x819df3 : 0xfcac6d, 0, true)
    cyl(x, h + 1.2, z, 0.04, 0.06, 2.4, 5, D)
    cyl(x, h + 2.4, z, 0.13, 0.13, 0.21, 5, R, true)
  }
  let windows = Array.from({ length: 5 }, (_, i) =>
    texture(256, 1024, (c, w, h) => {
      c.fillStyle = ['#14243a', '#161e32', '#202135', '#282132', '#11182a'][i]
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 48; j++) {
        let lit = random()
        for (let k = 0; k < 14; k++) {
          c.fillStyle = random() > 0.54 ? '#9dbdf2' : '#ffe3b5'
          c.globalAlpha = lit * random() ** 3 * 0.85
          c.fillRect(3 + k * 18, 5 + j * 21, 15, 14)
        }
      }
    }),
  )
  for (let i = -8; i < 9; i++)
    tower(
      i * 13 + 4,
      -(market ? 74 : 125) - random() * 13,
      9 + random() * 5,
      12 + random() * (market ? 48 : 24),
    )
  if (market) sanlitun()
  else nest()
  for (const [m, geos] of bins) {
    // Keep shared vertices on walls and beams. Convert only if a batch mixes index types.
    const mixed = geos.some((g) => g.index) && geos.some((g) => !g.index)
    const batch = mixed ? geos.map((g) => (g.index ? g.toNonIndexed() : g)) : geos
    const obj = new T.Mesh(mergeGeometries(batch), m)
    geos.length = 0
    obj.layers.enable(9)
    group.add(obj)
  }
  bins.clear()
  return (t) => {
    for (let f of tick) f(t)
  }
  function nest() {
    // Hyperbolic roof lip above an elliptical vermilion bowl. The diagonal columns continue up over the roof.
    for (let s of [-1, 1]) {
      for (let i = 0; i < 14; i++) tower(s * (76 + random() * 13), -116 + i * 14, 12, 14 + random() * 32)
      for (let i = 0; i < 12; i++) tower(s * (6 + 14 * i), 80 + random() * 12, 11, 12 + random() * 26)
      for (let i = 0; i < 25; i++) {
        const x = s * 56,
          z = -61 + i * 4.7
        cyl(x, 2, z, 0.08, 0.13, 4, 9, 0x44383c)
        add(
          new T.IcosahedronGeometry(2.6 + random() * 0.6, 1).scale(1.26, 1.04, 1.32).translate(x, 5, z),
          mat(0x143d36, false),
        )
        if (i % 2 === 0) lamp(s * 51, z, 5)
      }
    }
    const cx = 8,
      cz = -65,
      radX = 52,
      radZ = 32
    function pt(a, v, dr = 0) {
      const h = 18.3 - 5.15 * cos(2 * a),
        f = 0.92 + 0.08 * v
      return [cx + sin(a) * (radX * f + dr), 0.25 + h * v, cz + cos(a) * (radZ * f + dr)]
    }
    for (let j = 0; j < 23; j++) {
      let dr = -14 + j * 0.47
      add(
        new T.CylinderGeometry(1, 1, 0.47, 72)
          .scale(radX + dr, 1, radZ + dr)
          .translate(cx, 0.26 + j * 0.39, cz),
        mat(j % 3 ? 0x802534 : 0xab5244),
      )
    }
    box(cx, 9.14, cz, 53, 0.15, 29, 0x195239, 0, true)
    for (let z of [-14.2, 14.2]) box(cx, 9.23, cz + z, 51, 0.04, 0.126, 0xccccaa, 0, true)
    for (let x of [-25.5, 0, 25.5]) box(cx + x, 9.23, cz, 0.125, 0.04, 28.4, 0xccccaa, 0, true)
    for (let j = 0; j < 16; j++) {
      let dr = -10 + j * 0.6
      const g = new T.PlaneGeometry(1, 1, 96, 1)
      for (let i = 0; i <= 96; i++)
        for (let k = 0; k <= 1; k++)
          g.attributes.position.setXYZ(i + k * 97, ...pt((tau * i) / 96, 0.943, dr + k * 0.601))
      add(g, mat(j % 4 ? 0x936270 : 0x754352))
    }
    let red = texture(2048, 512, (c, w, h) => {
      const grd = c.createLinearGradient(0, 0, 0, h)
      ;['#540719', '#df1021', '#ff361f', '#fc2920', '#d62022', '#a20e17', '#39101f'].forEach((v, i) =>
        grd.addColorStop(i / 6, v),
      )
      c.fillStyle = grd
      c.fillRect(0, 0, w, h)
      for (let j = 0; j < 128; j++) {
        c.fillStyle = 'rgba(50,0,0,.23)'
        c.fillRect(j * 16, 0, 1, h)
      }
      for (let j = 0; j < 11; j++) {
        c.fillStyle = j % 3 ? '#b8172777' : '#610a17'
        c.fillRect(0, j * 44, w, j % 3 ? 2 : 8)
      }
      for (let j = 0; j < 212; j++) {
        c.fillStyle = j % 7 ? '#ffc05a' : '#86162a'
        c.fillRect(j * 9.67, 420, 6, 39)
      }
      for (let j = 0; j < 48; j++) {
        let x = j * 42.7
        let grd = c.createRadialGradient(x, 394, 0, x, 386, 113)
        grd.addColorStop(0, '#ffbd547c')
        grd.addColorStop(0.5, '#ff7c3729')
        grd.addColorStop(1, '#ff4b3800')
        c.fillStyle = grd
        c.fillRect(x - 113, 241, 226, 192)
        c.fillStyle = '#72123266'
        c.fillRect(x, 10, 2, 400)
      }
    })
    let g = new T.PlaneGeometry(1, 1, 128, 1)
    for (let i = 0; i <= 128; i++)
      for (let j = 0; j <= 1; j++)
        g.attributes.position.setXYZ(i + j * 129, ...pt((tau * i) / 128, 1 - j, -3))
    add(g, red)
    function arc(v, dr, w, c) {
      for (let i = 0; i < 96; i++)
        beam(pt((i * tau) / 96, v, dr), pt(((i + 1) * tau) / 96, v, dr), w, w, c, true)
    }
    for (let i = 0; i <= 5; i++) arc(0.985 - i * 0.006, -i * 1.55, 0.44, i % 2 ? 0x7c474a : 0x987f85)
    for (let i = 0; i <= 4; i++) arc(0.03 + i * 0.185, -1.9, 0.19, 0x842931)
    arc(1, 0, 0.5, 0xd7d6d6)
    arc(0.975, -0.6, 0.22, 0x8f939e)
    function strut(a, b, v0, v1, r, w, n, col) {
      let last = pt(a, v0, r)
      for (let k = 1; k <= n; k++) {
        let u = k / n,
          cur = pt(a + (b - a) * u, v0 + (v1 - v0) * u, r)
        beam(last, cur, w, w, col, true)
        last = cur
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24
      strut(a, a + 0.178, 0, 1, 0, 0.49, 7, 0xe0c6b0)
      strut(a + 0.004, a + 0.182, 0, 1, -0.32, 0.61, 7, 0x7c6870)
      strut(a + 0.12, a - 0.052, 0.03, 0.47, -0.77, 0.18, 4, 0xc29982)
      strut(a + 0.19, a - 0.05, 0.9 + random() * 0.1, 0.47 + random() * 0.15, 0.25, 0.16, 4, 0xe8d8c8)
      strut(a + 0.15, a - 0.39, 0.32, 0.68, -0.53, 0.125, 7, 0x95676c)
      strut(a + 0.12, a - 0.144, 0.27, 0.07, -0.21, 0.22, 6, 0xb7aab0)
      strut(a + 0.108, a + 0.02, 0.05, 0.91, -1.22, 0.21, 4, 0x95595c)
      strut(a + 0.027, a + 0.149, 0, 1, -0.28, 0.33, 6, 0x97868a)
      strut(a, a - 0.23 - 0.17 * random(), 0.022, 1, 0.11, 0.32, 6, 0xe5dbd3)
      strut(a + 0.034, a + 0.38 + random() * 0.17, 0, 0.99, -0.4, 0.24, 7, 0xabb1bb)
      strut(a + 0.22, a - 0.44, 0.22 + random() * 0.35, 0.96, -0.7, 0.22, 10, 0xb59898)
      strut(a - 0.025, a + 0.7, 0.12, 0.6 + random() * 0.38, -0.12, 0.19, 12, 0xb3b5bf)
      strut(a + 0.22, a - 0.25, 0.35, 0.03, -0.6, 0.22, 8, 0x9b9498)
      beam(pt(a + 0.178, 1), pt(a + 0.155, 0.958, -8), 0.55, 0.43, 0xb9a096, true)
      let p = pt(a, 0.033, 0.3)
      plane(...p, 2.8, 2.8, glow)
    }
    for (let i = 0; i < 5; i++) box(cx, 0.15 + i * 0.17, -34 - i * 0.64, 94, 0.28, 2, 0x545063)
    box(8, 1.46, -32, 10.25, 2.84, 0.45, 0x3d3343)
    plane(8, 2.08, -31.7, 10, 1.2, label('国 家 体 育 场', '#5b1b25', '#ffedc6'))
    // Water Cube, foam cells in a single luminous ETFE panel
    const foam = texture(1024, 512, (c, w, h) => {
      c.fillStyle = '#1678d9'
      c.fillRect(0, 0, w, h)
      let sites = Array.from({ length: 185 }, () => [random() * w, random() * h])
      for (let [x, y] of sites) {
        let poly = [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h],
        ]
        for (let [a, b] of sites) {
          if (x === a && y === b) continue
          const val = ([xx, yy]) => (xx - (x + a) * 0.5) * (a - x) + (yy - (y + b) * 0.5) * (b - y)
          let next = []
          poly.forEach((p, i) => {
            let q = poly[(i + 1) % poly.length],
              v = val(p),
              s = val(q)
            if (v <= 0) next.push(p)
            if (v * s < 0)
              next.push([p[0] + ((q[0] - p[0]) * v) / (v - s), p[1] + ((q[1] - p[1]) * v) / (v - s)])
          })
          poly = next
        }
        let grad = c.createRadialGradient(x - 6, y - 6, 0, x, y, 70)
        grad.addColorStop(0, random() > 0.6 ? '#31cbff' : '#1673f4')
        grad.addColorStop(1, '#092875')
        c.fillStyle = grad
        c.strokeStyle = '#90f8ff'
        c.lineWidth = 1.8
        c.lineJoin = 'round'
        c.beginPath()
        poly.forEach((p) => c.lineTo(...p))
        c.closePath()
        c.fill()
        c.stroke()
      }
    })
    box(-42, 5.4, -33, 38, 10.8, 20, 0x1560cc, 0, true)
    add(new T.PlaneGeometry(38, 20).rotateX(-pi * 0.5).translate(-42, 10.826, -33), foam)
    plane(-42, 5.4, -22.96, 38, 10.8, foam)
    plane(-22.96, 5.4, -33, 20, 10.8, foam, pi / 2)
    for (let j = 0; j < 5; j++) {
      const h = [32, 37, 44, 38, 31][j],
        x = 42 + j * 2.8
      cyl(x, h * 0.48, -109, 0.63, 0.84, h, 12, 0xb7463e, true)
      for (let k of [-1, 1]) cyl(x + k * 0.37, h * 0.48, -108.37, 0.063, 0.067, h, 8, 0xffab65, true)
      cyl(x, h - 1.88, -109, 0.84, 1.2, 1.63, 12, 0xff6547, true)
      for (let i = 0; i < 7; i++)
        cyl(
          x,
          h - 2.1 + i * 0.38,
          -109,
          1 + i * 0.22,
          0.94 + i * 0.22,
          0.42,
          20,
          i % 2 ? 0xd13c43 : 0xffb95e,
          true,
        )
    }
    const banners = ['#008cdb', '#c32f66', '#ef924b'].map((color) =>
      texture(200, 800, (c, w, h) => {
        c.fillStyle = color
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#fff'
        c.font = 'bold 58px sans-serif'
        c.rotate(-pi / 2)
        c.fillText('BEIJING', -596, 127)
        c.fillRect(-729, 90, 82, 5)
        for (let j = 0; j < 4; j++) {
          c.fillRect(-271 + j * 36, 50, 20, 99)
        }
      }),
    )
    for (let s of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        lamp(s * 8.5, 30 - j * 8, 4.65)
        box(s * 10, 0.21, 30 - j * 8, 2.7, 0.42, 6.4, 0x5d606f)
        box(s * 10, 0.445, 30 - j * 8, 2.77, 0.07, 6.43, 0xc1b799)
        box(s * 8.62, 0.15, 30 - j * 8, 0.02, 0.062, 6.4, W, 0, true)
      }
      for (let j = 0; j < 56; j++)
        box(s * 4.53, 0.009, 31 - j * 1.15, 0.085, 0.017, 0.68, j % 5 ? 0x646a82 : W, 0, true)
      for (let j = 0; j < 8; j++) {
        const x = s * (12 + j * 1.52),
          z = -15
        cyl(x, 3.2, z, 0.031, 0.052, 6.4, 8, 0xb4c1df)
        plane(x + 0.33, 5.04, z + 0.042, 0.63, 2.48, banners[j % 3])
      }
    }
  }
  function sanlitun() {
    // The main pedestrian lane. Shop interiors are recessed from a continuous curtain wall.
    const neonblade = (txt, ink) =>
      texture(288, 1024, (c, w, h) => {
        c.fillStyle = '#101425'
        c.fillRect(0, 0, w, h)
        c.shadowBlur = 21
        c.shadowColor = ink
        c.strokeStyle = ink
        c.lineWidth = 8
        c.strokeRect(16, 16, w - 32, h - 32)
        c.fillStyle = ink
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = '900 194px "PingFang SC"'
        let n = txt.length
        Array.from(txt).forEach((ch, j) => c.fillText(ch, w / 2, 74 + ((j + 0.5) * (h - 148)) / n))
        c.lineWidth = 2
        c.strokeStyle = '#fff'
        c.strokeRect(16, 16, w - 32, h - 32)
      })
    const blades = [
      neonblade('现场音乐', '#ff6c8c'),
      neonblade('北京限定', '#57eafc'),
      neonblade('微醺', '#efb961'),
      neonblade('京味儿', '#94efd5'),
    ]
    const lights = [0x62f7ff, 0xff557e, 0xf9dc99, 0xa97aff, 0xdeff39, 0xff723e]
    const signs = [
      '京  酿  社',
      'UNFOLD',
      '巷 口 儿',
      'LOVERS',
      '一 盏 茶',
      'DISTRICT',
      'ON AIR',
      '北 斋',
      'B-SIDE',
      'NIGHT SHIFT',
      '野 路 子',
      '公 路 商 店',
    ]
    const shops = signs.map((s, i) =>
      label(
        s,
        i % 3 === 0 ? '#280f1a' : '#11151c',
        ['#ffcc75', '#bdfafe', '#ffeee7', '#ff8497'][i % 4],
        832,
      ),
    )
    const chrome = mat(0x535966, false),
      dark = mat(0x161921, false)
    const glass = new T.MeshBasicMaterial({
      color: 0x45779a,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const palette = [0xfbccd4, 0xabbaac, 0x716858, 0x2a262d, 0xc5965d, 0xe3d8c9, 0xe46046]
    const facade = Array.from({ length: 4 }, (_, k) =>
      texture(768, 384, (c, w, h) => {
        let g = c.createLinearGradient(0, 0, w, h)
        g.addColorStop(0, ['#782c53', '#242844', '#36777e', '#985433'][k])
        g.addColorStop(0.63, '#23334a')
        g.addColorStop(1, '#3c5363')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        for (let r = 0; r < 4; r++)
          for (let j = 0; j < 8; j++) {
            let x = j * 96,
              y = r * 96
            c.fillStyle = ['#524855', '#545d6f', '#848988', '#e7e293'][Math.floor(random() * 4)]
            c.globalAlpha = 0.16 + random() * 0.11
            c.fillRect(x, y, 96, 96)
            c.fillStyle = '#080d17'
            c.globalAlpha = 0.78
            c.fillRect(x, y, 1.8, 96)
            c.fillRect(x, y, 96, 2)
            if (random() < 0.29) {
              c.fillStyle = '#ffd7a7'
              c.globalAlpha = 0.85
              c.fillRect(x + 7, y + 9, 81, 3)
            }
          }
        c.globalAlpha = 0.07
        c.fillStyle = '#ebf9ff'
        c.beginPath()
        c.moveTo(0, h)
        c.lineTo(w * 0.65, 0)
        c.lineTo(w, 0)
        c.lineTo(w * 0.3, h)
        c.fill()
      }),
    )
    function store(s, z, i) {
      const wall = 9 + ((i + 1) % 3) * 0.48,
        x = s * wall,
        y = 4.8
      const sz = 10.94,
        a = (-s * pi) / 2,
        col = lights[i % 6]
      const slide = (dx, dy, dz, w, h, d, c, lit = false) => box(x + s * dx, dy, z + dz, d, h, w, c, 0, lit)
      slide(4.8, 2, 0, sz, 4, 0.18, i % 3 === 1 ? 0x935633 : 0xffebc4, true)
      slide(2.4, 0.11, 0, sz, 0.22, 5, 0x977867, true)
      slide(2.4, 4.13, 0, sz, 0.35, 5, 0x734733, true)
      for (let j of [-1, 1]) slide(2.35, 2.18, j * 5.42, 0.14, 4.26, 5.2, chrome)
      for (let j = 0; j < 6; j++) slide(2, 3.88, j * 1.87 - 4.6, 1.45, 0.056, 1.62, 0xffeacd, true)
      for (let j = 0; j < 3; j++) {
        slide(4.14, 0.87 + j * 0.91, 0, sz, 0.12, 1.12, 0xecc190, true)
        slide(3.56, 0.87 + j * 0.91, 0, sz, 0.055, 0.05, 0xfff6df, true)
        for (let k = 0; k < 13; k++)
          slide(
            4.03,
            1.23 + j * 0.91,
            k * 0.79 - 4.83,
            0.6,
            0.4 + random() * 0.23,
            0.79,
            palette[Math.floor(random() * 7)],
            true,
          )
      }
      for (let j = 0; j < 7; j++) {
        const zz = z - 4.57 + j * 1.52
        cyl(x + s * 0.7, 3.76, zz, 0.011, 0.011, 0.29, 6, D)
        cyl(x + s * 0.7, 3.54, zz, 0.067, 0.145, 0.2, 8, 0x2b2433)
        cyl(x + s * 0.7, 3.42, zz, 0.136, 0.1, 0.063, 8, W, true)
      }
      for (let j of [-3.9, 3.9]) {
        slide(1.22, 0.44, j, 2.65, 0.46, 1.66, 0x816255, true)
        for (let k of [-0.6, 0.6]) {
          let px = x + s * 1.2,
            pz = z + j + k
          let shirt = palette[Math.floor(random() * 7)]
          cyl(px, 1.86, pz, 0.25, 0.19, 0.82, 9, shirt, true)
          add(new T.SphereGeometry(0.136, 10, 8).scale(1, 1.23, 1).translate(px, 2.44, pz), mat(0xe9c8a5))
          for (let v of [-1, 1]) {
            beam([px, 2.18, pz + 0.24 * v], [px - s * 0.06, 1.53, pz + 0.31 * v], 0.092, 0.102, shirt, true)
            beam([px, 1.47, pz + 0.105 * v], [px, 0.68, pz + 0.149 * v], 0.119, 0.14, 0x2f2c30, true)
          }
        }
      }
      plane(x, 2, z, sz, 4, glass, a)
      for (let j = -3; j <= 3; j++) slide(-0.05, 2, j * 1.8, 0.052, 4, 0.097, dark)
      for (let j of [0, 0.19, 3.54, 3.97]) slide(-0.056, j, 0, sz, 0.05, 0.094, dark)
      for (let j of [-0.14, 0.14]) slide(-0.17, 1.48, j, 0.042, 1.16, 0.052, 0xd1ac7b, true)
      slide(-0.36, 4.11, 0, sz, 0.18, 1.45, dark)
      slide(-1.09, 4.1, 0, sz, 0.054, 0.05, col, true)
      slide(1.74, 4.82, 0, sz, 1.34, 4.48, 0x191b23, true)
      plane(x - s * 0.53, 4.82, z, 7.18, 1.26, shops[i], a)
      if (i === 1 || i === 8 || i === 3 || i === 9) {
        const zz = z - 3.5,
          xx = x - s * 1.78
        for (let k of [6.84, 9.95]) slide(-1.54, k, -3.5, 0.13, 0.12, 2.37, chrome)
        box(xx, 8.34, zz, 1.48, 5.33, 0.21, 0x112234)
        plane(xx, 8.34, zz + 0.12, 1.42, 5.22, blades[[1, 8, 3, 9].indexOf(i)])
      }
      let n = i % 3 === 1 ? 1 : 2
      for (let k = 0; k < n; k++) {
        const offset = 0.75 * (k - 1)
        slide(2.44 + offset, 7.83 + k * 4.75, 0, sz, 4.78, 6, 0x25283c, true)
        plane(x + s * (offset - 0.59), 7.8 + k * 4.75, z, sz, 4.72, facade[(i + k) % 4], a)
        slide(offset - 0.62, 5.54 + k * 4.75, 0, sz, 0.08, 0.14, col, true)
        slide(offset - 0.61, 10.1 + k * 4.75, 0, sz, 0.056, 0.21, 0xd3beb0, true)
      }
      slide(-1.08, 4.19, 4.12, 0.27, 1.04, 1.79, dark)
      plane(x - s * 1.08, 4.19, z + 4.27, 1.76, 0.59, shops[i])
    }
    for (let s of [-1, 1]) for (let j = 0; j < 5; j++) store(s, 32.45 - j * 11, j + (s === 1 ? 6 : 0))
    // Emerald glass box and offset copper fins around the LED screen.
    box(-3, 7.15, -31, 37, 14.3, 9, 0x182232, 0, true)
    let green = texture(1280, 480, (c, w, h) => {
      for (let i = 0; i < 25; i++)
        for (let j = 0; j < 9; j++) {
          const x = 51.2 * i,
            y = 53.34 * j
          c.fillStyle = ['#32bab9', '#338f87', '#399f84', '#9aca72', '#2e8186', '#738e5a', '#324e61'][
            Math.floor(random() * 7)
          ]
          c.fillRect(x, y, 50.4, 52.5)
          c.fillStyle = '#253b46'
          c.fillRect(x + 1, y + 1, 1.45, 52)
          c.fillStyle = '#a4fece'
          c.fillRect(x, y + 1, 50, 1)
        }
    })
    plane(-3, 7.16, -26.48, 36.94, 14.24, green)
    for (let s of [-1, 1]) {
      box(s * 15.68, 6.38, -21.45, 5.3, 12.76, 9.9, 0x182c39, 0, true)
      plane(s * 15.68, 6.38, -16.46, 5.3, 12.76, green)
      for (let j = 0; j < 5; j++)
        box(s * (13.45 + j * 0.92), 6.35, -16.35, 0.084, 12.8, 0.14, 0x42bfa1, 0, true)
    }
    for (let j = 0; j < 19; j++) box(4.5 + j * 0.53, 7.21, -26.07, 0.087, 14.4, 0.68, 0xf5be70, -0.55, true)
    for (let j = 0; j < 7; j++) plane(-12 + j * 3.8, 2.2, -25.64, 3.63, 4.4, facade[j % 4])
    for (let j = 0; j < 6; j++) box(-10 + j * 3.8, 2.07, -25.54, 0.075, 4.14, 0.24, W, 0, true)
    box(1, 4.58, -25.96, 30, 0.16, 2.13, 0xf2daa5, 0, true)
    box(0, 9.06, -24.52, 14.06, 8.5, 1.26, D, 0, true)
    const screen = texture(1536, 768, (c, w, h) => {
      let g = c.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, '#1725b1')
      g.addColorStop(0.41, '#922cb1')
      g.addColorStop(0.83, '#fc3d45')
      g.addColorStop(1, '#f2b62b')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.save()
      c.translate(1198, 392)
      c.rotate(-0.47)
      for (let i = 0; i < 68; i++) {
        c.beginPath()
        c.ellipse(42 * cos(i * 0.063), 4 * i - 140, 440 - i * 2.2, 179 + i * 1.32, 0.017 * i, 0, tau)
        c.strokeStyle = 'hsl(' + (19 + i * 2) + ',95%,' + (83 - i * 0.47) + '%)'
        c.lineWidth = 6 + 3 * sin(0.2 * i)
        c.stroke()
      }
      c.restore()
      c.fillStyle = '#fffed6'
      c.font = 'bold 179px "Helvetica Neue",sans-serif'
      c.fillText('BEIJING', 49, 330, 770)
      c.fillText('NIGHT', 49, 502, 652)
      c.font = 'bold 62px "PingFang SC", sans-serif'
      c.fillText('北京夜未央', 61, 641)
      c.fillStyle = '#0002'
      for (let i = 0; i < 768; i += 5) c.fillRect(0, i, w, 1.37)
    })
    plane(0, 9.06, -23.85, 13.83, 8.18, screen)
    const ledTime = { value: 0 }
    screen.onBeforeCompile = (s) => {
      s.uniforms.ledTime = ledTime
      s.fragmentShader =
        'uniform float ledTime;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
    vec2 xy=vMapUv-vec2(.77995,.49);xy.x*=2.;
    float a=sin(ledTime*1.48)*.93*(1.-smoothstep(.295,.45,length(xy)));
    xy=mat2(cos(a),-sin(a),sin(a),cos(a))*xy;
    vec2 st=vec2(xy.x*.5+.77995,xy.y+.49);
    vec4 tex=texture2D(map,st);
    float b=1.06+.11*sin(ledTime*2.6);
    tex.rgb*=mix(vec3(1.,.91,b),vec3(.78,b,.75),.5+.5*cos(ledTime*2.1));
    diffuseColor*=tex;
   `,
        )
    }
    tick.push((t) => (ledTime.value = t))
    box(0, 14.58, -24.48, 14.05, 2.55, 1.19, 0x132c39, 0, true)
    plane(0, 14.57, -23.81, 13.92, 2.4, label('三里屯  SANLITUN', '#112834', '#fffdd4', 1260))
    box(0, 15.89, -23.88, 14.1, 0.061, 0.12, B, 0, true)
    for (let j of [-1, 1]) box(j * 7.06, 10.35, -23.92, 0.08, 11.02, 0.2, B, 0, true)
    for (let j of [-1, 1]) {
      // illuminated wayfinding pylon
      const x = j * 5.7,
        z = j === 1 ? 11.4 : 2.7
      box(x, 1.46, z, 1.69, 2.92, 0.44, D)
      plane(
        x,
        1.66,
        z + 0.23,
        1.42,
        2.32,
        texture(420, 720, (c, w, h) => {
          c.fillStyle = j === 1 ? '#e4fb31' : '#00ddc3'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#101d29'
          c.font = '900 129px "Helvetica Neue"'
          c.fillText(j === 1 ? 'SOUTH' : 'NORTH', 19, 143, w - 38)
          c.font = 'bold 91px "PingFang SC"'
          c.fillText(j === 1 ? '南  区' : '北  区', 23, 261)
          c.font = 'bold 56px "PingFang SC"'
          c.fillText('三里屯', 22, 345, w - 45)
          c.font = 'bold 261px sans-serif'
          c.fillText(j === 1 ? '↑' : '↗', 82, 628)
        }),
      )
      for (let k = 0; k < 6; k++) {
        let pz = 31.7 - k * 9.34,
          px = j * 6.74
        if (Math.abs(pz - z) < 3.9) continue
        box(px, 0.24, pz, 1.63, 0.48, 3.85, 0x534542)
        box(px, 0.48, pz, 1.76, 0.11, 3.96, 0xb9855e)
        box(px - j * 0.83, 0.11, pz, 0.043, 0.052, 3.84, W, 0, true)
        cyl(px, 2.4, pz, 0.068, 0.156, 4.2, 9, 0x593a31)
        for (let i = 0; i < 18; i++) {
          let a = random() * tau,
            r = random() * 1.49,
            b = random() * 1.03
          let xx = px + cos(a) * r,
            yy = 3.7 + b,
            zz = pz + sin(a) * r
          beam([px, 2.21, pz], [xx, yy, zz], 0.057, 0.075, 0x533a2f)
          add(
            new T.IcosahedronGeometry(0.48 + random() * 0.43, 1).scale(1, 0.85, 1).translate(xx, yy, zz),
            mat([0x2b5849, 0x274035, 0x165245, 0x3b6855][i % 4], false),
          )
        }
        for (let i = 0; i < 65; i++) {
          let a = i * 2.399,
            r = 1.58 + random() * 0.5
          const yy = 3.32 + random() * 1.48,
            xx = px + cos(a) * r,
            zz = pz + sin(a) * r
          add(
            new T.IcosahedronGeometry(0.13 + random() * 0.23, 0)
              .scale(1.24, 0.95, 1.28)
              .translate(xx, yy, zz),
            mat([0x498564, 0x295b45, 0x246a62, 0x436954][i % 4], false),
          )
        }
        for (let i = 0; i < 42; i++) {
          let a = i * 0.93,
            r = 1.89 + 0.16 * sin(i)
          add(
            new T.IcosahedronGeometry(0.035, 0).translate(
              px + r * cos(a),
              3.9 + 0.48 * sin(i * 1.31),
              pz + r * sin(a),
            ),
            mat(W),
          )
        }
        lamp(px - j * 0.79, pz - 2.67, 3.86)
      }
      for (let k = 0; k < 46; k++) {
        box(4.29 * j, 0.007, 32 - k * 1.19, 0.07, 0.012, 1.12, 0x9b9377)
        if (k % 3 === 0)
          box(4.49 * j, 0.01, 32 - k * 1.19, 0.13, 0.015, 0.36, j === 1 ? 0xff61a3 : B, 0, true)
      }
    }
    const neonL = new T.PointLight(0xd73dff, 33, 14),
      neonR = new T.PointLight(0x36caff, 31, 14)
    neonL.position.set(-4, 3.33, 4)
    neonR.position.set(4, 3.8, 7)
    group.add(neonL, neonR)
    tick.push((t) => {
      neonL.intensity = 38 + 7 * sin(t * 5)
      neonR.intensity = 34 + 6 * cos(t * 4.8)
    })
  }
}
