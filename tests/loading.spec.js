import { test, expect } from '@playwright/test'

async function hold(page, pattern) {
  const gate = Promise.withResolvers()
  await page.route(pattern, async (route) => {
    await gate.promise
    await route.continue()
  })
  return gate.resolve
}

test('jumping to the last shot on a slow phone keeps both scenes visible until decoded', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const opening = await hold(page, '**/palace-mobile.avif')
  const portrait = await hold(page, '**/finalpose-mobile.avif')
  const urls = []
  page.on('request', (r) => urls.push(r.url()))
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.opening img')).toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('.opening .scene-preview')).toHaveCSS('background-image', /data:image\/webp/)
  await expect(page.locator('.opening .scene-preview')).toBeVisible()
  await page.locator('.discover').click()
  const frame = page.locator('.look-frame .worn')
  await expect(frame).toHaveAttribute('data-load', 'pending')
  await expect(page.locator('.clasp')).toHaveCSS('opacity', '1')
  await expect(page.locator('.portrait-preview')).toHaveCSS('opacity', '1')
  await expect(page.locator('.portrait-preview image')).toHaveAttribute('href', /^data:image\/webp/)
  portrait()
  await expect(frame).toHaveAttribute('data-load', 'ready')
  await expect(frame).toHaveCSS('opacity', '1')
  await expect(page.locator('.portrait-preview')).toHaveCSS('opacity', '0')
  opening()
  await expect(page.locator('.opening img')).toHaveAttribute('data-load', 'ready')
  await expect(page.locator('.opening .scene-preview')).toBeHidden()
  expect(urls.filter((url) => /\/palace[.-]/.test(url))).toEqual([
    expect.stringMatching(/palace-mobile\.avif$/),
  ])
  await page.getByRole('button', { name: 'Try on the Emerald set' }).click()
  await expect(frame).toHaveAttribute('href', /look-emerald-mobile\.avif$/)
  await expect(frame).toHaveAttribute('data-load', 'ready')
})

test('a missing optimized portrait falls back to the matching original, even during rapid look changes', async ({
  page,
}) => {
  await page.route('**/finalpose.avif', (route) => route.abort())
  const release = await hold(page, '**/look-polki.avif')
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.locator('.discover').click()
  const frame = page.locator('.look-frame .worn')
  await expect(frame).toHaveAttribute('href', /finalpose\.webp$/)
  await expect(frame).toHaveAttribute('data-load', 'ready')
  await page.getByRole('button', { name: 'Try on the Polki set' }).click()
  await expect(frame).toHaveAttribute('data-load', 'pending')
  await page.getByRole('button', { name: 'Try on the Peacock set' }).click()
  release()
  await expect(page.locator('.look-frame > image[data-load="ready"]')).toHaveCount(4)
  await expect(frame).toHaveAttribute('href', /look-peacock\.avif$/)
  await expect(frame).toHaveCSS('opacity', '1')
})

test('slow product cards hold their size, show a shimmer, then recover from a missing thumbnail', async ({
  page,
}) => {
  const gate = Promise.withResolvers()
  await page.route('**/cards/*', async (route) => {
    await gate.promise
    await route.abort()
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const card = page.locator('.style-gallery .product-image').first()
  await card.scrollIntoViewIfNeeded()
  const img = card.locator('img')
  await expect(img).toHaveAttribute('src', /\/cards\//)
  await expect(img).toHaveAttribute('aria-busy', 'true')
  const animation = () => card.evaluate((el) => getComputedStyle(el, '::before').animationName)
  await expect.poll(animation).toBe('image-sheen')
  const size = await card.boundingBox()
  gate.resolve()
  await expect(img).toHaveAttribute('data-load', 'ready')
  await expect(img).toHaveAttribute('src', /\/lalithaa\/\d+\.webp$/)
  await expect.poll(animation).toBe('none')
  expect(await card.boundingBox()).toEqual(size)
  await expect(page.locator('.arches img[data-load="ready"]')).toHaveCount(6)
})

test('gallery uses the local card when the large photo fails and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/lalithaa/2003.webp', (route) => route.abort())
  const release = await hold(page, '**/cards/2003.webp')
  await page.goto('/#/product/2003', { waitUntil: 'domcontentloaded' })
  const img = page.locator('.gallery img')
  await expect(img).toHaveAttribute('src', /\/cards\/2003\.webp$/)
  await expect(img).toHaveAttribute('aria-busy', 'true')
  expect(
    await page.locator('.gallery').evaluate((el) => getComputedStyle(el, '::before').animationName),
  ).toBe('none')
  release()
  await expect(img).toHaveAttribute('aria-busy', 'false')
  await expect(img).toHaveJSProperty('naturalWidth', 520)
  await page.getByRole('button', { name: 'Photo 2' }).click()
  await expect(img).toHaveAttribute('src', /\/2003-1\.webp$/)
  await expect(img).toHaveAttribute('data-load', 'ready')
})

test('failed images stop loading, leave the story navigable and give a clear product status', async ({
  page,
}) => {
  await page.route(/\/finalpose\./, (route) => route.abort())
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.locator('.discover').click()
  await expect(page.locator('.look-frame .worn')).toHaveAttribute('data-load', 'failed')
  await expect(page.locator('.portrait-preview')).toHaveCSS('opacity', '1')
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'image' ? route.abort() : route.continue(),
  )
  await page.locator('.end-copy .hero-link').click()
  await expect(page.locator('.gallery .photo-missing')).toHaveText('Photo unavailable')
  await expect(page.locator('.gallery [aria-busy=true]')).toHaveCount(0)
  await page.unroute('**/*')
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(page.locator('.gallery img')).toHaveAttribute('data-load', 'ready')
})

test('a stalled gallery request times out and its late response cannot overwrite the selected angle', async ({
  page,
}) => {
  await page.clock.install()
  const release = await hold(page, '**/lalithaa/2003.webp')
  await page.goto('/#/product/2003', { waitUntil: 'domcontentloaded' })
  const img = page.locator('.gallery img')
  await expect(img).toHaveAttribute('data-load', 'pending')
  await page.clock.fastForward(16000)
  await expect(img).toHaveAttribute('src', /\/cards\/2003\.webp$/)
  await expect(img).toHaveAttribute('data-load', 'ready')
  await page.getByRole('button', { name: 'Photo 3' }).click()
  release()
  await expect(img).toHaveAttribute('src', /\/2003-2\.webp$/)
  await expect(img).toHaveAttribute('data-load', 'ready')
})
