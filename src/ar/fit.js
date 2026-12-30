// Classify by catalogue family first. A few families contain more than one kind of wearable.
const families = {
  neck: [
    'haaram',
    'haarams',
    'necklaces',
    'chains',
    'thali-chains',
    'karungali-malais',
    'flower-malai-tenalis',
    'mangalsutras',
    'haaram-set',
  ],
  pendant: ['pendants', 'mangalyams', 'mugappus'],
  ear: ['earrings', 'drops', 'studs', 'jhumkas', 'maatals', 'maatal'],
  nose: ['nose-pins', 'nosepins'],
  brow: ['maang-tikkas', 'netri-chuttis'],
  wrist: ['bracelets', 'kadas', 'bangles'],
  finger: ['rings'],
  ankle: ['kolusus', 'leg-chains'],
  toe: ['mettis'],
  arm: ['bajubandhs'],
  waist: ['ottiyanams', 'oddiyanams', 'arna-kodis'],
  set: ['bridal-sets', 'necklace-set', 'gift-sets'],
}
export function category(p) {
  const n = p.name.toLowerCase()
  if (/nose ?pin/.test(n)) return 'nose'
  if (['ruby-emeralds', 'silver-jewellery-pieces', 'semi-precious-stone-ornaments'].includes(p.kind)) {
    if (/ottiyanam/.test(n)) return 'waist'
    if (/vanki/.test(n)) return 'arm'
    if (/bangle|bracelet/.test(n)) return 'wrist'
    if (/stud/.test(n)) return 'ear'
    if (/ring/.test(n)) return 'finger'
    if (/pendant/.test(n)) return 'pendant'
    if (/set/.test(n)) return 'set'
    return 'neck'
  }
  return Object.keys(families).find((key) => families[key].includes(p.kind)) || 'object'
}
export function trackerFor(type) {
  if (['finger', 'wrist'].includes(type)) return 'hand'
  if (['neck', 'pendant', 'ear', 'brow', 'nose', 'set'].includes(type)) return 'face'
  if (['ankle', 'arm', 'waist', 'toe'].includes(type)) return 'pose'
  return null
}
export const hints = {
  face: 'Face the camera with your ears and shoulders visible.',
  hand: 'Hold your hand open with your wrist in view.',
  pose: 'Step back so your full body is in view.',
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
const mix = (a, b, f = 0.5) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f })
const tilt = (a) => Math.atan(Math.tan(a))
const visible = (point) => point && (point.visibility ?? 1) > 0.42
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

// Work in source pixels, then mirror the complete camera composition just once.
export function anchors(points, kind, width, height, finger = 13) {
  const out = {}
  const put = (part, at, size, rotation = 0, flip = false) => {
    if ([at.x, at.y, size, rotation].every(Number.isFinite) && size > 1)
      (out[part] ??= []).push({ ...at, size, rotation, flip })
  }
  for (const list of points) {
    const a = list.map((pt) => ({ ...pt, x: pt.x * width, y: pt.y * height }))
    if (kind === 'face' && a[454]) {
      const left = a[234],
        right = a[454],
        chin = a[152],
        nose = a[1]
      const span = dist(left, right)
      const roll = angle(left, right)
      const bias = clamp((nose.x - mix(left, right).x) / span, -0.28, 0.28)
      const drop = (p, dx, dy) => ({
        x: p.x + span * (dx * Math.cos(roll) - dy * Math.sin(roll)),
        y: p.y + span * (dy * Math.cos(roll) + dx * Math.sin(roll)),
      })
      if (bias < 0.19) put('ear', drop(left, -0.05, 0.135), span * 0.165, roll * 0.22)
      if (bias > -0.19) put('ear', drop(right, 0.05, 0.135), span * 0.165, roll * 0.22, true)
      put('nose', a[98], span * 0.064, roll)
      put('brow', drop(a[10], 0, 0.045), span * 0.18, roll)
      const center = drop(chin, -bias * 0.4, 0.055)
      put('neck', center, span * 1.13, roll * 0.38)
      put('pendant', drop(center, 0, 0.52), span * 0.22, roll * 0.3)
    }
    if (kind === 'hand' && a[20]) {
      const palm = Math.max(dist(a[5], a[17]), dist(a[0], a[9]) * 0.77)
      put('wrist', mix(a[0], a[9], -0.16), palm * 0.94, angle(a[0], a[9]) + Math.PI / 2)
      put(
        'finger',
        mix(a[finger], a[finger + 1], 0.32),
        palm * (finger === 17 ? 0.216 : 0.268),
        angle(a[finger], a[finger + 1]) + Math.PI / 2,
      )
    }
    if (kind === 'pose' && a[32]) {
      const span = dist(a[11], a[12])
      if (visible(a[23]) && visible(a[24]))
        put(
          'waist',
          mix(mix(a[23], a[24]), mix(a[11], a[12]), 0.16),
          dist(a[23], a[24]) * 1.49,
          tilt(angle(a[23], a[24])),
        )
      for (const side of [0, 1]) {
        const [s, e, k, ankle, toe] = [11, 13, 25, 27, 31].map((i) => a[i + side])
        if (visible(s) && visible(e))
          put('arm', mix(s, e, 0.52), span * 0.32, tilt(angle(s, e) + Math.PI / 2))
        if (visible(k) && visible(ankle))
          put('ankle', mix(ankle, k, 0.065), span * 0.25, tilt(angle(k, ankle) + Math.PI / 2))
        if (visible(toe)) put('toe', toe, span * 0.065)
      }
    }
  }
  return out
}
export function smooth(previous, next) {
  const move = dist(previous, next) / next.size
  const f = clamp(0.22 + move * 1.7, 0.22, 1)
  return {
    ...next,
    ...mix(previous, next, f),
    size: previous.size * (1 - f) + next.size * f,
    rotation: previous.rotation + tilt(next.rotation - previous.rotation) * f,
  }
}

export function stabilize(before, next) {
  for (const [key, items] of Object.entries(next)) {
    const last = [...(before[key] || [])]
    next[key] = items.map((item) => {
      const index = last.findIndex((old) => item.flip === old.flip && dist(old, item) < item.size * 0.8)
      return index < 0 ? item : smooth(last.splice(index, 1)[0], item)
    })
  }
  return next
}
export function manualAnchors(w, h) {
  const size = Math.min(w, h)
  const at = (x, y, s, flip = false) => ({ x: x * w, y: y * h, size: s * size, rotation: 0, flip })
  return {
    neck: [at(0.5, 0.41, 0.47)],
    pendant: [at(0.5, 0.6, 0.15)],
    ear: [at(0.28, 0.33, 0.085), at(0.72, 0.33, 0.085, true)],
    nose: [at(0.47, 0.32, 0.04)],
    brow: [at(0.5, 0.18, 0.11)],
    wrist: [at(0.21, 0.75, 0.22), at(0.79, 0.75, 0.22)],
    finger: [at(0.5, 0.5, 0.14)],
    arm: [at(0.68, 0.51, 0.24)],
    waist: [at(0.5, 0.6, 0.5)],
    ankle: [at(0.5, 0.72, 0.26)],
    toe: [at(0.5, 0.7, 0.08)],
    object: [at(0.5, 0.5, 0.48)],
  }
}
export function transform(base, adjust, w, h) {
  return {
    ...base,
    x: base.x + adjust.dx * w,
    y: base.y + adjust.dy * h,
    size: base.size * adjust.scale,
    rotation: base.rotation + (adjust.angle * Math.PI) / 180,
  }
}
export const defaults = { dx: 0, dy: 0, scale: 1, angle: 0 }
