import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import JsBarcode from 'jsbarcode'
import { QRCodeSVG } from 'qrcode.react'
import { TestTubes, Clock3, CheckCheck, CircleX, Check, Plus } from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'
import { SAMPLE_STAGES, updateSample } from '../../services/demoStore.js'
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
import EntityForm from '../../components/forms/EntityForm.jsx'
import { dateLabel, inRange, nextId, today } from '../../utils/format.js'

export function Barcode({ value, small = false }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current && value)
      JsBarcode(ref.current, value, {
        format: 'CODE128',
        width: small ? 1 : 1.5,
        height: small ? 22 : 45,
        fontSize: small ? 9 : 12,
        margin: 2,
        lineColor: '#26394f',
        background: 'transparent',
      })
  }, [value, small])
  return (
    <svg
      ref={ref}
      className={`barcode ${small ? 'barcode-small' : ''}`}
      role="img"
      aria-label={`Demo barcode ${value}`}
    />
  )
}
export default function Samples() {
  const { data, mutate, log } = useApp()
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState('All statuses')
  const [adding, setAdding] = useState(false)
  const [updating, setUpdating] = useState(null)
  const [newStatus, setNewStatus] = useState('')
  const [reason, setReason] = useState('')
  const { range, control } = useDateFilter('All time')
  const selected = data.samples.find((s) => s.id === params.get('view'))
  const eligibleBookings = data.bookings.filter(
    (b) => b.status !== 'Cancelled' && !data.samples.some((s) => s.bookingId === b.id),
  )
  const openUpdate = (sample) => {
    setUpdating(sample)
    setNewStatus(SAMPLE_STAGES[SAMPLE_STAGES.indexOf(sample.status) + 1] || 'Rejected')
    setReason('')
  }
  const transition = (e) => {
    e.preventDefault()
    if (
      mutate(
        (d) => updateSample(d, updating.id, newStatus, 'Demo collection staff'),
        'Sample status updated',
      )
    ) {
      if (reason)
        mutate((d) => ({
          ...d,
          samples: d.samples.map((s) =>
            s.id === updating.id ? { ...s, rejectionReason: reason } : s,
          ),
        }))
      log(`${updating.id} marked ${newStatus}`, 'sample')
      setUpdating(null)
    }
  }
  const columns = [
    {
      key: 'id',
      label: 'Sample',
      render: (s) => (
        <button className="text-button" onClick={() => setParams({ view: s.id })}>
          {s.id}
        </button>
      ),
    },
    {
      key: 'patientId',
      label: 'Patient',
      render: (s) => (
        <PersonCell
          name={data.patients.find((p) => p.id === s.patientId)?.name}
          subtitle={s.bookingId}
        />
      ),
      export: (s) => data.patients.find((p) => p.id === s.patientId)?.name,
    },
    { key: 'sampleType', label: 'Sample type' },
    { key: 'barcode', label: 'Demo barcode', render: (s) => <Barcode value={s.barcode} small /> },
    {
      key: 'date',
      label: 'Collection',
      render: (s) => (
        <span>
          {dateLabel(s.date)}
          <small className="cell-secondary">
            {s.time} · {data.staff.find((t) => t.id === s.collectedBy)?.name}
          </small>
        </span>
      ),
    },
    { key: 'status', label: 'Tracking status', render: (s) => <StatusBadge status={s.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (s) => (
        <div className="row-actions">
          <Button variant="subtle" onClick={() => setParams({ view: s.id })}>
            Track
          </Button>
          {!['Completed', 'Rejected'].includes(s.status) && (
            <Button variant="secondary" onClick={() => openUpdate(s)}>
              Update
            </Button>
          )}
        </div>
      ),
    },
  ]
  return (
    <>
      <PageHeading
        eyebrow="EVERY SAMPLE HAS A STORY"
        title="Sample management"
        description="A clear chain of care, from collection to completion."
      >
        <Button icon={Plus} onClick={() => setAdding(true)}>
          Register sample
        </Button>
      </PageHeading>
      <div className="stats-grid module-stats">
        <StatCard label="Total samples" value={data.samples.length} icon={TestTubes} />
        <StatCard
          label="Awaiting collection"
          value={data.samples.filter((s) => s.status === 'Pending Collection').length}
          icon={Clock3}
          color="orange"
        />
        <StatCard
          label="Completed"
          value={data.samples.filter((s) => s.status === 'Completed').length}
          icon={CheckCheck}
          color="teal"
        />
        <StatCard
          label="Rejected"
          value={data.samples.filter((s) => s.status === 'Rejected').length}
          icon={CircleX}
          color="purple"
        />
      </div>
      <DataTable
        title="Sample register"
        columns={columns}
        rows={data.samples.filter(
          (s) => (status === 'All statuses' || s.status === status) && inRange(s.date, range),
        )}
        searchPlaceholder="Search sample, patient or barcode…"
        filename="plabs-samples"
        toolbar={
          <>
            <Select
              label="Sample status"
              value={status}
              onChange={setStatus}
              options={['All statuses', ...SAMPLE_STAGES]}
            />
            {control}
          </>
        }
      />
      {selected && (
        <Modal
          title={`Track ${selected.id}`}
          description={`${data.patients.find((p) => p.id === selected.patientId)?.name} · ${selected.bookingId}`}
          onClose={() => setParams({})}
          wide
        >
          <div className="sample-identity">
            <Barcode value={selected.barcode} />
            <QRCodeSVG
              value={`PLABS DEMO SAMPLE ${selected.id} - NOT A MEDICAL RECORD`}
              size={80}
            />
            <StatusBadge status={selected.status} />
          </div>
          <DetailGrid
            items={[
              ['Sample type', selected.sampleType],
              ['Collection date', `${dateLabel(selected.date)} at ${selected.time}`],
              ['Collected by', data.staff.find((s) => s.id === selected.collectedBy)?.name],
              ['Rejection reason', selected.rejectionReason || 'Not applicable'],
            ]}
          />
          <h3 className="section-label">A clear chain of care</h3>
          <div className="sample-timeline">
            {selected.history.map((item, i) => (
              <div key={i} className="timeline-step">
                <span className={item.status === 'Rejected' ? 'timeline-rejected' : ''}>
                  {item.status === 'Rejected' ? <CircleX size={16} /> : <Check size={16} />}
                </span>
                <div>
                  <strong>{item.status}</strong>
                  <p>{dateLabel(item.date, 'dd MMM yyyy, hh:mm a')}</p>
                  <small>{item.by}</small>
                </div>
              </div>
            ))}
          </div>
          {!['Completed', 'Rejected'].includes(selected.status) && (
            <div className="form-footer">
              <Button onClick={() => openUpdate(selected)}>Update sample status</Button>
            </div>
          )}
          <p className="muted small-label">Codes identify fictional samples in this demo only.</p>
        </Modal>
      )}
      {updating && (
        <Modal
          title={`Update ${updating.id}`}
          description={`Current status: ${updating.status}`}
          onClose={() => setUpdating(null)}
        >
          <form onSubmit={transition}>
            <FormField label="Next tracking status">
              <Select
                label="Next sample status"
                value={newStatus}
                onChange={setNewStatus}
                options={[
                  SAMPLE_STAGES[SAMPLE_STAGES.indexOf(updating.status) + 1],
                  'Rejected',
                ].filter((v, i, a) => v && a.indexOf(v) === i)}
              />
            </FormField>
            {newStatus === 'Rejected' && (
              <FormField label="Rejection reason" required>
                <textarea
                  aria-label="Rejection reason"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                />
              </FormField>
            )}
            <div className="form-footer">
              <Button variant="secondary" type="button" onClick={() => setUpdating(null)}>
                Cancel
              </Button>
              <Button type="submit">Update sample</Button>
            </div>
          </form>
        </Modal>
      )}
      {adding &&
        (eligibleBookings.length ? (
          <EntityForm
            title="Register a sample"
            onClose={() => setAdding(false)}
            fields={[
              {
                name: 'bookingId',
                label: 'Booking',
                required: true,
                options: eligibleBookings.map((b) => ({
                  value: b.id,
                  label: `${b.id} · ${data.patients.find((p) => p.id === b.patientId)?.name}`,
                })),
              },
              {
                name: 'collectedBy',
                label: 'Collection staff',
                options: data.staff.map((s) => ({ value: s.id, label: s.name })),
              },
              {
                name: 'date',
                label: 'Collection date',
                type: 'date',
                required: true,
                defaultValue: today(),
              },
              {
                name: 'time',
                label: 'Collection time',
                type: 'time',
                required: true,
                defaultValue: '09:00',
              },
            ]}
            onSave={(values) => {
              const booking = data.bookings.find((b) => b.id === values.bookingId)
              if (
                mutate(
                  (d) => ({
                    ...d,
                    samples: [
                      {
                        ...values,
                        id: nextId('SMP', d.samples),
                        patientId: booking.patientId,
                        sampleType: d.tests.find((t) => t.id === booking.testIds[0]).sampleType,
                        barcode: `PL${Date.now().toString().slice(-10)}`,
                        status: 'Pending Collection',
                        history: [
                          {
                            status: 'Pending Collection',
                            date: new Date().toISOString(),
                            by: 'Demo collection staff',
                          },
                        ],
                      },
                      ...d.samples,
                    ],
                  }),
                  'Sample registered',
                )
              )
                setAdding(false)
            }}
          />
        ) : (
          <Modal title="All bookings have a sample" onClose={() => setAdding(false)}>
            <p className="body-copy">
              Each current booking already has a linked sample. Create a new test booking to start
              tracking another sample automatically.
            </p>
            <Button onClick={() => setAdding(false)}>Got it</Button>
          </Modal>
        ))}
    </>
  )
}
