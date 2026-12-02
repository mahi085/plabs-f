import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts'
import { money } from '../../utils/format.js'

export const COLORS = ['#3975ea', '#23b1ac', '#91b6ff', '#f4bd65', '#9b8beb', '#e18b9d']
const axis = { fontSize: 11, fill: '#8b97aa', fontFamily: 'inherit' }
function ChartTooltip({ active, payload, label, currency }) {
  return active && payload?.length ? (
    <div className="chart-tooltip">
      <strong>{label || payload[0]?.name}</strong>
      {payload.map((p, i) => (
        <div key={i}>
          <span style={{ background: p.color || p.fill }} />
          {p.name}
          <b>{currency ? money(p.value) : p.value}</b>
        </div>
      ))}
    </div>
  ) : null
}
export function TrendChart({
  data,
  keys = [{ key: 'patients', name: 'Patients', color: '#3975ea' }],
  currency = false,
  height = 235,
}) {
  return (
    <div className="chart-container" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 15, right: 12, left: currency ? 0 : -22, bottom: 0 }}>
          <defs>
            {keys.map(({ key, color }) => (
              <linearGradient id={`gradient-${key}`} key={key} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.17} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e9edf3" />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={axis}
            dy={10}
            minTickGap={24}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={axis}
            allowDecimals={false}
            tickFormatter={(v) => (currency ? money(v, true) : v)}
          />
          <Tooltip content={<ChartTooltip currency={currency} />} />
          {keys.map(({ key, name, color }) => (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              name={name}
              stroke={color}
              strokeWidth={2.7}
              fill={`url(#gradient-${key})`}
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 3 }}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
export function DonutChart({ data, total, label = 'total tests' }) {
  return (
    <div className="donut-layout">
      <div className="donut-graphic">
        <ResponsiveContainer width="100%" height={175}>
          <PieChart>
            <Pie
              data={data.filter((d) => d.value > 0)}
              dataKey="value"
              nameKey="name"
              innerRadius={60}
              outerRadius={78}
              paddingAngle={4}
              cornerRadius={4}
              stroke="none"
              isAnimationActive={false}
            >
              {data
                .filter((d) => d.value > 0)
                .map((d, i) => (
                  <Cell key={d.name} fill={d.color || COLORS[i % COLORS.length]} />
                ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-label">
          <strong>{total ?? data.reduce((s, d) => s + d.value, 0)}</strong>
          <span>{label}</span>
        </div>
      </div>
      <div className="donut-legend">
        {data.map((d, i) => (
          <div key={d.name}>
            <span style={{ background: d.color || COLORS[i % COLORS.length] }} />
            <span>{d.name}</span>
            <strong>{d.value}</strong>
            <small>
              {Math.round(
                (d.value / (total || data.reduce((s, item) => s + item.value, 0) || 1)) * 100,
              )}
              %
            </small>
          </div>
        ))}
      </div>
    </div>
  )
}
export function ComparisonChart({
  data,
  dataKey = 'value',
  color = '#3975ea',
  height = 235,
  currency = false,
}) {
  return (
    <div className="chart-container" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barSize={23} margin={{ left: -10, top: 10, right: 8 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#e9edf3" />
          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={axis} minTickGap={16} />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={axis}
            allowDecimals={false}
            tickFormatter={(v) => (currency ? money(v, true) : v)}
          />
          <Tooltip content={<ChartTooltip currency={currency} />} cursor={{ fill: '#f3f6fb' }} />
          <Bar
            dataKey={dataKey}
            name={currency ? 'Revenue' : 'Count'}
            fill={color}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
