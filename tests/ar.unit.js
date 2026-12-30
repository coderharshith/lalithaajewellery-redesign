import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import sharp from 'sharp'
import { products, byId, featureIds, localItems } from '../src/collection.js'
import { looks } from '../src/looks.js'
import {
  category,
  anchors,
  manualAnchors,
  trackerFor,
  transform,
  defaults,
  stabilize,
} from '../src/ar/fit.js'
import { startCamera, cameraMessage } from '../src/ar/camera.js'
import { matte, bounds, splitDrops } from '../src/ar/mask.js'

test('all 1,400 catalogue records have a fitting mode and local camera asset', () => {
  assert.equal(products.length, 1400)
  const manual = manualAnchors(600, 800)
  for (const p of products) {
    const type = category(p)
    assert.ok(type === 'set' || manual[type], String(p.id))
    if (type !== 'object') assert.ok(trackerFor(type))
    assert.ok(
      existsSync('static/' + (localItems.has(p.id) ? 'lalithaa' : 'ar') + '/' + p.id + '.webp'),
      'missing ' + p.id,
    )
  }
  assert.equal(new Set(featureIds.slice(0, 5)).size, 5)
  for (const look of looks)
    assert.deepEqual(
      look.pieces.map((x) => category(byId.get(x.id))),
      ['neck', 'ear', 'wrist'],
    )
})
test('category mapping handles shared categories, non-wearables and catalogue sets', () => {
  for (const [id, kind] of Object.entries({
    595: 'wrist',
    596: 'wrist',
    558: 'finger',
    2013: 'ear',
    2033: 'neck',
    2018: 'set',
    1980: 'pendant',
    577: 'ankle',
    501: 'object',
    635: 'object',
    717: 'nose',
    521: 'brow',
    760: 'waist',
    730: 'arm',
    946: 'toe',
  })) {
    assert.equal(category(byId.get(+id)), kind)
  }
  assert.equal(category({ kind: 'silver-jewellery-pieces', name: 'Divine Silver Ring' }), 'finger')
  assert.equal(category({ kind: 'ruby-emeralds', name: 'Gold Stone Studs' }), 'ear')
  assert.equal(category({ kind: 'studs', name: 'Plain Cast Nosepin' }), 'nose')
})
const landmarks = (n) => Array.from({ length: n }, () => ({ x: 0.5, y: 0.5 }))
test('two hands get independent wrists and the selected finger', () => {
  const h = landmarks(21)
  h[0].y = 0.9
  h[5].x = 0.32
  h[17].x = 0.68
  h[13].x = 0.56
  h[14] = { x: 0.56, y: 0.34 }
  const a = anchors([h, h], 'hand', 500, 600)
  assert.equal(a.wrist.length, 2)
  assert.ok(a.wrist[0].y > 540)
  assert.ok(a.wrist[0].size > 160)
  assert.equal(a.finger[0].x, 280)
  assert.ok(a.finger[0].y > 200 && a.finger[0].y < 300)
  assert.notEqual(a.finger[0].x, anchors([h], 'hand', 500, 600, 5).finger[0].x)
  assert.deepEqual(anchors([], 'hand', 500, 600), {})
})
test('ear pairs share face scale, far ear hides on turning, neck starts below chin', () => {
  const f = landmarks(478)
  f[234].x = 0.3
  f[454].x = 0.7
  f[152].y = 0.72
  const front = anchors([f], 'face', 500, 450)
  assert.equal(front.ear.length, 2)
  assert.equal(front.ear[1].flip, true)
  assert.ok(front.ear[0].x < front.ear[1].x)
  assert.ok(front.neck[0].y > 324)
  assert.equal(front.brow.length, 1)
  assert.equal(front.nose.length, 1)
  assert.ok(front.pendant[0].y > front.neck[0].y)
  f[1].x = 0.65
  assert.equal(anchors([f], 'face', 500, 450).ear.length, 1)
})
test('pose uses visible joints and skips an obscured ankle', () => {
  const a = landmarks(33)
  a[11].x = 0.4
  a[12].x = 0.6
  a[23].x = 0.43
  a[24].x = 0.57
  a[27].visibility = 0.1
  const pose = anchors([a], 'pose', 1000, 800)
  assert.equal(pose.ankle.length, 1)
  assert.equal(pose.waist.length, 1)
  assert.equal(pose.arm.length, 2)
  assert.equal(pose.toe.length, 2)
})
test('jitter is reduced, lost tracking clears, and manual transforms scale with the preview', () => {
  const a = manualAnchors(640, 480)
  const old = a.neck[0]
  const next = transform(old, { ...defaults, dx: 0.05, angle: 45, scale: 1.2 }, 640, 480)
  assert.equal(next.x, old.x + 32)
  assert.equal(next.size, old.size * 1.2)
  assert.equal(next.rotation, Math.PI / 4)
  const x = stabilize(a, { neck: [next] }).neck[0].x
  assert.ok(x > old.x && x < next.x)
  assert.deepEqual(stabilize(a, {}), {})
})
test('catalogue matte removes the satin and isolates real paired drops', async () => {
  for (const id of [595, 2018, 2003, 2013, 2033, 558, 1862]) {
    const file = 'static/' + (localItems.has(id) ? 'lalithaa' : 'ar') + '/' + id + '.webp'
    const data = await sharp(file).resize(480, 480).ensureAlpha().raw().toBuffer()
    const alpha = matte(data, 480, 480)
    const coverage = alpha.filter((x) => x > 128).length / alpha.length
    assert.ok(coverage > 0.004 && coverage < 0.67, id + ': ' + coverage)
    assert.ok(bounds(alpha, 480, 480))
    if (id === 2018 || id === 1862) assert.ok(splitDrops(alpha, 480, 480))
  }
  assert.equal(bounds(new Uint8Array(400), 20, 20), null)
})
function mockCamera() {
  let stops = 0
  const track = new EventTarget()
  track.stop = () => stops++
  track.getSettings = () => ({ facingMode: 'environment' })
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] }
  return { track, stream, stops: () => stops }
}
const tick = () => new Promise((resolve) => setImmediate(resolve))
test('camera requests video only, reports actual facing and stops when closed', async () => {
  const mock = mockCamera(),
    video = { play: async () => {} }
  let facing, config
  const stop = startCamera(
    video,
    'user',
    (mode) => {
      facing = mode
    },
    assert.fail,
    {
      getUserMedia: async (options) => {
        config = options
        return mock.stream
      },
    },
  )
  await tick()
  assert.equal(config.audio, false)
  assert.equal(config.video.facingMode.ideal, 'user')
  assert.equal(facing, 'environment')
  stop()
  assert.equal(mock.stops(), 1)
  assert.equal(video.srcObject, null)
})
test('a late permission grant after dismissal cannot reactivate the camera', async () => {
  const mock = mockCamera()
  let grant
  const stop = startCamera({}, 'user', assert.fail, assert.fail, {
    getUserMedia: () =>
      new Promise((resolve) => {
        grant = resolve
      }),
  })
  stop()
  grant(mock.stream)
  await tick()
  assert.equal(mock.stops(), 1)
})
test('permission denial, missing devices and stream failures have usable exits', async () => {
  for (const name of [
    'NotAllowedError',
    'NotFoundError',
    'NotReadableError',
    'SecurityError',
    'AbortError',
    'Other',
  ]) {
    let error
    startCamera(
      {},
      'user',
      assert.fail,
      (m) => {
        error = m
      },
      {
        getUserMedia: async () => {
          throw { name }
        },
      },
    )
    await tick()
    assert.equal(error, cameraMessage({ name }))
    assert.match(error, /photo|again/)
  }
  let message
  startCamera({}, 'user', assert.fail, (m) => (message = m), {})
  assert.match(message, /localhost/)
  const mock = mockCamera()
  startCamera(
    { play: async () => {} },
    'user',
    () => {},
    (m) => (message = m),
    { getUserMedia: async () => mock.stream },
  )
  await tick()
  mock.track.dispatchEvent(new Event('ended'))
  assert.match(message, /busy/)
  assert.equal(mock.stops(), 1)
})
