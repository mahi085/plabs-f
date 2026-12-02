import { dateLabel, ageFromDOB, downloadBlob } from '../utils/format.js'

export function resultFlag(parameter) {
  if (parameter.value === '' || parameter.value == null) return ''
  if (parameter.resultType === 'Text')
    return String(parameter.value).toLowerCase() === String(parameter.normal || '').toLowerCase()
      ? 'Within demo range'
      : 'Review (demo)'
  const value = Number(parameter.value)
  if (!Number.isFinite(value)) return 'Invalid value'
  if (value < Number(parameter.criticalMin) || value > Number(parameter.criticalMax))
    return 'Critical (demo)'
  if (value < Number(parameter.min)) return 'Low (demo)'
  if (value > Number(parameter.max)) return 'High (demo)'
  return 'Within demo range'
}
const currency = (amount) => `INR ${Number(amount || 0).toLocaleString('en-IN')}`
async function createDocument(data, title, id) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const doc = new jsPDF()
  const settings = data.settings
  doc.setFillColor(16, 42, 67)
  doc.rect(0, 0, 210, 42, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(23)
  doc.setFont('helvetica', 'bold')
  doc.text(settings.name, 16, 17)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text(doc.splitTextToSize(settings.address, 175), 16, 24)
  doc.text(`${settings.phone}  |  ${settings.email}`, 16, 34)
  doc.setTextColor(185, 72, 38)
  doc.setFillColor(255, 244, 232)
  doc.rect(12, 47, 186, 11, 'F')
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('DEMO DATA - NOT VALID FOR MEDICAL DIAGNOSIS', 105, 54, { align: 'center' })
  doc.setTextColor(16, 42, 67)
  doc.setFontSize(16)
  doc.text(title, 16, 70)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(id, 194, 70, { align: 'right' })
  return { doc, autoTable }
}
function finish(doc) {
  const count = doc.internal.getNumberOfPages()
  for (let i = 1; i <= count; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(135, 68, 45)
    doc.text(
      'DEMO DATA - Fictional records. Not valid for medical diagnosis or payment.',
      105,
      285,
      { align: 'center' },
    )
    doc.setTextColor(120)
    doc.text(`Plabs frontend demo  |  Page ${i} of ${count}`, 105, 291, { align: 'center' })
  }
  return doc
}
export async function reportPDF(data, report) {
  const { doc, autoTable } = await createDocument(data, 'Laboratory Test Report', report.id)
  const patient = data.patients.find((p) => p.id === report.patientId)
  const sample = data.samples.find((s) => s.id === report.sampleId)
  const signatory = data.staff.find((s) => s.id === report.pathologistId)
  autoTable(doc, {
    startY: 77,
    theme: 'plain',
    body: [
      ['Patient', patient?.name || '', 'Patient ID', report.patientId],
      [
        'Age / gender',
        `${ageFromDOB(patient?.dob)} years / ${patient?.gender}`,
        'Booking ID',
        report.bookingId,
      ],
      ['Sample ID', report.sampleId, 'Collected', dateLabel(sample?.date)],
      ['Reported', dateLabel(report.date), 'Status', report.status],
    ],
    styles: { fontSize: 9, cellPadding: 3, textColor: [45, 62, 81] },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 28 },
      2: { fontStyle: 'bold', cellWidth: 28 },
    },
    margin: { left: 16, right: 16 },
  })
  const rows = report.results.map((p) => [
    data.tests.find((t) => t.id === p.testId)?.name || '',
    p.name,
    String(p.value ?? ''),
    p.unit || '',
    p.resultType === 'Text' ? p.normal : `${p.min} - ${p.max}`,
    resultFlag(p),
  ])
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [['Test', 'Parameter', 'Result', 'Unit', 'Illustrative range', 'Demo flag']],
    body: rows,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [23, 107, 135] },
    alternateRowStyles: { fillColor: [245, 248, 252] },
    margin: { left: 16, right: 16, bottom: 35 },
    didParseCell: (cell) => {
      if (
        cell.section === 'body' &&
        cell.column.index === 5 &&
        cell.cell.raw !== 'Within demo range'
      )
        cell.cell.styles.textColor = [190, 72, 38]
    },
  })
  let y = doc.lastAutoTable.finalY + 10
  const notes = [
    `Observations: ${report.observations || 'None recorded'}`,
    `Remarks: ${report.remarks || 'DEMO DATA'}`,
    data.settings.reportFooter || 'DEMO DATA',
    'All reference and critical ranges are illustrative only.',
  ]
  for (const note of notes) {
    const lines = doc.splitTextToSize(note.replaceAll('—', '-'), 175)
    if (y + lines.length * 5 > 240) {
      doc.addPage()
      y = 20
    }
    doc.setFontSize(9)
    doc.setTextColor(70)
    doc.text(lines, 16, y)
    y += lines.length * 5 + 5
  }
  if (y > 225) {
    doc.addPage()
    y = 25
  }
  doc.setDrawColor(210)
  doc.rect(16, y, 28, 28)
  doc.setFontSize(6)
  doc.text(['DEMO QR', 'VERIFICATION', 'PLACEHOLDER'], 30, y + 10, { align: 'center' })
  doc.setFontSize(9)
  doc.text(
    [
      'Authorized signatory (demo)',
      ['Approved', 'Delivered'].includes(report.status)
        ? signatory?.name || 'Demo pathologist'
        : 'NOT APPROVED',
      'No real digital signature',
    ],
    190,
    y + 10,
    { align: 'right' },
  )
  return finish(doc)
}
export async function invoicePDF(data, invoice, platform = false) {
  const { doc, autoTable } = await createDocument(
    data,
    platform ? 'Platform Demo Invoice' : 'Demo Invoice',
    invoice.id,
  )
  const person = platform
    ? data.labs.find((l) => l.id === invoice.labId)
    : data.patients.find((p) => p.id === invoice.patientId)
  autoTable(doc, {
    startY: 78,
    theme: 'plain',
    body: [
      ['Billed to', person?.name || '', 'Invoice date', dateLabel(invoice.date)],
      [
        'Reference',
        invoice.bookingId || invoice.invoiceId || '',
        'Payment method',
        invoice.paymentMethod,
      ],
      ['Payment status', invoice.status, 'Contact', person?.phone || ''],
    ],
    styles: { fontSize: 9, cellPadding: 3 },
    margin: { left: 16, right: 16 },
  })
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 10,
    head: [['Description', 'Quantity', 'Amount (INR)']],
    body: platform
      ? [[`${invoice.plan} plan subscription`, '1', currency(invoice.amount)]]
      : invoice.testIds.map((id) => {
          const t =
            invoice.lineItems?.find((t) => t.id === id) || data.tests.find((t) => t.id === id)
          return [t?.name || id, '1', currency(t?.price)]
        }),
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [23, 107, 135] },
    margin: { left: 16, right: 16, bottom: 35 },
  })
  const total = invoice.total ?? invoice.amount
  const paid = invoice.paid ?? (invoice.status === 'Paid' ? total : 0)
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    theme: 'plain',
    body: [
      ['Subtotal', currency(invoice.subtotal ?? total)],
      ['Discount', currency(invoice.discount)],
      [`Demo GST (${invoice.gst || 0}%)`, currency(invoice.tax)],
      ['Final total', currency(total)],
      ['Paid', currency(paid)],
      ['Balance due', currency(total - paid)],
    ],
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: { 1: { halign: 'right' } },
    margin: { left: 112, right: 16 },
  })
  return finish(doc)
}
export async function deliverPDF(create, filename, print = false) {
  const doc = await create()
  const blob = doc.output('blob')
  if (!print) {
    downloadBlob(blob, `${filename}.pdf`)
    return
  }
  const url = URL.createObjectURL(blob)
  const frame = document.createElement('iframe')
  frame.className = 'pdf-print-frame'
  frame.title = 'Print demo document'
  frame.src = url
  frame.onload = () => {
    setTimeout(() => {
      frame.contentWindow?.focus()
      frame.contentWindow?.print()
    }, 300)
  }
  document.body.append(frame)
  setTimeout(() => {
    frame.remove()
    URL.revokeObjectURL(url)
  }, 60000)
}
