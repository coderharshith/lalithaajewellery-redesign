// Cache compact reference images for local fitting. The catalogue itself retains the full product photos.
import fs from 'node:fs'
import sharp from 'sharp'
import { request } from '@playwright/test'
import { products, mediaRoot, localItems } from '../src/collection.js'
const dir = 'static/ar/'
fs.mkdirSync(dir, { recursive: true })
const sources = [mediaRoot, 'https://lalithaa-media.s3.ap-south-1.amazonaws.com/uploads/products/']
const items = products.filter((p) => !localItems.has(p.id) && !fs.existsSync(dir + p.id + '.webp'))
let done = 0,
  size = 0
const start = Date.now()
const api = await request.newContext({ extraHTTPHeaders: { Referer: 'https://www.lalithaajewellery.com/' } })
try {
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (items.length) {
        const item = items.shift()
        for (const [i, source] of sources.entries()) {
          let res
          try {
            res = await api.get(source + item.media[0], { timeout: 26000 })
            if (!res.ok()) throw Error('http ' + res.status())
            const data = await res.body()
            await sharp(data)
              .resize({ width: 484, height: 484, fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 88, effort: 2 })
              .toFile(dir + item.id + '.webp')
            size += data.length
            if (++done % 80 === 0)
              console.log(
                'cached',
                done,
                'remaining',
                items.length,
                'MB',
                Math.round(size / 1e6),
                'time',
                Math.round((Date.now() - start) / 1000),
              )
            break
          } catch (e) {
            if (i === sources.length - 1) console.log('missing', item.id, e.message.slice(0, 90))
            if (res?.status() === 429) await new Promise((r) => setTimeout(r, 15000))
          } finally {
            await res?.dispose()
          }
        }
      }
    }),
  )
} finally {
  await api.dispose()
}
console.log('added', done)
