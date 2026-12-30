import { chromium } from '@playwright/test'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
const outDir = process.argv[2] || 'dist'
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 5192, strictPort: true, open: false },
})
let b
try {
  b = await chromium.launch({ channel: 'chrome' })
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: width < 500 ? 2 : 1,
      isMobile: width < 500,
      hasTouch: width < 500,
    })
    const errors = []
    const resources = new Map()
    page.context().on('response', (r) => {
      if (r.url().startsWith('http://')) resources.set(r.url(), r)
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() => {
      window.intervals = []
      window.shifts = 0
      window.hero = 0
      new PerformanceObserver((list) =>
        list.getEntries().forEach((e) => intervals.push([Math.round(e.startTime), Math.round(e.duration)])),
      ).observe({ type: 'longtask', buffered: true })
      new PerformanceObserver((list) =>
        list.getEntries().forEach((e) => {
          if (!e.hadRecentInput) window.shifts += e.value
        }),
      ).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((list) =>
        list.getEntries().forEach((e) => {
          window.hero = Math.round(e.startTime)
        }),
      ).observe({ type: 'largest-contentful-paint', buffered: true })
    })
    await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.opening img')
    await page.evaluate(() => document.querySelector('.opening img').decode())
    await page.waitForTimeout(1800)
    const initial = await page.evaluate(() => {
      const rows = performance.getEntriesByType('resource')
      return {
        LCPms: window.hero,
        firstPaint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
        pageEncodedKB: Math.round(rows.reduce((a, b) => a + b.encodedBodySize, 0) / 1000),
        requests: rows.length,
        longTasks: intervals.splice(0),
      }
    })
    // Resource Timing on the page omits worker requests. Count all local
    // response bodies once, including the two small worker textures.
    const unique = [...resources.values()]
    const sizes = await Promise.all(
      unique.map(async (r) => {
        const path = new URL(r.url()).pathname
        return (await stat(join(outDir, path === '/' ? 'index.html' : path))).size
      }),
    )
    console.log(
      width,
      initial,
      unique.map((r) => r.url().split('/').pop()),
      'total bytes incl. worker',
      sizes.reduce((a, b) => a + b, 0),
    )
    for (const section of ['story', 'gallery', 'return']) {
      const sample = await page.evaluate(async (section) => {
        const distance =
          document.querySelector('.journey').clientHeight - document.querySelector('.campaign').clientHeight
        const end =
          section === 'story'
            ? distance
            : section === 'gallery'
              ? document.documentElement.scrollHeight - innerHeight
              : 0
        const start = scrollY
        const duration = section === 'story' ? 6000 : section === 'gallery' ? 2600 : 3400
        const times = []
        await new Promise((resolve) => {
          function advance(t) {
            times.push(t)
            const p = Math.min(1, (t - times[0]) / duration)
            window.scrollTo(0, start + (end - start) * p)
            if (p < 1) requestAnimationFrame(advance)
            else resolve()
          }
          requestAnimationFrame(advance)
        })
        await new Promise((r) => setTimeout(r, 450))
        const gaps = times
          .slice(1)
          .map((t, i) => t - times[i])
          .sort((a, b) => a - b)
        return {
          frames: gaps.length,
          median: Math.round(gaps[Math.floor(gaps.length / 2)]),
          p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]),
          max: Math.round(gaps.at(-1)),
          over50: gaps.filter((t) => t > 50.5).length,
          longTasks: intervals.splice(0),
          cls: +window.shifts.toFixed(4),
          endY: scrollY,
          expected: Math.round(end),
          mode: document.querySelector('.scene3d').dataset.mode,
        }
      }, section)
      console.log(width, section, sample)
      assert.ok(Math.abs(sample.endY - sample.expected) <= 2)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await b?.close()
  await server.close()
}
