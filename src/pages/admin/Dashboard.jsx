import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, subDays, subMonths, differenceInCalendarDays, parseISO } from 'date-fns'
import {
  Users,
  FlaskConical,
  FileCheck2,
  Wallet,
  Plus,
  Download,
  Clock3,
  TestTubes,
  CheckCheck,
  CreditCard,
  Building2,
  Layers,
  BadgeIndianRupee,
  Activity,
  CircleCheck,
  CalendarDays,
  ChevronRight,
} from 'lucide-react'
import { useApp, canAccess } from '../../context/AppContext.jsx'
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
import { dateLabel, downloadCSV, inRange, money, number, today } from '../../utils/format.js'

export function buildDailyData(data, range) {
  const end = range.end ? new Date(`${range.end}T12:00:00`) : new Date()
  const earliest =
    [...data.patients, ...data.bookings, ...data.invoices]
      .map((r) => r.date)
      .filter(Boolean)
      .sort()[0] || today()
  const start = parseISO(range.start || earliest)
  const days = Math.max(1, differenceInCalendarDays(end, start) + 1)
  return Array.from({ length: days }, (_, i) => {
    const d = format(subDays(end, days - i - 1), 'yyyy-MM-dd')
    return {
      name: dateLabel(d, days > 10 ? 'dd MMM' : 'EEE, dd'),
      date: d,
      patients: data.patients.filter((p) => p.date === d).length,
      bookings: data.bookings.filter((b) => b.date === d).length,
      revenue: data.invoices.filter((r) => r.date === d).reduce((s, r) => s + r.paid, 0),
      samples: data.samples.filter((s) => s.date === d).length,
    }
  })
}
export function monthlyPlatformData(data) {
  return Array.from({ length: 6 }, (_, i) => {
    const month = format(subMonths(new Date(), 5 - i), 'yyyy-MM')
    return {
      name: format(subMonths(new Date(), 5 - i), 'MMM'),
      revenue: data.payments
        .filter((p) => p.date.startsWith(month) && p.status === 'Paid')
        .reduce((s, p) => s + p.amount, 0),
      labs: data.labs.filter((l) => l.date.startsWith(month)).length,
    }
  })
}
export default function Dashboard() {
  const { data, user, staffRole } = useApp()
  const navigate = useNavigate()
  const { range, control, preset } = useDateFilter()
  const [chartMetric, setChartMetric] = useState('patients')
  const [recentTab, setRecentTab] = useState('Bookings')
  const isSuper = user.role === 'super-admin'
  const base = `/${user.role}`
  const permitted = (slug) => isSuper || canAccess(staffRole, slug.split('?')[0])
  const go = (slug) => permitted(slug) && navigate(`${base}/${slug}`)
  const bookings = data.bookings.filter((b) => inRange(b.date, range))
  const invoices = data.invoices.filter((b) => inRange(b.date, range))
  const reports = data.reports.filter((b) => inRange(b.date, range))
  const samples = data.samples.filter((b) => inRange(b.date, range))
  const collected = invoices.reduce((s, i) => s + i.paid, 0)
  const paidPlatform = data.payments.filter((p) => p.status === 'Paid')
  const totalRevenue = paidPlatform.reduce((s, p) => s + p.amount, 0)
  const subscriptions = data.subscriptions.filter((s) => s.status === 'Active')
  const mrr = subscriptions.reduce(
    (s, sub) => s + (data.plans.find((p) => p.name === sub.plan)?.price || 0),
    0,
  )
  const reportReady = reports.filter((r) => ['Approved', 'Delivered'].includes(r.status)).length
  const primary = isSuper
    ? [
        {
          label: 'Registered laboratories',
          value: number(data.labs.length),
          icon: Building2,
          change: `${data.labs.filter((l) => l.status === 'Active').length} active`,
          description: 'Growing together',
          slug: 'laboratories',
        },
        {
          label: 'Active subscriptions',
          value: number(subscriptions.length),
          icon: Layers,
          color: 'teal',
          change: 'Current plans',
          description: 'Across the platform',
          slug: 'subscriptions',
        },
        {
          label: 'Total revenue',
          value: money(totalRevenue),
          icon: Wallet,
          color: 'purple',
          description: 'All successful transactions',
          slug: 'payments',
        },
        {
          label: 'Monthly recurring revenue',
          value: money(mrr),
          icon: BadgeIndianRupee,
          color: 'orange',
          description: 'From active subscriptions',
          slug: 'analytics',
        },
      ]
    : [
        {
          label: 'Total patients',
          value: number(data.patients.length),
          icon: Users,
          change: `+${data.patients.filter((p) => p.date === today()).length} today`,
          description: 'People in your care',
          slug: 'patients',
        },
        {
          label: 'Test bookings',
          value: number(bookings.length),
          icon: FlaskConical,
          color: 'teal',
          change: `${data.bookings.filter((b) => b.date === today()).length} today`,
          description: 'A clearer picture',
          slug: 'bookings',
        },
        {
          label: 'Reports ready',
          value: number(reportReady),
          icon: FileCheck2,
          color: 'purple',
          description: `${reports.filter((r) => r.status === 'Pending Verification').length} awaiting verification`,
          slug: 'reports',
        },
        {
          label: 'Revenue collected',
          value: money(collected),
          icon: Wallet,
          color: 'orange',
          description: `${money(invoices.reduce((s, i) => s + i.total - i.paid, 0))} pending collection`,
          slug: 'billing',
        },
      ]
  const mini = isSuper
    ? [
        {
          label: 'Active labs',
          value: data.labs.filter((l) => l.status === 'Active').length,
          icon: CircleCheck,
          color: 'teal',
          slug: 'laboratories',
        },
        {
          label: 'Inactive labs',
          value: data.labs.filter((l) => l.status === 'Inactive').length,
          icon: Clock3,
          color: 'orange',
          slug: 'laboratories',
        },
        {
          label: 'Total branches',
          value: data.branches.length,
          icon: Building2,
          color: 'blue',
          slug: 'branches',
        },
        {
          label: 'Platform patients',
          value: data.patients.length,
          icon: Users,
          color: 'purple',
          slug: 'analytics',
        },
        {
          label: 'Tests booked',
          value: data.bookings.reduce((s, b) => s + b.testIds.length, 0),
          icon: FlaskConical,
          color: 'teal',
          slug: 'analytics',
        },
        {
          label: 'Pending payments',
          value: data.payments.filter((p) => p.status === 'Pending').length,
          icon: CreditCard,
          color: 'orange',
          slug: 'payments',
        },
      ]
    : [
        {
          label: 'Patients today',
          value: data.patients.filter((p) => p.date === today()).length,
          icon: Users,
          color: 'blue',
          slug: 'patients',
        },
        {
          label: 'Pending samples',
          value: samples.filter((s) => s.status === 'Pending Collection').length,
          icon: Clock3,
          color: 'orange',
          slug: 'samples',
        },
        {
          label: 'In processing',
          value: samples.filter((s) => s.status === 'Processing').length,
          icon: TestTubes,
          color: 'blue',
          slug: 'samples',
        },
        {
          label: 'Completed tests',
          value: bookings
            .filter((b) => b.status === 'Completed')
            .reduce((s, b) => s + b.testIds.length, 0),
          icon: CheckCheck,
          color: 'teal',
          slug: 'bookings',
        },
        {
          label: 'Pending reports',
          value: reports.filter((r) => !['Approved', 'Delivered'].includes(r.status)).length,
          icon: FileCheck2,
          color: 'purple',
          slug: 'reports',
        },
        {
          label: 'Revenue today',
          value: money(
            data.invoices.filter((i) => i.date === today()).reduce((s, i) => s + i.paid, 0),
          ),
          icon: CreditCard,
          color: 'orange',
          slug: 'billing',
        },
      ]
  const statusData = ['Completed', 'Processing', 'Sample Collected', 'Booked', 'Cancelled']
    .map((name, i) => ({
      name,
      value: bookings.filter((b) => b.status === name).length,
      color: COLORS[i],
    }))
    .filter((d) => d.value > 0)
  const planData = data.plans.map((plan, i) => ({
    name: plan.name,
    value: data.subscriptions.filter((s) => s.plan === plan.name).length,
    color: COLORS[i],
  }))
  const popular = data.tests
    .map((t) => ({ ...t, count: bookings.filter((b) => b.testIds.includes(t.id)).length }))
    .sort((a, b) => b.count - a.count)
    .filter((t) => t.count > 0)
    .slice(0, 4)
  const exportSummary = () =>
    downloadCSV(
      'plabs-overview',
      [...primary, ...mini].map((s) => ({ metric: s.label, value: s.value, range: preset })),
    )
  const person = (id) => data.patients.find((p) => p.id === id)
  const recentColumns =
    recentTab === 'Bookings'
      ? [
          {
            key: 'patientId',
            label: 'Patient',
            render: (r) => <PersonCell name={person(r.patientId)?.name} subtitle={r.patientId} />,
          },
          {
            key: 'testIds',
            label: 'Test / profile',
            render: (r) => (
              <span className="test-cell">
                {data.tests.find((t) => t.id === r.testIds[0])?.name}
                {r.testIds.length > 1 && <small>+{r.testIds.length - 1} more test</small>}
              </span>
            ),
          },
          { key: 'date', label: 'Date', render: (r) => dateLabel(r.date, 'dd MMM') },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'total',
            label: 'Amount',
            render: (r) => <strong className="amount">{money(r.total)}</strong>,
          },
        ]
      : recentTab === 'Patients'
        ? [
            {
              key: 'name',
              label: 'Patient',
              render: (p) => <PersonCell name={p.name} subtitle={p.id} />,
            },
            { key: 'gender', label: 'Gender' },
            { key: 'phone', label: 'Contact' },
            { key: 'date', label: 'Registered', render: (p) => dateLabel(p.date, 'dd MMM') },
            { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
          ]
        : recentTab === 'Payments'
          ? [
              {
                key: 'patientId',
                label: 'Patient',
                render: (r) => <PersonCell name={person(r.patientId)?.name} subtitle={r.id} />,
              },
              { key: 'paymentMethod', label: 'Method' },
              { key: 'total', label: 'Amount', render: (r) => money(r.total) },
              { key: 'paid', label: 'Received', render: (r) => money(r.paid) },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]
          : [
              {
                key: 'patientId',
                label: 'Patient',
                render: (r) => <PersonCell name={person(r.patientId)?.name} subtitle={r.id} />,
              },
              { key: 'bookingId', label: 'Booking' },
              { key: 'date', label: 'Report date', render: (r) => dateLabel(r.date, 'dd MMM') },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            ]
  const recentRows =
    recentTab === 'Bookings'
      ? bookings
      : recentTab === 'Patients'
        ? data.patients.filter((p) => inRange(p.date, range))
        : recentTab === 'Payments'
          ? invoices
          : reports.filter((r) => !['Approved', 'Delivered'].includes(r.status))
  const platformColumns = [
    {
      key: 'name',
      label: 'Laboratory',
      render: (l) => <PersonCell name={l.name} subtitle={l.city} />,
    },
    { key: 'plan', label: 'Plan', render: (l) => <span className="plan-badge">{l.plan}</span> },
    { key: 'date', label: 'Registered', render: (l) => dateLabel(l.date) },
    { key: 'status', label: 'Status', render: (l) => <StatusBadge status={l.status} /> },
  ]
  return (
    <>
      <PageHeading
        eyebrow={dateLabel(today(), 'EEEE, dd MMMM yyyy')}
        title={isSuper ? 'Your platform at a glance' : 'Good morning, Dr. Mehta'}
        description={
          isSuper
            ? 'A clear view of your laboratories, subscriptions and growth.'
            : 'Here’s what’s happening at your laboratory today.'
        }
      >
        <Button variant="secondary" icon={Download} onClick={exportSummary}>
          Export overview
        </Button>
        {permitted(isSuper ? 'laboratories' : 'bookings') && (
          <Button icon={Plus} onClick={() => go(isSuper ? 'laboratories?new=1' : 'bookings?new=1')}>
            {isSuper ? 'Add laboratory' : 'New booking'}
          </Button>
        )}
      </PageHeading>
      <div className="overview-toolbar">
        <div className="overview-tabs">
          <span className="active-tab">
            <Activity size={15} />
            {isSuper ? 'Platform overview' : 'Lab overview'}
          </span>
          <span className="live-label">
            <span />
            Live workspace
          </span>
        </div>
        <div className="overview-date">
          <CalendarDays size={16} />
          {control}
        </div>
      </div>
      <div className="stats-grid">
        {primary.map((stat) => (
          <StatCard
            key={stat.label}
            {...stat}
            onClick={permitted(stat.slug) ? () => go(stat.slug) : undefined}
          />
        ))}
      </div>
      <div className="mini-stats-strip">
        {mini.map(({ icon: Icon, ...s }) => (
          <button
            disabled={!permitted(s.slug)}
            key={s.label}
            onClick={() => go(s.slug)}
            className="mini-stat"
          >
            <span className={`mini-icon ${s.color}`}>
              <Icon size={17} />
            </span>
            <span>
              <small>{s.label}</small>
              <strong>{s.value}</strong>
            </span>
          </button>
        ))}
      </div>
      <div className="dashboard-chart-grid">
        <Card
          title={isSuper ? 'Revenue performance' : 'Patient activity'}
          subtitle={
            isSuper
              ? 'A six-month view of platform collections'
              : 'Every visit is a step toward better health'
          }
          action={
            isSuper ? (
              <span className="chart-period">Last 6 months</span>
            ) : (
              <Select
                label="Chart metric"
                options={[
                  { value: 'patients', label: 'Patients' },
                  { value: 'bookings', label: 'Test bookings' },
                  { value: 'revenue', label: 'Daily revenue' },
                ]}
                value={chartMetric}
                onChange={setChartMetric}
              />
            )
          }
        >
          <div className="chart-headline">
            <strong>
              {isSuper
                ? money(totalRevenue)
                : chartMetric === 'revenue'
                  ? money(collected)
                  : number(
                      chartMetric === 'patients'
                        ? data.patients.filter((p) => inRange(p.date, range)).length
                        : bookings.length,
                    )}
            </strong>
            <span>
              {isSuper
                ? 'collected across the platform'
                : `${chartMetric === 'revenue' ? 'collected' : chartMetric === 'patients' ? 'registered patients' : 'test bookings'} in this period`}
            </span>
            <div className="chart-legend">
              <span />
              {isSuper
                ? 'Revenue'
                : chartMetric === 'revenue'
                  ? 'Daily revenue'
                  : chartMetric === 'patients'
                    ? 'Patients'
                    : 'Bookings'}
            </div>
          </div>
          <TrendChart
            data={isSuper ? monthlyPlatformData(data) : buildDailyData(data, range)}
            currency={isSuper || chartMetric === 'revenue'}
            keys={[
              {
                key: isSuper ? 'revenue' : chartMetric,
                name:
                  isSuper || chartMetric === 'revenue'
                    ? 'Revenue'
                    : chartMetric === 'patients'
                      ? 'Patients'
                      : 'Bookings',
                color: '#3975ea',
              },
            ]}
          />
        </Card>
        <Card
          title={isSuper ? 'Subscription mix' : 'Test booking status'}
          subtitle={
            isSuper ? 'The right plan for every laboratory' : 'A closer look at your lab’s workflow'
          }
          action={
            <span className="subtle-icon">
              <FlaskConical size={18} />
            </span>
          }
        >
          <DonutChart
            data={isSuper ? planData : statusData}
            total={isSuper ? data.subscriptions.length : bookings.length}
            label={isSuper ? 'subscriptions' : 'total bookings'}
          />
        </Card>
      </div>
      <div className="dashboard-bottom-grid">
        <div>
          <div className="section-heading">
            <div>
              <h2>{isSuper ? 'Your laboratory network' : 'The latest at your lab'}</h2>
              <p>
                {isSuper
                  ? 'Connected laboratories across the platform'
                  : 'Stay on top of the details that matter'}
              </p>
            </div>
            {permitted(
              isSuper
                ? 'laboratories'
                : recentTab === 'Patients'
                  ? 'patients'
                  : recentTab === 'Payments'
                    ? 'billing'
                    : recentTab === 'Pending reports'
                      ? 'reports'
                      : 'bookings',
            ) && (
              <button
                className="text-button"
                onClick={() =>
                  go(
                    isSuper
                      ? 'laboratories'
                      : recentTab === 'Patients'
                        ? 'patients'
                        : recentTab === 'Payments'
                          ? 'billing'
                          : recentTab === 'Pending reports'
                            ? 'reports'
                            : 'bookings',
                  )
                }
              >
                View all
                <ChevronRight size={14} />
              </button>
            )}
          </div>
          {!isSuper && (
            <div className="table-tabs">
              {['Bookings', 'Patients', 'Pending reports', 'Payments'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setRecentTab(tab)}
                  className={recentTab === tab ? 'active' : ''}
                >
                  {tab}
                </button>
              ))}
            </div>
          )}
          <DataTable
            compact
            rows={isSuper ? data.labs : recentRows.slice(0, 5)}
            columns={isSuper ? platformColumns : recentColumns}
            pageSize={5}
          />
          <div className="popular-tests">
            <div className="section-heading">
              <div>
                <h2>{isSuper ? 'Laboratory registrations' : 'Popular tests'}</h2>
                <p>
                  {isSuper
                    ? 'New laboratories joining the network'
                    : 'Most requested in this period'}
                </p>
              </div>
              <span className="small-label">{isSuper ? 'Last 6 months' : preset}</span>
            </div>
            {isSuper ? (
              <ComparisonChart
                data={monthlyPlatformData(data)}
                dataKey="labs"
                height={150}
                color="#23b1ac"
              />
            ) : (
              <div className="popular-test-grid">
                {popular.length ? (
                  popular.map((test, i) => (
                    <div key={test.id}>
                      <span className={`test-icon color-${i}`}>
                        <FlaskConical size={18} />
                      </span>
                      <span>
                        <strong>{test.name}</strong>
                        <small>
                          {test.count} bookings · {money(test.price)}
                        </small>
                        <span className="progress-track">
                          <span
                            style={{
                              width: `${(test.count / popular[0].count) * 100}%`,
                              background: COLORS[i],
                            }}
                          />
                        </span>
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="muted">No tests booked in this period.</p>
                )}
              </div>
            )}
          </div>
        </div>
        <Card
          title="Recent activity"
          subtitle="The small moments. The big picture."
          className="activity-card"
          action={
            <span className="activity-live">
              <span />
              Live
            </span>
          }
        >
          <div className="activity-list">
            {data.activity
              .filter((a) => (isSuper ? a.type === 'platform' : a.type !== 'platform'))
              .slice(0, 5)
              .map((a, i) => (
                <div key={a.id} className="activity-item">
                  <span className={`activity-icon color-${i % 5}`}>
                    {a.type === 'payment' ? (
                      <Wallet size={15} />
                    ) : a.type === 'report' ? (
                      <FileCheck2 size={15} />
                    ) : a.type === 'platform' ? (
                      <Building2 size={15} />
                    ) : (
                      <Users size={15} />
                    )}
                  </span>
                  <div>
                    <p>{a.title}</p>
                    <span>{a.detail}</span>
                    <small>{dateLabel(a.date, 'dd MMM, hh:mm a')}</small>
                  </div>
                </div>
              ))}
          </div>
          <div className="care-note">
            <span className="care-note-icon">
              <FlaskConical size={25} strokeWidth={1.3} />
            </span>
            <h3>
              More focus.
              <br />
              Better care.
            </h3>
            <p>Your workspace brings the details together, so you can focus on what matters.</p>
            <span>THAT’S THE PLABS WAY.</span>
          </div>
        </Card>
      </div>
    </>
  )
}
