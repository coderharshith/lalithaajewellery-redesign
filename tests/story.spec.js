import { test, expect } from '@playwright/test'

async function position(page, t) {
  await page.evaluate((t) => {
    const height =
      document.querySelector('.journey').offsetHeight - document.querySelector('.campaign').offsetHeight
    window.scrollTo(0, height * t)
  }, t)
}

test('homepage warms the last shot, defers other looks and keeps AR opt-in', async ({ page }) => {
  const urls = []
  page.on('request', (request) => urls.push(request.url()))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A moment all her own.')
  await expect(page.locator('.scene3d')).toHaveAttribute('data-mode', 'worker', { timeout: 18000 })
  expect(urls.filter((url) => /\/palace[.-]/.test(url))).toEqual([expect.stringMatching(/\/palace\.avif$/)])
  await expect(page.locator('.portrait-edges img')).toHaveAttribute('data-load', 'ready')
  await expect(page.locator('.look-frame .worn')).toHaveAttribute('data-load', 'ready')
  expect(
    urls.filter((url) => /look-emerald|look-peacock|look-polki|edits\.|\/vision\/|pin-centres/.test(url)),
  ).toEqual([])
  await page.locator('.discover').click()
  await expect(page.locator('.look-tray')).toBeVisible()
  await expect(page.locator('.look-frame .worn')).toHaveAttribute('href', /finalpose/)
  await expect
    .poll(() => urls.filter((url) => /look-emerald|look-peacock|look-polki/.test(url)).length)
    .toBe(3)
  await page.getByRole('button', { name: 'Try on the Polki set' }).click()
  await expect(page.locator('.end-copy h2')).toContainText('Polki')
  await position(page, 0.45)
  // An open lid also occurs at the end of the lift. Wait for the actual
  // return to the case before scrolling forward again.
  await expect(page.locator('.clasp')).toHaveCSS('opacity', '0')
  await expect(page.locator('.scene3d')).toHaveAttribute('data-lid', '100')
  await position(page, 1)
  await expect(page.locator('.end-copy h2')).toContainText('Nagash')
  expect(urls.filter((url) => url.includes('/vision/'))).toEqual([])
})
test('autoplay yields to the wheel and rapid direction changes settle on the latest frame', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('.scene3d canvas')).toBeAttached({ timeout: 18000 })
  await page.locator('.play').click()
  await expect(page.locator('.play')).toContainText('Pause')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(5)
  await page.mouse.wheel(0, 140)
  await expect(page.locator('.play')).toContainText('Play story')
  for (const p of [0.4, 0.66, 0.2, 0.55, 0.68, 0.4]) {
    await position(page, p)
    await page.evaluate(() => new Promise(requestAnimationFrame))
  }
  const film = page.locator('.scene3d')
  await expect(film).toHaveAttribute('data-lid', '100')
  await expect(film).toHaveAttribute('data-lift', '0')
  await page.setViewportSize({ width: 390, height: 844 })
  await position(page, 0.65)
  await expect.poll(async () => Number(await film.getAttribute('data-lift'))).toBeGreaterThan(80)
  await position(page, 0)
  await expect(page.locator('.intro-copy')).toHaveCSS('opacity', '1')
  await expect(page.locator('.play')).toContainText('Play story')
  expect(errors).toEqual([])
})
test('no WebGL still shows the case and lets shoppers finish the story', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.transferControlToOffscreen = undefined
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type === 'webgl2' ? null : original.call(this, type, ...options)
    }
  })
  await page.goto('/')
  await expect(page.locator('.scene3d')).toHaveAttribute('data-mode', 'still')
  await position(page, 0.45)
  await expect(page.locator('.case-still')).toHaveCSS('opacity', '1')
  await expect.poll(() => page.locator('.case-still img').evaluate((i) => i.naturalWidth)).toBeGreaterThan(0)
  await position(page, 1)
  await page.locator('.wear-actions .hero-link').click()
  await expect(page.locator('.description h1')).toHaveText('Gold Nagash Necklace')
})
test('direct set links skip the opening renderer until replay and clean up on navigation', async ({
  page,
}) => {
  const workers = []
  page.on('worker', (w) => workers.push(w))
  await page.goto('/#/try-on?look=peacock')
  await expect(page.locator('.end-copy h2')).toContainText('Peacock')
  expect(workers).toHaveLength(0)
  await page.locator('.replay').click()
  await expect(page.locator('.scene3d')).toHaveAttribute('data-mode', 'worker', { timeout: 18000 })
  expect(workers).toHaveLength(1)
  const closed = new Promise((resolve) => workers[0].once('close', resolve))
  await page.goto('/#/gold')
  await closed
  await expect(page.locator('.product-card').first()).toBeVisible()
  await expect(page.locator('.scene3d')).toHaveCount(0)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})
