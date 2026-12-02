import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Wallet, CreditCard, Clock3, IndianRupee, Plus, Download, Printer, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../../context/AppContext.jsx'
import {
  Button,
  DataTable,
  DetailGrid,
  FormField,
  Modal,
  PageHeading,
  PersonCell,
  Select,
  StatCard,
  StatusBadge,
  useDateFilter,
} from '../../components/common/UI.jsx'
import { bookingTotal, dateLabel, inRange, money, nextId, today } from '../../utils/format.js'
import { deliverPDF, invoicePDF } from '../../services/pdf.js'

function InvoiceForm({ record, onClose }) {
  const { data, mutate, log } = useApp()
  const [patientId, setPatientId] = useState(record.patientId || '')
  const [bookingId, setBookingId] = useState(record.bookingId || '')
  const [testIds, setTestIds] = useState(record.testIds || [])
  const [discount, setDiscount] = useState(record.discount || 0)
  const [gst, setGst] = useState(record.gst || 0)
  const [paid, setPaid] = useState(record.paid || 0)
  const [method, setMethod] = useState(record.paymentMethod || 'UPI')
  const capturedTests = record.lineItems?.length ? record.lineItems : data.tests
  const totals = bookingTotal(testIds, capturedTests, discount, gst)
  const eligible = data.bookings.filter(
    (b) =>
      b.patientId === patientId &&
      b.status !== 'Cancelled' &&
      (b.id === record.bookingId || !data.invoices.some((i) => i.bookingId === b.id)),
  )
  const load = (id) => {
    setBookingId(id)
    const booking = data.bookings.find((b) => b.id === id)
    setTestIds(booking?.testIds || [])
    setDiscount(booking?.discount || 0)
  }
  const submit = (e) => {
    e.preventDefault()
    if (!patientId || !testIds.length) return toast.error('Choose a patient and at least one test.')
    if (Number(discount) > totals.subtotal || Number(paid) > totals.total)
      return toast.error('Discount or payment exceeds the invoice amount.')
    const success = mutate((d) => {
      const status =
        Number(paid) >= totals.total ? 'Paid' : Number(paid) > 0 ? 'Partial' : 'Pending'
      const newBookingId = bookingId || nextId('BK', d.bookings)
      const lineItems = testIds.map((id) => {
        const test = capturedTests.find((t) => t.id === id)
        return { id, name: test.name, price: test.price }
      })
      const invoice = {
        ...record,
        id: record.id || nextId('INV', d.invoices),
        patientId,
        bookingId: newBookingId,
        testIds,
        ...totals,
        gst: Number(gst),
        paid: Number(paid),
        paymentMethod: method,
        status,
        lineItems,
        date: record.date || today(),
      }
      let bookings = d.bookings.map((b) =>
        b.id === newBookingId ? { ...b, ...totals, gst: Number(gst), paymentStatus: status } : b,
      )
      let samples = d.samples
      if (!bookingId) {
        bookings = [
          {
            id: newBookingId,
            patientId,
            doctorId: '',
            testIds,
            ...totals,
            gst: Number(gst),
            date: today(),
            collectionDate: today(),
            collectionTime: '09:00',
            collectionType: 'In laboratory',
            paymentStatus: status,
            status: 'Booked',
            notes: 'Created from a demo invoice.',
          },
          ...bookings,
        ]
        samples = [
          {
            id: nextId('SMP', d.samples),
            bookingId: newBookingId,
            patientId,
            sampleType: d.tests.find((t) => t.id === testIds[0]).sampleType,
            barcode: `PL${Date.now().toString().slice(-10)}`,
            date: today(),
            time: '09:00',
            collectedBy: 'EMP-1006',
            status: 'Pending Collection',
            history: [
              { status: 'Pending Collection', date: new Date().toISOString(), by: 'Demo billing' },
            ],
          },
          ...samples,
        ]
      }
      return {
        ...d,
        bookings,
        samples,
        invoices: record.id
          ? d.invoices.map((i) => (i.id === record.id ? invoice : i))
          : [invoice, ...d.invoices],
      }
    }, 'Invoice saved and balance updated')
    if (success) {
      log(record.id ? `${record.id} invoice updated` : 'New demo invoice generated', 'payment')
      onClose()
    }
  }
  return (
    <Modal
      title={record.id ? `Update ${record.id}` : 'Generate a demo invoice'}
      description="Clear billing, from the first test to the final balance."
      onClose={onClose}
      wide
    >
      <form onSubmit={submit}>
        <div className="form-grid">
          <FormField label="Patient">
            <Select
              required
              label="Invoice patient"
              value={patientId}
              disabled={!!record.id}
              onChange={(id) => {
                setPatientId(id)
                setBookingId('')
                setTestIds([])
              }}
              options={[
                { value: '', label: 'Choose a patient' },
                ...data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` })),
              ]}
            />
          </FormField>
          <FormField label="Booking">
            <Select
              label="Invoice booking"
              value={bookingId}
              disabled={!!record.id}
              onChange={load}
              options={[
                { value: '', label: 'New tests / create booking' },
                ...eligible.map((b) => ({ value: b.id, label: `${b.id} · ${dateLabel(b.date)}` })),
              ]}
            />
          </FormField>
        </div>
        <h3 className="section-label">Tests & charges</h3>
        <div className="test-picker invoice-test-picker">
          {data.tests
            .filter((t) => t.status === 'Active' || testIds.includes(t.id))
            .map((t) => (
              <label className={testIds.includes(t.id) ? 'test-selected' : ''} key={t.id}>
                <input
                  disabled={!!bookingId || !!record.id}
                  type="checkbox"
                  checked={testIds.includes(t.id)}
                  onChange={(e) =>
                    setTestIds(
                      e.target.checked ? [...testIds, t.id] : testIds.filter((id) => id !== t.id),
                    )
                  }
                />
                <span>
                  <strong>{t.name}</strong>
                  <small>{t.category}</small>
                </span>
                <b>{money(capturedTests.find((item) => item.id === t.id)?.price ?? t.price)}</b>
              </label>
            ))}
        </div>
        <div className="form-grid">
          <FormField label="Discount (₹)">
            <input
              aria-label="Invoice discount"
              type="number"
              min="0"
              max={totals.subtotal}
              required
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </FormField>
          <FormField label="Demo GST (%)" hint="Illustrative only. Default 0%; not tax advice.">
            <input
              aria-label="Demo GST percentage"
              type="number"
              min="0"
              max="28"
              step="0.1"
              required
              value={gst}
              onChange={(e) => setGst(e.target.value)}
            />
          </FormField>
          <FormField label="Amount received (₹)">
            <input
              aria-label="Amount received"
              type="number"
              min="0"
              max={totals.total}
              required
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
            />
          </FormField>
          <FormField label="Payment method">
            <Select
              label="Payment method"
              value={method}
              onChange={setMethod}
              options={['Cash', 'UPI', 'Card', 'Bank Transfer']}
            />
          </FormField>
        </div>
        <div className="booking-totals">
          <div>
            <span>Subtotal</span>
            <strong>{money(totals.subtotal)}</strong>
          </div>
          <div>
            <span>Discount</span>
            <strong>− {money(totals.discount)}</strong>
          </div>
          <div>
            <span>Demo GST</span>
            <strong>{money(totals.tax)}</strong>
          </div>
          <div className="total-line">
            <span>Final amount</span>
            <strong>{money(totals.total)}</strong>
          </div>
          <div>
            <span>Balance due</span>
            <strong>{money(totals.total - Number(paid))}</strong>
          </div>
        </div>
        <div className="form-footer">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save invoice</Button>
        </div>
      </form>
    </Modal>
  )
}
export default function Billing() {
  const { data, remove } = useApp()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(params.has('new') ? {} : null)
  const [status, setStatus] = useState('All statuses')
  const { range, control } = useDateFilter('All time')
  const selected = data.invoices.find((i) => i.id === params.get('view'))
  const close = () => {
    setEditing(null)
    setParams({})
  }
  const pdf = (invoice, print = false) =>
    toast.promise(
      deliverPDF(() => invoicePDF(data, invoice), invoice.id, print),
      {
        loading: 'Preparing demo invoice…',
        success: print ? 'Print dialog prepared' : 'Invoice PDF downloaded',
        error: 'Unable to generate PDF. Please try again.',
      },
    )
  const columns = [
    {
      key: 'id',
      label: 'Invoice',
      render: (i) => (
        <button className="text-button" onClick={() => setParams({ view: i.id })}>
          {i.id}
        </button>
      ),
    },
    {
      key: 'patientId',
      label: 'Patient',
      render: (i) => (
        <PersonCell
          name={data.patients.find((p) => p.id === i.patientId)?.name}
          subtitle={i.bookingId}
        />
      ),
      export: (i) => data.patients.find((p) => p.id === i.patientId)?.name,
    },
    { key: 'date', label: 'Date', render: (i) => dateLabel(i.date) },
    { key: 'paymentMethod', label: 'Payment method' },
    {
      key: 'total',
      label: 'Total',
      render: (i) => <strong className="amount">{money(i.total)}</strong>,
    },
    { key: 'paid', label: 'Received', render: (i) => money(i.paid) },
    {
      key: 'balance',
      label: 'Balance',
      render: (i) => (
        <span className={i.total > i.paid ? 'balance-due' : 'muted'}>
          {money(i.total - i.paid)}
        </span>
      ),
      export: (i) => i.total - i.paid,
    },
    { key: 'status', label: 'Status', render: (i) => <StatusBadge status={i.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (i) => (
        <div className="row-actions">
          <button
            className="icon-btn"
            aria-label={`View ${i.id}`}
            onClick={() => setParams({ view: i.id })}
          >
            <Eye size={16} />
          </button>
          <button className="icon-btn" aria-label={`Download ${i.id}`} onClick={() => pdf(i)}>
            <Download size={16} />
          </button>
          <Button variant="subtle" onClick={() => setEditing(i)}>
            Record payment
          </Button>
        </div>
      ),
    },
  ]
  const month = today().slice(0, 7)
  return (
    <>
      <PageHeading
        eyebrow="KEEP YOUR NUMBERS IN GOOD HEALTH"
        title="Billing & payments"
        description="Simple invoices. Clear collections. Nothing left to guess."
      >
        <Button icon={Plus} onClick={() => setEditing({})}>
          Generate invoice
        </Button>
      </PageHeading>
      <div className="stats-grid module-stats">
        <StatCard
          label="Today’s collection"
          value={money(
            data.invoices.filter((i) => i.date === today()).reduce((s, i) => s + i.paid, 0),
          )}
          icon={Wallet}
        />
        <StatCard
          label="Monthly collection"
          value={money(
            data.invoices.filter((i) => i.date.startsWith(month)).reduce((s, i) => s + i.paid, 0),
          )}
          icon={IndianRupee}
          color="teal"
        />
        <StatCard
          label="Pending dues"
          value={money(data.invoices.reduce((s, i) => s + i.total - i.paid, 0))}
          icon={Clock3}
          color="orange"
        />
        <StatCard
          label="Fully paid invoices"
          value={data.invoices.filter((i) => i.status === 'Paid').length}
          icon={CreditCard}
          color="purple"
        />
      </div>
      <DataTable
        title="Invoice register"
        columns={columns}
        rows={data.invoices.filter(
          (i) => (status === 'All statuses' || i.status === status) && inRange(i.date, range),
        )}
        filename="plabs-invoices"
        searchPlaceholder="Search invoice or patient…"
        toolbar={
          <>
            <Select
              label="Payment status"
              options={['All statuses', 'Paid', 'Partial', 'Pending']}
              value={status}
              onChange={setStatus}
            />
            {control}
          </>
        }
      />
      {editing && <InvoiceForm record={editing} onClose={close} />}
      {selected && !editing && (
        <Modal
          title={`Invoice ${selected.id}`}
          description="Demo invoice · No real payment processing"
          onClose={close}
          wide
        >
          <div className="report-demo-stamp">
            DEMO INVOICE · FICTIONAL DATA · NOT A VALID PAYMENT DOCUMENT
          </div>
          <DetailGrid
            items={[
              ['Patient', data.patients.find((p) => p.id === selected.patientId)?.name],
              ['Booking', selected.bookingId],
              ['Invoice date', dateLabel(selected.date)],
              ['Method', selected.paymentMethod],
              ['Subtotal', money(selected.subtotal)],
              ['Discount', money(selected.discount)],
              [`Demo GST (${selected.gst}%)`, money(selected.tax)],
              ['Final amount', money(selected.total)],
              ['Received', money(selected.paid)],
              ['Balance', money(selected.total - selected.paid)],
              ['Status', <StatusBadge key="status" status={selected.status} />],
            ]}
          />
          <div className="modal-inline-actions">
            <Button onClick={() => setEditing(selected)}>Record payment / edit</Button>
            <Button variant="secondary" icon={Download} onClick={() => pdf(selected)}>
              Download PDF
            </Button>
            <Button variant="secondary" icon={Printer} onClick={() => pdf(selected, true)}>
              Print invoice
            </Button>
            {selected.paid === 0 && (
              <Button
                variant="danger"
                onClick={() => {
                  remove('invoices', selected)
                  close()
                }}
              >
                Delete invoice
              </Button>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
