export const STORAGE_KEY = 'plabs.demo.v1'
export const SESSION_KEY = 'plabs.session.v1'
export const SAMPLE_STAGES = [
  'Pending Collection',
  'Collected',
  'Received',
  'Processing',
  'Completed',
  'Rejected',
]

export function updateSample(data, sampleId, status, actor = 'Demo operator') {
  const sample = data.samples.find((s) => s.id === sampleId)
  if (!sample) throw new Error('Sample was not found.')
  if (sample.status === status) return data
  const from = SAMPLE_STAGES.indexOf(sample.status)
  const to = SAMPLE_STAGES.indexOf(status)
  if (sample.status === 'Rejected' || sample.status === 'Completed')
    throw new Error('This sample has reached its final status.')
  if (status !== 'Rejected' && to !== from + 1)
    throw new Error('Move the sample through each collection stage in order.')
  const history = [...sample.history, { status, date: new Date().toISOString(), by: actor }]
  const bookingStatus = {
    Collected: 'Sample Collected',
    Received: 'Sample Collected',
    Processing: 'Processing',
    Completed: 'Completed',
    Rejected: 'Cancelled',
  }[status]
  return {
    ...data,
    samples: data.samples.map((s) => (s.id === sampleId ? { ...s, status, history } : s)),
    bookings: data.bookings.map((b) =>
      b.id === sample.bookingId ? { ...b, status: bookingStatus || b.status } : b,
    ),
  }
}

export function deleteEntity(data, collection, id) {
  const references = {
    patients: [
      ['bookings', 'patientId'],
      ['invoices', 'patientId'],
      ['reports', 'patientId'],
      ['referrals', 'patientId'],
    ],
    tests: [
      ['bookings', 'testIds'],
      ['invoices', 'testIds'],
    ],
    bookings: [
      ['samples', 'bookingId'],
      ['reports', 'bookingId'],
      ['invoices', 'bookingId'],
      ['referrals', 'bookingId'],
    ],
    labs: [
      ['branches', 'labId'],
      ['subscriptions', 'labId'],
      ['payments', 'labId'],
      ['users', 'labId'],
      ['tickets', 'labId'],
    ],
    doctors: [
      ['bookings', 'doctorId'],
      ['patients', 'doctorId'],
      ['referrals', 'doctorId'],
    ],
    staff: [
      ['samples', 'collectedBy'],
      ['reports', 'pathologistId'],
    ],
    plans: [
      ['subscriptions', 'plan'],
      ['labs', 'plan'],
      ['payments', 'plan'],
    ],
  }
  const target = data[collection].find((r) => r.id === id)
  for (const [table, field] of references[collection] || []) {
    const value = collection === 'plans' ? target?.name : id
    if (
      data[table].some((r) =>
        Array.isArray(r[field]) ? r[field].includes(value) : r[field] === value,
      )
    )
      throw new Error(
        `This record is linked to ${table}. Remove its dependent records first, or set it inactive.`,
      )
  }
  return { ...data, [collection]: data[collection].filter((r) => r.id !== id) }
}

export function validateRelationships(data) {
  const errors = []
  const has = (table, id) => data[table].some((r) => r.id === id)
  for (const b of data.bookings) {
    if (!has('patients', b.patientId)) errors.push(`${b.id}: missing patient`)
    if (b.doctorId && !has('doctors', b.doctorId)) errors.push(`${b.id}: missing doctor`)
    if (b.testIds.some((id) => !has('tests', id))) errors.push(`${b.id}: missing test`)
  }
  for (const key of ['samples', 'reports', 'invoices', 'referrals'])
    for (const row of data[key]) {
      if (!has('patients', row.patientId)) errors.push(`${row.id}: missing patient`)
      if (!has('bookings', row.bookingId)) errors.push(`${row.id}: missing booking`)
      if (
        has('bookings', row.bookingId) &&
        data.bookings.find((b) => b.id === row.bookingId).patientId !== row.patientId
      )
        errors.push(`${row.id}: patient does not match booking`)
      if (key === 'reports' && !has('samples', row.sampleId))
        errors.push(`${row.id}: missing sample`)
    }
  for (const key of ['branches', 'subscriptions', 'payments', 'users', 'tickets'])
    for (const row of data[key])
      if (!has('labs', row.labId)) errors.push(`${row.id}: missing laboratory`)
  return errors
}
