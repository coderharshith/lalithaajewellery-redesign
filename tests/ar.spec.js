import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { featureIds } from '../src/collection.js'

// Expose only the browser's media boundary to the fixture. The real video,
// local WebAssembly workers, detector outputs and drawing code run unchanged.
async function cameraFixture(page, deny = false) {
  await page.addInitScript(
    ({ deny }) => {
      window.testCamera = { requests: [], streams: [], deny, offset: 0, blank: false }
      const state = window.testCamera
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: async (constraints) => {
            state.requests.push(constraints)
            if (state.deny) throw new DOMException('Blocked', 'NotAllowedError')
            const photo = new Image()
            photo.src = window.lalithaaPhotos?.['palace.webp'] || '/lalithaa/palace.webp'
            await photo.decode()
            const canvas = document.createElement('canvas')
            canvas.width = 1280
            canvas.height = 640
            const ctx = canvas.getContext('2d')
            const stream = canvas.captureStream(15)
            const draw = () => {
              if (!stream.active) return
              ctx.fillStyle = '#051111'
              ctx.fillRect(0, 0, 1280, 640)
              if (!state.blank) ctx.drawImage(photo, state.offset, 0, 1280, 640)
              setTimeout(draw, 66)
            }
            draw()
            state.streams.push(stream)
            return stream
          },
        },
      })
    },
    { deny },
  )
}
const stage = (page) => page.locator('.ar-layers')
async function pixelCenter(page) {
  return stage(page).evaluate((c) => {
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    let sum = 0,
      n = 0
    for (let i = 3; i < data.length; i += 4)
      if (data[i] > 120) {
        sum += (i >> 2) % c.width
        n++
      }
    return n ? sum / n : -1
  })
}

