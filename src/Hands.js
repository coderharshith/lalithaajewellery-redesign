import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import handAsset from '@webxr-input-profiles/assets/dist/profiles/generic-hand/left.glb?url&inline'

const vec = (...v) => new T.Vector3(...v)
const axes = new T.Matrix4().set(0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1)
const deg = Math.PI / 180

export async function handModel() {
  const gltf = await new GLTFLoader().loadAsync(handAsset)
  return gltf.scene
}

// Convert the WebXR sibling joints into a hierarchy to articulate a loose hand and a precision grip.
// A local hand points up Y, with its knuckles toward +Z. The scene is measured in millimetres.
export function makeHand(source, side, scene, skin, gold, mesh) {
  const model = clone(source)
  const skinned = model.getObjectByProperty('type', 'SkinnedMesh')
  skinned.material = skin
  skinned.frustumCulled = false
  skinned.castShadow = true
  skinned.receiveShadow = true
  const bones = skinned.skeleton.bones
  const wrist = bones[24].position.clone().applyMatrix4(axes).multiplyScalar(1000)
  model.quaternion.setFromRotationMatrix(axes)
  model.scale.setScalar(1000)
  model.position.copy(wrist).negate()
  const frame = new T.Group(),
    hand = new T.Group(),
    pivot = new T.Group()
  frame.add(model)
  hand.add(frame)
  pivot.add(hand)
  scene.add(pivot)
  frame.updateMatrixWorld(true)
  const nodes = []
  for (let i = 0; i < 24; i++) {
    const n = new T.Group()
    n.position.copy(bones[i].getWorldPosition(vec()))
    frame.add(n)
    n.attach(bones[i])
    nodes.push(n)
  }
  for (const [start, end] of [
    [0, 4],
    [5, 9],
    [10, 14],
    [15, 19],
    [20, 23],
  ]) {
    for (let i = end; i > start; i--) nodes[i].attach(nodes[i - 1])
  }
  // Round the forearm into the wrist and stack fine bangles immediately behind it.
  const profile = [
    [0, 20],
    [21, 21],
    [26, 11],
    [28, 1],
    [29, -30],
    [33, -60],
    [41, -120],
    [44, -200],
    [47, -330],
  ]
  const arm = mesh(
    frame,
    new T.LatheGeometry(
      profile.reverse().map((v) => new T.Vector2(...v)),
      40,
    ),
    skin,
    0,
    0,
    0,
  )
  arm.scale.z = 0.79
  arm.castShadow = true
  for (let i = 0; i < 6; i++) {
    const y = -4 - i * 5.7
    const band = mesh(
      frame,
      new T.TorusGeometry(30.6 + i * 0.55, i === 0 || i === 5 ? 2.7 : 1.91, 8, 52),
      gold,
      0,
      y,
      0,
    )
    band.rotation.set(1.55, 0, 0)
    band.scale.y = 0.94
  }
  const nails = new T.MeshStandardMaterial({ color: 0xc08269, roughness: 0.31 })
  const oval = new T.SphereGeometry(1, 14, 10)
  for (const n of [0, 5, 10, 15]) {
    const nail = mesh(nodes[n + 1], oval, nails, 0, 7.3, 4.3)
    nail.scale.set(n === 0 ? 3.25 : 4.45, 6.6, 1.7)
  }
  const ring = mesh(nodes[8], new T.TorusGeometry(9.55, 1.42, 8, 24), gold, 0, 11, 0)
  ring.rotation.x = 1.5
  ring.scale.y = 0.86
  const tip = (i) => frame.worldToLocal(nodes[i].getWorldPosition(vec()))
  function pose(grip) {
    for (let i = 0; i < 4; i++) {
      const j = i * 5
      const relax = (3 - i) / 3
      nodes[j + 3].rotation.set(-deg * (12 + grip * (31 + 16 * relax) + relax * 13), 0, (i - 1.5) * -0.04)
      nodes[j + 2].rotation.x = -deg * (11 + grip * (47 + 12 * relax))
      nodes[j + 1].rotation.x = -deg * (5 + grip * (15 + 10 * relax))
    }
    for (let k = 21; k <= 23; k++) nodes[k].rotation.set(0, 0, 0)
    frame.updateWorldMatrix(true, true)
    const aim = tip(15).add(vec(8, -10, -2))
    const goal = tip(20).lerp(aim, grip)
    // Cyclic coordinate descent keeps the thumb pad opposite the index fingertip.
    for (let turn = 0; turn < 7; turn++) {
      for (let i = 21; i <= 23; i++) {
        const joint = nodes[i]
        const p = joint.worldToLocal(nodes[20].getWorldPosition(vec())).normalize()
        const t = joint.worldToLocal(frame.localToWorld(goal.clone())).normalize()
        joint.quaternion.multiply(new T.Quaternion().setFromUnitVectors(p, t))
      }
    }
    const anchor = tip(15).lerp(tip(20), grip * 0.5)
    frame.position.copy(anchor).negate()
  }
  hand.scale.set(-side * 0.92, 0.92, 0.92)
  let previousGrip
  return (position, grip, pitch, yaw, roll) => {
    // Moving the whole wrist doesn't change the finger joint solution.
    if (grip !== previousGrip) {
      pose(grip)
      previousGrip = grip
    }
    pivot.position.copy(position)
    pivot.rotation.set(pitch, yaw * side, roll * side, 'YXZ')
  }
}
