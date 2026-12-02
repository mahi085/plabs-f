import { test, expect } from '@playwright/test'

async function login(page, role = 'admin') {
  await page.goto('/login')
  await page
    .getByLabel('Email address', { exact: false })
    .fill(role === 'admin' ? 'admin@citylab.com' : 'superadmin@labdemo.com')
  await page.getByLabel(/^Password/).fill('Admin@123')
  await page.getByRole('button', { name: 'Sign in to workspace' }).click()
  await expect(page).toHaveURL(new RegExp(`/${role}/dashboard$`))
  await page.getByRole('heading', { level: 1 }).waitFor()
}
const readData = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('plabs.demo.v1')))

test('login validation, password visibility, remember session and role isolation', async ({
  page,
}) => {
  await page.goto('/admin/patients')
  await expect(page).toHaveURL(/login$/)
  await page.getByLabel('Email address', { exact: false }).fill('wrong@lab.example')
  await page.getByLabel(/^Password/).fill('wrong')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.getByLabel(/^Password/)).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Sign in to workspace' }).click()
  await expect(page.getByRole('alert')).toContainText('don’t match')
  await page.getByRole('button', { name: /Lab Admin Manage/ }).click()
  await page.getByRole('button', { name: 'Sign in to workspace' }).click()
  await expect(page).toHaveURL(/admin\/dashboard$/)
  await page.goto('/super-admin/laboratories')
  await expect(page).toHaveURL(/\/admin\/dashboard$/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Good morning, Dr. Mehta' })).toBeVisible()
  await page.locator('.profile-button').click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/login$/)
})

for (const [role, modules] of Object.entries({
  admin: [
    'dashboard',
    'patients',
    'tests',
    'bookings',
    'samples',
    'reports',
    'doctors',
    'referrals',
    'billing',
    'staff',
    'inventory',
    'centres',
    'notifications',
    'analytics',
    'settings',
  ],
  'super-admin': [
    'dashboard',
    'laboratories',
    'branches',
    'subscriptions',
    'plans',
    'payments',
    'analytics',
    'users',
    'demo-requests',
    'support',
    'notifications',
    'activity',
    'settings',
  ],
}))
  test(`${role}: every module renders without runtime errors`, async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await login(page, role)
    for (const slug of modules) {
      await page.goto(`/${role}/${slug}`)
      await expect(page.locator('.page-content h1')).toBeVisible()
      await expect(page.getByText('This workspace needs a refresh')).toHaveCount(0)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        slug,
      ).toBe(true)
    }
    expect(errors).toEqual([])
  })

test('patient create, edit, search, gender filter, pagination, persistence and CSV', async ({
  page,
}) => {
  await login(page)
  await page.goto('/admin/patients')
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.getByText('Showing', { exact: false })).toContainText('9–16')
  await page.getByRole('button', { name: 'Add patient', exact: true }).click()
  await page.getByLabel('First name', { exact: false }).fill('Demo')
  await page.getByLabel('Last name', { exact: false }).fill('Workflow')
  await page.getByLabel('Date of birth', { exact: false }).fill('1992-04-14')
  await page
    .getByRole('dialog')
    .getByLabel(/^Gender/)
    .selectOption('Other')
  await page.getByLabel('Phone number', { exact: false }).fill('+91 90000 99999')
  await page.getByLabel('Email address', { exact: false }).fill('workflow@patient.example')
  await page.getByRole('button', { name: 'Register patient', exact: true }).click()
  await page.getByPlaceholder('Search name, ID, phone or email…').fill('Demo Workflow')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByRole('button', { name: 'Edit PT-1101', exact: true }).click()
  await page.getByLabel('City', { exact: true }).fill('Mumbai')
  await page.getByRole('button', { name: 'Save patient', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  expect((await download).suggestedFilename()).toBe('plabs-patients.csv')
  await page.reload()
  await page.getByLabel('Filter by gender').selectOption('Other')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page.getByText('Demo Workflow', { exact: true })).toBeVisible()
  expect((await readData(page)).patients.find((p) => p.id === 'PT-1101').city).toBe('Mumbai')
  await page.getByRole('button', { name: 'Delete PT-1101', exact: true }).click()
  await page.getByRole('button', { name: 'Delete record', exact: true }).click()
  await expect(page.getByText('No records found', { exact: true })).toBeVisible()
})

