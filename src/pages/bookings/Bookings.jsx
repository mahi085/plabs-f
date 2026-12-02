import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { CalendarDays, Plus, CheckCheck, Clock3, Wallet, Search, Info } from 'lucide-react'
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
  SectionLabel,
  Select,
  StatCard,
  StatusBadge,
  useDateFilter,
} from '../../components/common/UI.jsx'
import RowActions from '../../components/common/RowActions.jsx'
import { bookingTotal, dateLabel, inRange, money, nextId, today } from '../../utils/format.js'

export function BookingForm({ record = {}, onClose }) {
  const { data, mutate, log } = useApp()
  const [testIds, setTestIds] = useState(record.testIds || [])
  const [testSearch, setTestSearch] = useState('')
  const [invoice, setInvoice] = useState(true)
  const locked =
    !!record.id &&
    (data.reports.some((r) => r.bookingId === record.id) ||
      data.invoices.some((r) => r.bookingId === record.id))
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    defaultValues: {
      patientId: '',
      doctorId: '',
      discount: 0,
      collectionDate: today(),
      collectionTime: '09:00',
      collectionType: 'In laboratory',
      paymentStatus: 'Pending',
      paymentMethod: 'UPI',
      ...record,
    },
  })
  const discount = useWatch({ control, name: 'discount' })
  const totals = locked
    ? {
        subtotal: record.subtotal,
        discount: record.discount,
        tax: record.tax || 0,
        total: record.total,
      }
    : bookingTotal(testIds, data.tests, discount)
  const saveBooking = (values) => {
    if (!testIds.length) return toast.error('Select at least one test for this booking.')
    if (Number(values.discount) > totals.subtotal)
      return toast.error('Discount cannot exceed the subtotal.')
    const success = mutate(
      (d) => {
        const booking = {
          ...record,
          ...values,
          patientId: locked ? record.patientId : values.patientId,
          paymentStatus: locked ? record.paymentStatus : values.paymentStatus,
          testIds,
          ...totals,
          status: record.status || 'Booked',
          id: record.id || nextId('BK', d.bookings),
          date: record.date || today(),
          gst: record.gst || 0,
        }
        if (record.id)
          return {
            ...d,
            bookings: d.bookings.map((b) => (b.id === record.id ? booking : b)),
            samples: d.samples.map((s) =>
              s.bookingId === record.id
                ? {
                    ...s,
                    patientId: booking.patientId,
                    date: values.collectionDate,
                    time: values.collectionTime,
                    sampleType: d.tests.find((t) => t.id === testIds[0]).sampleType,
                  }
                : s,
            ),
          }
        const sample = {
          id: nextId('SMP', d.samples),
          bookingId: booking.id,
          patientId: booking.patientId,
          sampleType: d.tests.find((t) => t.id === testIds[0]).sampleType,
          barcode: `PL${Date.now().toString().slice(-10)}`,
          date: booking.collectionDate,
          time: booking.collectionTime,
          collectedBy: 'EMP-1006',
          status: 'Pending Collection',
          history: [
            { status: 'Pending Collection', date: new Date().toISOString(), by: 'Demo reception' },
          ],
        }
        const bill = {
          id: nextId('INV', d.invoices),
          bookingId: booking.id,
          patientId: booking.patientId,
          testIds,
          lineItems: testIds.map((id) => {
            const t = d.tests.find((t) => t.id === id)
            return { id, name: t.name, price: t.price }
          }),
          ...totals,
          gst: 0,
          paid:
            values.paymentStatus === 'Paid'
              ? totals.total
              : values.paymentStatus === 'Partial'
                ? Math.floor(totals.total / 2)
                : 0,
          paymentMethod: values.paymentMethod,
          status: values.paymentStatus,
          date: booking.date,
        }
        return {
          ...d,
          bookings: [booking, ...d.bookings],
          samples: [sample, ...d.samples],
          invoices: invoice ? [bill, ...d.invoices] : d.invoices,
        }
      },
      record.id ? 'Booking updated' : 'Booking created and sample tracking started',
    )
    if (success) {
      log(record.id ? `${record.id} booking updated` : 'New test booking created', 'booking')
      onClose()
    }
  }
  return (
    <Modal
      title={record.id ? 'Edit booking' : 'Let’s book a test'}
      description="Connect a patient with the care they need."
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit(saveBooking)}>
        <div className="form-grid">
          <SectionLabel>Patient & referral</SectionLabel>
          <FormField
            label="Patient"
            name="patientId"
            required
            register={register}
            errors={errors}
            disabled={locked}
            options={[
              { value: '', label: 'Choose a patient' },
              ...data.patients
                .filter((p) => p.status === 'Active' || p.id === record.patientId)
                .map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` })),
            ]}
          />
          <FormField
            label="Referring doctor"
            name="doctorId"
            register={register}
            options={[
              { value: '', label: 'Self / no referral' },
              ...data.doctors.map((d) => ({ value: d.id, label: d.name })),
            ]}
          />
          <SectionLabel>Select tests</SectionLabel>
        </div>
        {locked && (
          <div className="info-banner">
            <Info size={17} />
            Patient, tests and pricing are locked because this booking has a report or invoice.
          </div>
        )}
        <div className="search-input test-search">
          <Search size={16} />
          <input
            aria-label="Search available tests"
            placeholder="Find a test or profile…"
            value={testSearch}
            onChange={(e) => setTestSearch(e.target.value)}
          />
        </div>
        <div className="test-picker">
          {data.tests
            .filter(
              (t) =>
                (t.status === 'Active' || testIds.includes(t.id)) &&
                t.name.toLowerCase().includes(testSearch.toLowerCase()),
            )
            .map((t) => (
              <label className={testIds.includes(t.id) ? 'test-selected' : ''} key={t.id}>
                <input
                  disabled={locked}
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
                  <small>
                    {t.sampleType} · {t.turnaround} hrs
                  </small>
                </span>
                <b>{money(t.price)}</b>
              </label>
            ))}
        </div>
        <div className="form-grid">
          <SectionLabel>Collection & payment</SectionLabel>
          <FormField
            label="Collection date"
            name="collectionDate"
            type="date"
            required
            register={register}
            errors={errors}
          />
          <FormField
            label="Collection time"
            name="collectionTime"
            type="time"
            required
            register={register}
            errors={errors}
          />
          <FormField
            label="Collection type"
            name="collectionType"
            register={register}
            options={['In laboratory', 'Home collection', 'Collection centre']}
          />
          <FormField
            label="Discount (₹)"
            name="discount"
            type="number"
            max={totals.subtotal}
            min={0}
            readOnly={locked}
            register={register}
            errors={errors}
          />
          <FormField
            label="Payment status"
            name="paymentStatus"
            register={register}
            disabled={locked}
            options={['Pending', 'Paid', 'Partial']}
          />
          <FormField
            label="Payment method"
            name="paymentMethod"
            register={register}
            options={['UPI', 'Cash', 'Card', 'Bank Transfer']}
          />
          <FormField
            label="Notes"
            name="notes"
            type="textarea"
            register={register}
            className="span-2"
          />
        </div>
        {!record.id && (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={invoice}
              onChange={(e) => setInvoice(e.target.checked)}
            />
            Generate a linked demo invoice
            <small>Partial payments start at 50%; adjust the received amount in Billing.</small>
          </label>
        )}
        <div className="booking-totals">
          <div>
            <span>Subtotal ({testIds.length} tests)</span>
            <strong>{money(totals.subtotal)}</strong>
          </div>
          <div>
            <span>Discount</span>
            <strong>− {money(totals.discount)}</strong>
          </div>
          <div className="total-line">
            <span>Total amount</span>
            <strong>{money(totals.total)}</strong>
          </div>
        </div>
        <div className="form-footer">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{record.id ? 'Save booking' : 'Create booking'}</Button>
        </div>
      </form>
    </Modal>
  )
}
export default function Bookings() {
  const { data, remove, mutate, confirm, log } = useApp()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(params.has('new') ? {} : null)
  const [status, setStatus] = useState('All statuses')
  const { range, control } = useDateFilter('All time')
  const selected = data.bookings.find((b) => b.id === params.get('view'))
  const close = () => {
    setEditing(null)
    setParams({})
  }
  const cancel = async (b) => {
    if (
      !(await confirm({
        title: 'Cancel this booking?',
        message: 'The pending sample will also be marked rejected. This is a local demo action.',
        danger: false,
      }))
    )
      return
    if (
      mutate(
        (d) => ({
          ...d,
          bookings: d.bookings.map((row) =>
            row.id === b.id ? { ...row, status: 'Cancelled' } : row,
          ),
          samples: d.samples.map((s) =>
            s.bookingId === b.id
              ? {
                  ...s,
                  status: 'Rejected',
                  rejectionReason: 'Booking cancelled',
                  history: [
                    ...s.history,
                    { status: 'Rejected', date: new Date().toISOString(), by: 'Demo reception' },
                  ],
                }
              : s,
          ),
        }),
        'Booking cancelled',
      )
    )
      log(`${b.id} cancelled`, 'booking')
  }
  const columns = [
    {
      key: 'id',
      label: 'Booking',
      render: (b) => (
        <button className="text-button" onClick={() => setParams({ view: b.id })}>
          {b.id}
        </button>
      ),
    },
    {
      key: 'patientId',
      label: 'Patient',
      render: (b) => (
        <PersonCell
          name={data.patients.find((p) => p.id === b.patientId)?.name}
          subtitle={b.patientId}
        />
      ),
      export: (b) => data.patients.find((p) => p.id === b.patientId)?.name,
    },
    {
      key: 'testIds',
      label: 'Tests',
      render: (b) => (
        <span className="test-cell">
          {data.tests.find((t) => t.id === b.testIds[0])?.name}
          {b.testIds.length > 1 && <small>+{b.testIds.length - 1} more</small>}
        </span>
      ),
      export: (b) => b.testIds.map((id) => data.tests.find((t) => t.id === id)?.name).join('; '),
    },
    {
      key: 'collectionDate',
      label: 'Collection',
      render: (b) => (
        <span>
          {dateLabel(b.collectionDate)}
          <small className="cell-secondary">
            {b.collectionTime} · {b.collectionType}
          </small>
        </span>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      render: (b) => <strong className="amount">{money(b.total)}</strong>,
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      render: (b) => <StatusBadge status={b.paymentStatus} />,
    },
    { key: 'status', label: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (b) => (
        <RowActions
          label={b.id}
          onView={() => setParams({ view: b.id })}
          onEdit={b.status !== 'Cancelled' ? () => setEditing(b) : undefined}
          onDelete={() => remove('bookings', b)}
        />
      ),
    },
  ]
  return (
    <>
      <PageHeading
        eyebrow="FROM APPOINTMENT TO ANSWERS"
        title="Test bookings"
        description="Keep every appointment and every next step connected."
      >
        <Button icon={Plus} onClick={() => setEditing({})}>
          New booking
        </Button>
      </PageHeading>
      <div className="stats-grid module-stats">
        <StatCard label="All bookings" value={data.bookings.length} icon={CalendarDays} />
        <StatCard
          label="Booked today"
          value={data.bookings.filter((b) => b.date === today()).length}
          icon={Clock3}
          color="orange"
        />
        <StatCard
          label="Completed"
          value={data.bookings.filter((b) => b.status === 'Completed').length}
          icon={CheckCheck}
          color="teal"
        />
        <StatCard
          label="Booking value"
          value={money(
            data.bookings.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + b.total, 0),
          )}
          icon={Wallet}
          color="purple"
        />
      </div>
      <DataTable
        title="Booking register"
        rows={data.bookings.filter(
          (b) => (status === 'All statuses' || b.status === status) && inRange(b.date, range),
        )}
        columns={columns}
        filename="plabs-bookings"
        searchPlaceholder="Search booking, patient or test…"
        toolbar={
          <>
            <Select
              label="Booking status"
              options={[
                'All statuses',
                'Booked',
                'Sample Collected',
                'Processing',
                'Completed',
                'Cancelled',
              ]}
              value={status}
              onChange={setStatus}
            />
            {control}
          </>
        }
      />
      {editing && <BookingForm record={editing} onClose={close} />}
      {selected && !editing && (
        <Modal title={selected.id} description="Booking details" onClose={close} wide>
          <DetailGrid
            items={[
              ['Patient', data.patients.find((p) => p.id === selected.patientId)?.name],
              [
                'Referring doctor',
                data.doctors.find((d) => d.id === selected.doctorId)?.name || 'Self',
              ],
              ['Collection', `${dateLabel(selected.collectionDate)} at ${selected.collectionTime}`],
              ['Collection type', selected.collectionType],
              ['Status', <StatusBadge key="s" status={selected.status} />],
              ['Payment', <StatusBadge key="p" status={selected.paymentStatus} />],
              [
                'Tests',
                selected.testIds.map((id) => data.tests.find((t) => t.id === id)?.name).join(', '),
              ],
              ['Subtotal', money(selected.subtotal)],
              ['Discount', money(selected.discount)],
              ['Total', money(selected.total)],
              ['Notes', selected.notes || 'No notes'],
            ]}
          />
          <div className="modal-inline-actions">
            <Button
              onClick={() =>
                navigate(
                  `/admin/samples?view=${data.samples.find((s) => s.bookingId === selected.id)?.id || ''}`,
                )
              }
            >
              Track sample
            </Button>
            {data.reports.some((r) => r.bookingId === selected.id) && (
              <Button
                variant="secondary"
                onClick={() =>
                  navigate(
                    `/admin/reports?view=${data.reports.find((r) => r.bookingId === selected.id).id}`,
                  )
                }
              >
                View report
              </Button>
            )}
            {selected.status === 'Booked' &&
              !data.invoices.some((i) => i.bookingId === selected.id && i.paid > 0) && (
                <Button
                  variant="danger"
                  onClick={() => {
                    cancel(selected)
                    close()
                  }}
                >
                  Cancel booking
                </Button>
              )}
          </div>
        </Modal>
      )}
    </>
  )
}
