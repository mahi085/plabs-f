import test from 'node:test'
import assert from 'node:assert/strict'
import { createSeed } from '../src/data/seed.js'
import { bookingTotal, getDateRange, inRange } from '../src/utils/format.js'
import { deleteEntity, updateSample, validateRelationships } from '../src/services/demoStore.js'
import { invoicePDF, reportPDF, resultFlag } from '../src/services/pdf.js'

test('seed includes every requested record count and consistent relationships', () => {
  const data = createSeed()
  for (const [key, count] of Object.entries({
    labs: 5,
    branches: 8,
    patients: 100,
    tests: 20,
    bookings: 50,
    samples: 50,
    reports: 40,
    invoices: 30,
    doctors: 15,
    staff: 10,
  })) {
    assert.equal(data[key].length, count, key)
    assert.equal(new Set(data[key].map((r) => r.id)).size, count, `${key} has unique IDs`)
  }
  assert.deepEqual(validateRelationships(data), [])
  for (const b of data.bookings) assert.equal(b.total, b.subtotal - b.discount + b.tax)
  for (const i of data.invoices) {
    assert.equal(
      i.lineItems.reduce((sum, item) => sum + item.price, 0),
      i.subtotal,
    )
    assert.ok(i.paid >= 0 && i.paid <= i.total)
  }
})
test('discount and illustrative tax calculations clamp invalid discounts', () => {
  const tests = [
    { id: 'a', price: 450 },
    { id: 'b', price: 550 },
  ]
  assert.deepEqual(bookingTotal(['a', 'b'], tests, 100, 18), {
    subtotal: 1000,
    discount: 100,
    tax: 162,
    total: 1062,
  })
  assert.equal(bookingTotal(['a'], tests, 999).total, 0)
  assert.equal(bookingTotal(['a'], tests, -10).total, 450)
})
test('deletions preserve linked records and allow unlinked patients', () => {
  const data = createSeed()
  assert.throws(() => deleteEntity(data, 'patients', 'PT-1001'), /linked/)
  assert.throws(() => deleteEntity(data, 'tests', 'TST-1001'), /linked/)
  assert.throws(() => deleteEntity(data, 'labs', 'LAB-1001'), /linked/)
  const next = deleteEntity(data, 'patients', 'PT-1100')
  assert.equal(next.patients.length, 99)
  assert.deepEqual(validateRelationships(next), [])
})
test('sample stages stay ordered and update the associated booking', () => {
  let data = createSeed()
  const sample = data.samples.find((s) => s.status === 'Pending Collection')
  assert.throws(() => updateSample(data, sample.id, 'Completed'), /in order/)
  for (const stage of ['Collected', 'Received', 'Processing', 'Completed'])
    data = updateSample(data, sample.id, stage)
  assert.equal(data.samples.find((s) => s.id === sample.id).history.length, 5)
  assert.equal(data.bookings.find((b) => b.id === sample.bookingId).status, 'Completed')
  assert.throws(() => updateSample(data, sample.id, 'Rejected'), /final status/)
  assert.deepEqual(validateRelationships(data), [])
})
test('custom and preset date ranges respect both boundaries', () => {
  const range = getDateRange('Custom Range', { start: '2026-12-01', end: '2026-12-02' })
  assert.ok(inRange('2026-12-02T10:00:00', range))
  assert.ok(!inRange('2026-11-30', range))
  assert.ok(!inRange('2026-12-03', range))
  assert.deepEqual(getDateRange('All time'), { start: '', end: '' })
})
test('illustrative result flags distinguish missing, invalid and out-of-range values', () => {
  const p = { min: 12, max: 16, criticalMin: 8, criticalMax: 25, resultType: 'Numeric' }
  assert.equal(resultFlag({ ...p, value: '' }), '')
  assert.equal(resultFlag({ ...p, value: 'nonsense' }), 'Invalid value')
  assert.equal(resultFlag({ ...p, value: 14 }), 'Within demo range')
  assert.equal(resultFlag({ ...p, value: 17 }), 'High (demo)')
  assert.equal(resultFlag({ ...p, value: 5 }), 'Critical (demo)')
})
test('generated report and invoice PDFs include mandatory demo labels', async () => {
  const data = createSeed()
  const report = await reportPDF(data, data.reports[0])
  const invoice = await invoicePDF(data, data.invoices[0])
  for (const doc of [report, invoice]) {
    const output = doc.output()
    assert.ok(output.startsWith('%PDF-'))
    assert.ok(output.includes('DEMO DATA - NOT VALID FOR MEDICAL DIAGNOSIS'))
    assert.ok(output.includes('Fictional records'))
  }
})
