import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { Users, UserPlus, CalendarDays, FileCheck2, ImagePlus, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../../context/AppContext.jsx'
import {
  Avatar,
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
import { ageFromDOB, dateLabel, inRange, money, nextId, today } from '../../utils/format.js'

function PatientForm({ record, onClose, onSave }) {
  const { data } = useApp()
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({ defaultValues: { gender: '', bloodGroup: 'O+', status: 'Active', ...record } })
  const dob = useWatch({ control, name: 'dob' })
  const [photo, setPhoto] = useState(record.photo || '')
  const photoChange = (event) => {
    const file = event.target.files[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 500000)
      return toast.error('Use a JPEG, PNG or WebP photo smaller than 500 KB.')
    const reader = new FileReader()
    reader.onload = () => setPhoto(reader.result)
    reader.readAsDataURL(file)
  }
  return (
    <Modal
      title={record.id ? 'Edit patient' : 'Register a new patient'}
      description="A little care begins with getting the details right."
      onClose={onClose}
      wide
    >
      <form
        onSubmit={handleSubmit((values) =>
          onSave({
            ...record,
            ...values,
            photo,
            name: `${values.firstName.trim()} ${values.lastName.trim()}`,
            date: record.date || today(),
          }),
        )}
      >
        <div className="patient-photo-field">
          <Avatar name={record.name || 'New Patient'} size="large" photo={photo} />
          <div>
            <label className="upload-button">
              <ImagePlus size={15} />
              {photo ? 'Change photo' : 'Upload a photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={photoChange} />
            </label>
            <small>Optional · JPG, PNG or WebP · up to 500 KB</small>
          </div>
          {photo && (
            <button type="button" className="text-button" onClick={() => setPhoto('')}>
              Remove
            </button>
          )}
        </div>
        <div className="form-grid">
          <SectionLabel>Personal information</SectionLabel>
          <FormField
            label="First name"
            name="firstName"
            required
            register={register}
            errors={errors}
          />
          <FormField
            label="Last name"
            name="lastName"
            required
            register={register}
            errors={errors}
          />
          <FormField
            label="Date of birth"
            name="dob"
            type="date"
            max={today()}
            required
            register={register}
            errors={errors}
          />
          <FormField label="Age" hint="Calculated from date of birth">
            <input
              aria-label="Age"
              readOnly
              value={dob ? `${ageFromDOB(dob)} years` : ''}
              placeholder="Auto calculated"
            />
          </FormField>
          <FormField
            label="Gender"
            name="gender"
            required
            register={register}
            errors={errors}
            options={[{ value: '', label: 'Select gender' }, 'Female', 'Male', 'Other']}
          />
          <FormField
            label="Blood group"
            name="bloodGroup"
            register={register}
            options={['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-', 'Unknown']}
          />
          <FormField
            label="Phone number"
            type="tel"
            name="phone"
            required
            register={register}
            errors={errors}
            placeholder="+91 90000 00000"
          />
          <FormField
            label="Email address"
            name="email"
            type="email"
            register={register}
            errors={errors}
          />
          <SectionLabel>Address</SectionLabel>
          <FormField label="Street address" name="address" register={register} className="span-2" />
          <FormField label="City" name="city" register={register} />
          <FormField label="State" name="state" register={register} />
          <FormField
            label="PIN code"
            name="pin"
            register={register}
            pattern="[0-9]{6}"
            maxLength={6}
          />
          <FormField
            label="Emergency contact"
            name="emergency"
            type="tel"
            register={register}
            errors={errors}
          />
          <SectionLabel>Additional details</SectionLabel>
          <FormField
            label="Referred by"
            name="doctorId"
            register={register}
            options={[
              { value: '', label: 'Self / no referral' },
              ...data.doctors.map((d) => ({ value: d.id, label: d.name })),
            ]}
          />
          <FormField
            label="Status"
            name="status"
            register={register}
            options={['Active', 'Inactive']}
          />
          <FormField
            label="Medical notes"
            name="notes"
            type="textarea"
            register={register}
            className="span-2"
            hint="Fictional information only. Do not enter real patient data."
          />
        </div>
        <div className="form-footer">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{record.id ? 'Save patient' : 'Register patient'}</Button>
        </div>
      </form>
    </Modal>
  )
}
function PatientDetail({ patient, onClose, onEdit }) {
  const { data } = useApp()
  const [tab, setTab] = useState('Overview')
  const bookings = data.bookings.filter((b) => b.patientId === patient.id)
  const invoices = data.invoices.filter((i) => i.patientId === patient.id)
  const reports = data.reports.filter((r) => r.patientId === patient.id)
  const tests = bookings.flatMap((b) =>
    b.testIds.map((id) => ({
      ...data.tests.find((t) => t.id === id),
      id: `${b.id}-${id}`,
      date: b.date,
      status: b.status,
    })),
  )
  return (
    <Modal
      title="Patient profile"
      description={`${patient.id} · Registered ${dateLabel(patient.date)}`}
      onClose={onClose}
      wide
    >
      <div className="profile-summary">
        <Avatar name={patient.name} photo={patient.photo} size="large" />
        <div>
          <h2>{patient.name}</h2>
          <p>
            {ageFromDOB(patient.dob)} years · {patient.gender} · {patient.bloodGroup}
          </p>
          <StatusBadge status={patient.status} />
        </div>
        <Button variant="secondary" onClick={onEdit}>
          Edit patient
        </Button>
      </div>
      <div className="detail-tabs">
        {['Overview', 'Test history', 'Bookings', 'Payments', 'Reports', 'Visits'].map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Overview' ? (
        <>
          <DetailGrid
            items={[
              ['Date of birth', dateLabel(patient.dob)],
              ['Phone', patient.phone],
              ['Email', patient.email],
              ['Emergency contact', patient.emergency],
              ['Address', `${patient.address || ''}, ${patient.city || ''}`],
              ['State / PIN', `${patient.state || ''} ${patient.pin || ''}`],
              ['Referred by', data.doctors.find((d) => d.id === patient.doctorId)?.name || 'Self'],
              ['Total tests', tests.length],
              ['Medical notes', patient.notes || 'No notes recorded'],
            ]}
          />
        </>
      ) : (
        <DataTable
          compact
          rows={
            tab === 'Test history'
              ? tests
              : tab === 'Payments'
                ? invoices
                : tab === 'Reports'
                  ? reports
                  : bookings
          }
          pageSize={100}
          columns={
            tab === 'Test history'
              ? [
                  { key: 'name', label: 'Test name' },
                  { key: 'date', label: 'Date', render: (r) => dateLabel(r.date) },
                  {
                    key: 'status',
                    label: 'Status',
                    render: (r) => <StatusBadge status={r.status} />,
                  },
                ]
              : tab === 'Payments'
                ? [
                    { key: 'id', label: 'Invoice' },
                    { key: 'date', label: 'Date', render: (r) => dateLabel(r.date) },
                    { key: 'total', label: 'Total', render: (r) => money(r.total) },
                    { key: 'paid', label: 'Paid', render: (r) => money(r.paid) },
                    {
                      key: 'status',
                      label: 'Status',
                      render: (r) => <StatusBadge status={r.status} />,
                    },
                  ]
                : [
                    { key: 'id', label: tab === 'Reports' ? 'Report' : 'Booking / visit' },
                    { key: 'date', label: 'Date', render: (r) => dateLabel(r.date) },
                    {
                      key: 'status',
                      label: 'Status',
                      render: (r) => <StatusBadge status={r.status} />,
                    },
                  ]
          }
        />
      )}
    </Modal>
  )
}
export default function Patients() {
  const { data, save, remove } = useApp()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(params.has('new') ? {} : null)
  const [gender, setGender] = useState('All genders')
  const { range, control } = useDateFilter('All time')
  const selected = data.patients.find((p) => p.id === params.get('view'))
  const close = () => {
    setEditing(null)
    setParams({})
  }
  const savePatient = (record) => {
    if (
      save(
        'patients',
        { ...record, id: record.id || nextId('PT', data.patients) },
        record.id ? 'Patient details updated' : 'New patient registered',
      )
    )
      close()
  }
  const rows = data.patients.filter(
    (p) => (gender === 'All genders' || p.gender === gender) && inRange(p.date, range),
  )
  const columns = [
    {
      key: 'name',
      label: 'Patient',
      render: (p) => (
        <button className="cell-link" onClick={() => setParams({ view: p.id })}>
          <PersonCell name={p.name} photo={p.photo} subtitle={p.id} />
        </button>
      ),
    },
    {
      key: 'dob',
      label: 'Age / gender',
      render: (p) => (
        <span>
          {ageFromDOB(p.dob)} yrs<small className="cell-secondary">{p.gender}</small>
        </span>
      ),
      export: (p) => `${ageFromDOB(p.dob)} / ${p.gender}`,
    },
    {
      key: 'phone',
      label: 'Contact',
      render: (p) => (
        <span>
          {p.phone}
          <small className="cell-secondary">{p.email}</small>
        </span>
      ),
    },
    { key: 'date', label: 'Registered', render: (p) => dateLabel(p.date) },
    {
      key: 'totalTests',
      label: 'Tests',
      render: (p) =>
        data.bookings.filter((b) => b.patientId === p.id).reduce((s, b) => s + b.testIds.length, 0),
      export: (p) =>
        data.bookings.filter((b) => b.patientId === p.id).reduce((s, b) => s + b.testIds.length, 0),
    },
    {
      key: 'lastVisit',
      label: 'Last visit',
      render: (p) =>
        dateLabel(
          data.bookings
            .filter((b) => b.patientId === p.id)
            .map((b) => b.date)
            .sort()
            .at(-1),
        ),
      export: (p) =>
        data.bookings
          .filter((b) => b.patientId === p.id)
          .map((b) => b.date)
          .sort()
          .at(-1),
    },
    { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (p) => (
        <RowActions
          label={p.id}
          onView={() => setParams({ view: p.id })}
          onEdit={() => setEditing(p)}
          onDelete={() => remove('patients', p)}
        />
      ),
    },
  ]
  return (
    <>
      <PageHeading
        eyebrow="YOUR PATIENTS, CONNECTED"
        title="Patient directory"
        description="Every person. Every visit. One thoughtful workspace."
      >
        <Button icon={Plus} onClick={() => setEditing({})}>
          Add patient
        </Button>
      </PageHeading>
      <div className="stats-grid module-stats">
        <StatCard
          label="Total patients"
          value={data.patients.length}
          icon={Users}
          description="Registered in your laboratory"
        />
        <StatCard
          label="Registered today"
          value={data.patients.filter((p) => p.date === today()).length}
          icon={UserPlus}
          color="teal"
          description="New people in your care"
        />
        <StatCard
          label="Active patients"
          value={data.patients.filter((p) => p.status === 'Active').length}
          icon={CalendarDays}
          color="purple"
          description="Ready for their next visit"
        />
        <StatCard
          label="Patient reports"
          value={data.reports.length}
          icon={FileCheck2}
          color="orange"
          description="Connected to patient histories"
        />
      </div>
      <DataTable
        title="All patients"
        subtitle="Fictional patient records for this demonstration"
        columns={columns}
        rows={rows}
        searchPlaceholder="Search name, ID, phone or email…"
        filename="plabs-patients"
        toolbar={
          <>
            <Select
              label="Filter by gender"
              value={gender}
              onChange={setGender}
              options={['All genders', 'Male', 'Female', 'Other']}
            />
            {control}
          </>
        }
      />
      {editing && <PatientForm record={editing} onClose={close} onSave={savePatient} />}
      {selected && !editing && (
        <PatientDetail patient={selected} onClose={close} onEdit={() => setEditing(selected)} />
      )}
    </>
  )
}
