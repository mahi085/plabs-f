import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm, useFieldArray, useWatch } from 'react-hook-form'
import { FlaskConical, Plus, Trash2, Layers, IndianRupee, Clock3, Info } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../../context/AppContext.jsx'
import {
  Button,
  DataTable,
  DetailGrid,
  FormField,
  Modal,
  PageHeading,
  SectionLabel,
  Select,
  StatCard,
  StatusBadge,
} from '../../components/common/UI.jsx'
import RowActions from '../../components/common/RowActions.jsx'
import { money, nextId } from '../../utils/format.js'
import { testCategories } from '../../data/mockTests.js'

function TestForm({ record, onClose, onSave }) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    defaultValues: {
      category: 'Hematology',
      sampleType: 'Whole blood',
      container: 'EDTA tube',
      status: 'Active',
      price: 0,
      turnaround: 6,
      parameters: [
        {
          name: '',
          unit: '',
          min: 0,
          max: 100,
          criticalMin: 0,
          criticalMax: 150,
          resultType: 'Numeric',
        },
      ],
      ...record,
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'parameters' })
  const parameters = useWatch({ control, name: 'parameters' })
  return (
    <Modal
      title={record.id ? 'Edit test & parameters' : 'Add a new test'}
      onClose={onClose}
      wide
      description="Configure a test, its pricing and illustrative result parameters."
    >
      <form
        onSubmit={handleSubmit((values) => {
          if (
            values.parameters.some(
              (p) => p.resultType === 'Numeric' && Number(p.min) >= Number(p.max),
            )
          )
            return toast.error('Each lower illustrative range must be less than its upper range.')
          if (
            values.parameters.some(
              (p) =>
                p.resultType === 'Numeric' &&
                (Number(p.criticalMin) > Number(p.min) || Number(p.criticalMax) < Number(p.max)),
            )
          )
            return toast.error('Critical demo limits must contain the normal illustrative range.')
          onSave({
            ...record,
            ...values,
            parameters: values.parameters.map((p) => ({
              ...p,
              min: Number(p.min),
              max: Number(p.max),
              criticalMin: Number(p.criticalMin),
              criticalMax: Number(p.criticalMax),
            })),
          })
        })}
      >
        <div className="form-grid">
          <FormField
            label="Test name"
            name="name"
            required
            register={register}
            errors={errors}
            className="span-2"
          />
          <FormField
            label="Category"
            name="category"
            register={register}
            options={testCategories}
          />
          <FormField
            label="Sample type"
            name="sampleType"
            register={register}
            options={['Whole blood', 'Serum', 'Plasma', 'Urine', 'Swab']}
          />
          <FormField
            label="Container type"
            name="container"
            required
            register={register}
            errors={errors}
          />
          <FormField
            label="Price (₹)"
            name="price"
            type="number"
            required
            register={register}
            errors={errors}
          />
          <FormField
            label="Turnaround (hours)"
            name="turnaround"
            type="number"
            min={1}
            required
            register={register}
            errors={errors}
          />
          <FormField
            label="Status"
            name="status"
            register={register}
            options={['Active', 'Inactive']}
          />
          <SectionLabel>Test parameters</SectionLabel>
        </div>
        <div className="info-banner">
          <Info size={17} />
          <span>
            These reference and critical ranges are illustrative. They are not clinical guidance.
          </span>
        </div>
        <div className="parameter-editor">
          {fields.map((f, i) => (
            <div className="parameter-block" key={f.id}>
              <div className="parameter-block-heading">
                <strong>Parameter {i + 1}</strong>
                <button
                  type="button"
                  className="icon-btn delete-action"
                  disabled={fields.length === 1}
                  aria-label={`Remove parameter ${i + 1}`}
                  onClick={() => remove(i)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="form-grid">
                <FormField
                  label="Parameter name"
                  name={`parameters.${i}.name`}
                  required
                  register={register}
                  errors={{ [`parameters.${i}.name`]: errors.parameters?.[i]?.name }}
                />
                <FormField
                  label="Result type"
                  name={`parameters.${i}.resultType`}
                  register={register}
                  options={['Numeric', 'Text']}
                />
                {parameters?.[i]?.resultType === 'Text' ? (
                  <FormField
                    label="Illustrative normal result"
                    name={`parameters.${i}.normal`}
                    required
                    register={register}
                    errors={{ [`parameters.${i}.normal`]: errors.parameters?.[i]?.normal }}
                  />
                ) : (
                  <>
                    <FormField label="Unit" name={`parameters.${i}.unit`} register={register} />
                    <FormField
                      label="Reference lower limit"
                      name={`parameters.${i}.min`}
                      type="number"
                      step="any"
                      required
                      register={register}
                      errors={errors}
                    />
                    <FormField
                      label="Reference upper limit"
                      name={`parameters.${i}.max`}
                      type="number"
                      step="any"
                      required
                      register={register}
                      errors={errors}
                    />
                    <FormField
                      label="Critical lower limit (demo)"
                      name={`parameters.${i}.criticalMin`}
                      type="number"
                      step="any"
                      register={register}
                    />
                    <FormField
                      label="Critical upper limit (demo)"
                      name={`parameters.${i}.criticalMax`}
                      type="number"
                      step="any"
                      register={register}
                    />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <Button
          variant="secondary"
          type="button"
          icon={Plus}
          onClick={() =>
            append({
              name: '',
              unit: '',
              min: 0,
              max: 100,
              criticalMin: 0,
              criticalMax: 150,
              resultType: 'Numeric',
            })
          }
        >
          Add parameter
        </Button>
        <div className="form-footer">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save test</Button>
        </div>
      </form>
    </Modal>
  )
}
export default function Tests() {
  const { data, save, remove } = useApp()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(params.has('new') ? {} : null)
  const [category, setCategory] = useState('All categories')
  const [status, setStatus] = useState('All statuses')
  const selected = data.tests.find((t) => t.id === params.get('view'))
  const close = () => {
    setEditing(null)
    setParams({})
  }
  const columns = [
    {
      key: 'name',
      label: 'Test name',
      render: (t) => (
        <span className="test-name-cell">
          <span className="test-icon">
            <FlaskConical size={18} />
          </span>
          <span>
            <strong>{t.name}</strong>
            <small>{t.id}</small>
          </span>
        </span>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (t) => <span className="category-badge">{t.category}</span>,
    },
    {
      key: 'sampleType',
      label: 'Sample / container',
      render: (t) => (
        <span>
          {t.sampleType}
          <small className="cell-secondary">{t.container}</small>
        </span>
      ),
    },
    {
      key: 'price',
      label: 'Price',
      render: (t) => <strong className="amount">{money(t.price)}</strong>,
    },
    {
      key: 'turnaround',
      label: 'Turnaround',
      render: (t) => (
        <span className="inline-icon">
          <Clock3 size={13} />
          {t.turnaround} hrs
        </span>
      ),
    },
    { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (t) => (
        <RowActions
          label={t.id}
          onView={() => setParams({ view: t.id })}
          onEdit={() => setEditing(t)}
          onDelete={() => remove('tests', t)}
        />
      ),
    },
  ]
  return (
    <>
      <PageHeading
        eyebrow="A CATALOGUE OF CLARITY"
        title="Test management"
        description="Your test catalogue, thoughtfully organized and easy to manage."
      >
        <Button icon={Plus} onClick={() => setEditing({})}>
          Add test
        </Button>
      </PageHeading>
      <div className="stats-grid module-stats">
        <StatCard label="Available tests" value={data.tests.length} icon={FlaskConical} />
        <StatCard
          label="Test categories"
          value={new Set(data.tests.map((t) => t.category)).size}
          icon={Layers}
          color="teal"
        />
        <StatCard
          label="Average test price"
          value={money(data.tests.reduce((s, t) => s + t.price, 0) / (data.tests.length || 1))}
          icon={IndianRupee}
          color="purple"
        />
        <StatCard
          label="Active tests"
          value={data.tests.filter((t) => t.status === 'Active').length}
          icon={Clock3}
          color="orange"
        />
      </div>
      <DataTable
        title="Test catalogue"
        subtitle="Tests, profiles and their illustrative parameters"
        rows={data.tests.filter(
          (t) =>
            (category === 'All categories' || t.category === category) &&
            (status === 'All statuses' || t.status === status),
        )}
        columns={columns}
        searchPlaceholder="Search test name, ID or sample…"
        filename="plabs-tests"
        toolbar={
          <>
            <Select
              label="Filter category"
              value={category}
              onChange={setCategory}
              options={['All categories', ...new Set(data.tests.map((t) => t.category))]}
            />
            <Select
              label="Filter status"
              value={status}
              onChange={setStatus}
              options={['All statuses', 'Active', 'Inactive']}
            />
          </>
        }
      />
      {editing && (
        <TestForm
          record={editing}
          onClose={close}
          onSave={(record) => {
            if (
              save(
                'tests',
                { ...record, id: record.id || nextId('TST', data.tests) },
                'Test catalogue updated',
              )
            )
              close()
          }}
        />
      )}
      {selected && !editing && (
        <Modal title={selected.name} description={selected.id} onClose={close} wide>
          <DetailGrid
            items={[
              ['Category', selected.category],
              ['Sample', selected.sampleType],
              ['Container', selected.container],
              ['Price', money(selected.price)],
              ['Turnaround', `${selected.turnaround} hours`],
              ['Status', <StatusBadge key="status" status={selected.status} />],
            ]}
          />
          <SectionLabel>Illustrative parameters</SectionLabel>
          <div className="info-banner">
            <Info size={16} />
            Demonstration ranges only. Not clinical guidance.
          </div>
          <DataTable
            compact
            rows={selected.parameters.map((p, i) => ({ ...p, id: i }))}
            pageSize={100}
            columns={[
              { key: 'name', label: 'Parameter' },
              { key: 'unit', label: 'Unit' },
              {
                key: 'range',
                label: 'Reference / normal',
                render: (p) => (p.resultType === 'Text' ? p.normal : `${p.min}–${p.max}`),
              },
              {
                key: 'critical',
                label: 'Critical (demo)',
                render: (p) =>
                  p.resultType === 'Text' ? '—' : `<${p.criticalMin} or >${p.criticalMax}`,
              },
              { key: 'resultType', label: 'Type' },
            ]}
          />
          <div className="form-footer">
            <Button onClick={() => setEditing(selected)}>Edit test & parameters</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
