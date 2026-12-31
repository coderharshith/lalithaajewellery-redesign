import { test, expect } from '@playwright/test'

test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 })

async function snapshot(page) {
  return page.evaluate(() => {
    const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
    return {
      top: rect('.campaign').top,
      sceneHeight: rect('.campaign').height,
      distance: rect('.journey').height - rect('.campaign').height,
      heading: rect('.intro-copy h1').top,
      portrait: rect('.portrait-camera').y,
      controls: rect('.look-tray').top,
      canvas: document.querySelector('.scene3d canvas')?.height,
      y: scrollY,
    }
  })
}

async function settle(page, fraction) {
  await page.evaluate((fraction) => {
    const distance =
      document.querySelector('.journey').clientHeight - document.querySelector('.campaign').clientHeight
    window.scrollTo(0, Math.round(distance * fraction))
  }, fraction)
  await expect
    .poll(() => page.locator('.progress i').evaluate((node) => parseFloat(node.style.transform.slice(7))))
    .toBeCloseTo(fraction, 3)
}

test('phone toolbar changes keep the heading, canvas and pendant stationary at the same scroll offset', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('.scene3d canvas').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const fraction of [0.045, 0.81, 1]) {
    await settle(page, fraction)
    const first = await snapshot(page)
    for (const height of [844, 709, 780]) {
      await page.setViewportSize({ width: 390, height })
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      const after = await snapshot(page)
      expect(after.top).toBe(0)
      expect(after.sceneHeight).toBe(first.sceneHeight)
      expect(after.distance).toBe(first.distance)
      expect(after.canvas).toBe(first.canvas)
      expect(after.y).toBe(first.y)
      if (fraction === 1) expect(after.controls).toBe(first.controls)
      expect(Math.abs(after.heading - first.heading)).toBeLessThan(1)
      expect(Math.abs(after.portrait - first.portrait)).toBeLessThan(1)
    }
  }
  await page.setViewportSize({ width: 780, height: 390 })
  await expect(page.locator('.campaign')).toHaveCSS('height', '390px')
  await settle(page, 0.45)
  await page.setViewportSize({ width: 360, height: 670 })
  await expect(page.locator('.campaign')).toHaveCSS('height', '670px')
  await settle(page, 1)
  await expect(page.locator('.campaign')).toHaveAttribute('data-worn', 'true')
  await settle(page, 0)
  await expect(page.locator('.intro-copy')).toHaveCSS('opacity', '1')
})

test('a touch immediately stops playback and a finger can scroll both ways without a scripted jump', async ({
  page,
}) => {
  await page.goto('/')
  const play = page.locator('.play')
  await play.tap()
  await expect(play).toContainText('Pause')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(10)
  const client = await page.context().newCDPSession(page)
  const touch = (type, y) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x: 175, y }] })
  await touch('touchStart', 600)
  await expect(play).toContainText('Play story')
  const start = await page.evaluate(() => scrollY)
  await page.waitForTimeout(160)
  expect(await page.evaluate(() => scrollY)).toBe(start)
  for (const y of [565, 530, 490, 460, 410, 360, 310, 260]) await touch('touchMove', y)
  await page.waitForTimeout(130)
  await touch('touchEnd')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(start + 180)
  const end = await page.evaluate(() => scrollY)
  await touch('touchStart', 210)
  for (const y of [260, 300, 360, 410, 480, 520, 570]) await touch('touchMove', y)
  await touch('touchEnd')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(end - 160)
  await settle(page, 0)
  await play.tap()
  await expect(play).toContainText('Pause')
  await play.tap()
  await expect(play).toContainText('Play story')
})
