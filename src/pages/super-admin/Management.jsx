import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { addDays, format, isBefore, parseISO } from 'date-fns'
import {
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Layers,
  Pencil,
  Plus,
  Power,
  Users,
  Wallet,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../../context/AppContext.jsx'
import {
  Button,
  DataTable,
  DetailGrid,
  Modal,
  PageHeading,
  PersonCell,
  Select,
  StatCard,
  StatusBadge,
  useDateFilter,
} from '../../components/common/UI.jsx'
import RowActions from '../../components/common/RowActions.jsx'
import EntityForm from '../../components/forms/EntityForm.jsx'
import { moduleSchema } from '../../data/moduleSchemas.js'
import { dateLabel, inRange, money, nextId, today } from '../../utils/format.js'
import { deliverPDF, invoicePDF } from '../../services/pdf.js'

export default function Management({ slug }) {
  const { data, user, save, mutate, remove } = useApp()
  const schema = moduleSchema(slug, data)
  const { collection, title, singular, fields, prefix } = schema
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(params.has('new') ? {} : null)
  const [status, setStatus] = useState('All statuses')
  const [labFilter, setLabFilter] = useState(params.get('lab') || '')
  const { range, control } = useDateFilter('All time')
  const records = data[collection] || []
  const selected = records.find((r) => r.id === params.get('view'))
  const close = () => {
    setEditing(null)
    setParams({})
  }
  const statuses = [...new Set(records.map((r) => r.status).filter(Boolean))]
  const attention = records.filter((r) =>
    ['Inactive', 'Pending', 'Expired', 'Failed', 'Low Stock', 'New', 'Open'].includes(r.status),
  ).length
  const displayValue = (record, key) => {
    if (key === 'branches') return data.branches.filter((b) => b.labId === record.id).length
    const field = fields.find((f) => f.name === key)
    if (field?.lookup)
      return data[field.lookup].find((r) => r.id === record[key])?.name || record[key]
    if (field?.type === 'date') return dateLabel(record[key])
    if (['price', 'amount', 'commission'].includes(key)) return money(record[key])
    return record[key]
  }
  const labels = {
    branches: 'Branches',
    id: `${singular} ID`,
    labId: 'Laboratory',
    patientId: 'Patient',
    doctorId: 'Doctor',
    bookingId: 'Booking',
    reorderLevel: 'Reorder level',
    expiry: 'Expires',
    date: slug === 'staff' ? 'Joined' : 'Date',
    status: 'Status',
  }
  const toggle = (record) => {
    save(
      collection,
      { ...record, status: record.status === 'Active' ? 'Inactive' : 'Active' },
      `${singular} ${record.status === 'Active' ? 'deactivated' : 'activated'}`,
    )
  }
  const columns = schema.columns.map((key) => ({
    key,
    label:
      labels[key] ||
      fields
        .find((f) => f.name === key)
        ?.label.replace(' (₹ / period)', '')
        .replace(' (₹)', '') ||
      key,
    export: (r) => displayValue(r, key),
    sortValue: (r) => (fields.find((f) => f.name === key)?.lookup ? displayValue(r, key) : r[key]),
    render: (r) =>
      key === 'name' ? (
        <button className="cell-link" onClick={() => setParams({ view: r.id })}>
          <PersonCell name={r.name} subtitle={r.id} />
        </button>
      ) : ['status', 'paymentStatus', 'priority'].includes(key) ? (
        <StatusBadge status={r[key]} />
      ) : key === 'plan' || key === 'role' ? (
        <span className="plan-badge">{r[key]}</span>
      ) : ['price', 'amount', 'commission'].includes(key) ? (
        <strong className="amount">{displayValue(r, key)}</strong>
      ) : (
        displayValue(r, key)
      ),
  }))
  columns.push({
    key: 'actions',
    label: 'Actions',
    sortable: false,
    render: (r) => (
      <RowActions
        label={r.id}
        onView={() => setParams({ view: r.id })}
        onEdit={() => setEditing(r)}
        onDelete={() => remove(collection, r)}
      >
        {['labs', 'staff', 'users', 'branches', 'centres'].includes(collection) && (
          <button
            className="icon-btn"
            aria-label={`${r.status === 'Active' ? 'Deactivate' : 'Activate'} ${r.id}`}
            onClick={() => toggle(r)}
          >
            <Power size={15} />
          </button>
        )}
      </RowActions>
    ),
  })
  const onSave = (record) => {
    if (collection === 'subscriptions') {
      if (record.expiry < record.date)
        return toast.error('Expiry date must be on or after the start date.')
      if (data.subscriptions.some((s) => s.labId === record.labId && s.id !== record.id))
        return toast.error(
          'This laboratory already has a subscription. Edit or renew its existing plan.',
        )
    }
    if (collection === 'referrals') {
      const booking = data.bookings.find((b) => b.id === record.bookingId)
      if (booking?.patientId !== record.patientId)
        return toast.error('The selected booking must belong to the selected patient.')
      if (booking?.doctorId && booking.doctorId !== record.doctorId)
        return toast.error('Choose the referring doctor assigned to this booking.')
    }
    if (
      collection === 'plans' &&
      data.plans.some(
        (p) => p.id !== record.id && p.name.toLowerCase() === record.name.toLowerCase(),
      )
    )
      return toast.error('A plan with this name already exists.')
    if (collection === 'inventory')
      record.status =
        Number(record.quantity) < Number(record.reorderLevel) ? 'Low Stock' : 'In Stock'
    const previous = records.find((r) => r.id === record.id)
    const saved = { ...record, id: record.id || nextId(prefix, records) }
    if (save(collection, saved, `${singular} saved`)) {
      if (collection === 'subscriptions')
        mutate((d) => ({
          ...d,
          labs: d.labs.map((l) => (l.id === saved.labId ? { ...l, plan: saved.plan } : l)),
        }))
      if (collection === 'labs')
        mutate((d) => ({
          ...d,
          subscriptions: d.subscriptions.map((s) =>
            s.labId === saved.id ? { ...s, plan: saved.plan } : s,
          ),
        }))
      if (collection === 'plans' && previous && previous.name !== saved.name)
        mutate((d) => ({
          ...d,
          labs: d.labs.map((l) => (l.plan === previous.name ? { ...l, plan: saved.name } : l)),
          subscriptions: d.subscriptions.map((s) =>
            s.plan === previous.name ? { ...s, plan: saved.name } : s,
          ),
          payments: d.payments.map((p) =>
            p.plan === previous.name ? { ...p, plan: saved.name } : p,
          ),
        }))
      close()
    }
  }
  const renew = (record) => {
    const days = data.plans.find((p) => p.name === record.plan)?.duration || 30
    const start = isBefore(parseISO(record.expiry), new Date())
      ? new Date()
      : parseISO(record.expiry)
    save(
      collection,
      {
        ...record,
        expiry: format(addDays(start, days), 'yyyy-MM-dd'),
        status: 'Active',
        paymentStatus: 'Pending',
      },
      'Demo subscription renewed; payment is pending',
    )
  }
  const stats =
    collection === 'payments'
      ? [
          [
            'Total collected',
            money(records.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0)),
            Wallet,
          ],
          [
            'Pending amount',
            money(records.filter((p) => p.status === 'Pending').reduce((s, p) => s + p.amount, 0)),
            Clock3,
          ],
          ['Successful payments', records.filter((p) => p.status === 'Paid').length, CheckCircle2],
          ['All transactions', records.length, Layers],
        ]
      : collection === 'inventory'
        ? [
            ['Inventory items', records.length, Layers],
            ['Below reorder level', attention, Clock3],
            ['Units in stock', records.reduce((s, r) => s + r.quantity, 0), CheckCircle2],
            ['Suppliers', new Set(records.map((r) => r.supplier)).size, Building2],
          ]
        : collection === 'labs'
          ? [
              ['Registered laboratories', records.length, Building2],
              [
                'Active laboratories',
                records.filter((r) => r.status === 'Active').length,
                CheckCircle2,
              ],
              [
                'Inactive laboratories',
                records.filter((r) => r.status === 'Inactive').length,
                Clock3,
              ],
              ['Connected branches', data.branches.length, Layers],
            ]
          : [
              [`Total ${title.toLowerCase()}`, records.length, Layers],
              [
                'Active / completed',
                records.filter((r) =>
                  ['Active', 'Paid', 'Resolved', 'Completed', 'In Stock'].includes(r.status),
                ).length,
                CheckCircle2,
              ],
              ['Needs attention', attention, Clock3],
              [
                'Added this month',
                records.filter((r) => r.date?.startsWith(today().slice(0, 7))).length,
                Users,
              ],
            ]
  const rows = records.filter(
    (r) =>
      (status === 'All statuses' || r.status === status) &&
      (!labFilter || r.labId === labFilter) &&
      (!r.date || inRange(r.date, range)),
  )
  return (
    <>
      <PageHeading eyebrow={schema.eyebrow} title={title} description={schema.description}>
        <Button icon={Plus} onClick={() => setEditing({})}>
          Add {singular.toLowerCase()}
        </Button>
      </PageHeading>
      {slug === 'plans' ? (
        <div className="pricing-grid">
          {data.plans.map((plan) => (
            <section
              className={`pricing-card ${plan.name === 'Professional' ? 'featured-plan' : ''}`}
              key={plan.id}
            >
              {plan.name === 'Professional' && (
                <span className="popular-plan-label">A LITTLE MORE POSSIBILITY</span>
              )}
              <div>
                <span className="pricing-plan-icon">
                  <Layers size={21} />
                </span>
                <h2>{plan.name}</h2>
                <p>
                  {plan.name === 'Free'
                    ? 'Start with the essentials.'
                    : plan.name === 'Basic'
                      ? 'A solid foundation for your lab.'
                      : plan.name === 'Professional'
                        ? 'For your next chapter of growth.'
                        : 'For bigger teams and ambitions.'}
                </p>
              </div>
              <div className="pricing-amount">
                {money(plan.price)}
                <span>/ {plan.duration} days</span>
              </div>
              <div className="plan-limits">
                <span>{plan.patientLimit.toLocaleString('en-IN')} patients</span>
                <span>
                  {plan.branchLimit} branch{plan.branchLimit > 1 ? 'es' : ''}
                </span>
              </div>
              <ul>
                {plan.features.split(',').map((feature) => (
                  <li key={feature}>
                    <Check size={15} />
                    {feature.trim()}
                  </li>
                ))}
              </ul>
              <Button
                variant={plan.name === 'Professional' ? 'primary' : 'secondary'}
                icon={Pencil}
                onClick={() => setEditing(plan)}
              >
                Edit demo plan
              </Button>
            </section>
          ))}
        </div>
      ) : (
        <div className="stats-grid module-stats">
          {stats.map(([label, value, Icon], i) => (
            <StatCard
              key={label}
              label={label}
              value={value}
              icon={Icon}
              color={['blue', 'teal', 'orange', 'purple'][i]}
              description={
                user.role === 'super-admin' ? 'Across your demo platform' : 'In your laboratory'
              }
            />
          ))}
        </div>
      )}
      <DataTable
        title={slug === 'plans' ? 'Plan configuration' : `All ${title.toLowerCase()}`}
        subtitle={
          slug === 'users' || slug === 'staff'
            ? 'Demo records only. Use the profile menu to simulate staff permissions.'
            : undefined
        }
        rows={rows}
        columns={columns}
        filename={`plabs-${slug}`}
        searchPlaceholder={`Search ${title.toLowerCase()}…`}
        toolbar={
          <>
            {fields.some((f) => f.name === 'labId') && (
              <Select
                label="Laboratory filter"
                value={labFilter}
                onChange={setLabFilter}
                options={[
                  { value: '', label: 'All laboratories' },
                  ...data.labs.map((l) => ({ value: l.id, label: l.name })),
                ]}
              />
            )}
            {statuses.length > 0 && (
              <Select
                label="Status filter"
                value={status}
                onChange={setStatus}
                options={['All statuses', ...statuses]}
              />
            )}
            {slug !== 'plans' && control}
          </>
        }
      />
      {editing && (
        <EntityForm
          title={`${editing.id ? 'Edit' : 'Add'} ${singular.toLowerCase()}`}
          fields={fields}
          record={editing}
          onClose={close}
          onSave={onSave}
          wide={fields.length > 5}
          description="All changes are saved to this browser’s fictional demo data."
        />
      )}
      {selected && !editing && (
        <Modal
          title={selected.name || selected.subject || selected.id}
          description={`${singular} details · ${selected.id}`}
          onClose={close}
          wide
        >
          <DetailGrid
            items={fields.map((f) => [
              f.label,
              ['status', 'paymentStatus'].includes(f.name) ? (
                <StatusBadge key={f.name} status={selected[f.name]} />
              ) : (
                displayValue(selected, f.name)
              ),
            ])}
          />
          <div className="modal-inline-actions">
            <Button onClick={() => setEditing(selected)}>Edit {singular.toLowerCase()}</Button>
            {collection === 'labs' && (
              <>
                <Button
                  variant="secondary"
                  onClick={() => navigate(`/super-admin/branches?lab=${selected.id}`)}
                >
                  View branches
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate(`/super-admin/subscriptions?lab=${selected.id}`)}
                >
                  View subscription
                </Button>
                <Button variant="secondary" icon={Power} onClick={() => toggle(selected)}>
                  {selected.status === 'Active' ? 'Deactivate' : 'Activate'}
                </Button>
              </>
            )}
            {collection === 'subscriptions' && (
              <Button variant="secondary" onClick={() => renew(selected)}>
                Renew demo plan
              </Button>
            )}
            {collection === 'payments' && (
              <Button
                variant="secondary"
                icon={Download}
                onClick={() =>
                  toast.promise(
                    deliverPDF(() => invoicePDF(data, selected, true), selected.invoiceId),
                    {
                      loading: 'Preparing invoice…',
                      success: 'Demo invoice downloaded',
                      error: 'PDF generation failed',
                    },
                  )
                }
              >
                Download invoice
              </Button>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
