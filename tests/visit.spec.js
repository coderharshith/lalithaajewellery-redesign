import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { stores } from '../src/collection.js'
import { pinOf, nearby } from '../src/locations.js'
import { readFileSync } from 'node:fs'

const centres = JSON.parse(readFileSync('src/pin-centres.json', 'utf8'))
test('all 72 branches have valid PIN areas and participate in distance ranking', () => {
  expect(Object.keys(centres)).toHaveLength(19312)
  for (const store of stores) {
    const code = pinOf(store)
    expect(centres[code], store.name).toBeTruthy()
    const ranked = nearby(centres, code)
    expect(ranked).toHaveLength(stores.length)
    expect(ranked.every((row) => Number.isFinite(row.km) && row.km >= 0)).toBe(true)
    expect(ranked.filter((row) => row.same).some((row) => row.store === store)).toBe(true)
    expect(ranked[0].same).toBe(true)
  }
  expect(nearby(centres, '560001')[0].store.name).toBe('Malleshwaram')
  expect(nearby(centres, '600017').filter((row) => row.same)).toHaveLength(2)
  expect(nearby(centres, '999999')).toHaveLength(0)
})

test('the homepage PIN search works offline with exact, nearby and invalid PINs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 375, height: 760 })
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(resolve('dist/Lalithaa.html')).href, { waitUntil: 'domcontentloaded' })
  const field = page.locator('.pin-form input')
  const first = page.locator('.branch-line').first()
  await field.fill('600 017')
  await expect(page.locator('.branch-info span')).toHaveCount(3)
  await expect(page.getByText('Same PIN')).toHaveCount(2)
  await field.fill('560001')
  await expect(first).toContainText('Malleshwaram')
  await expect(first).toContainText('km')
  await expect(first.locator('.direct-store')).toHaveAttribute(
    'href',
    stores.find((s) => s.name === 'Malleshwaram').map,
  )
  await field.fill('999999')
  await expect(page.locator('#visit-feedback')).toContainText('couldn’t find')
  await field.fill('102')
  await field.press('Enter')
  await expect(page.locator('#visit-feedback')).toContainText('six-digit')
  await page.getByLabel('Clear location').click()
  await page.getByLabel('Browse branches by region').selectOption('KA')
  await expect(first).toContainText('Malleshwaram')
  await page.getByLabel('Next branches').click()
  await expect(first).toContainText('Mangaluru')
  await page.getByLabel('Previous branches').click()
  await expect(first).toContainText('Malleshwaram')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await first.locator('.branch-info').click()
  await expect(page.locator('.store-card')).toHaveCount(1)
  await expect(page.locator('.store-card a[href^="tel:"]')).toHaveAttribute('href', 'tel:+918023568888')
})

test('geolocation is opt-in and permission denial leaves PIN search usable', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await context.setGeolocation({ latitude: 17.4291494, longitude: 78.455011 })
  await context.grantPermissions(['geolocation'])
  await page.goto('/')
  const first = page.locator('.branch-line').first()
  await expect(first).toContainText('T. Nagar')
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(first).toContainText('Hyderabad')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (_, fail) => fail() } }),
  )
  await page.getByRole('button', { name: 'Use my location' }).click()
  await expect(page.locator('#visit-feedback')).toContainText('unavailable')
  await page.locator('.pin-form input').fill('600040')
  await expect(first).toContainText('Anna Nagar')
})

test('the street model leads to the gallery and the entrance can be skipped or replayed', async ({
  page,
}) => {
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (e) => {
    if (/GL_INVALID|WebGL: INVALID|Shader Error/.test(e.text())) issues.push(e.text())
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.locator('.frontage').scrollIntoViewIfNeeded()
  await expect(page.locator('.frontage-model.ready canvas')).toBeVisible({ timeout: 14000 })
  await page.locator('.frontage').click()
  await expect(page.locator('.walking canvas')).toBeVisible({ timeout: 10000 })
  await page.getByText('Skip entrance').click()
  await expect(page.locator('.tour-control')).toBeVisible()
  await page.getByLabel('Restart tour').click()
  await expect(page.locator('.walking canvas')).toBeVisible()
  await expect(page.locator('.tour-control')).toBeVisible({ timeout: 18000 })
  await page.getByLabel('Next display').click()
  await expect(page.locator('.tour-control')).toContainText('02 / 05')
  expect(issues).toEqual([])
})

test('the directory suggests nearby branches outside exact PIN coverage', async ({ page }) => {
  await page.goto('/#/stores', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('City or PIN code').fill('560001')
  await expect(page.locator('.store-card').first()).toContainText('Malleshwaram')
  await expect(page.locator('.result-count')).toContainText('Closest showrooms')
  await page.getByLabel('Filter by state').selectOption('TN')
  await expect(page.locator('.store-card').first()).toContainText('Tamil Nadu')
  await page.getByLabel('City or PIN code').fill('600017')
  await expect(page.locator('.store-card')).toHaveCount(2)
})
