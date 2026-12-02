import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Download,
  Plus,
  ArrowUpDown,
  Inbox,
  AlertCircle,
  FlaskConical,
  Check,
  SlidersHorizontal,
} from 'lucide-react'
import { downloadCSV, getDateRange, initials } from '../../utils/format.js'

const openModals = []

export function Logo({ compact = false, light = false }) {
  return (
    <div className={`brand ${light ? 'brand-light' : ''}`}>
      <span className="brand-symbol">
        <FlaskConical size={24} strokeWidth={2.2} />
        <span />
      </span>
      {!compact && (
        <>
          <span className="brand-name">
            plabs<span>.</span>
          </span>
          <span className="brand-tag">LIMS</span>
        </>
      )}
    </div>
  )
}
export function Button({ children, variant = 'primary', icon: Icon, className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} ${className}`} {...props}>
      {Icon && <Icon size={17} strokeWidth={1.8} />}
      {children}
    </button>
  )
}
export function StatusBadge({ status }) {
  const tone = /^(Active|Paid|Approved|Delivered|Completed|In Stock|Resolved|Received)$/.test(
    status,
  )
    ? 'green'
    : /^(Pending|Pending Verification|Pending Collection|Partial|Low Stock|New|Booked|Draft|Scheduled)$/.test(
          status,
        )
      ? 'amber'
      : /^(Inactive|Rejected|Cancelled|Failed|Expired|High)$/.test(status)
        ? 'red'
        : 'blue'
  return (
    <span className={`badge badge-${tone}`}>
      <span className="badge-dot" />
      {status || '—'}
    </span>
  )
}
export function Avatar({ name, size = 'normal', photo }) {
  return (
    <span className={`avatar avatar-${size} color-${(name || '').charCodeAt(0) % 5}`}>
      {photo ? <img src={photo} alt={name} /> : initials(name)}
    </span>
  )
}
export function PersonCell({ name, subtitle, photo }) {
  return (
    <span className="person-cell">
      <Avatar name={name} photo={photo} />
      <span>
        <strong>{name}</strong>
        {subtitle && <small>{subtitle}</small>}
      </span>
    </span>
  )
}
export function PageHeading({ eyebrow, title, description, children }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className="page-actions">{children}</div>
    </div>
  )
}
export function EmptyState({
  title = 'No records found',
  message = 'Try a different search or filter.',
  action,
}) {
  return (
    <div className="empty-state">
      <span>
        <Inbox size={28} />
      </span>
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  )
}
export function Modal({ title, description, children, onClose, wide = false, footer }) {
  const id = useId()
  const ref = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const modal = ref.current
    openModals.push(modal)
    const focusables = () =>
      [
        ...modal.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]'),
      ].filter((el) => !el.disabled && el.offsetParent !== null)
    const timer = setTimeout(() => focusables()[0]?.focus(), 30)
    const keydown = (event) => {
      if (openModals.at(-1) !== modal) return
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab') {
        const elements = focusables()
        const first = elements[0]
        const last = elements.at(-1)
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => {
      clearTimeout(timer)
      const index = openModals.indexOf(modal)
      if (index >= 0) openModals.splice(index, 1)
      document.body.style.overflow = openModals.length ? 'hidden' : overflow
      document.removeEventListener('keydown', keydown)
      previous?.focus()
    }
  }, [onClose])
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className={`modal ${wide ? 'modal-wide' : ''}`}
      >
        <header className="modal-header">
          <div>
            <h2 id={id}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button className="icon-btn" aria-label="Close dialog" onClick={onClose}>
            <X size={20} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </section>
    </div>,
    document.body,
  )
}
export function ConfirmDialog({ title, message, onConfirm, onClose, danger = true }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {danger ? 'Delete record' : 'Confirm'}
          </Button>
        </>
      }
    >
      <div className="confirm-message">
        <AlertCircle size={28} />
        <p>{message}</p>
      </div>
    </Modal>
  )
}
export function FormField({
  label,
  name,
  register,
  errors = {},
  required = false,
  type = 'text',
  options,
  hint,
  className = '',
  children,
  ...props
}) {
  const id = useId()
  const error = errors[name]
  const registration = register
    ? register(name, {
        required: required ? `${label} is required` : false,
        validate: (value) =>
          !required ||
          typeof value !== 'string' ||
          value.trim().length > 0 ||
          `${label} is required`,
        ...(type === 'email'
          ? {
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email address',
              },
            }
          : {}),
        ...(type === 'tel'
          ? { pattern: { value: /^[+\d\s()-]{10,20}$/, message: 'Enter a valid phone number' } }
          : {}),
        ...(type === 'number'
          ? {
              valueAsNumber: true,
              min: { value: props.min ?? 0, message: `Must be at least ${props.min ?? 0}` },
            }
          : {}),
      })
    : {}
  return (
    <div className={`form-field ${className}`}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {(isValidElement(children)
        ? cloneElement(children, { id: children.props.id || id })
        : children) ||
        (options ? (
          <div className="select-wrap">
            <select id={id} aria-invalid={!!error} {...registration} {...props}>
              {options.map((o) => (
                <option
                  key={typeof o === 'string' ? o : o.value}
                  value={typeof o === 'string' ? o : o.value}
                >
                  {typeof o === 'string' ? o : o.label}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </div>
        ) : type === 'textarea' ? (
          <textarea id={id} rows={3} aria-invalid={!!error} {...registration} {...props} />
        ) : (
          <input id={id} type={type} aria-invalid={!!error} {...registration} {...props} />
        ))}
      {error ? (
        <span role="alert" className="field-error">
          {error.message}
        </span>
      ) : (
        hint && <small className="field-hint">{hint}</small>
      )}
    </div>
  )
}
export function Select({ label, options, value, onChange, ...props }) {
  return (
    <div className="select-wrap">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      >
        {options.map((o) => (
          <option
            key={typeof o === 'string' ? o : o.value}
            value={typeof o === 'string' ? o : o.value}
          >
            {typeof o === 'string' ? o : o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </div>
  )
}
export function SearchBar({ value, onChange, placeholder = 'Search records…' }) {
  return (
    <div className="search-input">
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button aria-label="Clear search" onClick={() => onChange('')}>
          <X size={14} />
        </button>
      )}
    </div>
  )
}
export function DateRangeFilter({ value, onChange, custom, onCustomChange }) {
  return (
    <div className="date-filter">
      <Select
        label="Date range"
        value={value}
        onChange={onChange}
        options={[
          'Today',
          'Yesterday',
          'Last 7 Days',
          'Last 30 Days',
          'This Month',
          'All time',
          'Custom Range',
        ]}
      />
      {value === 'Custom Range' && (
        <div className="custom-range">
          <input
            aria-label="Start date"
            type="date"
            value={custom.start || ''}
            max={custom.end || undefined}
            onChange={(e) => onCustomChange({ ...custom, start: e.target.value })}
          />
          <span>to</span>
          <input
            aria-label="End date"
            type="date"
            min={custom.start || undefined}
            value={custom.end || ''}
            onChange={(e) => onCustomChange({ ...custom, end: e.target.value })}
          />
        </div>
      )}
    </div>
  )
}
export function useDateFilter(initial = 'Last 7 Days') {
  const [preset, setPreset] = useState(initial)
  const [custom, setCustom] = useState({ start: '', end: '' })
  return {
    range: getDateRange(preset, custom),
    control: (
      <DateRangeFilter
        value={preset}
        onChange={setPreset}
        custom={custom}
        onCustomChange={setCustom}
      />
    ),
    preset,
  }
}
export function StatCard({
  label,
  value,
  icon: Icon,
  change,
  description,
  color = 'blue',
  spark,
  onClick,
}) {
  const points = spark || [9, 15, 11, 20, 16, 24, 21, 32, 28, 38, 35, 46]
  return (
    <div
      className={`stat-card ${onClick ? 'stat-clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => onClick && ['Enter', ' '].includes(e.key) && onClick()}
    >
      <div className="stat-top">
        <span>{label}</span>
        {Icon && (
          <span className={`stat-icon ${color}`}>
            <Icon size={19} strokeWidth={1.8} />
          </span>
        )}
      </div>
      <div className="stat-value">
        {value}
        <svg className={`sparkline ${color}`} viewBox="0 0 110 50" aria-hidden="true">
          <polyline
            points={points.map((v, i) => `${i * 10},${50 - v}`).join(' ')}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="stat-footer">
        {change && (
          <span className="stat-change">
            <Check size={12} />
            {change}
          </span>
        )}
        <span>{description || 'Across your laboratory'}</span>
      </div>
    </div>
  )
}
export function Card({ title, subtitle, children, action, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="card-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
export function Pagination({ page, totalPages, onPage, total, pageSize }) {
  return (
    <div className="pagination">
      <span>
        Showing{' '}
        <strong>
          {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)}
        </strong>{' '}
        of <strong>{total}</strong> results
      </span>
      <div>
        <button
          className="page-button"
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
          .map((p, i, list) => (
            <span key={p}>
              {i > 0 && p - list[i - 1] > 1 && <span className="page-ellipsis">…</span>}
              <button
                className={`page-button ${p === page ? 'current' : ''}`}
                onClick={() => onPage(p)}
                aria-label={`Page ${p}`}
                aria-current={p === page ? 'page' : undefined}
              >
                {p}
              </button>
            </span>
          ))}
        <button
          className="page-button"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
export function DataTable({
  columns,
  rows,
  title,
  subtitle,
  toolbar,
  actions,
  onAdd,
  addLabel = 'Add new',
  searchPlaceholder = 'Search records…',
  filename = 'plabs-export',
  pageSize = 8,
  compact = false,
  exportable = true,
}) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ key: '', direction: 1 })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState([])
  const filtered = rows.filter(
    (r) =>
      !search ||
      [
        r.id,
        ...Object.entries(r)
          .filter(([key, value]) => key !== 'photo' && ['string', 'number'].includes(typeof value))
          .map(([, value]) => value),
        ...columns.map((c) => (c.export ? c.export(r) : (r[c.key] ?? ''))),
      ]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  const sorted = [...filtered].sort((a, b) => {
    if (!sort.key) return 0
    const column = columns.find((c) => c.key === sort.key)
    const av = column?.sortValue
      ? column.sortValue(a)
      : column?.export
        ? column.export(a)
        : a[sort.key]
    const bv = column?.sortValue
      ? column.sortValue(b)
      : column?.export
        ? column.export(b)
        : b[sort.key]
    return (
      (typeof av === 'number'
        ? av - bv
        : String(av ?? '').localeCompare(String(bv ?? ''), 'en', { numeric: true })) *
      sort.direction
    )
  })
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const visible = sorted.slice((safePage - 1) * pageSize, safePage * pageSize)
  const selectedRows = sorted.filter((r) => selected.includes(r.id))
  function exportRows() {
    downloadCSV(
      filename,
      selectedRows.length ? selectedRows : sorted,
      columns.filter((c) => c.key !== 'actions'),
    )
  }
  return (
    <section className={`card data-card ${compact ? 'data-compact' : ''}`}>
      {title && (
        <div className="card-heading">
          <div>
            <h2>
              {title}
              <span className="count-pill">{rows.length}</span>
            </h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {!compact && (
        <div className="table-toolbar">
          <SearchBar
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
            placeholder={searchPlaceholder}
          />
          <div className="table-filters">
            {toolbar}
            {exportable && (
              <Button variant="secondary" icon={Download} onClick={exportRows}>
                Export{selectedRows.length ? ` (${selectedRows.length})` : ''}
              </Button>
            )}
            {onAdd && (
              <Button icon={Plus} onClick={onAdd}>
                {addLabel}
              </Button>
            )}
          </div>
        </div>
      )}
      {sorted.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {!compact && (
                  <th className="check-cell">
                    <input
                      type="checkbox"
                      aria-label="Select all rows on this page"
                      checked={visible.length > 0 && visible.every((r) => selected.includes(r.id))}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...new Set([...selected, ...visible.map((r) => r.id)])]
                            : selected.filter((id) => !visible.some((r) => r.id === id)),
                        )
                      }
                    />
                  </th>
                )}
                {columns.map((c) => (
                  <th key={c.key}>
                    {c.sortable === false ? (
                      c.label
                    ) : (
                      <button
                        onClick={() =>
                          setSort({
                            key: c.key,
                            direction: sort.key === c.key ? -sort.direction : 1,
                          })
                        }
                      >
                        {c.label}
                        <ArrowUpDown
                          size={12}
                          className={sort.key === c.key ? 'sort-active' : ''}
                        />
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id}>
                  {!compact && (
                    <td className="check-cell">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.id}`}
                        checked={selected.includes(row.id)}
                        onChange={(e) =>
                          setSelected(
                            e.target.checked
                              ? [...selected, row.id]
                              : selected.filter((id) => id !== row.id),
                          )
                        }
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key}>{c.render ? c.render(row) : (row[c.key] ?? '—')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState />
      )}
      {!compact && (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          onPage={setPage}
          total={sorted.length}
          pageSize={pageSize}
        />
      )}
    </section>
  )
}
export function DetailGrid({ items }) {
  return (
    <dl className="detail-grid">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
export function SectionLabel({ children }) {
  return <h3 className="section-label">{children}</h3>
}
export function FilterLabel() {
  return (
    <span className="filter-label">
      <SlidersHorizontal size={15} />
      Filters
    </span>
  )
}
