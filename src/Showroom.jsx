import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import gsap from 'gsap'
import { byId, photo, href, media, stores, featureIds } from './collection'
import { ItemPhoto } from './Shared'
import './showroom.css'
import { buildFacade } from './Facade'

// A dimensional relief chain with independently suspended stones on a velvet bust.
function necklace(group, make, gold, gem, green, texture) {
  const sphere = new THREE.SphereGeometry(1, 14, 10)
  const petal = new THREE.SphereGeometry(1, 8, 6)
  const ring = new THREE.TorusGeometry(0.077, 0.013, 8, 24)
  const pieces = []
  function relief(parent, x, y, z, r, u, v, ru, rv) {
    const geometry = new THREE.CircleGeometry(r, 32)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, u + (uv.getX(i) - 0.5) * ru, 1 - v + (uv.getY(i) - 0.5) * rv)
    const m = new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.45 })
    make(parent, geometry, m, [x, y, z])
  }
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.151
    const x = Math.sin(a) * 0.676,
      y = 1.14 - Math.cos(a) * 0.76,
      z = 0.432 - Math.abs(x) * 0.25
    pieces.push(new THREE.Vector3(x, y, z))
    make(group, ring, gold, [x, y, z])
    make(group, sphere, gold, [x, y, z], [0.063, 0.064, 0.035])
    make(group, sphere, gem, [x, y, z + 0.035], [0.027, 0.03, 0.018])
    for (let k = 0; k < 8; k++) {
      const b = (k * Math.PI) / 4
      make(
        group,
        petal,
        gold,
        [x + 0.06 * Math.cos(b), y + 0.06 * Math.sin(b), z + 0.024],
        [0.014, 0.019, 0.015],
      )
    }
    relief(group, x, y, z + 0.056, 0.061, 0.455, 0.428, 0.067, 0.098)
  }
  for (const sign of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3(
      [
        [0.676, 1.0, 0.268],
        [0.606, 1.15, 0.19],
        [0.555, 1.2, 0.04],
        [0.537, 1.19, -0.14],
        [0.415, 1.1, -0.26],
        [0.01, 1.05, -0.27],
      ].map(([x, y, z]) => new THREE.Vector3(x * sign, y, z)),
    )
    make(group, new THREE.TubeGeometry(curve, 32, 0.024, 8), gold, [0, 0, 0])
    for (let i = 0; i < 24; i++)
      make(group, sphere, gold, curve.getPointAt(i / 24).toArray(), [0.033, 0.033, 0.033])
  }
  make(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pieces), 56, 0.022, 8), gold, [0, 0, 0])
  const centre = new THREE.Group()
  group.add(centre)
  centre.position.set(0, 0.35, 0.445)
  make(centre, sphere, gold, [0, -0.21, 0], [0.238, 0.231, 0.07])
  for (const [r, t] of [
    [0.229, 0.017],
    [0.145, 0.009],
    [0.11, 0.011],
  ])
    make(centre, new THREE.TorusGeometry(r, t, 10, 40), gold, [0, -0.21, 0.064])
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10
    make(
      centre,
      sphere,
      i % 2 === 0 ? gem : gold,
      [0.184 * Math.cos(a), -0.21 + 0.184 * Math.sin(a), 0.068],
      [0.029, 0.03, 0.021],
    )
  }
  make(centre, sphere, gem, [0, -0.21, 0.072], [0.065, 0.081, 0.043])
  relief(centre, 0, -0.21, 0.119, 0.176, 0.5, 0.619, 0.203, 0.286)
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.312,
      x = Math.sin(a) * 0.25,
      y = -0.245 - Math.cos(a) * 0.23
    make(centre, sphere, gold, [x, y, 0.03], [0.018, 0.054, 0.018])
    make(centre, sphere, green, [x, y - 0.098, 0.03], [0.034, 0.064, 0.032])
    make(centre, sphere, gold, [x, y - 0.16, 0.03], [0.012, 0.013, 0.012])
  }
  return centre
}

