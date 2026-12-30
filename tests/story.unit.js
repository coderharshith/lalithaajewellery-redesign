import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { bufferSize, follow, sceneAt } from '../src/story.js'
import { localItems, media, products } from '../src/collection.js'

test('opening, lifting and fastening stay ordered, reversible and fully covered', () => {
  let last = -1
  for (let i = 0; i <= 2000; i++) {
    const shot = sceneAt(i / 2000)
    const layers = [shot.opening, shot.box, shot.held, shot.portrait]
    assert.ok(layers.every((alpha) => alpha >= 0 && alpha <= 1))
    assert.equal(Math.max(...layers), 1, 'A solid layer must cover the background at ' + i)
    assert.ok(shot.time >= last)
    assert.ok(!shot.title || !shot.end)
    assert.ok(shot.glint <= 0.29)
    last = shot.time
  }
  assert.equal(sceneAt(0.14).time, 0)
  assert.equal(sceneAt(0.7).time, 1)
  assert.equal(sceneAt(0.99).worn, true)
  assert.equal(sceneAt(0.4).worn, false)
  assert.equal(sceneAt(0).title, 1)
  assert.equal(sceneAt(1).end, 1)
})
test('reduced motion uses four still compositions without flashes', () => {
  const shots = Array.from({ length: 101 }, (_, i) => sceneAt(i / 100, true))
  assert.equal(new Set(shots.map((s) => JSON.stringify(s))).size, 4)
  assert.ok(shots.every((s) => s.glint === 0))
  assert.equal(shots[45].box, 1)
  assert.equal(shots[68].held, 1)
})
test('wheel easing converges without overshoot in both directions and stops when idle', () => {
  let progress = 0
  for (const target of [0.125, 0.24, 0.26, 0.16, 0.04]) {
    for (let i = 0; i < 20; i++) {
      const next = follow(progress, target, 16)
      assert.ok(next >= Math.min(progress, target) && next <= Math.max(progress, target))
      progress = next
    }
    assert.equal(progress, target)
    assert.equal(follow(progress, target, 16), target)
  }
  for (const t of [0, 1, 0.95, 0.05]) assert.equal(follow(0.5, t, 16), t)
})
test('easing respects elapsed time on 60 and 120 Hz displays', () => {
  const one = follow(0.5, 0.62, 1000 / 60)
  const two = follow(follow(0.5, 0.62, 1000 / 120), 0.62, 1000 / 120)
  assert.ok(Math.abs(one - two) < 1e-12)
})
test('retina and ultrawide WebGL buffers stay within budget on resize', () => {
  for (const [w, h, dpr] of [
    [0, 0, 1],
    [390, 844, 3],
    [1440, 900, 1],
    [3840, 2160, 2],
  ]) {
    const { width, height, ratio } = bufferSize(w, h, dpr)
    assert.ok(width > 0 && height > 0 && ratio > 0 && ratio <= dpr)
    assert.ok(width * height * ratio * ratio <= 1800001)
  }
  assert.equal(bufferSize(1440, 900, 1).ratio, 1)
})
test('every product has a local primary image and featured cards have compact files', () => {
  for (const p of products) {
    assert.ok(media(p).startsWith('./') && existsSync('static/' + media(p)), p.code)
    if (localItems.has(p.id)) assert.ok(existsSync('static/cards/' + p.id + '.webp'), p.code)
  }
})
