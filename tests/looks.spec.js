import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const products = [
  ...JSON.parse(readFileSync('src/records.json')).products,
  ...JSON.parse(readFileSync('src/more-designs.json')),
]
const designs = [
  { name: 'Nagash', ids: [2003, 2013, 580], neck: [1186, 650], wrist: [773, 340] },
  { name: 'Polki', ids: [2045, 2024, 596], neck: [1190, 620], wrist: [766, 340] },
  { name: 'Emerald', ids: [2033, 2023, 578], neck: [1176, 769], wrist: [784, 340] },
  { name: 'Peacock', ids: [2010, 2012, 592], neck: [1197, 605], wrist: [768, 340] },
]
// Real positions on the portraits, independent of the SVG hit paths.
const points = ({ neck, wrist }) => [
  [neck],
  [
    [1027, 408],
    [1313, 368],
  ],
  [wrist, [1511, 353]],
]
async function at(page, [x, y]) {
  const art = await page.locator('.look-frame').boundingBox()
  return [art.x + (x / 1774) * art.width, art.y + (y / 887) * art.height]
}

test('each jewellery case changes the portrait, all five hit areas, and the save button', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page).toHaveTitle(/A moment all her own/)
  await expect(page.locator('.clasp')).toHaveJSProperty('inert', true)
  await page.locator('.discover').click()
  await expect(page.locator('.look-tray button')).toHaveCount(4)
  for (const design of designs) {
    const { ids, name } = design
    const button = page.getByRole('button', { name: 'Try on the ' + name + ' set' })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.look-frame .worn')).toHaveAttribute(
      'href',
      new RegExp(name === 'Nagash' ? 'finalpose' : 'look-' + name.toLowerCase()),
    )
    await expect(page.locator('.wear-actions a')).toHaveAttribute('href', '#/product/' + ids[0])
    await page.locator('.wear-actions .save').click()
    for (const [i, spots] of points(design).entries()) {
      const p = products.find((x) => x.id === ids[i])
      for (const point of spots) {
        await page.mouse.move(...(await at(page, point)))
        await expect(page.locator('.piece-tag')).toHaveAttribute('href', '#/product/' + p.id, {
          timeout: 1700,
        })
        await expect(page.locator('.piece-tag')).toContainText(p.name)
        await expect(page.locator('.piece-tag')).toContainText(p.code)
        await expect(page.locator('.gold-light')).toBeAttached()
      }
    }
    await page.keyboard.press('Escape')
    await expect(page.locator('.piece-tag')).toHaveCount(0)
  }
  await page.getByLabel('Saved designs, 4').click()
  for (const { ids } of designs)
    await expect(page.locator('.product-card a[href="#/product/' + ids[0] + '"]').first()).toBeVisible()
})

test('all twelve worn pieces open their own design and official purchase enquiry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const design of designs) {
    const key = design.name.toLowerCase()
    await page.goto('/#/try-on?look=' + key)
    for (const [i, spots] of points(design).entries()) {
      const p = products.find((x) => x.id === design.ids[i])
      await expect(page.locator('.end-copy h2')).toContainText(design.name)
      await page.mouse.click(...(await at(page, spots.at(-1))))
      await expect(page.locator('.description h1')).toHaveText(p.name)
      await expect(page.locator('.description')).toContainText(p.code)
      await expect(page.getByText('Enquire to buy')).toHaveAttribute(
        'href',
        'https://www.lalithaajewellery.com/' + p.cat + '/' + p.slug,
      )
      await expect(page.locator('.matching-pieces a')).toHaveCount(2)
      await page.getByText('See it worn').click()
      await expect(page.locator('.look-tray button[aria-pressed=true]')).toHaveText(design.name)
    }
  }
})
test('keyboard focus and the linked label open the correct design in the portable file', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(pathToFileURL(resolve('dist/Lalithaa.html')).href + '#/try-on?look=emerald')
  const neck = page.locator('.worn-piece').first()
  await neck.focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('.piece-tag')).toContainText('Gold Nagash Drops')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/product\/2023$/)
  await page.getByText('See it worn').click()
  await page.locator('.look-frame').waitFor()
  await page.mouse.move(...(await at(page, designs[2].neck)))
  await page.locator('.piece-tag').click()
  await expect(page).toHaveURL(/product\/2033$/)
})

test.describe('touch shopping', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  test('both earrings and bangles stay tappable on phones and tablets', async ({ page }) => {
    const design = designs[2]
    await page.goto('/#/try-on?look=emerald')
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(page.locator('.piece-list a')).toHaveCount(3)
      for (const [i, spots] of points(design).entries()) {
        for (const spot of spots) {
          const [x, y] = await at(page, spot)
          const link = await page.evaluate(
            ([x, y]) => document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href'),
            [x, y],
          )
          expect(link, width + 'px ' + spot).toBe('#/product/' + design.ids[i])
        }
      }
    }
    await page.touchscreen.tap(...(await at(page, design.wrist)))
    await expect(page).toHaveURL(/product\/578$/)
  })
})