test('AR is opt-in on every design and the showroom link is reserved for its five featured displays', async ({
  page,
}) => {
  await cameraFixture(page)
  for (const id of [...featureIds.slice(0, 5), 595, 2033, 558, 501, 1862]) {
    await page.goto('/#/product/' + id, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('.ar-open')).toBeVisible()
    await expect(page.getByText('View in showroom', { exact: true })).toHaveCount(
      featureIds.slice(0, 5).includes(id) ? 1 : 0,
    )
  }
  expect(await page.evaluate(() => window.testCamera.requests)).toEqual([])
})
test('real hand inference follows a moving video wrist and clears on tracking loss', async ({ page }) => {
  await cameraFixture(page)
  await page.goto('/#/product/595')
  await page.locator('.ar-open').click()
  await expect(stage(page)).toHaveAttribute('data-tracked', 'wrist', { timeout: 18000 })
  await expect.poll(() => pixelCenter(page)).toBeGreaterThan(0)
  const x = await pixelCenter(page)
  // The hand is centred near x=455 in the 1280 px test frame. Check the
  // initial fit as well as motion so a drifting first estimate can't pass.
  expect(Math.abs(x - 455)).toBeLessThan(25)
  await page.evaluate(() => (window.testCamera.offset = 90))
  await expect
    .poll(async () => Math.abs((await pixelCenter(page)) - x - 90), { timeout: 8000 })
    .toBeLessThan(23)
  await page.evaluate(() => (window.testCamera.blank = true))
  await expect(stage(page)).toHaveAttribute('data-pieces', '0', { timeout: 7000 })
  await page.evaluate(() => (window.testCamera.blank = false))
  await expect(stage(page)).toHaveAttribute('data-tracked', 'wrist', { timeout: 9000 })
  await page.getByLabel('Switch camera').click()
  await expect
    .poll(() => page.evaluate(() => window.testCamera.requests.map((r) => r.video.facingMode.ideal)))
    .toEqual(['user', 'environment'])
  await expect(page.locator('.ar-screen video')).not.toHaveClass(/selfie/)
  await page.getByLabel('Stop camera').click()
  await expect(page.getByText('Resume camera')).toBeVisible()
  expect(await page.evaluate(() => testCamera.streams.every((s) => !s.active))).toBeTruthy()
  await page.getByText('Resume camera').click()
  await expect(stage(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => testCamera.streams.every((s) => !s.active))).toBeTruthy()
  expect(await page.evaluate(() => testCamera.requests.every((r) => r.audio === false))).toBe(true)
})
test('the portrait opens all four combinations and switches to their individual centrepiece', async ({
  page,
}) => {
  test.setTimeout(95000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await cameraFixture(page)
  await page.goto('/#/try-on?look=nagash')
  for (const name of ['Nagash', 'Polki', 'Emerald', 'Peacock']) {
    await page.getByRole('button', { name: 'Try on the ' + name + ' set' }).click()
    await page.locator('.ar-short').click()
    await expect(page.locator('.ar-panel h2')).toContainText(name)
    await expect(stage(page)).toHaveAttribute('data-tracked', 'neck ear wrist', { timeout: 17000 })
    await expect(page.locator('.ar-parts button')).toHaveCount(3)
    await page.locator('.ar-parts button').nth(1).click()
    await page.getByLabel('Size', { exact: true }).fill('136')
    await page.getByLabel('Angle', { exact: true }).fill('23')
    await page.locator('.ar-parts button').nth(0).click()
    await expect(page.getByLabel('Size', { exact: true })).toHaveValue('100')
    await page.locator('.ar-parts button').nth(1).click()
    await expect(page.getByLabel('Angle', { exact: true })).toHaveValue('23')
    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(page.getByLabel('Size', { exact: true })).toHaveValue('100')
    await page.getByText('Single piece').click()
    await expect(stage(page)).toHaveAttribute('data-tracked', 'neck', { timeout: 12000 })
    await page.getByLabel('Close', { exact: true }).click()
  }
  await expect.poll(() => page.evaluate(() => testCamera.streams.filter((x) => x.active).length)).toBe(0)
})
test('mobile denied camera, local photo, finger selection, retry and cleanup on navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await cameraFixture(page, true)
  await page.goto('/#/product/558')
  await page.locator('.ar-open').click()
  await expect(page.getByText(/Camera permission is off/)).toBeVisible()
  await page.getByLabel('Select a local photo').setInputFiles('static/lalithaa/palace.webp')
  await expect(stage(page)).toHaveAttribute('data-tracked', 'finger', { timeout: 15000 })
  await page.getByLabel('Finger', { exact: true }).selectOption('5')
  await expect(page.getByLabel('Finger', { exact: true })).toHaveValue('5')
  expect(await page.locator('.ar-modal').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy()
  await page.evaluate(() => (testCamera.deny = false))
  await page.getByLabel('Use camera', { exact: true }).click()
  await expect(page.locator('.ar-screen video')).toBeVisible()
  await page.goto('/#/stores')
  await expect(page.locator('.ar-screen')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => testCamera.streams.every((x) => !x.active))).toBeTruthy()
})
test('paired earrings, necklace set and standalone object controls', async ({ page }) => {
  await cameraFixture(page)
  await page.goto('/#/product/2013')
  await page.locator('.ar-open').click()
  await expect(stage(page)).toHaveAttribute('data-tracked', 'ear', { timeout: 15000 })
  await page.getByText('Full set', { exact: true }).click()
  await expect(stage(page)).toHaveAttribute('data-tracked', 'neck ear wrist', { timeout: 15000 })
  await page.goto('/#/product/2018')
  await page.locator('.ar-open').click()
  await expect(stage(page)).toHaveAttribute('data-tracked', 'ear neck', { timeout: 15000 })
  await page.goto('/#/product/635')
  await page.locator('.ar-open').click()
  await expect(stage(page)).toHaveAttribute('data-tracked', 'object')
  const x = await pixelCenter(page)
  const rect = await stage(page).boundingBox()
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.4, rect.y + rect.height / 2)
  await page.mouse.up()
  await expect.poll(() => pixelCenter(page)).toBeGreaterThan(x + 40)
})
test('blocked model falls back to movable jewellery and hide stops the stream', async ({ page }) => {
  await cameraFixture(page)
  await page.route('**/vision/hand.task', (r) => r.abort())
  await page.goto('/#/product/595')
  await page.locator('.ar-open').click()
  await expect(page.locator('.ar-hint')).toContainText('Tracking unavailable', { timeout: 15000 })
  await expect(stage(page)).toHaveAttribute('data-tracked', 'wrist')
  await page.unroute('**/vision/hand.task')
  await page.getByText('Use tracking').click()
  await expect(page.locator('.ar-hint')).toContainText('Following your movements', { timeout: 15000 })
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect(page.getByText('Resume camera')).toBeVisible()
  expect(await page.evaluate(() => testCamera.streams.every((x) => !x.active))).toBeTruthy()
})
test('portable file loads the matching non-featured asset and on-device tracking offline', async ({
  page,
}) => {
  await cameraFixture(page)
  await page.route('https://**', (r) => r.abort())
  await page.goto(pathToFileURL(resolve('dist/Lalithaa.html')).href + '#/product/1862', {
    waitUntil: 'domcontentloaded',
  })
  await page.locator('.ar-open').click()
  await expect(stage(page)).toHaveAttribute('data-tracked', 'ear neck', { timeout: 18000 })
  await expect.poll(() => pixelCenter(page)).toBeGreaterThan(0)
})
