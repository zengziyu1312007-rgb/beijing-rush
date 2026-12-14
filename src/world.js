import * as T from 'three'
import {
  bank,
  V,
  tex,
  place,
  box,
  ball,
  shadow,
  mat,
  lit,
  rng,
  TAU,
  PI,
  sin,
  cos,
  mix,
  ss,
  clip,
  min,
  abs,
  load,
} from './lib.js'
import { actor } from './actors.js'
import { old } from './old.js'
import { night } from './night.js'
import { traffic } from './traffic.js'
import morning from '../assets/skies/altocumulus-sunset.jpg'
import gold from '../assets/skies/golden-hour.jpg'
import dusk from '../assets/skies/dusk.jpg'
import moon from '../assets/skies/moonlit-night.jpg'

const colors = [
  0x612448, 0x212738, 0x395062, 0x514348, 0xdbab62, 0x10828f, 0x783e2e, 0x232335, 0xbe534a, 0xf0e4cb,
  0x48505c, 0x3f5048, 0x6e4486, 0x457abe, 0x242229,
]
function passers(scene, id, mobile) {
  const random = rng(551 + id),
    crowd = []
  for (let j = 0; j < (mobile ? 9 : 14); j++) {
    const side = j % 2 ? 1 : -1,
      near = j < (mobile ? 6 : 10),
      isDancer = id === 3 && j >= 4 && !near
    const person = actor(
      scene,
      ['cap', 'pack', 'hood'][j % 3],
      colors[(j + id) % colors.length],
      '',
      j + 0.12,
    )
    const pace = 0.75 + 0.23 * random(),
      x = side * (3.54 + random() * (id ? 1.03 : 0.64)),
      z = j * 0.97 - 16
    person.root.traverse((obj) => {
      obj.castShadow = false
      obj.receiveShadow = false
    })
    crowd.push((t, s) => {
      const dz = side > 0 ? 1 : -1
      const pathZ = near ? -4 + ((5.34 * j + 45 + ((dz * t * pace) % 32)) % 32) : z,
        xx = near ? x : side * (isDancer ? 1.82 + 1.6 * (j % 4 > 1) : 2.53 + offset(j))
      const zz = isDancer ? 1.45 - (j % 4) * 1.32 : pathZ
      person.root.visible =
        zz < s.z + 2.1 &&
        !(id === 0 && xx > 0 && zz > 1 && zz < 5) &&
        !(mobile && near && abs(xx - s.x) > (s.z + 5 - zz) * 0.52)
      if (!person.root.visible) return
      person.act(t, xx, zz, near ? (dz > 0 ? 0 : PI) : -side * 0.56, {
        walk: near ? 1 : 0,
        pace,
        dance: isDancer ? 1 : 0,
        head: 0.24 * sin(1.5 * t + j),
      })
    })
  }
  function offset(j) {
    return 1.87 * sin(j * 0.68)
  }
  return (t, s) => crowd.forEach((f) => f(t, s))
}
function jianzi(s) {
  let a = place(s, new T.Group()),
    b = place(a, new T.Group())
  place(b, new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.045, 24), mat(0xf6b129)), 0, 0.024, 0)
  ball(b, 0, 0.069, 0, 0.039, 0.078, 0.039, lit(0xf22a47))
  for (let i = 0; i < 7; i++) {
    let u = place(b, new T.Group())
    u.rotation.y = (i * TAU) / 7
    let f = ball(
      u,
      0,
      0.187,
      0.046,
      0.048,
      0.146,
      0.015,
      lit([0x04e6f5, 0xff2659, 0xffd326, 0xe90964, 0x4fa124, 0xfcee68, 0xff4131][i]),
    )
    f.rotation.x = 0.36
    box(u, 0, 0.187, 0.056, 0.004, 0.26, 0.003, lit(0xffefcc)).rotation.x = 0.36
  }
  let sh = shadow(s, 0, 0, 0.44, 0.44)
  b.position.y = -0.135
  return (t, pt) => {
    a.visible = sh.visible = !!pt
    if (!pt) return
    a.position.set(...pt)
    b.rotation.set(0.28 * sin(13 * t), t * 11, 0.41 * sin(t * 14))
    sh.position.x = pt[0]
    sh.position.z = pt[2]
  }
}