test('booking through sample tracking, draft, verification, explicit approval and PDF', async ({
  page,
}) => {
  await login(page)
  await page.getByRole('button', { name: 'New booking', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page
    .getByRole('dialog')
    .getByLabel(/^Patient/)
    .selectOption('PT-1100')
  await page
    .locator('.test-picker label')
    .filter({ has: page.locator('strong', { hasText: /^Complete Blood Count$/ }) })
    .click()
  await page.getByLabel('Discount (₹)', { exact: true }).fill('50')
  await page.getByRole('button', { name: 'Create booking', exact: true }).click()
  let data = await readData(page)
  const booking = data.bookings.find((b) => b.patientId === 'PT-1100')
  expect(booking.total).toBe(400)
  const sample = data.samples.find((s) => s.bookingId === booking.id)
  await page.goto(`/admin/samples?view=${sample.id}`)
  for (const status of ['Collected', 'Received', 'Processing', 'Completed']) {
    await page.getByRole('button', { name: 'Update sample status', exact: true }).click()
    await page.getByLabel('Next sample status').selectOption(status)
    await page.getByRole('button', { name: 'Update sample', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(1)
  }
  await page.goto('/admin/reports')
  await page.getByRole('button', { name: 'Create report', exact: true }).click()
  await page.getByLabel('Report patient', { exact: true }).selectOption('PT-1100')
  await page.getByLabel('Report booking', { exact: true }).selectOption(booking.id)
  for (const [name, value] of Object.entries({
    Hemoglobin: '40',
    'RBC count': '4.5',
    'WBC count': '8000',
    Platelets: '250',
    Hematocrit: '40',
  }))
    await page.getByLabel(`Result for ${name}`, { exact: true }).fill(value)
  await expect(page.getByText('Critical (demo)', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Save draft', exact: true }).click()
  data = await readData(page)
  const report = data.reports.find((r) => r.bookingId === booking.id)
  expect(report.status).toBe('Draft')
  await page
    .locator('tbody tr')
    .filter({ hasText: report.id })
    .getByRole('button', { name: 'Enter results', exact: true })
    .click()
  await page.getByRole('button', { name: 'Submit for verification', exact: true }).click()
  await page
    .locator('tbody tr')
    .filter({ hasText: report.id })
    .getByRole('button', { name: 'Approve', exact: true })
    .click()
  await expect(page.getByText(/Choose Pathologist under your profile/)).toBeVisible()
  expect((await readData(page)).reports.find((r) => r.id === report.id).status).toBe(
    'Pending Verification',
  )
  await page.locator('.profile-button').click()
  await page.getByLabel('Demo staff role').selectOption('Pathologist')
  await page.goto(`/admin/reports?view=${report.id}`)
  await page.getByRole('button', { name: 'Approve report', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.locator('.report-document .badge')).toHaveText('Approved')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PDF', exact: true }).click()
  expect((await download).suggestedFilename()).toBe(`${report.id}.pdf`)
  await page.getByRole('button', { name: 'Mark delivered', exact: true }).click()
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  expect((await readData(page)).reports.find((r) => r.id === report.id).status).toBe('Delivered')
})

test('billing partial payments, illustrative GST and invoice PDF', async ({ page }) => {
  await login(page)
  await page.goto('/admin/billing')
  await page.getByRole('button', { name: 'Generate invoice', exact: true }).click()
  await page.getByLabel('Invoice patient').selectOption('PT-1099')
  await page
    .locator('.test-picker label')
    .filter({ has: page.locator('strong', { hasText: /^Complete Blood Count$/ }) })
    .click()
  await page.getByLabel('Invoice discount').fill('50')
  await page.getByLabel('Demo GST percentage').fill('18')
  await page.getByLabel('Amount received').fill('200')
  await page.getByRole('button', { name: 'Save invoice', exact: true }).click()
  const invoice = (await readData(page)).invoices.find((i) => i.patientId === 'PT-1099')
  expect(invoice.total).toBe(472)
  expect(invoice.status).toBe('Partial')
  await page.getByRole('button', { name: invoice.id, exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PDF', exact: true }).click()
  expect((await download).suggestedFilename()).toBe(`${invoice.id}.pdf`)
  await page.getByRole('button', { name: 'Record payment / edit', exact: true }).click()
  await page.getByLabel('Amount received').fill('472')
  await page.getByRole('button', { name: 'Save invoice', exact: true }).click()
  const paid = (await readData(page)).invoices.find((i) => i.id === invoice.id)
  expect(paid.status).toBe('Paid')
})

test('super admin can edit plans, deactivate laboratories and follow branch links', async ({
  page,
}) => {
  await login(page, 'super-admin')
  await page.goto('/super-admin/plans')
  await page
    .locator('.pricing-card')
    .filter({ has: page.getByRole('heading', { name: 'Professional', exact: true }) })
    .getByRole('button', { name: 'Edit demo plan' })
    .click()
  await page.getByLabel('Price (₹ / period)', { exact: false }).fill('3999')
  await page.getByRole('button', { name: 'Save changes', exact: true }).click()
  expect((await readData(page)).plans.find((p) => p.name === 'Professional').price).toBe(3999)
  await page.goto('/super-admin/laboratories?view=LAB-1001')
  await page.getByRole('button', { name: 'Deactivate', exact: true }).click()
  expect((await readData(page)).labs.find((l) => l.id === 'LAB-1001').status).toBe('Inactive')
  await page.getByRole('button', { name: 'View branches', exact: true }).click()
  await expect(page).toHaveURL(/branches\?lab=LAB-1001/)
  await expect(page.locator('tbody tr')).toHaveCount(2)
  await page.goto('/admin/patients')
  await expect(page).toHaveURL(/super-admin\/dashboard$/)
})

test('notifications, custom date filtering, search and restricted staff routes', async ({
  page,
}) => {
  await login(page)
  await page.goto('/admin/notifications')
  await page.getByRole('button', { name: 'Mark all as read', exact: true }).click()
  await page.getByLabel('Notification filter').selectOption('Unread only')
  await expect(page.getByText('You’re all caught up')).toBeVisible()
  await page.goto('/admin/patients')
  await page.getByLabel('Date range', { exact: true }).selectOption('Custom Range')
  await page.getByLabel('Start date', { exact: true }).fill('2000-01-01')
  await page.getByLabel('End date', { exact: true }).fill('2000-01-02')
  await expect(page.getByText('No records found')).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Search your workspace…').fill('Aarav')
  await page.getByRole('button', { name: /Aarav Sharma PT-1001/ }).click()
  await expect(page.getByRole('heading', { name: 'Patient profile' })).toBeVisible()
  await page.getByRole('button', { name: 'Close dialog' }).click()
  await page.locator('.profile-button').click()
  await page.getByLabel('Demo staff role').selectOption('Receptionist')
  await page.goto('/admin/billing')
  await expect(page.getByText('This page needs a different demo role')).toBeVisible()
  await page.getByRole('button', { name: 'Return to Lab Admin role' }).click()
  await expect(page.getByRole('heading', { name: 'Billing & payments' })).toBeVisible()
})

test('mobile navigation and all modules stay within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page)
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Patients', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Patient directory' })).toBeVisible()
  for (const module of [
    'dashboard',
    'patients',
    'tests',
    'bookings',
    'samples',
    'reports',
    'billing',
    'analytics',
    'settings',
  ]) {
    await page.goto(`/admin/${module}`)
    await page.locator('.page-content h1').waitFor()
    await page.waitForTimeout(250)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      module,
    ).toBe(true)
  }
})