function createGallery(host, items, select, missing, onWalk, startOutside) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!context) throw Error('WebGL unavailable')
  const gl = new THREE.WebGLRenderer({ canvas, context, antialias: true })
  gl.setPixelRatio(
    Math.min(devicePixelRatio, 1.6, Math.sqrt(1800000 / Math.max(1, host.clientWidth * host.clientHeight))),
  )
  host.append(canvas)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x241412)
  scene.fog = new THREE.FogExp2(0x301710, 0.024)
  const camera = new THREE.PerspectiveCamera(44, 1, 0.05, 120)
  const loader = new THREE.TextureLoader()
  const geo = new THREE.BoxGeometry(),
    round = new THREE.CylinderGeometry(1, 1, 1, 40)
  const materials = new Map()
  function mat(c, shine = 0) {
    if (!materials.has(c))
      materials.set(
        c,
        new THREE.MeshStandardMaterial({ color: c, roughness: shine ? 0.26 : 0.75, metalness: shine }),
      )
    return materials.get(c)
  }
  function make(parent, shape, material, xyz, size) {
    const obj = new THREE.Mesh(shape, material)
    obj.position.set(...xyz)
    if (size) obj.scale.set(...size)
    parent.add(obj)
    return obj
  }
  function box(parent, c, x, y, z, w, h, d) {
    return make(parent, geo, typeof c === 'number' ? mat(c) : c, [x, y, z], [w, h, d])
  }
  const brass = mat(0xc18a3f, 0.43),
    gold = mat(0xffc048, 0.54),
    wood = mat(0x21110b),
    velvet = mat(0x042d2b),
    midnight = mat(0x031718),
    cream = mat(0xf6d6ad)
  const lit = new THREE.MeshBasicMaterial({ color: 0xffedbf })
  const floor = mat(0x806147, 0.26)
  const light = new THREE.HemisphereLight(0xfff2d9, 0x8b6750, 1.76)
  scene.add(light)
  const sun = new THREE.DirectionalLight(0xffead2, 2.25)
  sun.position.set(2, 5, 3)
  scene.add(sun)
  function spot(x, y, z, color, intensity, distance) {
    const light = new THREE.PointLight(color, intensity, distance)
    light.position.set(x, y, z)
    scene.add(light)
  }
  box(scene, floor, 0, -0.1, 3, 20, 0.2, 21)
  box(scene, cream, 0, 6, 3, 20, 0.15, 21)
  box(scene, wood, 0, 3, -5.1, 20, 6, 0.2)
  for (let i = -4; i <= 4; i++) {
    box(scene, brass, i * 2, 0.003, 3, 0.018, 0.005, 19)
    box(scene, brass, 0, 0.003, 3 + i * 2, 19, 0.005, 0.018)
    box(scene, wood, i * 2, 5.8, 3, 0.18, 0.32, 18)
    box(scene, lit, i * 2, 5.63, 3, 0.09, 0.01, 16)
  }
  for (const sign of [-1, 1]) {
    box(scene, wood, sign * 8.6, 3, 3, 0.2, 6, 20)
    for (let z = -3; z <= 8; z += 3) {
      box(scene, midnight, sign * 8.45, 2.7, z, 0.2, 4.55, 2.6)
      box(scene, brass, sign * 8.29, 2.7, z, 0.11, 4.68, 0.067)
      make(scene, round, brass, [sign * 7.76, 2.9, z + 1.47], [0.16, 5.8, 0.16])
    }
    box(scene, wood, sign * 5.45, 0.61, 3.5, 2.1, 1.2, 6)
    box(scene, brass, sign * 5.45, 1.24, 3.5, 2.12, 0.06, 6.1)
    box(scene, velvet, sign * 5.45, 1.29, 3.5, 2, 0.055, 6)
    for (let i = 0; i < 8; i++)
      make(scene, new THREE.TorusGeometry(0.22, 0.024, 8, 28), gold, [
        sign * 5.45,
        1.38,
        1 + i * 0.7,
      ]).rotation.x = 1.32
  }
  // Window cases and the entrance aisle are seen while walking in from Usman Road.
  for (const side of [-1, 1]) {
    for (const z of [1.2, 3.35, 5.55, 8.15, 10.85]) {
      box(scene, wood, side * 5.43, 0.64, z, 2.08, 1.24, 2.08)
      box(scene, brass, side * 5.43, 1.26, z, 2.1, 0.05, 2.06)
      box(scene, velvet, side * 5.43, 1.31, z, 1.97, 0.06, 1.97)
      box(scene, lit, side * 4.37, 1.21, z, 0.015, 0.048, 2.04)
      for (const offset of [-0.94, 0.94]) {
        box(scene, brass, side * 4.43, 1.58, z + offset, 0.035, 0.56, 0.035)
        box(scene, brass, side * 6.41, 1.58, z + offset, 0.035, 0.56, 0.035)
      }
      box(scene, brass, side * 4.43, 1.86, z, 0.033, 0.044, 1.97)
      box(
        scene,
        new THREE.MeshBasicMaterial({
          color: 0xe8fffb,
          transparent: true,
          opacity: 0.105,
          depthWrite: false,
        }),
        side * 5.43,
        1.87,
        z,
        2.06,
        0.03,
        2.04,
      )
      for (const d of [-0.5, 0.5]) {
        make(scene, round, midnight, [side * 5.28, 1.4, z + d], [0.34, 0.12, 0.34])
        for (let j = 0; j < 3; j++) {
          const bangle = make(scene, new THREE.TorusGeometry(0.24, 0.024, 8, 32), gold, [
            side * 5.28,
            1.49 + j * 0.052,
            z + d,
          ])
          bangle.rotation.x = Math.PI / 2
        }
      }
      box(scene, brass, side * 7.83, 3.55, z, 0.095, 2.8, 1.91)
      box(scene, velvet, side * 7.76, 3.55, z, 0.09, 2.68, 1.8)
      box(scene, lit, side * 7.6, 4.87, z, 0.25, 0.036, 1.71)
      for (let i = 0; i < 3; i++) {
        const y = 2.36 + i * 0.85
        box(scene, brass, side * 7.53, y, z, 0.48, 0.045, 1.72)
        box(scene, lit, side * 7.28, y - 0.03, z, 0.012, 0.035, 1.68)
        for (const a of [-0.54, 0, 0.54]) {
          make(scene, round, cream, [side * 7.46, y + 0.31, z + a], [0.2, 0.54, 0.23])
          const band = make(scene, new THREE.TorusGeometry(0.175, 0.027, 8, 24), gold, [
            side * 7.25,
            y + 0.37,
            z + a,
          ])
          band.rotation.y = 1.57
        }
      }
    }
    box(scene, brass, side * 1.45, 0.005, 5, 0.032, 0.01, 16)
    box(scene, lit, side * 3.2, 5.67, 5, 0.055, 0.04, 16)
  }
  for (const z of [0, 5, 10]) {
    make(scene, round, brass, [0, 5.55, z], [0.031, 0.9, 0.031])
    for (let i = 0; i < 3; i++) {
      const hoop = make(scene, new THREE.TorusGeometry(1.08 - i * 0.24, 0.044, 8, 64), lit, [
        0,
        5.22 - i * 0.17,
        z,
      ])
      hoop.rotation.x = Math.PI / 2
    }
  }
  spot(0, 4.2, 10, 0xffcf79, 28, 10)
  // Keep the repeating case trim and wall displays inexpensive on mobile GPUs.
  const batches = new Map()
  for (const obj of scene.children) {
    if (!obj.isMesh || obj.material.transparent) continue
    const key = obj.material.uuid + obj.geometry.uuid
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(obj)
  }
  for (const group of batches.values()) {
    if (group.length < 3) continue
    const batch = new THREE.InstancedMesh(group[0].geometry, group[0].material, group.length)
    group.forEach((obj, i) => {
      obj.updateMatrix()
      batch.setMatrixAt(i, obj.matrix)
      scene.remove(obj)
    })
    scene.add(batch)
  }
  const polish = new Reflector(new THREE.PlaneGeometry(16.9, 18.4), {
    color: 0xb89e88,
    textureWidth: 512,
    textureHeight: 384,
    multisample: 0,
    clipBias: 0.002,
  })
  polish.rotation.x = -Math.PI / 2
  polish.position.set(0, 0.003, 4.25)
  polish.material.transparent = true
  polish.material.fragmentShader = polish.material.fragmentShader.replace(
    '#include <tonemapping_fragment>',
    'gl_FragColor.a = .23;\n#include <tonemapping_fragment>',
  )
  scene.add(polish)
  const building = buildFacade()
  scene.add(building.root)
  const displays = []
  let pendant,
    dead = false
  const images = []
  const reliefMap = loader.load(photo('nagash.png'), () => {
    if (!dead) draw()
  })
  reliefMap.colorSpace = THREE.SRGBColorSpace
  images.push(reliefMap)
  function art(parent, item, x, y, z, w, h) {
    const texture = loader.load(
      media(item),
      () => {
        if (!dead) draw()
      },
      undefined,
      () => {
        if (!dead) missing(item.id)
      },
    )
    texture.colorSpace = THREE.SRGBColorSpace
    images.push(texture)
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true })
    return make(parent, new THREE.PlaneGeometry(w, h), material, [x, y, z])
  }
  const coords = [0, -3.12, 3.12, -6.24, 6.24]
  items.forEach((p, i) => {
    const x = coords[i]
    const arch = new THREE.Group()
    arch.position.set(x, 0, -3.25)
    scene.add(arch)
    box(arch, brass, 0, 2.49, -1.54, 2.98, 4.94, 0.16)
    box(arch, i % 2 ? midnight : velvet, 0, 2.49, -1.42, 2.85, 4.82, 0.16)
    make(arch, new THREE.TorusGeometry(1.25, 0.025, 8, 64, Math.PI), brass, [0, 3.47, -1.299])
    for (const s of [-1, 1]) box(arch, brass, s * 1.25, 1.75, -1.29, 0.046, 3.51, 0.055)
    box(arch, lit, 0, 4.98, -1.32, 2.87, 0.034, 0.27)
    box(arch, brass, 0, 3.86, -1.29, 0.36, 0.36, 0.025).rotation.z = Math.PI / 4
    box(arch, lit, 0, 3.86, -1.255, 0.2, 0.2, 0.022).rotation.z = Math.PI / 4
    for (const [r, h, y, m] of [
      [1.25, 0.12, 0.06, brass],
      [1.14, 1.04, 0.63, wood],
      [1.17, 0.055, 1.18, brass],
      [1.22, 0.08, 1.24, velvet],
    ])
      make(arch, round, m, [0, y, 0], [r, h, r])
    const group = new THREE.Group()
    arch.add(group)
    group.position.set(0, 2.03, 0)
    if (p.id === 2003) {
      const profile = [
        [0.76, -0.735],
        [0.82, -0.68],
        [0.77, -0.54],
        [0.96, -0.17],
        [0.98, 0.11],
        [0.85, 0.55],
        [0.66, 0.78],
        [0.52, 0.94],
        [0.49, 1.27],
        [0.001, 1.28],
      ]
      const bust = make(
        group,
        new THREE.LatheGeometry(
          profile.map((a) => new THREE.Vector2(...a)),
          50,
        ),
        midnight,
        [0, 0, 0],
        [1, 1, 0.405],
      )
      bust.rotation.y = 0.04
      pendant = necklace(group, make, gold, mat(0xb10825, 0.2), mat(0x007753, 0.3), reliefMap)
    } else {
      box(group, brass, 0, 0.28, 0, 2.075, 2.075, 0.105)
      art(group, p, 0, 0.28, 0.065, 2, 2)
    }
    displays.push(group)
  })
  spot(0, 3.85, -1.6, 0xffd79a, 22, 8)
  spot(-5, 4, 0, 0xffd79a, 24, 9)
  spot(5, 4, 0, 0xffd79a, 24, 9)
  const motion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const state = { x: 0, z: 9, eye: 2.45, rotation: 0, sway: 0 }
  const passage = { t: 0 }
  let walking = false
  let current = 0
  let frame
  function draw() {
    if (!dead && !frame) frame = requestAnimationFrame(render)
  }
  function render() {
    frame = null
    if (walking) building.pose(camera, passage.t, -1.25)
    else {
      building.root.visible = false
      camera.position.set(state.x, state.eye, state.z)
      camera.lookAt(state.x, 2.2, -3.25)
    }
    displays[current].rotation.y = state.rotation
    if (pendant) pendant.rotation.z = state.sway
    polish.visible = walking ? passage.t > 0.55 : state.z > 1
    gl.render(scene, camera)
  }
  function walk() {
    if (motion || !building.skin.image) {
      to(0, true)
      return
    }
    gsap.killTweensOf(state)
    gsap.killTweensOf(passage)
    displays[current].rotation.y = 0
    walking = true
    onWalk(true)
    current = 0
    Object.assign(state, { x: 0, z: 7, eye: 2.2, rotation: 0, sway: 0 })
    passage.t = 0
    draw()
    gsap.to(passage, { t: 1, duration: 4.6, ease: 'none', onUpdate: draw, onComplete: () => to(0, true) })
  }
  function to(index, enter = false) {
    gsap.killTweensOf(passage)
    if (walking) {
      walking = false
      onWalk(false)
    }
    gsap.killTweensOf(state)
    displays[current].rotation.y = 0
    current = index
    gsap.to(state, {
      x: coords[index],
      z: -3.25 + Math.max(4.95, 3.15 / camera.aspect),
      eye: 2.25,
      rotation: 0,
      duration: motion ? 0 : enter ? 1.8 : 1,
      ease: 'power2.inOut',
      onUpdate: draw,
    })
    if (!motion && pendant)
      gsap.fromTo(
        state,
        { sway: -0.15 },
        { sway: 0, duration: 1.75, ease: 'elastic.out(1,.38)', onUpdate: draw },
      )
  }
  const resize = new ResizeObserver(() => {
    if (!host.clientWidth || !host.clientHeight) return
    gl.setSize(host.clientWidth, host.clientHeight)
    camera.aspect = host.clientWidth / host.clientHeight
    camera.updateProjectionMatrix()
    draw()
  })
  camera.aspect = host.clientWidth / host.clientHeight
  camera.updateProjectionMatrix()
  resize.observe(host)
  if (startOutside && !motion) {
    walking = true
    onWalk(true)
    building.ready(() => {
      if (!dead && walking) walk()
    })
    // Allow the rest of the gallery to open even if the external scene cannot load.
    building.skin.userData.failed = () => {
      if (!dead && walking) to(0, true)
    }
  } else to(0, true)
  const ray = new THREE.Raycaster()
  let begin
  canvas.onpointerdown = (e) => {
    if (walking) return
    canvas.setPointerCapture(e.pointerId)
    begin = { x: e.clientX, y: e.clientY, start: state.rotation }
  }
  canvas.onpointermove = (e) => {
    if (!begin) return
    state.rotation = begin.start + (e.clientX - begin.x) * 0.012
    if (items[current].id !== 2003) state.rotation = THREE.MathUtils.clamp(state.rotation, -0.7, 0.7)
    draw()
  }
  canvas.onpointerup = (e) => {
    if (!begin) return
    const click = Math.hypot(e.clientX - begin.x, e.clientY - begin.y) < 6
    begin = null
    if (!click) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    )
    const hit = ray.intersectObjects(displays, true)[0]
    if (hit) {
      const i = displays.findIndex((d) => d.getObjectById(hit.object.id))
      if (i === current) location.hash = href(items[i].id === 2003 ? 'try-on' : 'product/' + items[i].id)
      else select(i)
    }
  }
  canvas.onpointercancel = () => {
    begin = null
  }
  return {
    to,
    reset: walk,
    destroy() {
      dead = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      gsap.killTweensOf(state)
      gsap.killTweensOf(passage)
      scene.remove(polish)
      polish.geometry.dispose()
      polish.dispose()
      const resources = new Set([...images, building.skin])
      scene.traverse((obj) => {
        if (obj.isMesh) {
          if (obj.isInstancedMesh) obj.dispose()
          resources.add(obj.geometry)
          resources.add(obj.material)
        }
      })
      resources.forEach((x) => x.dispose())
      gl.dispose()
      canvas.remove()
    },
  }
}

