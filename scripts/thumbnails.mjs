import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { localItems } from '../src/collection.js'

// Small catalogue cards never need the full gallery image. Retain the large
// originals for zoom, detail pages, image masks and the 3D showroom.
await mkdir('static/cards', { recursive: true })
for (const id of localItems) {
  await sharp('static/lalithaa/' + id + '.webp')
    .resize({ width: 520, withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile('static/cards/' + id + '.webp')
}
for (const [name, width] of [
  ['look-boxes', 440],
  ['nagash', 900],
  ['velvetcase', 1160],
]) {
  await sharp('static/lalithaa/' + name + '.webp')
    .resize({ width })
    .webp({ quality: 88 })
    .toFile('static/lalithaa/' + name + '-preview.webp')
}
