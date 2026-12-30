import * as T from 'three'
import gsap from 'gsap'
import { photo } from './collection'

// Reconstruct the street, sign, projecting canopy, jambs and glass entrance in metres.
// Each surface is registered to the straight-on architectural rendering at the starting eye.
const W = 1408,
  H = 1117,
  ground = 921,
  unit = 0.024
const eye = (ground - H / 2) * unit,
  face = 13.51
const halfAngle = Math.tan((22 * Math.PI) / 180)
const depth = (unit * H) / (2 * halfAngle)
const { smoothstep, lerp } = T.MathUtils
const metalColor = 0xb57833
export function buildFacade() {
  const root = new T.Group(),
    doors = []
  const skin = new T.TextureLoader().load(
    photo('tnagar.webp'),
    (texture) => texture.userData.refresh?.(),
    undefined,
    () => skin.userData.failed?.(),
  )
  skin.colorSpace = T.SRGBColorSpace
  skin.anisotropy = 4
  skin.wrapS = T.MirroredRepeatWrapping
  const facade = new T.MeshBasicMaterial({ map: skin, fog: false })
  const brass = new T.MeshBasicMaterial({ color: metalColor, fog: false })
  const umber = new T.MeshBasicMaterial({ color: 0x5c3318, fog: false })
  const led = new T.MeshBasicMaterial({ color: 0xffefa4, fog: false })
  const cube = new T.BoxGeometry()
  function block(parent, m, x, y, z, w, h, d) {
    const mesh = new T.Mesh(cube, m)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  const xAt = (u, z = 0) => (u - W / 2) * unit * (1 - z / depth)
  const yAt = (v, z = 0) => eye - (v - H / 2) * unit * (1 - z / depth)
  // A plane on the ground recedes from the viewer. Its texture coordinates use
  // perspective correct interpolation across narrow strips of the pavement.
  function plane(u, v, right, bottom, z = 0, endZ = z, mat = facade, parent = root) {
    const geo = new T.PlaneGeometry(1, 1, 1, z === endZ ? 1 : 18)
    const { position, uv } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      const a = uv.getX(i),
        b = 1 - uv.getY(i),
        level = lerp(z, endZ, b)
      const px = lerp(u, right, a),
        py = lerp(v, bottom, b)
      position.setXYZ(i, xAt(px, level), yAt(py, level), face + level)
      uv.setXY(i, px / W, 1 - py / H)
    }
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, mat)
    parent.add(mesh)
    return mesh
  }
  function slab(u, v, r, b, z, h, material) {
    const left = xAt(u, z),
      right = xAt(r, z),
      top = yAt(v, z),
      bottom = yAt(b, z)
    block(
      root,
      material,
      (left + right) / 2,
      (top + bottom) / 2,
      face + z - h / 2 - 0.024,
      right - left,
      top - bottom,
      h,
    )
    plane(u, v, r, b, z + 0.002)
  }
  // The night street surrounds the building, leaving a clear path into the showroom.
  plane(0, 0, 520, ground, -0.008)
  plane(883, 0, W, ground, -0.008)
  plane(518, 0, 885, 82, -0.01)
  plane(520, 80, 883, 742)
  for (const sign of [-1, 1]) {
    block(root, umber, sign * 4.33, 10, face - 2, 0.095, 20, 4)
    block(root, brass, sign * 4.32, 11.95, face - 0.02, 0.061, 15.85, 0.08)
  }
  slab(488, 51, 920, 65, 1.17, 1.25, umber)
  plane(488, 65, 920, 82, 1.17, 0.01)
  slab(595, 210, 819, 371, 0.16, 0.2, brass)
  slab(596, 406, 819, 648, 0.055, 0.082, brass)
  slab(495, 676, 914, 716, 1.34, 1.39, brass)
  plane(496, 716, 914, 738, 1.34, 0.01)
  for (let j = -2; j <= 2; j++) {
    block(root, led, j * 1.67, yAt(717, 1.34), face + 1.26, 0.18, 0.025, 0.11)
  }
  plane(516, 732, 558, ground, 0.015)
  plane(860, 732, 899, ground, 0.015)
  const glass = new T.MeshBasicMaterial({ map: skin, transparent: true, fog: false, depthWrite: false })
  plane(558, 738, 860, 747)
  const lowerDoor = 917
  plane(558, lowerDoor, 860, ground)
  plane(558, 747, 665, lowerDoor, 0, 0, glass)
  plane(753, 747, 860, lowerDoor, 0, 0, glass)
  const leaf = new T.MeshBasicMaterial({ map: skin, transparent: true, fog: false, depthWrite: false })
  for (const side of [-1, 1]) {
    const door = new T.Group()
    root.add(door)
    doors.push(door)
    const start = side < 0 ? 665 : 709
    plane(start, 747, start + 44, lowerDoor, 0.025, 0.025, leaf, door)
    for (const u of [start, start + 44]) block(door, brass, xAt(u), 2.14, face + 0.048, 0.052, 4.1, 0.075)
    block(door, brass, xAt(709 + side * 6), 1.89, face + 0.127, 0.045, 1.12, 0.064)
    block(door, led, xAt(709 + side * 6) - 0.013, 1.89, face + 0.163, 0.009, 1.07, 0.013)
    block(root, brass, xAt(709 + side * 151), 2.14, face, 0.073, 4.21, 0.08)
    // Turn the narrow entrance into the wider gallery beyond the front facade.
    block(root, umber, side * 6.12, 2.95, face - 0.23, 4.98, 6, 0.26)
    block(root, brass, side * 3.62, 2.14, face - 0.19, 0.13, 4.26, 0.31)
  }
  block(root, umber, 0, 5.16, face - 0.19, 7.5, 1.98, 0.34)
  const pavement = new T.PlaneGeometry(1, 1, 1, 44)
  const { position, uv } = pavement.attributes
  for (let i = 0; i < position.count; i++) {
    const px = uv.getX(i) * W,
      v = lerp(ground, H, 1 - uv.getY(i))
    const z = depth * (1 - eye / ((v - H / 2) * unit))
    position.setXYZ(i, xAt(px, z), 0, face + z)
    uv.setXY(i, px / W, 1 - v / H)
  }
  root.add(new T.Mesh(pavement, facade))
  block(root, umber, 0, -0.06, face + 0.18, 7.6, 0.112, 0.45)
  // Fill the street and sky beyond the projected image on wide screens.
  const surround = facade
  plane(-1060, 0, 0, H, -0.008, -0.008, surround)
  plane(W, 0, W + 1060, H, -0.008, -0.008, surround)
  function pose(camera, progress = 0, offset = 0) {
    root.visible = progress < 0.925
    const doorOpen = smoothstep(progress, 0.52, 0.738)
    doors[0].position.x = -doorOpen * 1.14
    doors[1].position.x = doorOpen * 1.14
    glass.opacity = 1 - 0.86 * smoothstep(progress, 0.48, 0.68)
    leaf.opacity = 1 - 0.86 * smoothstep(progress, 0.52, 0.69)
    const start = face + depth * Math.max(1, 0.49 / camera.aspect)
    const pace = smoothstep(progress, 0, 1)
    const z = lerp(start, 7, pace)
    const height = lerp(eye, 2.08, smoothstep(progress, 0, 0.62))
    const x = offset * (1 - smoothstep(progress, 0.08, 0.65))
    camera.position.set(x, height, z)
    camera.lookAt(
      0,
      height + smoothstep(progress, 0.63, 1) * 0.12,
      face - 1 - 14 * smoothstep(progress, 0.42, 1),
    )
  }
  return {
    root,
    pose,
    skin,
    ready(callback) {
      if (skin.image) callback()
      else skin.userData.refresh = callback
    },
  }
}

