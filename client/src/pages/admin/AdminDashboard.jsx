import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Percent,
  Layers,
  Bell,
  History,
  ArrowRight,
  CalendarRange,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api, getErrorMessage } from '../../services/api';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/UI';
import { CallButton } from '../../components/CallButton';
import { formatDateTime } from '../../utils/formatters';

export function AdminDashboard() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data,
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />;

  const {
    activeProgram,
    stats,
    batches = [],
    sessionChart = [],
    recentNotifications = [],
    recentActivity = [],
    unreadNotifications = 0,
  } = data || {};

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle={
          activeProgram
            ? `Active Program: ${activeProgram.name} (${activeProgram.programId}) · ${activeProgram.academicYear}`
            : 'No active placement program yet. Create one to get started.'
        }
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <Link to="/admin/import" className="btn-secondary min-w-0 justify-center px-3 py-2 text-xs sm:px-4 sm:text-sm">
              <span className="truncate">Import Students</span>
            </Link>
            <Link to="/admin/programs" className="btn-primary min-w-0 justify-center px-3 py-2 text-xs sm:px-4 sm:text-sm">
              <CalendarRange className="h-4 w-4 shrink-0" />
              <span className="truncate">Manage Programs</span>
            </Link>
          </div>
        }
      />

      {!activeProgram ? (
        <EmptyState
          icon={CalendarRange}
          title="No placement training program created yet"
          description="Create your first annual PRAGATI program to automatically set up Batch 1, Batch 2, and all four attendance sessions."
          action={
            <Link to="/admin/programs" className="btn-primary">
              Create First Program
            </Link>
          }
        />
      ) : (
        <>
          {/* KPI Cards */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Students"
              value={stats.totalStudents}
              subtext={`Batch 1: ${stats.batch1Students} · Batch 2: ${stats.batch2Students}`}
              icon={Users}
              accent="navy"
            />
            <StatCard
              label="Present Marked"
              value={stats.presentCount}
              subtext="Across all sessions"
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              label="Absent Marked"
              value={stats.absentCount}
              subtext={`${unreadNotifications} unread alert(s)`}
              icon={XCircle}
              accent="rose"
            />
            <StatCard
              label="Attendance %"
              value={`${stats.attendancePercentage}%`}
              subtext={`${stats.pendingCount} pending slot(s)`}
              icon={Percent}
              accent="blue"
            />
          </div>

          {/* Batch Summary Cards */}
          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {batches.map((b) => {
              const trainerNames =
                b.assignedTrainerIds?.map((t) => t.displayName).join(', ') || 'Unassigned';
              const finalizedCount = (b.sessions || []).filter((s) => s.status === 'Finalized').length;
              return (
                <div key={b._id} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-navy-600">
                        {b.batchId}
                      </p>
                      <h2 className="text-lg font-bold text-slate-900">{b.batchName}</h2>
                      <p className="mt-0.5 text-sm text-slate-500">
                        Trainer: <span className="font-semibold text-slate-800">{trainerNames}</span>
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                      <Layers className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="font-semibold text-slate-700">
                      {b.studentCount} Students · {finalizedCount}/4 Sessions Finalized
                    </span>
                    <Link
                      to="/admin/attendance"
                      className="inline-flex items-center gap-1 font-semibold text-navy-700 hover:underline"
                    >
                      Open Attendance <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart & Recent Notifications */}
          <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-navy-900">Session Attendance Breakdown</h2>
                <span className="text-xs font-medium text-slate-500">Combined Batches</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sessionChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Present" fill="#059669" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Absent" fill="#e11d48" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card flex flex-col p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-base font-bold text-navy-900">
                  <Bell className="h-4 w-4 text-rose-600" />
                  Recent Alerts
                </h2>
                <Link to="/admin/notifications" className="text-xs font-semibold text-navy-700 hover:underline">
                  View all
                </Link>
              </div>
              <div className="flex-1 space-y-2.5 overflow-y-auto">
                {recentNotifications.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    No absent-student alerts yet.
                  </p>
                ) : (
                  recentNotifications.slice(0, 5).map((n) => (
                    <div key={n._id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {n.studentId?.name || 'Student'} ({n.studentId?.registerNumber})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {n.batchId?.batchName} · Day {n.sessionId?.dayNumber}{' '}
                            {n.sessionId?.sessionType}
                          </p>
                        </div>
                        <CallButton phone={n.studentId?.phone} phoneInfo={n.phoneInfo} compact />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-navy-900">
                <History className="h-4 w-4 text-navy-700" />
                Recent Activity
              </h2>
              <Link to="/admin/audit-logs" className="text-xs font-semibold text-navy-700 hover:underline">
                Full Audit Logs
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recentActivity.length === 0 ? (
                <p className="py-4 text-sm text-slate-500">No activity recorded yet.</p>
              ) : (
                recentActivity.slice(0, 6).map((log) => (
                  <div
                    key={log._id}
                    className="flex flex-col gap-1 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{log.userDisplayName}</span>{' '}
                      <span className="text-slate-600">{log.changeSummary}</span>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">
                      {formatDateTime(log.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
