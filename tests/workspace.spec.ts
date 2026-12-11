import { test, expect } from '@playwright/test'

test('renders Nameco boards and navigates the canvas', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByText('Nameco', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'User flow' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Discover', { exact: true })).toBeVisible()
  const image = page.getByAltText('Discover, desktop, after redesign')
  await expect(image).toBeVisible()
  expect(await image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  await page.getByRole('button', { name: 'Design pillars' }).click()
  await expect(page.getByRole('button', { name: 'Design pillars' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Design pillars mapped to V2 screens')).toBeVisible()
  await expect(page.getByText('View original').first()).toBeVisible()
  await page.getByRole('button', { name: 'Development' }).click()
  await expect(page.getByText('Investor demo: V2 development stages')).toBeVisible()
  await expect(page.getByText('Finish V2 pages', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  expect(errors).toEqual([])
})
