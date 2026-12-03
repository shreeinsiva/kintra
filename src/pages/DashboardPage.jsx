import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Clock,
  FileText,
  LogIn,
  MessageSquare,
  RefreshCw,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { ActivityList } from '../components/ActivityList';
import { DashboardCharts } from '../components/DashboardCharts';
import { Skeleton } from '../components/Skeleton';
import { StatCard } from '../components/StatCard';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { formatDateTime, formatRelativeTime } from '../utils/formatDate';
import { computeSessionDuration, formatDurationFromSeconds } from '../utils/formatDuration';
import { getInitials } from '../utils/tableHelpers';

export function DashboardPage() {
  const { user } = useAuth();

  // Stats state
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  // Charts & activity state
  const [period, setPeriod] = useState('daily');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [registrations, setRegistrations] = useState([]);
  const [activitySeries, setActivitySeries] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [chartsError, setChartsError] = useState('');

  // Employee sessions state
  const [sessionFilter, setSessionFilter] = useState('all');
  const [sessions, setSessions] = useState([]);
  const [sessionSummary, setSessionSummary] = useState({ online: 0, offline: 0, total: 0 });
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState('');

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const data = await dashboardService.getStats();
      setStats(data);
    } catch (err) {
      setStatsError(err?.message || 'Unable to load dashboard summary statistics.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadCharts = useCallback(async () => {
    setChartsLoading(true);
    setChartsError('');
    try {
      const params = { period, startDate, endDate };
      const [regRes, actRes] = await Promise.all([
        dashboardService.getRegistrations(params),
        dashboardService.getActivity(params),
      ]);
      setRegistrations(regRes?.series || []);
      setActivitySeries(actRes?.series || []);
      if (Array.isArray(actRes?.recentActivity)) {
        setRecentActivity(actRes.recentActivity);
      }
    } catch (err) {
      setChartsError(err?.message || 'Unable to load analytics charts.');
    } finally {
      setChartsLoading(false);
    }
  }, [period, startDate, endDate]);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError('');
    try {
      const data = await dashboardService.getSessions({ status: sessionFilter });
      setSessions(data?.sessions || []);
      if (data?.summary) {
        setSessionSummary(data.summary);
      }
    } catch (err) {
      setSessionsError(err?.message || 'Unable to load employee sessions.');
    } finally {
      setSessionsLoading(false);
    }
  }, [sessionFilter]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadCharts();
  }, [loadCharts]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  function handleRefreshAll() {
    loadStats();
    loadCharts();
    loadSessions();
  }

  const statItems = [
    {
      key: 'totalUsers',
      label: 'Total users',
      value: stats ? stats.totalUsers?.value?.toLocaleString() : '—',
      description: stats?.totalUsers?.description || 'Registered workspace accounts',
      changePercent: stats?.totalUsers?.changePercent,
      icon: Users,
    },
    {
      key: 'currentlyActiveUsers',
      label: 'Currently active',
      value: stats ? stats.currentlyActiveUsers?.value?.toLocaleString() : '—',
      description: stats?.currentlyActiveUsers?.description || 'Active in the last 15 minutes',
      changePercent: stats?.currentlyActiveUsers?.changePercent,
      icon: UserCheck,
    },
    {
      key: 'loggedInToday',
      label: 'Logged in today',
      value: stats ? stats.loggedInToday?.value?.toLocaleString() : '—',
      description: stats?.loggedInToday?.description || 'Unique sign-ins since midnight',
      changePercent: stats?.loggedInToday?.changePercent,
      icon: LogIn,
    },
    {
      key: 'newUsersToday',
      label: 'New users today',
      value: stats ? stats.newUsersToday?.value?.toLocaleString() : '—',
      description: stats?.newUsersToday?.description || 'New accounts created today',
      changePercent: stats?.newUsersToday?.changePercent,
      icon: UserPlus,
    },
    {
      key: 'totalPosts',
      label: 'Total posts',
      value: stats ? stats.totalPosts?.value?.toLocaleString() : '—',
      description: stats?.totalPosts?.description || 'Published updates in the feed',
      changePercent: stats?.totalPosts?.changePercent,
      icon: FileText,
    },
    {
      key: 'totalComments',
      label: 'Total comments',
      value: stats ? stats.totalComments?.value?.toLocaleString() : '—',
      description: stats?.totalComments?.description || 'Replies across team discussions',
      changePercent: stats?.totalComments?.changePercent,
      icon: MessageSquare,
    },
    {
      key: 'averageSessionDuration',
      label: 'Avg. session duration',
      value: stats
        ? formatDurationFromSeconds(stats.averageSessionDuration?.valueSeconds)
        : '—',
      description: stats?.averageSessionDuration?.description || 'Mean duration per active session',
      changePercent: stats?.averageSessionDuration?.changePercent,
      icon: Clock,
    },
    {
      key: 'activeSessions',
      label: 'Active sessions',
      value: stats ? stats.activeSessions?.value?.toLocaleString() : '—',
      description: stats?.activeSessions?.description || 'Open authenticated browser sessions',
      changePercent: stats?.activeSessions?.changePercent,
      icon: Activity,
    },
  ];

  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Dashboard</h1>
          <p className="page-header__subtitle">
            Welcome back, {firstName}. Here is your live overview of employee activity and team engagement.
          </p>
        </div>

        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleRefreshAll}
            disabled={statsLoading && chartsLoading && sessionsLoading}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <Link to="/employees" className="btn btn--primary btn--sm">
            View Directory
          </Link>
        </div>
      </div>

      {/* 8 KPI Stat Cards */}
      <section aria-label="Key workplace metrics">
        {statsError ? (
          <div className="card" style={{ padding: '1.25rem' }}>
            <div className="alert alert--danger" role="alert">
              <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
              <div>
                <div>{statsError}</div>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ marginTop: '0.6rem' }}
                  onClick={loadStats}
                >
                  Retry stats
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="stats-grid">
            {statItems.map((item) => (
              <StatCard
                key={item.key}
                label={item.label}
                value={item.value}
                description={item.description}
                changePercent={item.changePercent}
                icon={item.icon}
                loading={statsLoading}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recharts Trends & Engagement */}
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
        onRetry={loadCharts}
      />

      {/* Online/Offline Employee Sessions + Recent Activity Feed */}
      <section className="dashboard-bottom-grid" aria-label="Employee sessions and recent activity">
        {/* Employee Sessions Table */}
        <article className="panel-card">
          <div className="panel-card__header">
            <div>
              <h2 className="section-heading">Employee sessions</h2>
              <p className="section-sub tabular-nums">
                {sessionSummary.online} online · {sessionSummary.offline} offline · durations computed from backend timestamps
              </p>
            </div>

            <div className="segmented" role="group" aria-label="Filter employee sessions by status">
              {[
                { key: 'all', label: 'All' },
                { key: 'online', label: 'Online' },
                { key: 'offline', label: 'Offline' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`segmented__btn${
                    sessionFilter === opt.key ? ' segmented__btn--active' : ''
                  }`}
                  onClick={() => setSessionFilter(opt.key)}
                  aria-pressed={sessionFilter === opt.key}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {sessionsError ? (
            <div className="panel-card__body">
              <div className="alert alert--danger" role="alert">
                <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                <div>
                  <div>{sessionsError}</div>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    style={{ marginTop: '0.6rem' }}
                    onClick={loadSessions}
                  >
                    Retry sessions
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table data-table--compact">
                <thead>
                  <tr>
                    <th scope="col">Employee</th>
                    <th scope="col">Status</th>
                    <th scope="col">Login time</th>
                    <th scope="col">Last active</th>
                    <th scope="col" className="data-table__numeric">
                      Duration
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sessionsLoading ? (
                    [1, 2, 3, 4, 5].map((idx) => (
                      <tr key={idx} aria-busy="true">
                        <td>
                          <div className="person-cell">
                            <Skeleton width={32} height={32} circle />
                            <Skeleton width={110} height={13} />
                          </div>
                        </td>
                        <td><Skeleton width={56} height={13} /></td>
                        <td><Skeleton width={95} height={13} /></td>
                        <td><Skeleton width={68} height={13} /></td>
                        <td className="data-table__numeric"><Skeleton width={52} height={13} /></td>
                      </tr>
                    ))
                  ) : sessions.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        <div className="empty-state">
                          <p className="empty-state__title">No sessions found</p>
                          <p className="empty-state__desc">
                            No employees currently match the selected session filter.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    sessions.slice(0, 8).map((sess) => {
                      const isOnline = sess.status === 'online';
                      const endTimestamp = sess.endedAt || sess.lastActiveAt || Date.now();
                      const computedDuration = computeSessionDuration(sess.loginAt, endTimestamp);
                      const shortLogin = sess.loginAt
                        ? formatDateTime(sess.loginAt).replace(/,\s*\d{4}/, '')
                        : '—';

                      return (
                        <tr key={sess.id}>
                          <td>
                            <div className="person-cell">
                              <span className="person-cell__avatar">
                                {sess.avatarUrl ? (
                                  <img src={sess.avatarUrl} alt={`${sess.name} avatar`} />
                                ) : (
                                  getInitials(sess.name)
                                )}
                              </span>
                              <div>
                                <div className="person-cell__name">{sess.name}</div>
                                <div className="person-cell__sub">{sess.department}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`status-text ${
                                isOnline ? 'status-text--online' : 'status-text--offline'
                              }`}
                            >
                              {isOnline ? 'Online' : 'Offline'}
                            </span>
                          </td>
                          <td className="tabular-nums" style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                            {shortLogin}
                          </td>
                          <td className="tabular-nums" style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                            {formatRelativeTime(sess.lastActiveAt)}
                          </td>
                          <td className="data-table__numeric mono">{computedDuration}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </article>

        {/* Recent Activity Feed */}
        <article className="panel-card">
          <div className="panel-card__header">
            <div>
              <h2 className="section-heading">Recent activity</h2>
              <p className="section-sub">Latest sign-ins, posts, and team milestones</p>
            </div>
          </div>

          <ActivityList
            items={recentActivity}
            loading={chartsLoading}
            emptyMessage="Workspace activity will appear here as teammates sign in and post updates."
          />
        </article>
      </section>
    </>
  );
}
