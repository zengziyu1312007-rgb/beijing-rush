import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import hood from '../assets/models/casual-walker.glb'
import cap from '../assets/models/dog-walker.glb'
import pack from '../assets/models/hiker.glb'
import taxi from '../assets/models/yellow-taxi.glb'
import sedan from '../assets/models/family-sedan.glb'
import suv from '../assets/models/suv.glb'
import wagon from '../assets/models/estate-car.glb'
import bike from '../assets/models/city-bicycle.glb'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
export const { cos, sin, PI, abs, max, min, pow, sqrt, exp } = Math,
  TAU = PI * 2,
  V = (x, y, z) => new T.Vector3(x, y, z),
  clip = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  step = (x, a, b) => clip((x - a) / (b - a)),
  ease = (t) => t * t * (3 - 2 * t),
  ss = (x, a, b) => ease(step(x, a, b)),
  pulse = (x, a, b, d = 0.28) => ss(x, a, a + d) * ss(x, b, b - d)

export const bank = {}
let loading
// Meshopt 从 three 中打包，贴图已嵌入 GLB。离线双击运行也能加载全部模型。
export async function load(renderer) {
  if (!loading) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    loading = Promise.all(
      Object.entries({ hood, cap, pack, taxi, sedan, suv, wagon, bike }).map(async ([key, url]) => {
        const model = await loader.loadAsync(url)
        model.scene.updateMatrixWorld(true)
        bank[key] = model
      }),
    ).catch((error) => {
      loading = undefined
      throw error
    })
  }
  await loading
  return bank
}
export function place(p, m, x = 0, y = 0, z = 0) {
  p.add(m)
  m.position.set(x, y, z)
  return m
}
export function box(p, x, y, z, w, h, d, m) {
  return place(p, new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z)
}
export function ball(p, x, y, z, w, h, d, m) {
  let o = place(p, new T.Mesh(sphere, m), x, y, z)
  o.scale.set(w, h, d)
  return o
}
const sphere = new T.SphereGeometry(1, 20, 13)
export const mat = (color, props = {}) => new T.MeshStandardMaterial({ color, ...props }),
  lit = (color) => new T.MeshBasicMaterial({ color })
export function tex(w, h, cb) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  cb(c.getContext('2d'), w, h)
  let t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const shade = tex(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 1, 64, 64, 64)
  g.addColorStop(0, '#030214ed')
  g.addColorStop(0.36, '#03021184')
  g.addColorStop(1, '#02010a00')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function shadow(p, x, z, w, d, a = 0.82) {
  let s = place(
    p,
    new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: shade,
        transparent: true,
        opacity: a,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    ),
    x,
    0.017,
    z,
  )
  s.rotation.x = -PI / 2
  return s
}
export function ring(p, x, y, z, r, t, m) {
  return place(p, new T.Mesh(new T.TorusGeometry(r, t, 6, 32), m), x, y, z)
}
export function rng(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
}
