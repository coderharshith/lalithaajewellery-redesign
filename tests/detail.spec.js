import { test, expect } from '@playwright/test'

async function seek(page, progress) {
  await page.evaluate((fraction) => {
    const h =
      document.querySelector('.journey').clientHeight - document.querySelector('.campaign').clientHeight
    scrollTo(0, Math.round(fraction * h))
  }, progress)
  // The damped scroll must finish before comparing forward and reverse positions.
  await expect
    .poll(() =>
      page.locator('.progress i').evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).a),
    )
    .toBeCloseTo(progress, 3)
}

for (const [width, height] of [
  [390, 844],
  [1440, 900],
]) {
  test('one full face and pendant stay framed in both directions at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.locator('.portrait-edges img')).toHaveAttribute('data-load', 'ready')
    await expect(page.locator('.look-frame .worn')).toHaveAttribute('data-load', 'ready')
    await seek(page, 0.695)
    await expect(page.locator('.scene3d')).toHaveAttribute('data-lift', '100')
    await expect(page.locator('.scene3d')).toHaveCSS('opacity', '1')
    await expect(page.locator('.clasp')).toHaveCSS('opacity', '0')
    await seek(page, 0.701)
    await expect(page.locator('.scene3d')).toHaveCSS('opacity', '0')
    await expect(page.locator('.clasp')).toHaveCSS('opacity', '1')
    const anchor = await page.locator('.campaign').evaluate((node) => {
      const style = getComputedStyle(node)
      return ['--pendant-x', '--pendant-y'].map((key) => parseFloat(style.getPropertyValue(key)))
    })
    const start = await page.locator('.look-frame').boundingBox()
    expect(Math.abs(anchor[0] - (start.x + (start.width * 1186) / 1774))).toBeLessThan(1)
    expect(Math.abs(anchor[1] - (start.y + (start.height * 643) / 887))).toBeLessThan(1)
    const samples = []
    for (const progress of [0.73, 0.827, 1, 0.827, 0.73]) {
      await seek(page, progress)
      await expect(page.locator('.clasp')).toHaveCSS('opacity', '1')
      await expect(page.locator('.scene3d')).toHaveCSS('opacity', '0')
      await expect(page.locator('.look-frame > image.worn')).toHaveAttribute('href', /finalpose/)
      const visible = await page
        .locator('.look-frame > image')
        .evaluateAll((images) => images.filter((image) => Number(getComputedStyle(image).opacity) > 0).length)
      expect(visible).toEqual(1)
      const rect = await page.locator('.look-frame').boundingBox()
      // Forehead, chin and bottom of the pendant in the source artwork.
      expect(rect.y + rect.height * 0.13).toBeGreaterThan(0)
      expect(rect.y + rect.height * 0.86).toBeLessThan(height)
      expect(rect.x + rect.width * 0.54).toBeGreaterThan(0)
      expect(rect.x + rect.width * 0.78).toBeLessThan(width)
      samples.push(rect)
    }
    expect(samples[0].width).toBeGreaterThan(samples[1].width)
    expect(samples[1].width).toBeGreaterThan(samples[2].width)
    for (const key of ['x', 'y', 'width']) {
      expect(samples[0][key]).toBeCloseTo(samples[4][key], 0)
      expect(samples[1][key]).toBeCloseTo(samples[3][key], 0)
    }
    await seek(page, 1)
    await page.getByRole('button', { name: 'Try on the Emerald set' }).click()
    await seek(page, 0.8)
    await expect(page.locator('.look-frame .worn')).toHaveAttribute('href', /look-emerald/)
  })
}

test('magnifier follows the pointer, keyboard and current design without intercepting normal shopping', async ({
  page,
}) => {
  await page.goto('/#/try-on?look=nagash')
  const button = page.getByRole('button', { name: 'Magnify jewellery' })
  await button.click()
  const lens = page.locator('.detail-lens')
  await expect(lens).toHaveCSS('background-image', /finalpose/)
  const frame = await page.locator('.look-frame').boundingBox()
  const x = frame.x + (frame.width * 1313) / 1774
  const y = frame.y + (frame.height * 368) / 887
  await page.mouse.move(x, y)
  const box = await lens.boundingBox()
  expect(Math.abs(box.x + box.width / 2 - x)).toBeLessThan(2)
  expect(Math.abs(box.y + box.height / 2 - y)).toBeLessThan(2)
  const texture = await lens.evaluate((node) => getComputedStyle(node).backgroundSize)
  expect(parseFloat(texture)).toBeGreaterThan(frame.width * 2)
  await button.press('ArrowRight')
  expect((await lens.boundingBox()).x).toBeCloseTo(box.x + 12, 0)
  await page.keyboard.press('Escape')
  await expect(lens).toHaveCount(0)
  await page.getByRole('button', { name: 'Try on the Emerald set' }).click()
  await button.click()
  await expect(lens).toHaveCSS('background-image', /look-emerald/)
  await button.click()
  await page.mouse.click(x, y)
  await expect(page).toHaveURL(/product\/2023$/)
})

test('product lens uses the current angle, including the expanded view', async ({ page }) => {
  await page.goto('/#/product/2003')
  const lens = page.locator('.detail-lens')
  await page.locator('.photo-view .magnify').click()
  await expect(lens).toHaveCSS('background-image', /2003.webp/)
  await page.getByRole('button', { name: 'Photo 2' }).click()
  await expect(lens).toHaveCount(0)
  await page.locator('.photo-view .magnify').click()
  await expect(lens).toHaveCSS('background-image', /2003-1.webp/)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Enlarge product' }).click()
  await page.locator('dialog .magnify').click()
  await expect(lens).toHaveCSS('background-image', /2003-1.webp/)
  await page.keyboard.press('Escape')
  await expect(lens).toHaveCount(0)
  await expect(page.locator('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
})

test.describe('phone lens', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
  test('dragging from earring to bangle moves the lens and scrolling dismisses it', async ({ page }) => {
    await page.goto('/')
    await page.locator('.discover').tap()
    await page.locator('.clasp .magnify').tap()
    const lens = page.locator('.detail-lens')
    await expect(lens).toHaveCSS('background-image', /finalpose-mobile/)
    const cdp = await page.context().newCDPSession(page)
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await touch('touchStart', [{ x: 257, y: 250 }])
    const start = (await lens.boundingBox()).x
    await touch('touchMove', [{ x: 67, y: 263 }])
    await touch('touchEnd', [])
    await expect.poll(async () => (await lens.boundingBox()).x).toBeLessThan(start - 90)
    await seek(page, 0.76)
    await expect(lens).toHaveCount(0)
  })
})
