import { test, expect } from '@playwright/test'

// Exercise the browser camera API without access to physical camera hardware.
// Keep this in a separate browser process from the moving-canvas scenarios.
test.use({
  launchOptions: { args: ['--use-fake-device-for-media-stream'] },
  permissions: ['camera'],
})

test('Chrome virtual camera streams video and releases it when a local photo takes over', async ({ page }) => {
  await page.route('https://**', (r) => r.abort())
  await page.goto('/#/product/2003')
  const labels = await page.evaluate(async () =>
    (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput').map((d) => d.label),
  )
  expect(labels.length).toBeGreaterThan(0)
  expect(labels.every((label) => /fake|dummy/i.test(label))).toBe(true)
  await page.locator('.ar-combo').click()
  const video = page.locator('.ar-input').first()
  await expect(video).toBeVisible()
  await expect.poll(() => video.evaluate((el) => el.currentTime)).toBeGreaterThan(0.15)
  const stream = await video.evaluateHandle((el) => el.srcObject)
  expect(await stream.evaluate((s) => s.getTracks().map((track) => [track.kind, track.readyState]))).toEqual([
    ['video', 'live'],
  ])
  await page.getByLabel('Select a local photo').setInputFiles('static/lalithaa/palace.webp')
  await expect.poll(() => stream.evaluate((s) => s.active)).toBe(false)
  await expect(page.locator('.ar-layers')).toHaveAttribute('data-tracked', 'neck ear wrist', { timeout: 18000 })
  await expect(page.locator('.ar-hint')).toContainText('Photo fitted')
  await page.getByLabel('Use camera', { exact: true }).click()
  await expect(video).toBeVisible()
  const resumed = await video.evaluateHandle((el) => el.srcObject)
  expect(await resumed.evaluate((s) => s.active)).toBe(true)
  await page.keyboard.press('Escape')
  await expect.poll(() => resumed.evaluate((s) => s.active)).toBe(false)
})
