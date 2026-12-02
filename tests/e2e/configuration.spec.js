import { test, expect } from '@playwright/test'

async function login(page) {
  await page.goto('/login')
  await page.getByRole('button', { name: /Lab Admin Manage/ }).click()
  await page.getByRole('button', { name: 'Sign in to workspace' }).click()
  await expect(page).toHaveURL(/admin\/dashboard$/)
}
const data = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('plabs.demo.v1')))

test('management forms create, edit and delete records without console errors', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/login')
  await page.getByRole('button', { name: /Super Admin Manage/ }).click()
  await page.getByRole('button', { name: 'Sign in to workspace' }).click()
  await expect(page).toHaveURL(/super-admin\/dashboard$/)
  await page.goto('/super-admin/support')
  await page.getByRole('button', { name: 'Add support ticket', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByLabel(/^Subject/)
    .fill('Fictional support question')
  await page
    .getByRole('dialog')
    .getByLabel(/^Conversation notes/)
    .fill('A local demo ticket for testing.')
  await page.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const ticket = (await data(page)).tickets.find((t) => t.subject === 'Fictional support question')
  expect(ticket.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  await page.getByRole('button', { name: `Edit ${ticket.id}`, exact: true }).click()
  await page.getByRole('dialog').getByLabel('Status', { exact: true }).selectOption('Resolved')
  await page.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await data(page)).tickets.find((t) => t.id === ticket.id).status).toBe('Resolved')
  await page.getByRole('button', { name: `Delete ${ticket.id}`, exact: true }).click()
  await page.getByRole('button', { name: 'Delete record', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await data(page)).tickets).toHaveLength(3)
  expect(errors).toEqual([])
})

test('catalogue parameters can be added, edited and removed without breaking reports', async ({
  page,
}) => {
  await login(page)
  await page.goto('/admin/tests')
  await page.getByRole('button', { name: 'Add test', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(/^Test name/).fill('Fictional Demo Assay')
  await dialog.getByLabel(/^Price/).fill('250')
  await dialog.getByLabel(/^Parameter name/).fill('Demo marker')
  await dialog.getByRole('button', { name: 'Add parameter', exact: true }).click()
  const second = dialog.locator('.parameter-block').nth(1)
  await second.getByLabel(/^Parameter name/).fill('Demo observation')
  await second.getByLabel('Result type').selectOption('Text')
  await second.getByLabel(/^Illustrative normal result/).fill('No finding')
  await dialog.getByRole('button', { name: 'Save test', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  let saved = (await data(page)).tests.find((t) => t.name === 'Fictional Demo Assay')
  expect(saved.parameters).toHaveLength(2)
  expect(saved.parameters[1].resultType).toBe('Text')
  await page.getByRole('button', { name: `Edit ${saved.id}`, exact: true }).click()
  await page.getByLabel(/^Price/).fill('300')
  await page.getByRole('button', { name: 'Remove parameter 2', exact: true }).click()
  await page.getByRole('button', { name: 'Save test', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  saved = (await data(page)).tests.find((t) => t.id === saved.id)
  expect(saved.price).toBe(300)
  expect(saved.parameters).toHaveLength(1)
  await page.getByRole('button', { name: `Delete ${saved.id}`, exact: true }).click()
  await page.getByRole('button', { name: 'Delete record', exact: true }).click()
  expect((await data(page)).tests).toHaveLength(20)
  await page.getByRole('button', { name: 'Delete TST-1001', exact: true }).click()
  await page.getByRole('button', { name: 'Delete record', exact: true }).click()
  await expect(page.getByText(/This record is linked to bookings/)).toBeVisible()
  expect((await data(page)).reports).toHaveLength(40)
})

test('workspace preferences, backup export, validated import and reset stay synchronized', async ({
  page,
}) => {
  await login(page)
  await page.goto('/admin/settings')
  await page.getByLabel(/^Laboratory name/).fill('Fictional Care Laboratory')
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click()
  await expect(page.locator('.workspace-identity strong')).toHaveText('Fictional Care Laboratory')
  await page.getByRole('button', { name: 'Reports', exact: true }).click()
  await page.getByLabel('Additional report footer').fill('Fictional Care report footer')
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click()
  await page.getByRole('button', { name: 'Notifications', exact: true }).click()
  await page.locator('input[name=lowStockAlerts]').uncheck()
  await page.getByRole('button', { name: 'Save preferences', exact: true }).click()
  expect((await data(page)).settings.lowStockAlerts).toBe(false)
  await page.getByRole('button', { name: 'Demo data', exact: true }).click()
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup', exact: true }).click()
  expect((await downloaded).suggestedFilename()).toBe('plabs-demo-backup.json')
  const backup = await data(page)
  backup.settings.name = 'Restored Demo Laboratory'
  await page.locator('input[type=file]').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.locator('.workspace-identity strong')).toHaveText('Restored Demo Laboratory')
  await page.getByRole('button', { name: 'Workspace', exact: true }).click()
  await expect(page.getByLabel(/^Laboratory name/)).toHaveValue('Restored Demo Laboratory')
  await page.goto('/admin/reports?view=RPT-1001')
  await expect(page.locator('.report-custom-footer')).toHaveText('Fictional Care report footer')
  await page.goto('/admin/settings')
  await page.getByRole('button', { name: 'Demo data', exact: true }).click()
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.locator('.workspace-identity strong')).toHaveText('City Pathology Lab')
  await page.getByRole('button', { name: 'Workspace', exact: true }).click()
  await expect(page.getByLabel(/^Laboratory name/)).toHaveValue('City Pathology Lab')
  expect((await data(page)).patients).toHaveLength(100)
})