// Reuse three coin meshes even when the game state removes a collected coin.
function treasure(scene) {
  const gold = lit(0xffb413),
    rim = lit(0xffef71)
  const stamp = new T.MeshBasicMaterial({
    map: tex(192, 192, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h)
      for (const [n, color] of [
        [0, '#f98214'],
        [0.44, '#fff268'],
        [0.63, '#ffcb16'],
        [1, '#e54906'],
      ])
        g.addColorStop(n, color)
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#e68804'
      c.lineWidth = 7
      c.beginPath()
      c.arc(96, 96, 84, 0, TAU)
      c.stroke()
      c.font = '900 120px sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#fff485'
      c.fillText('京', 96, 108)
      c.fillStyle = '#a23906'
      c.fillText('京', 96, 103)
    }),
  })
  const shadowGeo = new T.RingGeometry(0.33, 0.36, 36),
    coinGeo = new T.CylinderGeometry(0.26, 0.26, 0.079, 36),
    rimGeo = new T.TorusGeometry(0.25, 0.018, 6, 36),
    faceGeo = new T.CircleGeometry(0.252, 36)
  const halo = new T.MeshBasicMaterial({
    color: 0xffcf32,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const coins = Array.from({ length: 3 }, () => {
    const root = place(scene, new T.Group()),
      coin = place(root, new T.Group())
    place(coin, new T.Mesh(coinGeo, gold)).rotation.x = PI / 2
    for (const d of [-1, 1]) {
      place(coin, new T.Mesh(rimGeo, rim), 0, 0, d * 0.039)
      place(coin, new T.Mesh(faceGeo, stamp), 0, 0, d * 0.041).rotation.y = d === 1 ? 0 : PI
    }
    const ring = place(root, new T.Mesh(shadowGeo, halo), 0, 0.046)
    ring.rotation.x = -PI / 2
    return { root, coin, ring }
  })
  return (t, list = []) =>
    coins.forEach(({ root, coin, ring }, j) => {
      const item = list[j]
      root.visible = !!item
      if (!item) return
      const phase = t * 3.3 + item.id * 2
      root.position.set(item.x, 0, item.z)
      coin.rotation.set(0.1, 0.96 * sin(phase * 0.67), 0.1 * cos(phase * 0.6))
      coin.position.y = 0.84 + 0.078 * sin(phase)
      ring.scale.setScalar(1 + 0.09 * sin(phase))
    })
}

// Walking and close-ups share a camera. The HUD receives normalized screen coordinates.
function walking(scene, i, camera, mobile) {
  const crowd = passers(scene, i, mobile),
    hero = actor(scene, 'hood', 0xcf211c, 'hero')
  const npc =
    i === 0
      ? actor(scene, 'cap', 0x5b3026, 'vendor', 1)
      : i === 1
        ? actor(scene, 'pack', 0xbd2046, 'aunt', 2)
        : i === 3
          ? actor(scene, 'hood', 0xca476a, 'girl', 3)
          : actor(scene, 'cap', 0x2158be, 'grand', 4)
  const shuttle = i === 1 ? jianzi(scene) : null,
    coins = treasure(scene)
  if (i === 4)
    for (let j = 0; j < 2; j++) {
      const bike = bank.bike.scene.clone(true)
      bike.position.set(-4.8 - 0.42 * j, 0, 13 - j * 1.19)
      bike.rotation.y = 2.46
      bike.rotation.z = 0.1
      scene.add(bike)
      shadow(scene, bike.position.x, bike.position.z, 2.1, 1.4, 0.43)
    }

  const look = (x, y, z, tx, ty, tz, fov) => {
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  return (s) => {
    const { x, z, t, action, heading } = s,
      { x: nx, z: nz } = s.target,
      aspect = camera.aspect,
      portrait = ss(aspect, 1.2, 0.53)
    const talk = action === 'talk',
      dance = action === 'dance',
      kick = action === 'kick',
      win = action === 'win',
      menu = action === 'menu'
    const walk = action === 'walk',
      run = walk && s.run,
      turn = talk || dance || kick || win
    const angle = Math.atan2(nx - x, nz - z)
    hero.act(t, x, z, menu ? PI - 0.18 : turn ? angle : heading, {
      walk: walk && !run ? 1 : 0,
      run: run ? 1 : 0,
      phoneCall: action === 'call' ? 1 : 0,
      pace: walk ? (run ? 1.4 : 1.32) : 1,
      kick: s.kick || 0,
      gesture: talk ? 0.68 : win ? 1 : 0,
      speak: talk ? 0.8 : 0,
      dance: dance ? 1 : 0,
    })
    npc.act(t, nx, nz, turn ? angle + PI : i === 0 ? -0.99 : -0.39, {
      dance: i === 3 && !talk ? 1 : 0,
      gesture: i === 0 ? 0.82 : talk ? 0.86 : 0,
      head: 0.13 * sin(2 * t),
      speak: talk ? 1 : 0,
      kick: kick && s.shuttle ? ss(s.shuttle[0], 0.35, 0.76) : 0,
      hold: i === 4 && turn ? 1 : 0,
    })
    crowd(t, s)
    coins(t, menu ? [] : s.coins)
    shuttle?.(t, s.shuttle)
    if (menu) {
      const d = 1.95 + 0.46 * portrait,
        pan = aspect * (-0.13 + 0.034 * sin(0.44 * t))
      look(
        x + pan,
        1.46 + 0.028 * sin(0.63 * t),
        z + d,
        x + pan - 0.51 * aspect,
        1.63,
        z - 2,
        47 + 9 * portrait,
      )
    } else if (kick) {
      const d = 1 + portrait * 0.91
      look(0.13 + 3.28 * d, 1.31, 3 + 2.04 * d, 0.13, 1.14, 3, 49 + 11 * portrait)
    } else if (turn) {
      const cx = (nx + x) * 0.5,
        cz = (nz + z) * 0.5,
        fac = x <= nx ? 1 : -1
      // Keep the vendor cart out of the shot between both faces.
      const a =
        i === 0 ? -0.57 - 0.64 * ss(x, 1.25, 2.38) : fac * clip(Math.atan2(z - nz, abs(x - nx)), -1.2, 1.2)
      const d = (dance ? 3.8 : 3.13) + 3.88 * portrait + 0.11 * cos(t * 1.18)
      look(cx + sin(a) * d, 1.59, cz + cos(a) * d, cx, 1.14, cz, 46 + portrait * 9)
    } else {
      const approach = ss(z - nz, 7, 1),
        d = 4.32 + 0.64 * portrait + 0.58 * approach
      const sw = run ? 0.025 * sin(9 * t) : 0
      const mid = (nx + x) * 0.5,
        pan = approach * portrait
      look(
        mix(0.87 * x + 0.44, mid, pan) + sw,
        2.37 + abs(sw) + 0.46 * approach,
        z + d,
        mix(0.78 * x + 0.16, mid, pan),
        1.38 + 0.18 * (i === 1),
        z - 4.8,
        56 + 8 * portrait + 2 * Number(run),
      )
    }
    camera.updateMatrixWorld()
    function project(x, y, z) {
      const v = V(x, y, z).project(camera)
      return v.z < 0 || v.z > 1 ? null : [clip(0.5 + 0.5 * v.x), clip(0.5 - 0.5 * v.y)]
    }
    return { npc: project(nx, 2.05, nz), shuttle: s.shuttle ? project(...s.shuttle) : null }
  }
}

// Only one district lives on the GPU. Shared glTF buffers stay resident between districts.
function clearScene(world, shared) {
  if (!world) return
  const resources = new Set()
  world.traverse((o) => {
    if (o.isReflector || o.isInstancedMesh) resources.add(o)
    if (o.shadow) resources.add(o.shadow)
    if (o.skeleton) resources.add(o.skeleton)
    if (o.geometry) resources.add(o.geometry)
    if (o.material)
      for (const m of [].concat(o.material)) {
        resources.add(m)
        for (const map of Object.values(m)) if (map?.isTexture) resources.add(map)
      }
  })
  for (const obj of resources) if (!shared.has(obj)) obj.dispose()
  world.clear()
}
export async function createWorld(canvas) {
  const mobile = matchMedia('(pointer:coarse)').matches
  const r = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false })
  r.shadowMap.enabled = !mobile
  r.shadowMap.type = T.PCFShadowMap
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  // Film contrast, highlights and vignette in a single fullscreen pass.
  const fx = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    base: { value: target.texture },
    t: { value: 0 },
    night: { value: 0 },
    exposure: { value: 1 },
  }
  fx.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: `
varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
varying vec2 st;uniform sampler2D base;uniform float night,t,exposure;
vec3 C(vec2 p,float lod){return textureLod(base,p,lod).rgb;}
void main(){
vec2 q=st-.5; float v=dot(q,q);vec2 p=st+q*(v-.35)*.014;
vec3 col=C(p,0.);col.r=C(p+q*v*.002,0.).r;col.b=C(p-q*v*.002,0.).b;
vec3 blur=C(p,1.9); vec3 b=max(C(p,3.)-.46,0.)*.32+max(C(p,4.5)-.32,0.)*.42+max(C(p,6.)-.19,0.)*.62;
col=max(vec3(.0003),col*1.096-.096*blur);
col+=b*(.48+.34*night);
col*=exposure*(1.075-.85*v);
col=mix(col,vec3(dot(col,vec3(.21,.72,.07))),-.08);
col=max(vec3(.0),col);
col=col*(1.2+.85*col)/(1.+1.35*col+col*col*.70);
vec3 l=pow(col,vec3(.485,.484,.467));
l=l*1.115-vec3(.045,.036,.022);
l+=vec3(.017,-.006,-.02)*l+vec3(-.009,.004,.022)*night;
float noise=fract(52.982*fract(dot(gl_FragCoord.xy+mod(t,7.1),vec2(.06711,.00584))));
gl_FragColor=vec4(l+.019*(noise-.5),1.);}`,
      }),
    ),
  )
  const loader = new T.TextureLoader()
  const [skies] = await Promise.all([
    Promise.all(
      [morning, gold, dusk, moon].map(async (url) => {
        // Cube-map face size follows the panorama height. Bound it before the GPU conversion.
        const source = await loader.loadAsync(url),
          height = mobile ? 384 : 512
        const t = tex(height * 2, height, (ctx, w, h) => ctx.drawImage(source.image, 0, 0, w, h))
        t.mapping = T.EquirectangularReflectionMapping
        t.anisotropy = 1
        return t
      }),
    ),
    load(r),
  ])
  const shared = new Set()
  for (const model of Object.values(bank))
    model.scene.traverse((o) => {
      if (o.geometry) shared.add(o.geometry)
      if (o.material)
        for (const m of [].concat(o.material)) {
          shared.add(m)
          for (const tex of Object.values(m)) if (tex?.isTexture) shared.add(tex)
        }
    })
  const keys = ['qianmen', 'tiantan', 'traffic', 'sanlitun', 'nest']
  let cur = -1,
    world,
    up,
    update
  const cam = new T.PerspectiveCamera(55, 16 / 9, 0.052, 560)
  function resize() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight
    const density = min(
      devicePixelRatio,
      mobile ? 1.5 : 1.65,
      Math.sqrt((mobile ? 545000 : 1160000) / (w * h)),
    )
    const W = Math.round(w * density),
      H = Math.round(h * density)
    r.setSize(W, H, false)
    target.setSize(W, H)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  resize()
  function build(i) {
    if (world && world.background !== skies[min(i, 3)]) world.background.dispose()
    clearScene(world, shared)
    const n = i > 2,
      f = i === 2,
      id = keys[i],
      s = (world = new T.Scene()),
      sky = skies[min(i, 3)]
    s.background = sky
    s.backgroundIntensity = n ? 0.49 : f ? 0.79 : i === 0 ? 0.76 : 1.01
    s.backgroundRotation.y = [0.4, -1.1, -0.8, 1.45, -0.75][i]
    s.environment = mobile ? null : sky
    s.environmentIntensity = n ? 0.48 : 0.3
    s.fog = new T.FogExp2(
      [0xfbd6b2, 0xf8dab9, 0x907999, 0x233159, 0x151f40][i],
      [0.006, 0.0035, 0.006, 0.01, 0.0048][i],
    )
    let hemi = new T.HemisphereLight(
        n ? 0xbad2ff : f ? 0xb8c5ff : 0xfff6ed,
        n ? 0xb896b2 : 0xa497a4,
        n ? 1.32 : f ? 1.55 : 1.75,
      ),
      sun = new T.DirectionalLight(n ? 0xe1dbff : f ? 0xffcfb0 : 0xffe4b2, n ? 1.25 : f ? 1.6 : 2.4)
    s.add(hemi, sun, sun.target)
    sun.position.set(-30, 30, -5)
    sun.target.position.set(0, 0, 10)
    sun.castShadow = !f
    let sz = f ? 60 : 22
    Object.assign(sun.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz, near: 0.3, far: 128 })
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.bias = -0.00022
    sun.shadow.normalBias = 0.027
    sun.shadow.radius = 2
    if (f) {
      const drive = traffic(s, cam)
      let finish
      up = null
      update = (state) => {
        if (state.drive >= 1) finish ??= state.time
        else finish = null
        const lift = finish == null ? 0 : 1.3 + min((state.time - finish) * 1.83, 6)
        drive(state.drive * 5.7 + lift, state.x, state.braking, state.time)
        return { npc: null, shuttle: null }
      }
    } else {
      up = n ? night(s, id) : old(s, id)
      update = walking(s, i, cam, mobile)
    }
    if (!f) {
      let fill = new T.DirectionalLight(n ? 0xffdcc5 : 0xfff0cc, n ? 0.64 : 0.41)
      fill.position.set(4, 1, 6)
      s.add(fill)
    }
    uniforms.night.value = n ? 1 : f ? 0.52 : 0
    uniforms.exposure.value = [1.02, 1.01, 1.06, 1.19, 1.14][i]
    cur = i
  }
  function render(state) {
    if (state.scene !== cur) build(state.scene)
    up?.(state.time)
    const markers = update(state)
    r.setRenderTarget(target)
    r.render(world, cam)
    r.setRenderTarget(null)
    uniforms.t.value = state.t
    r.render(fx, flat)
    return markers
  }
  function dispose() {
    clearScene(world, new Set())
    clearScene(fx, new Set())
    skies.forEach((t) => t.dispose())
    target.dispose()
    r.dispose()
  }
  return { render, resize, dispose }
}
