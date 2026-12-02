import { format, parseISO, subDays, startOfMonth, endOfMonth, differenceInYears } from 'date-fns'

export const today = () => format(new Date(), 'yyyy-MM-dd')
export const dateLabel = (value, pattern = 'dd MMM yyyy') => {
  if (!value) return '—'
  try {
    return format(parseISO(String(value)), pattern)
  } catch {
    return '—'
  }
}
export const money = (value = 0, compact = false) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
    ...(compact ? { notation: 'compact' } : {}),
  }).format(Number(value) || 0)
export const number = (value = 0) => new Intl.NumberFormat('en-IN').format(value)
export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase()
export const ageFromDOB = (value) =>
  value ? Math.max(0, differenceInYears(new Date(), parseISO(value))) : ''
export const nextId = (prefix, rows) =>
  `${prefix}-${Math.max(1000, ...rows.map((row) => Number(row.id.split('-').at(-1)) || 0)) + 1}`

export function getDateRange(preset = 'Last 7 Days', custom = {}) {
  const now = new Date()
  const end = today()
  const day = (n) => format(subDays(now, n), 'yyyy-MM-dd')
  if (preset === 'All time') return { start: '', end: '' }
  if (preset === 'Today') return { start: end, end }
  if (preset === 'Yesterday') return { start: day(1), end: day(1) }
  if (preset === 'Last 7 Days') return { start: day(6), end }
  if (preset === 'Last 30 Days') return { start: day(29), end }
  if (preset === 'This Month')
    return {
      start: format(startOfMonth(now), 'yyyy-MM-dd'),
      end: format(endOfMonth(now), 'yyyy-MM-dd'),
    }
  return custom
}
export const inRange = (date, range) =>
  (!range?.start || String(date).slice(0, 10) >= range.start) &&
  (!range?.end || String(date).slice(0, 10) <= range.end)

export function bookingTotal(testIds, tests, discount = 0, gst = 0) {
  const subtotal = testIds.reduce(
    (sum, id) => sum + Number(tests.find((t) => t.id === id)?.price || 0),
    0,
  )
  const reduction = Math.min(subtotal, Math.max(0, Number(discount) || 0))
  const tax = Math.round(((subtotal - reduction) * Math.max(0, Number(gst) || 0)) / 100)
  return { subtotal, discount: reduction, tax, total: subtotal - reduction + tax }
}

export function downloadCSV(filename, rows, columns) {
  const cols = columns || Object.keys(rows[0] || {}).map((key) => ({ key, label: key }))
  const escape = (value) => {
    let text = Array.isArray(value) ? value.join('; ') : String(value ?? '')
    if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`
    return `"${text.replaceAll('"', '""')}"`
  }
  const content = [
    cols.map((c) => escape(c.label)),
    ...rows.map((row) => cols.map((c) => escape(c.export ? c.export(row) : row[c.key]))),
  ]
    .map((r) => r.join(','))
    .join('\r\n')
  downloadBlob(
    new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8;' }),
    `${filename}.csv`,
  )
}
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
