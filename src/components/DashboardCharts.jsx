import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { Skeleton } from './Skeleton';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__label">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="chart-tooltip__row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                backgroundColor: entry.color,
                display: 'inline-block',
              }}
            />
            <span>{entry.name}</span>
          </span>
          <span className="chart-tooltip__value">{Number(entry.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

const PERIOD_OPTIONS = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

export function DashboardCharts({
  period,
  onPeriodChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onResetFilters,
  registrations = [],
  activitySeries = [],
  loading = false,
  error = '',
  onRetry,
  chartHeight = 250,
}) {
  const { isDark } = useTheme();
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const hasDateFilter = Boolean(startDate || endDate);

  return (
    <section aria-label="Workspace analytics charts" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="section-toolbar">
        <div>
          <h2 className="section-heading">Trends &amp; Engagement</h2>
          <p className="section-sub">
            Filter registrations, active users, logins, and feed engagement by cadence or date range.
          </p>
        </div>

        <div className="toolbar-controls">
          <div className="segmented" role="group" aria-label="Chart time period">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`segmented__btn${period === opt.key ? ' segmented__btn--active' : ''}`}
                onClick={() => onPeriodChange(opt.key)}
                aria-pressed={period === opt.key}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="date-range-group">
            <label htmlFor="chart-start-date" className="sr-only">
              Start date
            </label>
            <input
              id="chart-start-date"
              type="date"
              className="date-input"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              aria-label="Chart start date"
            />
            <span className="date-sep" aria-hidden="true">
              to
            </span>
            <label htmlFor="chart-end-date" className="sr-only">
              End date
            </label>
            <input
              id="chart-end-date"
              type="date"
              className="date-input"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              aria-label="Chart end date"
            />
            {hasDateFilter && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onResetFilters}
                aria-label="Reset chart date range"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {error ? (
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="alert alert--danger" role="alert">
            <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <div>{error}</div>
              {onRetry && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ marginTop: '0.65rem' }}
                  onClick={onRetry}
                >
                  Retry loading charts
                </button>
              )}
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className="charts-grid" aria-busy="true">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="chart-card">
              <Skeleton width="42%" height={18} />
              <Skeleton width="65%" height={12} />
              <Skeleton width="100%" height={chartHeight} />
            </div>
          ))}
        </div>
      ) : registrations.length === 0 && activitySeries.length === 0 ? (
        <div className="card empty-state">
          <p className="empty-state__title">No chart data in selected date range</p>
          <p className="empty-state__desc">
            Try widening your start and end dates or resetting the date range filter.
          </p>
          {hasDateFilter && (
            <button type="button" className="btn btn--secondary btn--sm" onClick={onResetFilters}>
              Reset date range
            </button>
          )}
        </div>
      ) : (
        <div className="charts-grid">
          {/* 1. Registrations Over Time */}
          <article className="chart-card">
            <div className="chart-card__header">
              <div>
                <h3 className="chart-card__title">Registrations over time</h3>
                <p className="chart-card__subtitle">New employee accounts onboarded</p>
              </div>
            </div>
            <div className="chart-card__canvas" style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={registrations} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kintraRegFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="registrations"
                    name="Registrations"
                    stroke="#4f46e5"
                    strokeWidth={2.2}
                    fill="url(#kintraRegFill)"
                    animationDuration={260}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* 2. Active Users */}
          <article className="chart-card">
            <div className="chart-card__header">
              <div>
                <h3 className="chart-card__title">Active users</h3>
                <p className="chart-card__subtitle">Unique employees interacting with the workspace</p>
              </div>
            </div>
            <div className="chart-card__canvas" style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activitySeries} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="activeUsers"
                    name="Active users"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={38}
                    animationDuration={260}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* 3. Login Activity */}
          <article className="chart-card">
            <div className="chart-card__header">
              <div>
                <h3 className="chart-card__title">Login activity</h3>
                <p className="chart-card__subtitle">Total authenticated sign-ins recorded</p>
              </div>
            </div>
            <div className="chart-card__canvas" style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activitySeries} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="logins"
                    name="Logins"
                    stroke="#7c3aed"
                    strokeWidth={2.4}
                    dot={{ r: 3.5, fill: '#7c3aed', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                    animationDuration={260}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* 4. Feed Engagement (Likes + Comments) */}
          <article className="chart-card">
            <div className="chart-card__header">
              <div>
                <h3 className="chart-card__title">Feed engagement</h3>
                <p className="chart-card__subtitle">Combined likes and comments on workplace posts</p>
              </div>
            </div>
            <div className="chart-card__canvas" style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activitySeries} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="likes"
                    name="Likes"
                    fill="#3b82f6"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={22}
                    animationDuration={260}
                  />
                  <Bar
                    dataKey="comments"
                    name="Comments"
                    fill="#7c3aed"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={22}
                    animationDuration={260}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
