import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { handModel, makeHand } from './Hands'
import { necklace } from './Goldsmith'

const v = (...args) => new T.Vector3(...args)
const blend = (p, a, b) => T.MathUtils.smoothstep(p, a, b)
const lerp = T.MathUtils.lerp

function fabric() {
  const w = 256,
    field = new Uint8Array(w * w * 4)
  for (let i = 0; i < w * w; i++) {
    const val = 82 + Math.random() * 173
    field[i * 4] = field[i * 4 + 1] = field[i * 4 + 2] = val
    field[i * 4 + 3] = 255
  }
  const t = new T.DataTexture(field, w, w)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(3, 3)
  t.magFilter = T.LinearFilter
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.needsUpdate = true
  return t
}

// The same renderer runs on an OffscreenCanvas or a normal canvas on older browsers.
export async function atelier(canvas, urls) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!context) throw Error('WebGL 2 unavailable')
  async function texture(url) {
    if (typeof createImageBitmap !== 'function') return new T.TextureLoader().loadAsync(url)
    const response = await fetch(url)
    if (!response.ok) throw Error('Missing studio texture')
    const bitmap = await createImageBitmap(await response.blob(), {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
    })
    const map = new T.Texture(bitmap)
    map.flipY = false
    map.needsUpdate = true
    return map
  }
  const [rig, relief, stamp] = await Promise.all([handModel(), texture(urls.relief), texture(urls.stamp)])
  const gl = new T.WebGLRenderer({ canvas, context, antialias: true })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFShadowMap
  gl.toneMapping = T.ACESFilmicToneMapping
  gl.toneMappingExposure = 0.92
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 5, 2600)
  const env = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(gl)
  const envMap = pmrem.fromScene(env, 0.06)
  env.dispose()
  pmrem.dispose()
  scene.environment = envMap.texture
  scene.environmentIntensity = 0.37
  scene.background = new T.Color(0x081416)
  scene.fog = new T.Fog(0x061b1d, 1380, 2360)
  relief.colorSpace = T.SRGBColorSpace
  const grain = fabric()
  const velvet = new T.MeshPhysicalMaterial({
    map: grain,
    color: 0x002e30,
    sheen: 0.84,
    sheenColor: 0x0c3b42,
    roughness: 0.95,
    bumpMap: grain,
    bumpScale: 0.27,
  })
  const silk = new T.MeshStandardMaterial({ map: grain, color: 0x012023, roughness: 0.92 })
  const gold = new T.MeshStandardMaterial({ color: 0xf9b747, metalness: 0.86, roughness: 0.23 })
  const skin = new T.MeshStandardMaterial({ color: 0x985130, roughness: 0.68 })
  function mesh(parent, shape, mat, x, y, z) {
    const o = new T.Mesh(shape, mat)
    o.position.set(x, y, z)
    o.receiveShadow = true
    o.castShadow = true
    parent.add(o)
    return o
  }
  const box = (parent, mat, x, y, z, w, h, d, r = 3) =>
    mesh(parent, new RoundedBoxGeometry(w, h, d, Math.min(w, h, d) < 4 ? 1 : 3, r), mat, x, y, z)
  const key = new T.DirectionalLight(0xffdfac, 2.4)
  key.position.set(-325, 565, 320)
  key.castShadow = true
  Object.assign(key.shadow.camera, { near: 50, far: 1430, left: -345, right: 345, top: 405, bottom: -320 })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.75
  key.shadow.bias = -0.00024
  key.shadow.radius = 3
  scene.add(key)
  const rim = new T.DirectionalLight(0xffcf88, 3.6)
  rim.position.set(40, 80, -210)
  scene.add(rim)
  const shine = new T.PointLight(0xffda95, 52500, 700)
  scene.add(shine)
  const wood = new T.MeshStandardMaterial({ color: 0x100b08, roughness: 0.94, map: grain })
  box(scene, wood, 0, -65, 0, 3600, 20, 3400)
  const stand = new T.LatheGeometry(
    [
      [1, -12],
      [20, -12],
      [23, -10],
      [21, -7],
      [12, -4],
      [11, 0],
      [21, 2],
      [32, 11],
      [33, 14],
      [31, 16],
      [28, 12],
      [12, 5],
      [1, 5],
    ].map((a) => new T.Vector2(...a)),
    44,
  )
  const haloSize = 96
  const glow = new Uint8Array(haloSize * haloSize * 4)
  for (let i = 0; i < haloSize ** 2; i++) {
    const d = Math.hypot((i % haloSize) - 48, Math.floor(i / haloSize) - 48) / 48
    glow.set([255, 167, 52, Math.round(255 * Math.max(0, 1 - d) ** 3)], i * 4)
  }
  const lightMap = new T.DataTexture(glow, haloSize, haloSize)
  lightMap.magFilter = T.LinearFilter
  lightMap.needsUpdate = true
  const lamp = new T.SpriteMaterial({
    map: lightMap,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  })
  const firelight = []
  const orb = new T.SphereGeometry(1, 18, 12)
  const ringRim = new T.TorusGeometry(32, 1.8, 7, 42)
  const fire = new T.MeshBasicMaterial({ color: 0xfff5b9, toneMapped: false })
  for (const sign of [-1, 1]) {
    for (let n = 0; n < 3; n++) {
      const x = sign * (230 + n * 108),
        z = -125 + n * 103
      mesh(scene, stand, gold, x, -43, z)
      const halo = new T.Sprite(lamp)
      halo.position.set(x, -22, z + 4)
      scene.add(halo)
      firelight.push(halo)
      mesh(scene, orb, fire, x, -23, z).scale.set(4, 12, 4)
      mesh(scene, ringRim, gold, x, -29, z).rotation.x = Math.PI / 2
      if (n === 0) {
        const flame = new T.PointLight(0xff9b30, 6900, 400)
        flame.position.set(x, -10, z)
        scene.add(flame)
      }
    }
  }
  box(scene, velvet, 0, -29, 0, 315, 52, 226, 9)
  box(scene, gold, 0, -48, 0, 315.8, 3, 226.8, 1.4)
  box(scene, gold, 0, -6, 0, 315.6, 2, 226.6, 1)
  box(scene, velvet, 0, -5.6, 0, 314, 5, 224, 2.5)
  box(scene, silk, 0, -5, 0, 292, 15, 205, 7)
  const hinge = new T.Group()
  scene.add(hinge)
  hinge.position.set(0, -2, -113)
  box(hinge, velvet, 0, 18, 113, 315, 35, 226, 9)
  box(hinge, gold, 0, 27, 113, 315.5, 2, 226.5, 1)
  box(hinge, silk, 0, 0.3, 113, 294, 6, 207, 3)

  const mark = mesh(
    hinge,
    new T.PlaneGeometry(60, 41),
    new T.MeshBasicMaterial({
      color: 0xe4b76d,
      alphaMap: null,
      map: stamp,
      transparent: true,
      depthWrite: false,
    }),
    0,
    35.65,
    114,
  )
  mark.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.a *= texture2D(map,vMapUv).a;',
    )
  }
  // Keep the foil on the outer lid so the open case frames the necklace.
  mark.rotation.x = -Math.PI / 2
  mark.scale.setScalar(1.23)
  mark.castShadow = false
  for (const sign of [-1, 1]) {
    box(hinge, gold, 0, 35.55, 113 + 94 * sign, 275, 0.35, 0.7, 0.16).castShadow = false
    box(hinge, gold, 137.5 * sign, 35.55, 113, 0.7, 0.35, 188, 0.16).castShadow = false
  }
  for (const i of [-1, 1]) {
    box(hinge, gold, 0, -3, i * 93 + 113, 268, 0.6, 0.8)
    box(hinge, gold, 134 * i, -3, 113, 0.8, 0.6, 186)
    for (const k of [-1, 1]) box(hinge, gold, 128 * i, -3.1, 113 + 87 * k, 9, 0.8, 9).rotation.y = Math.PI / 4
  }
  box(hinge, gold, 0, 8, 227, 36, 8, 5)
  box(hinge, gold, 0, 0, 230, 11, 23, 5)
  box(scene, gold, 0, -16, 114, 22, 15, 4)
  mesh(scene, orb, gold, 0, -15, 119).scale.set(5, 5, 5)
  const grips = [-1, 1].map((side) => makeHand(rig, side, scene, skin, gold, mesh))
  const dress = necklace(scene, mesh, gold, relief)
  // Compile materials in advance, including the initially hidden second hand.
  await gl.compileAsync(scene, camera)
  let last = -1,
    width = 0,
    height = 0,
    ratio = 0,
    stats
  function seek(t, size) {
    const changed = width !== size.width || height !== size.height || ratio !== size.ratio
    if (changed) {
      ;({ width, height, ratio } = size)
      gl.setDrawingBufferSize(width, height, ratio)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    if (last === t && !changed) return stats
    last = t
    const op = blend(t, 0.042, 0.435)
    const reach = blend(t, 0.436, 0.645),
      pick = blend(t, 0.655, 1)
    const tilt = op * 1.985
    hinge.rotation.x = -tilt
    const gripsAt = []
    for (const [index, side] of [-1, 1].entries()) {
      const edge = v(-101, 15, 224)
        .applyAxisAngle(v(1, 0, 0), -tilt)
        .add(hinge.position)
      const rest = v(side * 260, 168, 67)
      const target = v(side * (106 - pick * 10), 9 + pick * 218, -55 + pick * 94)
      target.y += side * 3.4 * Math.sin(pick * 5.8)
      gripsAt.push(target)
      const arriving = blend(t, side < 0 ? 0.44 : 0.415, 0.635)
      const pos =
        side < 0
          ? edge.clone().lerp(rest, blend(t, 0.4, 0.508))
          : rest.clone().add(v(175 * (1 - arriving), 0, 0))
      pos.lerp(target, arriving)
      pos.y += Math.sin(arriving * Math.PI) * 20
      const grip = side < 0 ? 0.63 * (1 - blend(t, 0.408, 0.51)) + 0.62 * reach : 0.62 * reach
      const pinch = grip + blend(t, 0.594, 0.661) * 0.38
      const pitch = lerp(-1.27 + 0.26 * op, -1.48 + pick * 0.52, reach)
      grips[index](pos, pinch, pitch, 0.55 + 0.51 * reach, 0.27 + 0.035 * index)
    }
    const medallion = dress(gripsAt[0], gripsAt[1], pick)
    const focus = blend(t, 0.02, 0.67)
    const angle = 0.47 + 0.72 * focus - 0.94 * pick
    const distance = lerp(670, 515, focus) - pick * 67
    const widthFit = (385 - pick * 85) / (Math.tan((16 * Math.PI) / 180) * 2 * camera.aspect)
    const r = Math.max(distance, widthFit)
    const centre = v(0, 19 + 40 * op - 55 * reach + pick * 163, 8 + pick * 18)
    const yaw = -0.18 * (1 - focus) + 0.07 * Math.sin(t * Math.PI)
    camera.position.set(Math.sin(yaw) * r, Math.sin(angle) * r, Math.cos(angle) * r)
    camera.position.add(centre)
    camera.lookAt(centre)
    // Project the real pendant into the same screen space as the worn one.
    // A lens shift over the last part of the lift leaves the hand rig intact.
    if (camera.view?.enabled) {
      camera.zoom = 1
      camera.clearViewOffset()
    }
    const match = blend(t, 0.882, 1)
    if (match && size.pendant) {
      camera.updateMatrixWorld()
      const centre = medallion.getWorldPosition(v(0, 0, 0))
      const rim = centre
        .clone()
        .add(v(32, 0, 0))
        .project(camera)
      centre.project(camera)
      const diameter = (rim.x - centre.x) * width
      const zoom = T.MathUtils.clamp(size.pendant.width / diameter, 0.75, 1.25)
      camera.zoom = lerp(1, zoom, match)
      const dx = ((1 + centre.x * camera.zoom) * width) / 2 - size.pendant.x
      const dy = ((1 - centre.y * camera.zoom) * height) / 2 - size.pendant.y
      camera.setViewOffset(width, height, dx * match, dy * match, width, height)
    }
    shine.position.set(lerp(-210, 210, t), 162 + pick * 168, 171)
    firelight.forEach((lamp, i) => lamp.scale.setScalar(163 + 12 * Math.sin(t * 35 + i * 2)))
    gl.render(scene, camera)
    stats = { lid: Math.round(op * 100), lift: Math.round(pick * 100) }
    return stats
  }
  return {
    seek,
    dispose() {
      const resources = new Set([envMap, relief, stamp, grain, lightMap, lamp])
      scene.traverse((o) => {
        if (o.isMesh) {
          if (o.isInstancedMesh) resources.add(o)
          resources.add(o.material)
          resources.add(o.geometry)
          if (o.skeleton) resources.add(o.skeleton)
        }
      })
      resources.forEach((x) => x.dispose())
      key.shadow.dispose()
      gl.dispose()
      relief.image.close?.()
      stamp.image.close?.()
    },
  }
}