export function previewBuilding(host) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
  const camera = new T.PerspectiveCamera(44, 1, 0.05, 110)
  const scene = new T.Scene()
  const building = buildFacade()
  scene.add(building.root)
  host.append(canvas)
  const state = { x: 0 }
  let dead = false
  function draw() {
    if (dead || !building.skin.image) return
    building.pose(camera, 0, state.x)
    renderer.render(scene, camera)
    host.classList.add('ready')
  }
  const resize = new ResizeObserver(() => {
    if (!host.clientHeight) return
    renderer.setSize(host.clientWidth, host.clientHeight, false)
    camera.aspect = host.clientWidth / host.clientHeight
    camera.updateProjectionMatrix()
    draw()
  })
  resize.observe(host)
  const lean = gsap.quickTo(state, 'x', { duration: 1.15, ease: 'power2.out', onUpdate: draw })
  const parent = host.parentElement
  function track(e) {
    if (e.pointerType === 'touch') return
    const bounds = parent.getBoundingClientRect()
    lean(2.8 * ((e.clientX - bounds.left) / bounds.width - 0.5))
  }
  function rest() {
    lean(0)
  }
  parent.addEventListener('pointermove', track)
  parent.addEventListener('pointerleave', rest)
  building.ready(draw)
  return () => {
    dead = true
    lean.tween.kill()
    resize.disconnect()
    parent.removeEventListener('pointermove', track)
    parent.removeEventListener('pointerleave', rest)
    const resources = new Set([building.skin])
    scene.traverse((o) => {
      if (o.isMesh) {
        resources.add(o.geometry)
        resources.add(o.material)
      }
    })
    resources.forEach((o) => o.dispose())
    renderer.dispose()
    canvas.remove()
  }
}
