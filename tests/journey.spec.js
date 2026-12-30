import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'

const { products, stores, documents } = JSON.parse(readFileSync('src/records.json'))
products.push(...JSON.parse(readFileSync('src/more-designs.json')))
test('public catalogue and showroom data are consistent', async () => {
  expect(products.length).toBe(1400)
  expect(new Set(products.map((p) => p.id)).size).toBe(products.length)
  expect(stores).toHaveLength(72)
  expect(stores.every((s) => s.phone && s.name && s.address && s.map.startsWith('https:'))).toBeTruthy()
  expect(products.every((p) => p.name && p.media.length && !p.media[0].includes('/'))).toBeTruthy()
  expect(Object.entries(documents)).toHaveLength(21)
})
async function scrollStage(page, fraction) {
  await page.evaluate(
    (t) => scrollTo(0, Math.round((document.querySelector('.journey').offsetHeight - innerHeight) * t)),
    fraction,
  )
}
test('the articulated hands open the case before lifting the necklace, reversible by scroll', async ({
  page,
}) => {
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (e) => {
    if (/GL_INVALID|WebGL: INVALID/.test(e.text())) issues.push(e.text())
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  const canvas = page.locator('.scene3d')
  await expect(canvas.locator('canvas')).toBeAttached({ timeout: 12000 })
  await scrollStage(page, 0.16)
  await expect.poll(async () => Number(await canvas.getAttribute('data-lid'))).toBeLessThan(15)
  await scrollStage(page, 0.41)
  await expect(canvas).toHaveAttribute('data-lid', '100')
  await expect(canvas).toHaveAttribute('data-lift', '0')
  await scrollStage(page, 0.64)
  await expect.poll(async () => Number(await canvas.getAttribute('data-lift'))).toBeGreaterThan(75)
  await scrollStage(page, 0.98)
  await expect(page.locator('.campaign')).toHaveAttribute('data-worn', 'true')
  await scrollStage(page, 0.35)
  await expect(canvas).toHaveAttribute('data-lift', '0')
  await scrollStage(page, 0)
  await expect(page.locator('.intro-copy')).toHaveCSS('opacity', '1')
  await page.getByText('Explore collection', { exact: true }).click()
  await expect(page.locator('.result-count')).toContainText('37 designs')
  expect(issues).toEqual([])
})
test('metal panel and hamburger style links lead to the corresponding pages', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Gold', exact: true }).hover()
  await expect(page.getByLabel('Gold preview').locator('img')).toHaveCount(3)
  await page.getByLabel('Gold preview').getByText('Bangles', { exact: true }).click()
  await expect(page.locator('.result-count')).toContainText('7 designs')
  await page.getByLabel('Menu', { exact: true }).click()
  await page.getByLabel('Silver styles', { exact: true }).click()
  await expect(page.locator('.small-samples img')).toHaveCount(3)
  await page.locator('.subdept a').last().click()
  await expect(page.locator('h1')).toHaveText('Silver')
})
test('collection arches and all style selector update the gallery', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.arches button')).toHaveCount(6)
  await page.getByRole('button', { name: 'Drops', exact: true }).click()
  await expect(page.locator('.style-gallery h2')).toHaveText('Drops')
  await expect(page.locator('.style-gallery img').first()).toHaveJSProperty('complete', true)
  await page.getByLabel('Jewellery type').selectOption('rings')
  await expect(page.locator('.style-gallery h2')).toHaveText('Rings')
  await page.getByText('Show more designs').click()
  await expect(page.locator('.product-card')).toHaveCount(20)
})
test('responsive hero and navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(200)
    const bounds = await page.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      return {
        gap: rect('.intro-copy').top - rect('.masthead').bottom,
        button: rect('.film-controls').top - rect('.intro-copy .hero-link').bottom,
        width: document.documentElement.scrollWidth,
      }
    })
    expect(bounds.gap, width + 'px heading').toBeGreaterThan(0)
    expect(bounds.button, width + 'px button').toBeGreaterThan(0)
    expect(bounds.width).toBeLessThanOrEqual(width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByLabel('Menu', { exact: true }).click()
  await page.getByRole('dialog').getByText('Teenagers').click()
  await expect(page.locator('.result-count')).toContainText('126 designs')
})
test('search by code, product, saved designs and wearing preview', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Search', { exact: true }).click()
  await page.getByRole('searchbox').fill('GNE10534')
  await page.getByLabel('Submit search').click()
  await page.locator('a[href="#/product/2003"]').first().click()
  await expect(page.locator('h1')).toHaveText('Gold Nagash Necklace')
  await page.getByLabel('Photo 3', { exact: true }).click()
  await expect(page.locator('.gallery img')).toHaveJSProperty('naturalWidth', 1200)
  await page.getByLabel('Enlarge product').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByText('Save design', { exact: true }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByLabel('Saved designs, 1')).toBeVisible()
  await page.getByText('See it worn').click()
  await expect(page.locator('.campaign')).toHaveAttribute('data-worn', 'true', { timeout: 22000 })
  await page.getByText('View necklace').click()
  await page.getByLabel('Saved designs, 1').click()
  await expect(page.locator('.product-card')).toHaveCount(1)
  await page.getByLabel('Remove Gold Nagash Necklace').click()
  await expect(page.locator('.product-card')).toHaveCount(0)
})
test('catalogue categories and working filters', async ({ page }) => {
  for (const section of [
    'gold',
    'diamond',
    'silver',
    'platinum',
    'coins',
    'kids',
    'men',
    'teenagers',
    'gifts',
    'engraving',
    'idols',
    'ruby-emerald',
    'bridal',
  ]) {
    await page.goto('/#/' + section, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('.product-card').first()).toBeVisible()
    await expect
      .poll(
        () =>
          page
            .locator('.product-image')
            .first()
            .evaluate((el) => el.querySelector('img')?.naturalWidth || 0),
        { timeout: 12000, message: section },
      )
      .toBeGreaterThan(1)
  }
  await page.goto('/#/gold', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Jewellery type').selectOption('necklaces')
  await expect(page.locator('.result-count')).toHaveText('37 designs')
  await page.getByText('Show more designs').click()
  await expect(page.locator('.product-card')).toHaveCount(32)
})
test('stores, schemes, rates, guides, investor records', async ({ page }) => {
  await page.goto('/#/stores', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.store-card')).toHaveCount(72)
  await page.getByLabel('City or PIN code').fill('600017')
  await expect(page.locator('.store-card')).toHaveCount(2)
  await page.getByText('Chennai - T.Nagar (New)', { exact: true }).click()
  await expect(page.locator('.store-card')).toHaveCount(1)
  await page.goto('/#/schemes', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Monthly payment').selectOption('2500')
  await expect(page.locator('.total')).toContainText('27,500')
  await page.goto('/#/rates', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Weight in grams').fill('2')
  await expect(page.locator('tbody tr')).toHaveCount(4)
  await page.goto('/#/ring-size-guide', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Circumference in millimetres').fill('54.4')
  await expect(page.locator('.marked td').first()).toHaveText('14')
  await page.goto('/#/investor-corner', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Search documents').fill('annual report')
  await expect(page.locator('.doc').first()).toHaveAttribute('href', /lalithaajewellery.+pdf/i)
})
test('showroom and product navigation', async ({ page }) => {
  await page.goto('/#/showroom', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.gallery3d canvas')).toBeVisible()
  await page.getByLabel('Next display').click()
  await expect(page.locator('.tour-control')).toContainText('02 / 05')
  await page.getByText('Design details').click()
  await expect(page.locator('h1')).toHaveText(products.find((p) => p.id === 2054).name)
})
test('portable preview', async ({ page }) => {
  await page.goto(pathToFileURL(resolve('dist/Lalithaa.html')).href, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.opening img')).toHaveJSProperty('naturalWidth', 1774)
  await expect(page.locator('.scene3d canvas')).toBeAttached({ timeout: 12000 })
  await scrollStage(page, 0.61)
  await expect(page.locator('.scene3d')).toHaveAttribute('data-lid', '100')
  await page.getByLabel('Menu', { exact: true }).click()
  await page.getByRole('dialog').getByText('3D showroom', { exact: true }).click()
  await expect(page.locator('.gallery3d canvas')).toBeVisible()
})
test('offline rate date, reduced motion and showroom fallback on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('https://**', (r) => r.abort())
  await page.clock.setFixedTime(new Date('2027-02-10T09:00:00Z'))
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...options)
    }
  })
  await page.goto('/#/showroom', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Menu', { exact: true }).click()
  await expect(page.locator('.menu-rate')).toContainText('30 Dec')
  await page.keyboard.press('Escape')
  await expect(page.locator('.tour-photo img')).toHaveJSProperty('complete', true)
  await expect(page.locator('.tour-control')).toContainText('Photo view')
  await page.getByLabel('Next display').click()
  await expect(page.locator('.tour-photo')).toHaveAttribute('href', '#/product/2054')
  await page.getByLabel('Previous display').click()
  await page.getByText('See it worn').click()
  await expect(page.locator('.campaign')).toHaveAttribute('data-worn', 'true')
  await page.getByText('View necklace').click()
  await expect(page.locator('h1')).toHaveText('Gold Nagash Necklace')
})
test('mobile layouts and content links across all public sections', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.route('https://**', (r) => r.abort())
  for (const slug of [
    'about-us',
    'schemes',
    'investor-corner',
    'rates',
    'stores',
    'craftmanship',
    'bangle-size-guide',
    'careers',
    'privacy-policy',
    'terms-of-use',
    'contact-us',
    'faq',
    'gold',
    'product/2003',
    'engraving',
    'saved',
    'showroom',
  ]) {
    await page.goto('/#/' + slug, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('main')).not.toBeEmpty()
    await page.waitForTimeout(180)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBeLessThanOrEqual(375)
    expect(await page.locator('main').innerText()).not.toContain('Page not found')
  }
  expect(errors).toEqual([])
})
