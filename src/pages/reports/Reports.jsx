import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  FileCheck2,
  Clock3,
  ShieldCheck,
  Send,
  Plus,
  Download,
  Printer,
  Eye,
  History,
  AlertTriangle,
  FlaskConical,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../../context/AppContext.jsx'
import {
  Button,
  DataTable,
  FormField,
  Logo,
  Modal,
  PageHeading,
  PersonCell,
  Select,
  StatCard,
  StatusBadge,
  useDateFilter,
} from '../../components/common/UI.jsx'
import { dateLabel, ageFromDOB, inRange, nextId, today } from '../../utils/format.js'
import { deliverPDF, reportPDF, resultFlag } from '../../services/pdf.js'

export function ReportDocument({ report, data }) {
  const patient = data.patients.find((p) => p.id === report.patientId)
  const sample = data.samples.find((s) => s.id === report.sampleId)
  const signatory = data.staff.find((s) => s.id === report.pathologistId)
  return (
    <article className="report-document">
      <header>
        <Logo />
        <div>
          <h2>{data.settings.name}</h2>
          <p>{data.settings.address}</p>
          <p>
            {data.settings.phone} · {data.settings.email}
          </p>
        </div>
      </header>
      <div className="report-demo-stamp">DEMO DATA · NOT VALID FOR MEDICAL DIAGNOSIS</div>
      <div className="report-title">
        <h2>Laboratory test report</h2>
        <StatusBadge status={report.status} />
      </div>
      <div className="report-patient">
        <div>
          <strong>{patient?.name}</strong>
          <p>
            {ageFromDOB(patient?.dob)} years / {patient?.gender} · {patient?.id}
          </p>
          <p>Booking: {report.bookingId}</p>
        </div>
        <div>
          <p>
            <span>Report ID</span>
            <b>{report.id}</b>
          </p>
          <p>
            <span>Sample / collected</span>
            <b>
              {report.sampleId} / {dateLabel(sample?.date)}
            </b>
          </p>
          <p>
            <span>Reporting date</span>
            <b>{dateLabel(report.date)}</b>
          </p>
        </div>
      </div>
      {[...new Set(report.results.map((p) => p.testId))].map((id) => (
        <section className="report-test" key={id}>
          <h3>
            <FlaskConical size={16} />
            {data.tests.find((t) => t.id === id)?.name}
          </h3>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Result</th>
                  <th>Unit</th>
                  <th>Illustrative range</th>
                  <th>Demo flag</th>
                </tr>
              </thead>
              <tbody>
                {report.results
                  .filter((p) => p.testId === id)
                  .map((p, i) => (
                    <tr key={i}>
                      <td>{p.name}</td>
                      <td>
                        <strong>{p.value ?? '—'}</strong>
                      </td>
                      <td>{p.unit || '—'}</td>
                      <td>{p.resultType === 'Text' ? p.normal : `${p.min}–${p.max}`}</td>
                      <td>
                        <span
                          className={`result-flag ${resultFlag(p) !== 'Within demo range' ? 'flag-alert' : ''}`}
                        >
                          {resultFlag(p) || 'Not entered'}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <div className="report-notes">
        <strong>Observations</strong>
        <p>{report.observations || 'None recorded.'}</p>
        <strong>Remarks</strong>
        <p>{report.remarks || 'DEMO DATA. Not valid for medical diagnosis.'}</p>
        <small>
          All reference and critical ranges are illustrative, and do not account for patient
          characteristics. Not clinical guidance.
        </small>
      </div>
      <div className="report-signature">
        <div>
          <QRCodeSVG
            value={`DEMO REPORT ${report.id} - FICTIONAL DATA - NOT VALID FOR MEDICAL DIAGNOSIS`}
            size={62}
          />
          <small>Demo verification placeholder</small>
        </div>
        <div>
          <strong>
            {['Approved', 'Delivered'].includes(report.status)
              ? signatory?.name
              : 'Awaiting approval'}
          </strong>
          <p>Authorized signatory area · Demo only</p>
          <small>No real signature or verification service</small>
        </div>
      </div>
      {data.settings.reportFooter && (
        <p className="report-custom-footer">{data.settings.reportFooter}</p>
      )}
      <footer>DEMO DATA · FICTIONAL RECORDS · NOT VALID FOR MEDICAL DIAGNOSIS</footer>
    </article>
  )
}
function ReportEditor({ record, onClose }) {
  const { data, mutate, log, staffRole } = useApp()
  const [patientId, setPatientId] = useState(record.patientId || '')
  const [bookingId, setBookingId] = useState(record.bookingId || '')
  const [results, setResults] = useState(record.results || [])
  const [observations, setObservations] = useState(record.observations || '')
  const [remarks, setRemarks] = useState(
    record.remarks || 'DEMO DATA — not valid for medical diagnosis.',
  )
  const [pathologistId, setPathologistId] = useState(
    record.pathologistId || data.staff.find((s) => s.role === 'Pathologist')?.id || '',
  )
  const eligibleBookings = data.bookings.filter(
    (b) =>
      b.patientId === patientId &&
      b.status !== 'Cancelled' &&
      (b.id === record.bookingId || !data.reports.some((r) => r.bookingId === b.id)) &&
      data.samples.some((s) => s.bookingId === b.id && s.status !== 'Rejected'),
  )
  const loadBooking = (id) => {
    setBookingId(id)
    const b = data.bookings.find((b) => b.id === id)
    setResults(
      b
        ? b.testIds.flatMap((testId) =>
            data.tests
              .find((t) => t.id === testId)
              .parameters.map((p) => ({ ...p, testId, value: '' })),
          )
        : [],
    )
  }
  const save = (status) => {
    if (!patientId || !bookingId || !results.length)
      return toast.error('Choose a patient and a booking with test parameters.')
    const sample = data.samples.find((s) => s.bookingId === bookingId)
    if (
      status === 'Pending Verification' &&
      !['Received', 'Processing', 'Completed'].includes(sample.status)
    )
      return toast.error('Receive the sample in Sample Management before submitting this report.')
    if (
      status === 'Pending Verification' &&
      results.some(
        (p) =>
          p.value === '' ||
          p.value == null ||
          (p.resultType !== 'Text' && !Number.isFinite(Number(p.value))),
      )
    )
      return toast.error('Enter a valid result for every parameter before submitting.')
    if (!pathologistId) return toast.error('Choose a demo pathologist.')
    const report = {
      ...record,
      id: record.id || nextId('RPT', data.reports),
      patientId,
      bookingId,
      sampleId: sample.id,
      pathologistId,
      date: record.date || today(),
      results,
      observations,
      remarks,
      status,
      history: [
        ...(record.history || []),
        { status, date: new Date().toISOString(), by: `${staffRole} (demo)` },
      ],
    }
    if (
      mutate(
        (d) => ({
          ...d,
          reports: record.id
            ? d.reports.map((r) => (r.id === record.id ? report : r))
            : [report, ...d.reports],
        }),
        status === 'Draft' ? 'Report draft saved' : 'Submitted for demo pathologist verification',
      )
    ) {
      log(
        `${report.id} ${status === 'Draft' ? 'draft saved' : 'submitted for verification'}`,
        'report',
      )
      onClose()
    }
  }
  return (
    <Modal
      title={record.id ? `Edit ${record.id}` : 'Create a laboratory report'}
      description="Enter illustrative results, then submit for an explicit review."
      onClose={onClose}
      wide
    >
      <div className="info-banner">
        <AlertTriangle size={18} />
        <span>
          DEMO DATA. Illustrative ranges and flags are not clinical guidance. Reports are never
          automatically approved.
        </span>
      </div>
      <div className="form-grid">
        <FormField label="Patient">
          <Select
            label="Report patient"
            value={patientId}
            onChange={(id) => {
              setPatientId(id)
              setBookingId('')
              setResults([])
            }}
            disabled={!!record.id}
            options={[
              { value: '', label: 'Select a patient' },
              ...data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` })),
            ]}
          />
        </FormField>
        <FormField label="Booking">
          <Select
            label="Report booking"
            value={bookingId}
            onChange={loadBooking}
            disabled={!!record.id}
            options={[
              {
                value: '',
                label:
                  patientId && !eligibleBookings.length
                    ? 'No unreported bookings for this patient'
                    : 'Select a booking',
              },
              ...eligibleBookings.map((b) => ({
                value: b.id,
                label: `${b.id} · ${b.testIds.map((id) => data.tests.find((t) => t.id === id)?.name).join(', ')}`,
              })),
            ]}
          />
        </FormField>
      </div>
      {results.length > 0 && (
        <div className="result-editor">
          <div className="result-editor-heading">
            <h3>Test parameters</h3>
            <span>Illustrative ranges only</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Parameter / test</th>
                  <th>Result value</th>
                  <th>Unit</th>
                  <th>Illustrative range</th>
                  <th>Demo flag</th>
                </tr>
              </thead>
              <tbody>
                {results.map((p, i) => (
                  <tr key={`${p.testId}-${i}`}>
                    <td>
                      <strong>{p.name}</strong>
                      <small className="cell-secondary">
                        {data.tests.find((t) => t.id === p.testId)?.name}
                      </small>
                    </td>
                    <td>
                      <input
                        aria-label={`Result for ${p.name}`}
                        type={p.resultType === 'Text' ? 'text' : 'number'}
                        step="any"
                        value={p.value}
                        placeholder="Enter result"
                        onChange={(e) =>
                          setResults(
                            results.map((r, j) => (i === j ? { ...r, value: e.target.value } : r)),
                          )
                        }
                      />
                    </td>
                    <td>{p.unit || '—'}</td>
                    <td>{p.resultType === 'Text' ? p.normal : `${p.min}–${p.max}`}</td>
                    <td>
                      <span
                        className={`result-flag ${p.value !== '' && resultFlag(p) !== 'Within demo range' ? 'flag-alert' : ''}`}
                      >
                        {resultFlag(p) || 'Awaiting result'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <div className="form-grid">
        <FormField label="Demo pathologist">
          <Select
            label="Report pathologist"
            value={pathologistId}
            onChange={setPathologistId}
            options={data.staff
              .filter((s) => s.role === 'Pathologist')
              .map((s) => ({ value: s.id, label: `${s.name} (demo)` }))}
          />
        </FormField>
        <div />
        <FormField label="Observations" className="span-2">
          <textarea
            aria-label="Observations"
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            rows={3}
          />
        </FormField>
        <FormField label="Remarks" className="span-2">
          <textarea
            aria-label="Remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={2}
          />
        </FormField>
      </div>
      <div className="form-footer">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="secondary" onClick={() => save('Draft')}>
          Save draft
        </Button>
        <Button icon={Send} onClick={() => save('Pending Verification')}>
          Submit for verification
        </Button>
      </div>
    </Modal>
  )
}
export default function Reports() {
  const { data, staffRole, mutate, confirm, log, remove } = useApp()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(params.has('new') ? {} : null)
  const [status, setStatus] = useState('All statuses')
  const [history, setHistory] = useState(null)
  const { range, control } = useDateFilter('All time')
  const selected = data.reports.find((r) => r.id === params.get('view'))
  const close = () => {
    setEditing(null)
    setParams({})
  }
  const pdf = (r, print = false) =>
    toast.promise(
      deliverPDF(() => reportPDF(data, r), r.id, print),
      {
        loading: 'Preparing demo report…',
        success: print ? 'Print dialog prepared' : 'Demo PDF downloaded',
        error: 'Could not generate this PDF. Please try again.',
      },
    )
  const transition = async (r, target) => {
    if (target === 'Approved' && staffRole !== 'Pathologist')
      return toast.error(
        'Choose Pathologist under your profile’s demo staff permissions to approve a report.',
      )
    if (
      target === 'Approved' &&
      r.results.some((p) => p.value === '' || p.value == null || resultFlag(p) === 'Invalid value')
    )
      return toast.error('Complete every result before approval.')
    if (
      target === 'Approved' &&
      !['Received', 'Processing', 'Completed'].includes(
        data.samples.find((s) => s.id === r.sampleId)?.status,
      )
    )
      return toast.error('A received, valid demo sample is required before approval.')
    if (
      !(await confirm({
        title: target === 'Approved' ? 'Approve this demo report?' : 'Mark report as delivered?',
        message:
          target === 'Approved'
            ? 'You are explicitly approving fictional results as a simulated pathologist. This is not a medical sign-off.'
            : 'This records a local delivery status. No email or message will be sent.',
        danger: false,
      }))
    )
      return
    if (
      mutate(
        (d) => ({
          ...d,
          reports: d.reports.map((row) =>
            row.id === r.id
              ? {
                  ...row,
                  status: target,
                  history: [
                    ...row.history,
                    { status: target, date: new Date().toISOString(), by: `${staffRole} (demo)` },
                  ],
                }
              : row,
          ),
        }),
        `Demo report ${target.toLowerCase()}`,
      )
    )
      log(`${r.id} ${target.toLowerCase()}`, 'report')
  }
  const columns = [
    {
      key: 'id',
      label: 'Report',
      render: (r) => (
        <button className="text-button" onClick={() => setParams({ view: r.id })}>
          {r.id}
        </button>
      ),
    },
    {
      key: 'patientId',
      label: 'Patient',
      render: (r) => (
        <PersonCell
          name={data.patients.find((p) => p.id === r.patientId)?.name}
          subtitle={r.patientId}
        />
      ),
      export: (r) => data.patients.find((p) => p.id === r.patientId)?.name,
    },
    {
      key: 'bookingId',
      label: 'Booking / tests',
      render: (r) => (
        <span>
          {r.bookingId}
          <small className="cell-secondary">
            {new Set(r.results.map((p) => p.testId)).size} test(s)
          </small>
        </span>
      ),
    },
    { key: 'date', label: 'Reported', render: (r) => dateLabel(r.date) },
    {
      key: 'pathologistId',
      label: 'Pathologist',
      render: (r) => data.staff.find((s) => s.id === r.pathologistId)?.name,
      export: (r) => data.staff.find((s) => s.id === r.pathologistId)?.name,
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) => (
        <div className="row-actions">
          <button
            className="icon-btn"
            aria-label={`Preview ${r.id}`}
            onClick={() => setParams({ view: r.id })}
          >
            <Eye size={16} />
          </button>
          <button className="icon-btn" aria-label={`Download ${r.id}`} onClick={() => pdf(r)}>
            <Download size={16} />
          </button>
          {r.status === 'Pending Verification' && (
            <Button variant="subtle" onClick={() => transition(r, 'Approved')}>
              Approve
            </Button>
          )}
          {['Draft', 'Processing'].includes(r.status) && (
            <Button variant="subtle" onClick={() => setEditing(r)}>
              Enter results
            </Button>
          )}
        </div>
      ),
    },
  ]
  return (
    <>
      <PageHeading
        eyebrow="CONFIDENCE IN EVERY DETAIL"
        title="Laboratory reports"
        description="Create, review and share a clear picture. Always with a human review."
      >
        <Button icon={Plus} onClick={() => setEditing({})}>
          Create report
        </Button>
      </PageHeading>
      <div className="stats-grid module-stats">
        <StatCard label="Total reports" value={data.reports.length} icon={FileCheck2} />
        <StatCard
          label="Awaiting verification"
          value={data.reports.filter((r) => r.status === 'Pending Verification').length}
          icon={Clock3}
          color="orange"
        />
        <StatCard
          label="Approved reports"
          value={data.reports.filter((r) => ['Approved', 'Delivered'].includes(r.status)).length}
          icon={ShieldCheck}
          color="teal"
        />
        <StatCard
          label="Delivered"
          value={data.reports.filter((r) => r.status === 'Delivered').length}
          icon={Send}
          color="purple"
        />
      </div>
      <div className="info-banner report-warning">
        <ShieldCheck size={17} />
        <span>
          All reports contain <strong>DEMO DATA</strong> and are not valid for medical diagnosis.
          Current demo role: <strong>{staffRole}</strong>.
        </span>
      </div>
      <DataTable
        title="Report workspace"
        rows={data.reports.filter(
          (r) => (status === 'All statuses' || r.status === status) && inRange(r.date, range),
        )}
        columns={columns}
        filename="plabs-reports"
        searchPlaceholder="Search report, patient or booking…"
        toolbar={
          <>
            <Select
              label="Report status"
              value={status}
              onChange={setStatus}
              options={[
                'All statuses',
                'Draft',
                'Processing',
                'Pending Verification',
                'Approved',
                'Delivered',
              ]}
            />
            {control}
          </>
        }
      />
      {editing && <ReportEditor record={editing} onClose={close} />}
      {selected && !editing && (
        <Modal
          title="Report preview"
          description={`${selected.id} · Fictional report`}
          onClose={close}
          wide
        >
          <div className="report-actions">
            <Button variant="secondary" icon={History} onClick={() => setHistory(selected)}>
              History
            </Button>
            <Button variant="secondary" icon={Printer} onClick={() => pdf(selected, true)}>
              Print
            </Button>
            <Button variant="secondary" icon={Download} onClick={() => pdf(selected)}>
              Download PDF
            </Button>
            {!['Approved', 'Delivered'].includes(selected.status) && (
              <Button onClick={() => setEditing(selected)}>Edit results</Button>
            )}
            {selected.status === 'Pending Verification' && (
              <Button icon={ShieldCheck} onClick={() => transition(selected, 'Approved')}>
                Approve report
              </Button>
            )}
            {selected.status === 'Approved' && (
              <Button onClick={() => transition(selected, 'Delivered')}>Mark delivered</Button>
            )}
            {selected.status === 'Draft' && (
              <Button
                variant="danger"
                onClick={() => {
                  remove('reports', selected)
                  close()
                }}
              >
                Delete draft
              </Button>
            )}
          </div>
          <ReportDocument data={data} report={selected} />
        </Modal>
      )}
      {history && (
        <Modal title={`${history.id} · Report history`} onClose={() => setHistory(null)}>
          <div className="sample-timeline">
            {history.history.map((h, i) => (
              <div key={i} className="timeline-step">
                <span>
                  <History size={15} />
                </span>
                <div>
                  <strong>{h.status}</strong>
                  <p>{dateLabel(h.date, 'dd MMM yyyy, hh:mm a')}</p>
                  <small>{h.by}</small>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
