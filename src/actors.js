import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import {
  TAU,
  PI,
  cos,
  sin,
  max,
  abs,
  min,
  clip,
  bank,
  V,
  tex,
  place,
  box,
  ball,
  mat,
  lit,
  ring,
  shadow,
} from './lib.js'
const q = () => new T.Quaternion(),
  up = V(0, 1, 0)
const ink = mat(0x18141c, { roughness: 0.32 }),
  gold = mat(0xf5b55f, { metalness: 0.45, roughness: 0.29 }),
  silver = mat(0xcedbe8, { roughness: 0.26, metalness: 0.48 }),
  gray = mat(0xb2aca4),
  hair = mat(0x211b1f),
  glass = mat(0x151121, { metalness: 0.28, roughness: 0.15 }),
  lip = mat(0x451f20)
const backPrint = tex(512, 512, (c, w, h) => {
  c.translate(256, 245)
  c.textAlign = 'center'
  c.fillStyle = c.strokeStyle = '#ffebc3'
  c.lineWidth = 9
  c.beginPath()
  c.arc(0, -14, 178, 0, TAU)
  c.stroke()
  c.font = '900 274px "Kaiti SC","Songti SC",serif'
  c.fillText('京', 0, 76)
  c.font = '1000 44px Arial'
  c.fillText('B E I J I N G', 0, 225)
})
function cloth(m, type, tint, star, kind) {
  const cut = { hood: 0, cap: 1, pack: 2 }[type]
  const src = m.material.clone()
  m.material = src
  src.side = T.DoubleSide
  src.roughness = 0.8
  src.customProgramCacheKey = () => 'costume' + cut + star + kind
  src.onBeforeCompile = (sh) => {
    sh.uniforms.tint = { value: new T.Color(tint) }
    sh.uniforms.backPrint = { value: backPrint }
    sh.vertexShader =
      'varying vec3 rest;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrest=position;')
    sh.fragmentShader =
      'varying vec3 rest;uniform vec3 tint;uniform sampler2D backPrint;\n' +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  vec3 base=diffuseColor.rgb;
  float l=dot(base,vec3(.28,.59,.13));
  float y=rest.y,x=abs(rest.x);
  bool skin=base.r>base.g*1.35 && base.g>base.b*1.21 && base.r>.24;
  if (y>0.675 && base.r<.20) diffuseColor.rgb*=vec3(.08,.09,.14);
  if(y>.61 && l>.26 && !skin)diffuseColor.rgb*=.63;
  if(!skin && y<.715 && y>-.14) {
  ${
    cut === 0
      ? `if((base.b<base.r*1.28 || y>.25)&&base.r<.74) {
     diffuseColor.rgb=tint*clamp(4.7*l,.13,1.45);
     ${
       star
         ? `if(x>.235 || (y>.08 && y<.103))diffuseColor.rgb=vec3(.03,.041,.061)*l*4.6;
     if(x>.235 && x<.29 || x>.565 && x<.582 || (y<.065 && y>.046)) diffuseColor.rgb=vec3(.92,.74,.51)*l*4.8;
     if(rest.z<-.063 && x<.17 && y>.125 && y<.447){vec4 logo=texture2D(backPrint,vec2(.5-rest.x*3.14,(y-.125)*3.11));diffuseColor.rgb=mix(diffuseColor.rgb,logo.rgb*clamp(l*6.,.45,1.22),logo.a);}`
         : ''
     }
  }`
      : cut === 1
        ? `if(base.g>=base.r*.98)diffuseColor.rgb=tint*clamp(l*25.,.16,1.25);
   else if(y<.1)diffuseColor.rgb=base*.24;`
        : `if(base.g>base.r*1.3)diffuseColor.rgb=tint*clamp(l*8.5,.14,1.2);if(y>.08 && base.r>base.g*2.)diffuseColor.rgb=vec3(.09,.06,.07)*l*8.;`
  }
  }
  if(y<-.02 && y>-.82 && base.b>base.r || y<-.14 && y>-.82) diffuseColor.rgb*=vec3(.4,.39,.36);

  ${
    kind === 'vendor'
      ? `if (y>.84 && base.r<.22)diffuseColor.rgb=vec3(.86,.84,.71)*clamp(.38+l*21.,.24,1.2);
     if(!skin && (x<.157 && y>.024 && y<.526 && rest.z>0. || abs(x-.124)<.015 && y>.51&&y<.649 || y>.0 && y<.21 && x<.25))diffuseColor.rgb=vec3(.86,.23,.045)*clamp(l*22.,.23,1.24);`
      : ''
  }
  ${kind === 'grand' ? `if(!skin && y<.62 && y>.04 && x<.004 && rest.z>0.0 || (mod(y,.089)<.005 && y>.07 && y<.56 && x<.042 && rest.z>.052))diffuseColor.rgb=vec3(.74,.68,.52)*clamp(l*11.,.36,.95);` : ''}
  ${kind === 'girl' ? `if(y<.07 && y>-.9 && !skin)diffuseColor.rgb*=vec3(.18,.21,.26);` : ''}
  if(y>.6 && skin)diffuseColor.rgb*=vec3(.89,.81,.77);`,
      )
  }
}
export function actor(scene, type, tint, kind = '', seed = 0) {
  let root = place(scene, new T.Group()),
    g = clone(bank[type].scene),
    ar = bank[type].animations,
    b = {},
    rest = {},
    a = new T.AnimationMixer(g),
    stopped = a.clipAction(ar[0]).play(),
    walking = a.clipAction(ar[2]).play()
  root.add(g)
  g.updateMatrixWorld(true)
  const star = kind === 'hero',
    old = kind === 'grand',
    woman = kind === 'aunt' || kind === 'girl',
    talker = !!kind
  g.traverse((o) => {
    if (o.isBone) {
      b[o.name] = o
      rest[o.name] = o.getWorldQuaternion(q())
    }
    if (o.isMesh) {
      o.frustumCulled = false
      o.castShadow = true
      o.receiveShadow = true
      cloth(o, type, tint, star, kind)
    }
  })
  const h = b.head,
    shadowL = shadow(root, 0.12, 0, 0.42, 0.66, 0.91),
    shadowR = shadow(root, -0.12, 0, 0.42, 0.66, 0.91)
  shadow(root, 0, 0, 1.5, 1.06)
  const tall = star
    ? 1
    : old
      ? 0.966
      : woman
        ? 0.954
        : kind === 'vendor'
          ? 0.963
          : 0.89 + 0.14 * abs(sin(seed * 8))
  g.scale.set(tall * (woman ? 0.84 : old ? 0.94 : star ? 0.95 : 1), tall, tall)
  if (kind === 'girl' || kind === 'aunt' || (!talker && type === 'pack' && seed % 2)) {
    let m = kind === 'girl' ? mat(0x4e2224) : hair
    ball(h, 0, 0.113, -0.024, 0.106, 0.084, 0.109, m)
    ball(h, 0, 0.08, -0.127, 0.067, 0.065, 0.058, m)
    for (let k of [-1, 1]) {
      ball(h, k * 0.088, 0.053, -0.024, 0.021, 0.079, 0.073, m)
      if (talker) ring(h, k * 0.099, -0.001, 0.004, 0.02, 0.0027, gold)
    }
    if (kind === 'girl') ball(h, 0, 0.007, -0.145, 0.049, 0.119, 0.05, m).rotation.x = 0.3
  }
  if (star || old || kind === 'vendor' || kind === 'girl' || kind === 'aunt') {
    let shade = old ? gray : hair
    if (old) {
      ball(h, 0, -0.05, 0.096, 0.024, 0.014, 0.013, gray)
      ball(h, 0, 0.115, -0.003, 0.102, 0.074, 0.114, ink)
      ball(h, 0, 0.089, 0.081, 0.088, 0.01, 0.071, ink)
    }
    if (kind === 'vendor') {
      let towel = mat(0xf7ecda)
      ball(h, 0, 0.12, -0.006, 0.105, 0.071, 0.117, towel)
      ball(h, 0, 0.09, 0.074, 0.092, 0.013, 0.079, towel)
    }
    if (kind === 'aunt') {
      let scarf = mat(0xea473e)
      ball(h, 0, 0.103, 0.014, 0.11, 0.019, 0.12, scarf)
      ball(h, 0.105, 0.114, 0.017, 0.032, 0.028, 0.035, scarf)
      ball(h, 0.118, 0.141, -0.01, 0.019, 0.039, 0.033, scarf)
      ball(h, 0, 0.195, -0.062, 0.068, 0.067, 0.07, hair)
    }
    if (kind === 'girl') {
      let hat = mat(0x131326)
      ball(h, 0, 0.132, -0.017, 0.112, 0.094, 0.128, hat)
      ball(h, 0, 0.091, 0.055, 0.146, 0.014, 0.144, hat)
    }

    if (star) {
      ball(h, 0, 0.1, -0.023, 0.102, 0.085, 0.109, hair)
      for (let i = 0; i < 9; i++) {
        let f = (i / 8) * PI
        ball(h, 0.075 * cos(f), 0.126, -0.016 + 0.077 * sin(f), 0.029, 0.052, 0.032, hair).rotation.z =
          -0.43
      }
    }
    for (let k of [-1, 1]) {
      if (old) {
        ball(h, k * 0.082, 0.059, -0.033, 0.012, 0.037, 0.046, shade)
        ball(h, k * 0.016, -0.007, 0.104, 0.019, 0.004, 0.007, shade).rotation.z = -k * 0.23
      }
      let ty = type === 'pack' ? 0.088 : 0.085
      if (old || kind === 'girl') {
        let rr = old ? 0.021 : 0.027
        ring(h, k * 0.033, 0.045, ty + 0.008, rr, 0.0026, old ? silver : ink)
        ball(
          h,
          k * 0.033,
          0.045,
          ty + 0.008,
          rr * 0.99,
          rr * 0.95,
          0.005,
          old ? mat(0x362215, { transparent: true, opacity: 0.39, depthWrite: false }) : glass,
        )
        box(h, k * 0.07, 0.046, 0.046, 0.004, 0.005, 0.092, ink).rotation.y = -k * 0.22
      }
    }
    if (old || kind === 'girl') box(h, 0, 0.047, 0.094, 0.025, 0.005, 0.005, ink)
  }
  let mouth = talker
    ? ball(h, 0, -0.02, type === 'hood' ? 0.104 : type === 'cap' ? 0.102 : 0.1, 0.018, 0.003, 0.004, lip)
    : null
  let keys
  if (old) {
    keys = place(b.hand_R, new T.Group(), -0.014, 0.139, 0.087)
    ring(keys, 0, 0, 0, 0.032, 0.006, silver)
    for (let k of [-1, 1]) {
      let z = place(keys, new T.Group(), k * 0.017, -0.02, 0)
      z.rotation.z = -k * 0.27
      box(z, 0, -0.046, 0, 0.016, 0.084, 0.009, k < 0 ? silver : gold)
      box(z, 0, -0.02, 0, 0.038, 0.031, 0.011, gold)
      box(z, 0.011, -0.069, 0, 0.017, 0.014, 0.009, silver)
    }
  }
  if (kind === 'vendor') {
    let o = place(b.hand_R, new T.Group(), 0, 0.071, 0.027)
    box(o, 0, 0.13, 0, 0.007, 0.39, 0.007, mat(0xffd284))
    let m = mat(0xcd0d11, { roughness: 0.12 })
    for (let i = 0; i < 6; i++) ball(o, 0, 0.079 + i * 0.049, 0, 0.025, 0.026, 0.025, m)
    o.name = 'tang'
  }
  if (!talker && type === 'hood' && Math.round(seed) % 3 === 1) {
    let m = mat(0x383236)
    ball(h, 0, 0.115, -0.004, 0.104, 0.082, 0.118, m)
    ball(h, 0, 0.09, 0.078, 0.09, 0.012, 0.08, m)
  }
  if (!talker && type === 'cap' && Math.round(seed) % 3 === 2) {
    let m = mat(0x7e6a55)
    ball(h, 0, 0.115, -0.014, 0.111, 0.084, 0.121, m)
    ball(h, 0, 0.092, 0.038, 0.144, 0.017, 0.163, m)
  }
  let phone
  if (star) {
    phone = box(b.hand_R, 0, 0.054, 0.02, 0.078, 0.146, 0.014, ink)
    box(phone, 0, 0, 0.008, 0.072, 0.142, 0.003, lit(0x8adaff))
  }
  let gw = q()
  function point(n, x, y, z, blend = 1) {
    if (blend <= 0.001) return
    let o = b[n],
      orig = rest[n],
      dir = V(x, y, z).normalize(),
      goal = q().setFromUnitVectors(up.clone().applyQuaternion(orig), dir).multiply(orig)
    let par = o.parent.getWorldQuaternion(q()).invert().multiply(gw)
    o.quaternion.slerp(par.multiply(goal), min(blend, 1))
  }
  const standing = V()
  const tang = g.getObjectByName('tang')
  let lastTime, stride
  // 还原上一帧的骨骼姿态，避免动画混合器跳过静止帧时手势不断叠加。
  const pose = Object.values(b).map((bone) => ({ bone, rotation: bone.quaternion.clone() }))
  const hipPosition = b.hips.position.clone()
  function act(t, x, z, rot, c = {}) {
    root.position.set(x, 0, z)
    root.rotation.y = rot
    let {
      run = 0,
      walk = 0,
      phoneCall = 0,
      speak = 0,
      gesture = 0,
      lean = 0,
      dance = 0,
      kick = 0,
      head = 0,
      step = 0,
      pace = 1,
      hold = 0,
      shrug = 0,
    } = c
    const u = t + seed * 0.7283
    // 按相邻帧的时间差累计步频，切换走路和冲刺时保持左右脚连续。
    if (lastTime === undefined || t < lastTime) stride = u * pace
    else stride += (t - lastTime) * pace
    lastTime = t
    const w = stride * TAU * 1.49 + step,
      v = sin(w),
      l = cos(w),
      sw = sin(12.56 * u),
      beat = sin(6.283 * u),
      jab = sin(8.15 * u)
    for (const { bone, rotation } of pose) bone.quaternion.copy(rotation)
    b.hips.position.copy(hipPosition)
    stopped.weight = 1 - walk
    walking.weight = walk
    stopped.time = (u + 300) % ar[0].duration
    walking.time = ((stride + 300) * 1.06) % ar[2].duration
    a.update(0)
    for (const { bone, rotation } of pose) rotation.copy(bone.quaternion)
    hipPosition.copy(b.hips.position)
    let hips = b.hips
    hips.position.y +=
      run * (0.008 - 0.031 * cos(w * 2)) - 0.06 * dance * (0.5 + 0.5 * sw) - 0.052 * lean + 0.012 * kick
    hips.position.x += dance * 0.072 * beat + kick * 0.067
    hips.rotateY(0.17 * v * run + 0.17 * dance * beat)
    b.spine.rotateX(0.23 * run + 0.34 * lean + 0.075 * dance + 0.084 * old)
    b.chest.rotateY(-0.36 * v * run - 0.31 * beat * dance + gesture * 0.085 + sin(2 * u) * 0.045)
    b.chest.rotateZ(0.078 * run * l - 0.13 * beat * dance - 0.05 * kick)
    h.rotateX(
      -0.17 * run +
        0.061 * sw * speak -
        0.07 * lean +
        0.09 * sw * dance +
        0.025 * sin(u * 4) -
        0.08 * shrug,
    )
    h.rotateY(head + 0.12 * sin(u * 2.32) * speak - 0.1 * phoneCall)
    h.rotateZ(0.11 * phoneCall - 0.082 * shrug)
    if (mouth) {
      let v = clip(speak) * (0.52 + 0.32 * sin(t * 31) + 0.16 * sin(t * 15))
      mouth.scale.y = 0.001 + 0.0095 * v
      mouth.scale.x = 0.016 + 0.005 * sin(t * 17) * v
      mouth.position.y = -0.0195 - 0.003 * v
      b.jaw.rotateX(0.07 * v)
      h.rotateX(0.028 * v)
    }
    if (phone) phone.visible = phoneCall > 0.55
    if (keys) keys.visible = hold > 0.35
    g.getWorldQuaternion(gw)
    for (let k of [-1, 1]) {
      let side = k === 1 ? '_L' : '_R',
        f = v * k,
        C = l * k,
        the = 0.14 + f * 0.72,
        calf = the - 0.17 - (0.5 - 0.5 * C) * 1.13,
        el = -0.25 - 0.83 * f,
        mode = max(run, dance, kick, gesture, shrug, hold, k === -1 ? phoneCall : 0),
        dx = k * 0.14,
        dy = -cos(el),
        dz = sin(el),
        fx = -k * 0.19,
        fy = -cos(el + 1.46),
        fz = sin(el + 1.46)
      if (run > 0) {
        point('thigh' + side, k * 0.033, -cos(the), sin(the), run)
        point('calf' + side, 0.013 * k, -cos(calf), sin(calf), run)
        point('foot' + side, k * 0.095, -0.31 - 0.83 * max(0, -C), 0.95, run)
      }
      if (kick > 0) {
        if (k === -1) {
          point('thigh_R', -0.2, -0.22, 1, kick)
          point('calf_R', 0.8, -0.41, 0.28, kick)
          point('foot_R', 0.44, 0.18, 0.87, kick)
        } else point('thigh_L', -0.105, -1, 0, kick)
        dx = 0.68 * k
        dy = -0.43
        dz = 0
        fx = k * 0.31
        fy = -0.45
        fz = 0.4
      }
      if (dance > 0) {
        let y = 0.3 + 0.8 * sin(u * 6.283 + k * 1.5 + seed)
        dx = k * 0.81
        dy = y * 0.77
        dz = 0.43
        fx = 0.15 * k
        fy = 0.86 + 0.48 * beat * k
        fz = 0.38 + 0.43 * sw
        point('thigh' + side, 0.25 * k, -1, 0.4 + 0.25 * sw, dance)
        point('calf' + side, 0.02, -1, -0.4 - 0.25 * sw, dance)
      }
      if (gesture > 0 || shrug > 0 || hold > 0) {
        dx = k * (shrug ? 0.58 : 0.23)
        dy = -1
        dz = (k === -1 ? 0.43 : 0.06) + 0.11 * sw
        fx = k * (shrug ? 0.54 : -0.17)
        fy = k === -1 ? 0.24 + 0.36 * jab : shrug ? 0.5 : -0.86
        fz = 0.98
        if (hold && k === -1) {
          dy = -0.34
          dz = 0.78
          fy = 0.76 + 0.12 * sin(16.8 * t) * hold
          fz = 0.43
          fx = 0.16 + 0.12 * cos(t * 15.6) * hold
        }
        if (kind === 'vendor' && k === -1) {
          fy = 0.56 + 0.19 * jab
          fz = 0.86
          fx = -0.18
          dy = -0.78
          dz = 0.51
        }
      }
      if (phoneCall && k === -1) {
        dx = -0.36
        dy = -0.71
        dz = 0.61
        fx = 0.58
        fy = 0.96
        fz = -0.5
      }
      if (mode > 0) {
        point('upperarm' + side, dx, dy, dz, mode)
        point('forearm' + side, fx, fy, fz, mode)
        if (hold && k === -1) point('hand_R', -0.33, 0.62, 0.67, hold)
        else point('hand' + side, fx, fy, fz, mode)
      }
      if (star || old || kind === 'vendor') {
        for (let n of ['index', 'middle', 'ring', 'pinky'])
          for (let j of ['01', '02', '03'])
            b[n + '_' + j + side]?.rotateX(0.5 * max(run, hold, phoneCall, kind === 'vendor' ? 0.92 : 0))
      }
    }
    if (keys)
      keys.quaternion
        .copy(keys.parent.getWorldQuaternion(q()).invert())
        .multiply(gw)
        .multiply(q().setFromAxisAngle(V(0, 0, 1), 0.15 * sw + 0.3 * sin(23 * t) * hold))
    if (tang) tang.quaternion.copy(tang.parent.getWorldQuaternion(q()).invert()).multiply(gw)
    if (phone && phone.visible)
      phone.quaternion
        .copy(phone.parent.getWorldQuaternion(q()).invert())
        .multiply(gw)
        .multiply(q().setFromAxisAngle(up, 1.57))
    for (let [foot, o] of [
      [b.foot_L, shadowL],
      [b.foot_R, shadowR],
    ]) {
      root.worldToLocal(foot.getWorldPosition(standing))
      o.position.z = standing.z
      o.position.x = standing.x
      o.material.opacity = clip(0.93 - 2.7 * standing.y)
    }
  }
  root.traverse((o) => o.layers.enable(9))
  return { act, root, g, b }
}
