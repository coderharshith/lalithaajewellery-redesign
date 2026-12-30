import * as T from 'three'

// The embossed medallions sample the same sculptural gold motifs as the showroom piece.
export function necklace(scene, mesh, gold, texture) {
  const ruby = new T.MeshStandardMaterial({ color: 0xac071b, roughness: 0.17, metalness: 0.38 })
  const emerald = new T.MeshStandardMaterial({ color: 0x046335, roughness: 0.19, metalness: 0.27 })
  const pearls = new T.MeshStandardMaterial({ color: 0xffebba, roughness: 0.23 })
  const relief = new T.MeshBasicMaterial({ map: texture, toneMapped: false, alphaTest: 0.45 })
  const bead = new T.SphereGeometry(1, 14, 10)
  const coin = new T.TorusGeometry(7.75, 0.87, 7, 24)
  function sphere(parent, material, x, y, z, r, h = r, d = r) {
    const a = mesh(parent, bead, material, x, y, z)
    a.scale.set(r, h, d)
    return a
  }
  function face(radius, u, v, w, h) {
    const geometry = new T.CircleGeometry(radius, 36)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u + (uv.getX(i) - 0.5) * w, 1 - v + (uv.getY(i) - 0.5) * h)
    return geometry
  }
  const link = face(7.65, 0.455, 0.428, 0.066, 0.098)
  const discs = []
  for (let i = -8; i <= 8; i++) {
    const g = new T.Group()
    scene.add(g)
    sphere(g, gold, 0, 0, 0, 8, 8, 2.2)
    mesh(g, coin, gold, 0, 0, 1.4)
    mesh(g, link, relief, 0, 0, 2.25)
    if (Math.abs(i) !== 8) {
      sphere(g, gold, 0, -8, 0, 2.8, 3.6, 1.15)
      sphere(g, ruby, 0, -8, 1.14, 2, 2.5, 1.2)
    }
    discs.push(g)
  }
  const cord = new T.CylinderGeometry(1.45, 1.45, 1, 9)
  const connectors = Array.from({ length: 18 }, () => mesh(scene, cord, gold, 0, 0, 0))
  const jewel = new T.Group()
  scene.add(jewel)
  sphere(jewel, gold, 0, -21, 0, 26, 23, 4)
  const medallion = mesh(jewel, face(23.1, 0.5, 0.62, 0.249, 0.314), relief, 0, -21, 4.1)
  mesh(jewel, new T.TorusGeometry(23.5, 1.32, 8, 46), gold, 0, -21, 3)
  const fringe = []
  for (let i = -4; i <= 4; i++) {
    const angle = i * 0.332
    const x = Math.sin(angle),
      y = -Math.cos(angle)
    sphere(jewel, gold, 24 * x, -21 + 24 * y, 2, 4.3, 4.8, 2)
    sphere(jewel, ruby, 24 * x, -21 + 24 * y, 3.7, 3.3, 3.4, 1.5)
    const d = new T.Group()
    d.position.set(29 * x, -21 + 27 * y, 0.5)
    jewel.add(d)
    sphere(d, gold, 0, -3, 0, 1.5, 4.5, 1.5)
    for (let k = -1; k <= 1; k++) sphere(d, pearls, k * 2.7, -5 + Math.abs(k), 0, 1.6)
    sphere(d, emerald, 0, -12, 0, 4.7, 7, 4.7)
    sphere(d, gold, 0, -19, 0, 1.3)
    fringe.push(d)
  }
  // Medallions, gems, cords and pearls share a handful of draw calls.
  // Keep the original hierarchy for the hanging motion and update only
  // instance matrices when the necklace moves.
  const groups = new Map()
  for (const root of [...discs, ...connectors, jewel]) {
    root.traverse((child) => {
      if (!child.isMesh) return
      const key = child.geometry.id + '-' + child.material.id
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(child)
    })
  }
  const batches = []
  for (const list of groups.values()) {
    if (list.length < 3) continue
    const { geometry, material } = list[0]
    const batch = new T.InstancedMesh(geometry, material, list.length)
    batch.frustumCulled = false
    batch.castShadow = batch.receiveShadow = true
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(batch)
    for (const piece of list) piece.visible = false
    batches.push({ batch, list })
  }
  let height = -1
  const vDown = (angle) => new T.Vector3(0, -8 * Math.cos(angle), 8 * Math.sin(angle))
  const unit = new T.Vector3(0, 1, 0)
  return function dress(left, right, raised) {
    if (height === raised) return medallion
    height = raised
    const mid = left.clone().lerp(right, 0.5)
    const span = right.clone().sub(left).multiplyScalar(0.5)
    // Links lift before the pendant clears the velvet. Once airborne the drops hang vertically.
    const sag = 63 + raised * 14
    const drop = Math.min(sag, Math.max(0, mid.y - 8))
    const sweep = Math.sqrt(sag * sag - drop * drop)
    const tilt = Math.acos(drop / sag)
    const nodes = [left]
    for (let i = 0; i < discs.length; i++) {
      const a = ((i - 8) / 9) * Math.PI * 0.435
      const x = Math.sin(a) / Math.sin(Math.PI * 0.435)
      const depth = (Math.cos(a) - 0.2036) / 0.7964
      const p = mid.clone().addScaledVector(span, x)
      p.y -= drop * depth
      p.z += sweep * depth + Math.sin(raised * 5) * 4
      const g = discs[i]
      g.position.copy(p)
      g.rotation.set(-tilt, 0, a * 0.74, 'XYZ')
      nodes.push(p)
    }
    nodes.push(right)
    connectors.forEach((g, i) => {
      const a = nodes[i],
        b = nodes[i + 1]
      g.position.copy(a).lerp(b, 0.5)
      g.scale.y = a.distanceTo(b)
      g.quaternion.setFromUnitVectors(unit, b.clone().sub(a).normalize())
    })
    jewel.position.copy(discs[8].position).add(vDown(tilt))
    const clearance = Math.max(0, jewel.position.y - 7)
    jewel.rotation.set(-Math.acos(Math.min(1, clearance / 69)), 0, Math.sin(raised * 7) * 0.078 * raised)
    fringe.forEach((d, i) => (d.rotation.z = 0.08 * Math.sin(raised * 10 + i * 0.16) * raised))
    for (const root of [...discs, ...connectors, jewel]) root.updateMatrixWorld()
    for (const { batch, list } of batches) {
      list.forEach((piece, i) => batch.setMatrixAt(i, piece.matrixWorld))
      batch.instanceMatrix.needsUpdate = true
    }
    return medallion
  }
}
