import { useState } from 'react'
import { format, parseISO, subDays } from 'date-fns'
import { Users, FlaskConical, Wallet, Download, TrendingUp, Building2 } from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'
import {
  Button,
  Card,
  DataTable,
  PageHeading,
  PersonCell,
  Select,
  StatCard,
  StatusBadge,
  useDateFilter,
} from '../../components/common/UI.jsx'
import { ComparisonChart, DonutChart, TrendChart, COLORS } from '../../components/charts/Charts.jsx'
import { buildDailyData, monthlyPlatformData } from './Dashboard.jsx'
import { dateLabel, downloadCSV, inRange, money, today } from '../../utils/format.js'

const reportNames = [
  'Daily Patient Report',
  'Monthly Patient Report',
  'Test-wise Revenue',
  'Daily Collection',
  'Monthly Revenue',
  'Pending Reports',
  'Completed Reports',
  'Sample Status',
  'Doctor Referral Report',
]
export default function Analytics() {
  const { data, user } = useApp()
  const isSuper = user.role === 'super-admin'
  const { range, control, preset } = useDateFilter('Last 30 Days')
  const [report, setReport] = useState('Daily Patient Report')
  const patients = data.patients.filter((p) => inRange(p.date, range))
  const bookings = data.bookings.filter((p) => inRange(p.date, range))
  const invoices = data.invoices.filter((p) => inRange(p.date, range))
  const payments = data.payments.filter((p) => inRange(p.date, range))
  const revenue = (isSuper ? payments.filter((p) => p.status === 'Paid') : invoices).reduce(
    (s, i) => s + (isSuper ? i.amount : i.paid),
    0,
  )
  const paidRecords = isSuper ? data.payments.filter((p) => p.status === 'Paid') : data.invoices
  const annualRevenue = paidRecords
    .filter((p) => p.date.startsWith(today().slice(0, 4)))
    .reduce((s, p) => s + (isSuper ? p.amount : p.paid), 0)
  const periodDays =
    range.start && range.end
      ? Math.max(1, Math.ceil((parseISO(range.end) - parseISO(range.start)) / 86400000) + 1)
      : 30
  const previousEnd = format(subDays(parseISO(range.start || today()), 1), 'yyyy-MM-dd')
  const previousStart = format(subDays(parseISO(previousEnd), periodDays - 1), 'yyyy-MM-dd')
  const previousRevenue = paidRecords
    .filter((p) => inRange(p.date, { start: previousStart, end: previousEnd }))
    .reduce((s, p) => s + (isSuper ? p.amount : p.paid), 0)
  const growth = previousRevenue
    ? `${(((revenue - previousRevenue) / previousRevenue) * 100).toFixed(1)}%`
    : revenue > 0
      ? 'New revenue'
      : '0%'
  const monthly = monthlyPlatformData({
    ...data,
    payments,
    labs: data.labs.filter((l) => inRange(l.date, range)),
  })
  const daily = buildDailyData(data, range)
  const totalTests = bookings.reduce((s, b) => s + b.testIds.length, 0)
  const testRevenue = data.tests
    .map((t) => ({
      id: t.id,
      name: t.name,
      category: t.category,
      count: bookings.filter((b) => b.testIds.includes(t.id) && b.status !== 'Cancelled').length,
      revenue: Math.round(
        invoices
          .filter((i) => i.testIds.includes(t.id))
          .reduce(
            (s, i) =>
              s +
              (i.paid * (i.lineItems?.find((l) => l.id === t.id)?.price ?? t.price)) /
                (i.subtotal || 1),
            0,
          ),
      ),
    }))
    .sort((a, b) => b.revenue - a.revenue)
  const dateRows = (records, monthly = false) => {
    const map = new Map()
    records.forEach((r) => {
      const key = monthly ? r.date.slice(0, 7) : r.date
      const current = map.get(key) || { id: key, date: key, count: 0, revenue: 0, total: 0, due: 0 }
      current.count++
      current.revenue += r.paid || 0
      current.total += r.total || 0
      current.due += (r.total || 0) - (r.paid || 0)
      map.set(key, current)
    })
    return [...map.values()].sort((a, b) => b.date.localeCompare(a.date))
  }
  const patientColumn = {
    key: 'patientId',
    label: 'Patient',
    render: (r) => (
      <PersonCell
        name={data.patients.find((p) => p.id === r.patientId)?.name}
        subtitle={r.patientId}
      />
    ),
    export: (r) => data.patients.find((p) => p.id === r.patientId)?.name,
  }
  const statusColumn = {
    key: 'status',
    label: 'Status',
    render: (r) => <StatusBadge status={r.status} />,
  }
  const dateColumn = { key: 'date', label: 'Date', render: (r) => dateLabel(r.date) }
  let rows = patients
  let columns = [
    { key: 'name', label: 'Patient', render: (p) => <PersonCell name={p.name} subtitle={p.id} /> },
    { key: 'gender', label: 'Gender' },
    { key: 'phone', label: 'Phone' },
    dateColumn,
    statusColumn,
  ]
  if (report === 'Monthly Patient Report') {
    rows = dateRows(patients, true)
    columns = [
      { key: 'date', label: 'Month', render: (r) => dateLabel(`${r.date}-01`, 'MMMM yyyy') },
      { key: 'count', label: 'Registered patients' },
    ]
  }
  if (report === 'Test-wise Revenue') {
    rows = testRevenue
    columns = [
      { key: 'name', label: 'Test' },
      { key: 'category', label: 'Category' },
      { key: 'count', label: 'Bookings' },
      { key: 'revenue', label: 'Collected revenue', render: (r) => money(r.revenue) },
    ]
  }
  if (report === 'Daily Collection' || report === 'Monthly Revenue') {
    rows = dateRows(invoices, report === 'Monthly Revenue')
    columns = [
      {
        key: 'date',
        label: report === 'Monthly Revenue' ? 'Month' : 'Date',
        render: (r) =>
          dateLabel(
            r.date.length === 7 ? `${r.date}-01` : r.date,
            r.date.length === 7 ? 'MMMM yyyy' : 'dd MMM yyyy',
          ),
      },
      { key: 'count', label: 'Invoices' },
      { key: 'total', label: 'Billed', render: (r) => money(r.total) },
      { key: 'revenue', label: 'Collected', render: (r) => money(r.revenue) },
      { key: 'due', label: 'Outstanding', render: (r) => money(r.due) },
    ]
  }
  if (report === 'Pending Reports' || report === 'Completed Reports') {
    rows = data.reports.filter(
      (r) =>
        inRange(r.date, range) &&
        (report === 'Pending Reports'
          ? !['Approved', 'Delivered'].includes(r.status)
          : ['Approved', 'Delivered'].includes(r.status)),
    )
    columns = [
      { key: 'id', label: 'Report ID' },
      patientColumn,
      { key: 'bookingId', label: 'Booking' },
      dateColumn,
      statusColumn,
    ]
  }
  if (report === 'Sample Status') {
    rows = data.samples.filter((r) => inRange(r.date, range))
    columns = [
      { key: 'id', label: 'Sample ID' },
      patientColumn,
      { key: 'sampleType', label: 'Sample type' },
      dateColumn,
      statusColumn,
    ]
  }
  if (report === 'Doctor Referral Report') {
    rows = data.referrals.filter((r) => inRange(r.date, range))
    columns = [
      {
        key: 'doctorId',
        label: 'Doctor',
        render: (r) => data.doctors.find((d) => d.id === r.doctorId)?.name,
        export: (r) => data.doctors.find((d) => d.id === r.doctorId)?.name,
      },
      patientColumn,
      { key: 'bookingId', label: 'Booking' },
      dateColumn,
      { key: 'commission', label: 'Demo commission', render: (r) => money(r.commission) },
      statusColumn,
    ]
  }
  if (isSuper) {
    rows = payments
    columns = [
      { key: 'id', label: 'Transaction' },
      {
        key: 'labId',
        label: 'Laboratory',
        render: (r) => data.labs.find((l) => l.id === r.labId)?.name,
        export: (r) => data.labs.find((l) => l.id === r.labId)?.name,
      },
      { key: 'plan', label: 'Plan' },
      dateColumn,
      { key: 'amount', label: 'Amount', render: (r) => money(r.amount) },
      statusColumn,
    ]
  }
  const exportSummary = () =>
    downloadCSV('plabs-analytics-summary', [
      {
        period: preset,
        registeredPatients: patients.length,
        testBookings: bookings.length,
        collectedRevenue: revenue,
        annualRevenue,
        growth,
      },
    ])
  return (
    <>
      <PageHeading
        eyebrow="MAKE SENSE OF THE BIGGER PICTURE"
        title={isSuper ? 'Revenue analytics' : 'Reports & analytics'}
        description={
          isSuper
            ? 'Understand your platform’s performance, one clear insight at a time.'
            : 'Turn the everyday details into a clearer view of your laboratory.'
        }
      >
        <Button variant="secondary" icon={Download} onClick={exportSummary}>
          Export summary
        </Button>
        {control}
      </PageHeading>
      <div className="stats-grid module-stats">
        <StatCard
          label={isSuper ? 'Revenue in period' : 'Registered patients'}
          value={isSuper ? money(revenue) : patients.length}
          icon={isSuper ? Wallet : Users}
          description={preset}
        />
        <StatCard
          label={isSuper ? 'Annual revenue' : 'Tests booked'}
          value={isSuper ? money(annualRevenue) : totalTests}
          icon={isSuper ? Building2 : FlaskConical}
          color="teal"
          description={isSuper ? `Calendar year ${today().slice(0, 4)}` : preset}
        />
        <StatCard
          label={isSuper ? 'Monthly recurring revenue' : 'Collected revenue'}
          value={money(
            isSuper
              ? data.subscriptions
                  .filter((s) => s.status === 'Active')
                  .reduce(
                    (s, sub) => s + (data.plans.find((p) => p.name === sub.plan)?.price || 0),
                    0,
                  )
              : revenue,
          )}
          icon={Wallet}
          color="purple"
          description={isSuper ? 'Current active subscriptions' : preset}
        />
        <StatCard
          label="Revenue growth"
          value={preset === 'All time' ? '—' : growth}
          icon={TrendingUp}
          color="orange"
          description={
            preset === 'All time'
              ? 'Select a date range to compare'
              : 'Versus the previous equivalent period'
          }
        />
      </div>
      <div className="dashboard-chart-grid">
        <Card
          title={isSuper ? 'Monthly platform revenue' : 'Daily revenue'}
          subtitle="Based on fictional amounts actually marked as received"
        >
          <TrendChart
            data={isSuper ? monthly : daily}
            keys={[{ key: 'revenue', name: 'Revenue', color: '#3975ea' }]}
            currency
          />
        </Card>
        <Card
          title={isSuper ? 'Laboratory health' : 'Test mix'}
          subtitle={
            isSuper ? 'Active and inactive laboratories' : 'The most requested test categories'
          }
        >
          <DonutChart
            data={
              isSuper
                ? ['Active', 'Inactive'].map((name, i) => ({
                    name,
                    value: data.labs.filter((l) => l.status === name).length,
                    color: COLORS[i],
                  }))
                : [...new Set(data.tests.map((t) => t.category))]
                    .map((name, i) => ({
                      name,
                      value: bookings.reduce(
                        (s, b) =>
                          s +
                          b.testIds.filter(
                            (id) => data.tests.find((t) => t.id === id)?.category === name,
                          ).length,
                        0,
                      ),
                      color: COLORS[i % COLORS.length],
                    }))
                    .filter((d) => d.value > 0)
                    .slice(0, 6)
            }
            label={isSuper ? 'laboratories' : 'tests in mix'}
          />
        </Card>
      </div>
      <div className="analytics-extra">
        <Card
          title={isSuper ? 'New laboratory registrations' : 'Patient registration trends'}
          subtitle={
            isSuper ? 'New connections, month by month' : 'A closer look at your selected period'
          }
        >
          <ComparisonChart
            data={isSuper ? monthly : daily}
            dataKey={isSuper ? 'labs' : 'patients'}
            color="#23b1ac"
            height={190}
          />
        </Card>
        <Card
          title={isSuper ? 'Subscriptions by plan' : 'Test-wise collections'}
          subtitle={
            isSuper
              ? 'Plan distribution across your network'
              : 'Received amounts allocated across invoiced tests'
          }
        >
          <ComparisonChart
            data={
              isSuper
                ? data.plans.map((p) => ({
                    name: p.name,
                    value: data.subscriptions.filter((s) => s.plan === p.name).length,
                  }))
                : testRevenue.slice(0, 6).map((t) => ({
                    name: t.name.length > 13 ? `${t.name.slice(0, 11)}…` : t.name,
                    value: t.revenue,
                  }))
            }
            currency={!isSuper}
            height={190}
          />
        </Card>
      </div>
      <DataTable
        key={report}
        title={isSuper ? 'Revenue transactions' : report}
        subtitle={
          isSuper
            ? 'All amounts are fictional demo transactions.'
            : 'Use the report selector to explore nine detailed views.'
        }
        rows={rows}
        columns={columns}
        filename={`plabs-${isSuper ? 'revenue' : report.toLowerCase().replaceAll(' ', '-')}`}
        toolbar={
          !isSuper && (
            <Select
              label="Detailed report"
              value={report}
              onChange={setReport}
              options={reportNames}
            />
          )
        }
      />
    </>
  )
}