export default function Showroom({ route }) {
  const selected = Number(route.params.get('piece'))
  const [items] = useState(() =>
    [...new Set([selected, ...featureIds])]
      .map((id) => byId.get(id))
      .filter(Boolean)
      .slice(0, 5),
  )
  const host = useRef(null),
    view = useRef(null)
  const [index, choose] = useState(0)
  const [walking, onWalk] = useState(false)
  const [fallback, fail] = useState(false)
  const [unavailable, mark] = useState([])
  function change(i) {
    const n = (i + items.length) % items.length
    choose(n)
    view.current?.to(n)
  }
  useEffect(() => {
    try {
      view.current = createGallery(
        host.current,
        items,
        change,
        (id) => mark((old) => [...old, id]),
        onWalk,
        !selected,
      )
    } catch {
      fail(true)
    }
    const key = (e) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'ArrowLeft') change(indexRef.current - 1)
      if (e.key === 'ArrowRight') change(indexRef.current + 1)
    }
    window.addEventListener('keydown', key)
    return () => {
      view.current?.destroy()
      window.removeEventListener('keydown', key)
    }
  }, [])
  const indexRef = useRef(0)
  indexRef.current = index
  const p = items[index]
  const photoOnly = fallback || unavailable.includes(p.id)
  return (
    <section className={walking ? 'showroom walking' : 'showroom'}>
      <div className="gallery3d" ref={host} />
      {photoOnly && (
        <a className="tour-photo" href={href('product/' + p.id)}>
          <ItemPhoto p={p} />
        </a>
      )}
      <div className="tour-title">
        <span className="kicker">{walking ? 'Virtual visit · 124 Usman Road' : '3D showroom concept'}</span>
        <h2>T. Nagar, Chennai</h2>
        <a href={href('stores/' + stores[1].slug)}>
          <MapPin />
          Visit the store
        </a>
      </div>
      <button
        className="icon reset"
        aria-label="Restart tour"
        onClick={() => {
          choose(0)
          view.current?.reset()
        }}
      >
        <RotateCcw />
      </button>
      {walking && (
        <button className="skip-walk" onClick={() => change(0)}>
          Skip entrance <ArrowRight />
        </button>
      )}
      <div className="tour-base">
        <div className="tour-control">
          <button className="icon" aria-label="Previous display" onClick={() => change(index - 1)}>
            <ChevronLeft />
          </button>
          <div>
            <span className="kicker">
              0{index + 1} / 0{items.length} · {photoOnly ? 'Photo view' : 'Drag to rotate'}
            </span>
            <h3>{p.name}</h3>
          </div>
          <button className="icon" aria-label="Next display" onClick={() => change(index + 1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="tour-links">
          <a href={href('product/' + p.id)} className="inline">
            Design details <ArrowRight />
          </a>
          {p.id === 2003 && (
            <a className="cta gold" href="#/try-on">
              See it worn
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
