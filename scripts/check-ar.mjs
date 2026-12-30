// Validate every local product using the same canvas code that runs in the dialog.
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { products } from '../src/collection.js'
const server = await createServer({ server: { host: '127.0.0.1', port: 5197, open: false } })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  await page.route('https://**', (r) => r.abort())
  await page.goto(server.resolvedUrls.local[0] + '#/product/595', { waitUntil: 'domcontentloaded' })
  const report = await page.evaluate(async () => {
    const { prepare, drawPart } = await import('/src/ar/sprites.js')
    const { manualAnchors } = await import('/src/ar/fit.js')
    const { products } = await import('/src/collection.js')
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 400
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const anchors = manualAnchors(400, 400)
    const report = { rendered: 0, parts: 0, multiple: 0, manualOnly: 0, failed: [], opaque: [] }
    for (const p of products) {
      try {
        const parts = await prepare(p)
        if (!parts.length) throw Error('no parts')
        for (const part of parts) {
          ctx.clearRect(0, 0, 400, 400)
          drawPart(ctx, part, anchors[part.type][0])
          const data = ctx.getImageData(0, 0, 400, 400).data
          let pixels = 0
          for (let k = 3; k < data.length; k += 4) if (data[k] > 80) pixels++
          if (!pixels) throw Error('empty ' + part.type)
          const c = part.canvas
          const input = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
          let covered = 0
          for (let k = 3; k < input.length; k += 4) if (input[k] > 100) covered++
          if (covered >= 0.99 * c.width * c.height) report.opaque.push(p.id)
          report.parts++
        }
        if (parts.length > 1) report.multiple++
        if (parts.every((x) => !x.tracker)) report.manualOnly++
        report.rendered++
      } catch (e) {
        report.failed.push([p.id, String(e)])
      }
    }
    return report
  })
  console.log(JSON.stringify(report))
  assert.deepEqual(report.failed, [])
  assert.deepEqual(report.opaque, [])
  assert.equal(report.rendered, products.length)
} finally {
  await browser?.close()
  await server.close()
}
