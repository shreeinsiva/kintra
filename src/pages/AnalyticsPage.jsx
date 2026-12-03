import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Download, RefreshCw } from 'lucide-react';
import { DashboardCharts } from '../components/DashboardCharts';
import { Skeleton } from '../components/Skeleton';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';
import { dashboardService } from '../services/dashboardService';
import { employeeService } from '../services/employeeService';
import {
  buildAnalyticsCsv,
  groupEmployeesByDepartment,
  summarizeTimeSeries,
} from '../utils/analyticsHelpers';

function DepartmentTooltip({ active, payload, label }) {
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

export function AnalyticsPage() {
  const { isDark } = useTheme();
  const toast = useToast();

  const [period, setPeriod] = useState('weekly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [registrations, setRegistrations] = useState([]);
  const [activitySeries, setActivitySeries] = useState([]);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [chartsError, setChartsError] = useState('');

  const [employees, setEmployees] = useState([]);
  const [deptLoading, setDeptLoading] = useState(true);
  const [deptError, setDeptError] = useState('');

  const loadSeries = useCallback(async () => {
    setChartsLoading(true);
    setChartsError('');
    try {
      const params = {
        period,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      };
      const [regRes, actRes] = await Promise.all([
        dashboardService.getRegistrations(params),
        dashboardService.getActivity(params),
      ]);
      setRegistrations(regRes?.series || []);
      setActivitySeries(actRes?.series || []);
    } catch (err) {
      setChartsError(err?.message || 'Unable to load analytics data.');
    } finally {
      setChartsLoading(false);
    }
  }, [period, startDate, endDate]);

  const loadDepartments = useCallback(async () => {
    setDeptLoading(true);
    setDeptError('');
    try {
      const res = await employeeService.getEmployees({ page: 1, limit: 100 });
      setEmployees(res?.employees || []);
    } catch (err) {
      setDeptError(err?.message || 'Unable to load department distribution.');
    } finally {
      setDeptLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSeries();
  }, [loadSeries]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const summary = useMemo(
    () => summarizeTimeSeries(registrations, activitySeries),
    [registrations, activitySeries]
  );

  const departmentData = useMemo(
    () => groupEmployeesByDepartment(employees),
    [employees]
  );

  function handleExportCsv() {
    if (registrations.length === 0 && activitySeries.length === 0) {
      toast.warning('Nothing to export', 'Adjust the date range so at least one data point is visible.');
      return;
    }

    const csv = buildAnalyticsCsv(registrations, activitySeries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kintra-analytics-${period}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('CSV exported', `Downloaded kintra-analytics-${period}.csv.`);
  }

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            Expanded reporting across registrations, employee logins, feed engagement, and department presence.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => {
              loadSeries();
              loadDepartments();
            }}
            disabled={chartsLoading}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={handleExportCsv}
            disabled={chartsLoading || (registrations.length === 0 && activitySeries.length === 0)}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Period Summary KPI Strip */}
      <section className="analytics-kpi-strip" aria-label="Selected period totals">
        {chartsLoading ? (
          [1, 2, 3, 4].map((idx) => (
            <div key={idx} className="card analytics-kpi-card">
              <Skeleton width="55%" height={13} />
              <Skeleton width="42%" height={26} />
              <Skeleton width="72%" height={12} />
            </div>
          ))
        ) : (
          <>
            <article className="card analytics-kpi-card">
              <span className="analytics-kpi-card__label">Registrations ({period})</span>
              <span className="analytics-kpi-card__value tabular-nums">
                {summary.totalRegistrations.toLocaleString()}
              </span>
              <span className="analytics-kpi-card__hint">New accounts in selected range</span>
            </article>

            <article className="card analytics-kpi-card">
              <span className="analytics-kpi-card__label">Peak active users</span>
              <span className="analytics-kpi-card__value tabular-nums">
                {summary.peakActiveUsers.toLocaleString()}
              </span>
              <span className="analytics-kpi-card__hint">Highest single-interval concurrency</span>
            </article>

            <article className="card analytics-kpi-card">
              <span className="analytics-kpi-card__label">Total sign-ins</span>
              <span className="analytics-kpi-card__value tabular-nums">
                {summary.totalLogins.toLocaleString()}
              </span>
              <span className="analytics-kpi-card__hint">Authenticated sessions recorded</span>
            </article>

            <article className="card analytics-kpi-card">
              <span className="analytics-kpi-card__label">Feed engagement</span>
              <span className="analytics-kpi-card__value tabular-nums">
                {summary.totalEngagement.toLocaleString()}
              </span>
              <span className="analytics-kpi-card__hint">
                {summary.totalLikes.toLocaleString()} likes · {summary.totalComments.toLocaleString()} comments
              </span>
            </article>
          </>
        )}
      </section>

      {/* Expanded 4-Chart Grid */}
      <DashboardCharts
        period={period}
        onPeriodChange={setPeriod}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onResetFilters={() => {
          setStartDate('');
          setEndDate('');
        }}
        registrations={registrations}
        activitySeries={activitySeries}
        loading={chartsLoading}
        error={chartsError}
        onRetry={loadSeries}
        chartHeight={300}
      />

      {/* Department Presence Breakdown */}
      <section className="card chart-card" aria-label="Team presence by department">
        <div className="chart-card__header">
          <div>
            <h2 className="chart-card__title">Team presence by department</h2>
            <p className="chart-card__subtitle">
              Total directory members compared with currently online employees per department.
            </p>
          </div>
        </div>

        {deptError ? (
          <div className="alert alert--danger" role="alert">
            <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <div>{deptError}</div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                style={{ marginTop: '0.6rem' }}
                onClick={loadDepartments}
              >
                Retry
              </button>
            </div>
          </div>
        ) : deptLoading ? (
          <Skeleton width="100%" height={280} />
        ) : departmentData.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__title">No department data available</p>
            <p className="empty-state__desc">
              Department breakdown will appear automatically once employee records are returned.
            </p>
          </div>
        ) : (
          <div className="chart-card__canvas" style={{ height: Math.max(260, departmentData.length * 44) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={departmentData}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 24, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={120}
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<DepartmentTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="total"
                  name="Total employees"
                  fill="#4f46e5"
                  radius={[0, 6, 6, 0]}
                  barSize={14}
                  animationDuration={260}
                />
                <Bar
                  dataKey="online"
                  name="Currently online"
                  fill="#10b981"
                  radius={[0, 6, 6, 0]}
                  barSize={14}
                  animationDuration={260}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
