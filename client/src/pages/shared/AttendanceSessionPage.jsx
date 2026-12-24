import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Search,
  CheckCircle2,
  XCircle,
  Lock,
  RotateCcw,
  CheckCheck,
  Users,
  Clock,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ErrorBanner, LoadingSkeleton, StatusBadge } from '../../components/UI';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CallButton } from '../../components/CallButton';
import { getSessionLabel } from '../../utils/formatters';

export function AttendanceSessionPage() {
  const { batchId, sessionId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmFinalize, setConfirmFinalize] = useState(false);
  const [confirmBulk, setConfirmBulk] = useState(null); // 'Present' | 'Absent' | null
  const [confirmReopen, setConfirmReopen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [correctionModal, setCorrectionModal] = useState(null); // { student, nextStatus }
  const [correctionReason, setCorrectionReason] = useState('');

  const queryKey = ['session-attendance', batchId, sessionId];

  const { data, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: async () =>
      (await api.get(`/batches/${batchId}/sessions/${sessionId}/attendance`)).data,
  });

  const markMutation = useMutation({
    mutationFn: async ({ studentId, status, reason = '', expectedVersion }) => {
      const body = { status, ...(reason ? { correctionReason: reason } : {}) };
      if (expectedVersion) body.expectedVersion = expectedVersion;
      return (await api.put(`/batches/${batchId}/sessions/${sessionId}/attendance/${studentId}`, body)).data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['session-attendance', batchId, sessionId] });
      queryClient.invalidateQueries({ queryKey: ['trainer-batches'] });
      queryClient.invalidateQueries({ queryKey: ['trainer-batch', batchId] });
      setCorrectionModal(null);
      setCorrectionReason('');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
      queryClient.invalidateQueries({ queryKey: ['session-attendance', batchId, sessionId] });
    },
  });

  const bulkMutation = useMutation({
    mutationFn: async ({ status, studentIds }) =>
      (await api.post(`/batches/${batchId}/sessions/${sessionId}/attendance/bulk`, { status, studentIds })).data,
    onSuccess: (res) => {
      toast.success(`Marked ${res.updatedCount} student(s).`);
      setConfirmBulk(null);
      queryClient.invalidateQueries({ queryKey: ['session-attendance', batchId, sessionId] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const finalizeMutation = useMutation({
    mutationFn: async () =>
      (await api.post(`/batches/${batchId}/sessions/${sessionId}/finalize`, { confirm: true })).data,
    onSuccess: (res) => {
      toast.success(
        `Session finalized. ${res.summary.totalAbsent} absent student(s), ${res.summary.notificationsCreated} notification(s) sent to Admin.`,
        'Session Finalized'
      );
      setConfirmFinalize(false);
      queryClient.invalidateQueries({ queryKey: ['session-attendance', batchId, sessionId] });
      queryClient.invalidateQueries({ queryKey: ['trainer-batches'] });
      queryClient.invalidateQueries({ queryKey: ['trainer-batch', batchId] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reopenMutation = useMutation({
    mutationFn: async () =>
      (await api.post(`/batches/${batchId}/sessions/${sessionId}/reopen`, { reason: reopenReason })).data,
    onSuccess: () => {
      toast.success('Session reopened for editing.');
      setConfirmReopen(false);
      setReopenReason('');
      queryClient.invalidateQueries({ queryKey: ['session-attendance', batchId, sessionId] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const { program, batch, session, stats, entries: rawEntries = [] } = data || {};
  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rawEntries.filter((entry) => {
      if (statusFilter && entry.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (entry.name || '').toLowerCase().includes(q) ||
        (entry.registerNumber || '').toLowerCase().includes(q)
      );
    });
  }, [rawEntries, search, statusFilter]);

  if (isLoading && !data) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />;
  const isFinalized = session?.status === 'Finalized';
  const isArchived = program?.status === 'Archived';
  const isAdmin = user?.role === 'ADMIN';
  const trainerNames =
    batch?.assignedTrainerIds?.map((t) => t.displayName).join(', ') || 'Unassigned';

  const handleMarkClick = (entry, nextStatus) => {
    if (isArchived) return;
    if (isFinalized && !isAdmin) return;
    if (isFinalized && isAdmin) {
      setCorrectionModal({ student: entry, nextStatus });
      setCorrectionReason('');
      return;
    }
    markMutation.mutate({
      studentId: entry.studentId,
      status: nextStatus,
      expectedVersion: entry.version || undefined,
    });
  };

  const backPath = isAdmin ? '/admin/attendance' : `/trainer/batches/${batchId}`;

  return (
    <div>
      <Link
        to={backPath}
        className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      {/* Context Banner */}
      <div className="card mb-5 overflow-hidden">
        <div className="flex flex-col gap-3 bg-navy-900 px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-200">
              {program?.name} ({program?.academicYear}) · {batch?.batchName} · Trainer: {trainerNames}
            </p>
            <h1 className="mt-0.5 text-xl font-bold">
              {getSessionLabel(session?.dayNumber, session?.sessionType)}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={session?.status} />
            {isArchived && <StatusBadge status="Archived" label="Read-Only" />}
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 divide-y divide-slate-100 sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-semibold uppercase text-slate-500">Total</p>
            <p className="text-xl font-bold text-slate-900">{stats?.totalStudents || 0}</p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-semibold uppercase text-emerald-600">Present</p>
            <p className="text-xl font-bold text-emerald-700">{stats?.presentCount || 0}</p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-semibold uppercase text-rose-600">Absent</p>
            <p className="text-xl font-bold text-rose-700">{stats?.absentCount || 0}</p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-semibold uppercase text-amber-600">Pending</p>
            <p className="text-xl font-bold text-amber-700">{stats?.pendingCount || 0}</p>
          </div>
          <div className="col-span-2 p-3.5 text-center sm:col-span-1">
            <p className="text-[11px] font-semibold uppercase text-navy-600">Attendance %</p>
            <p className="text-xl font-bold text-navy-800">{stats?.attendancePercentage || 0}%</p>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or register no..."
              className="input-field pl-9"
            />
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-white p-1 sm:flex sm:w-auto">
            {[
              { value: '', label: 'All' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Present', label: 'Present' },
              { value: 'Absent', label: 'Absent' },
            ].map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value || 'all'}
                  type="button"
                  onClick={() => setStatusFilter(opt.value)}
                  className={`rounded-md px-2 py-1.5 text-xs font-semibold transition sm:px-3 ${
                    active
                      ? 'bg-navy-800 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 md:flex md:w-auto md:items-center md:justify-end">
          {!isFinalized && !isArchived && (
            <>
              <button
                type="button"
                onClick={() => setConfirmBulk('Present')}
                disabled={entries.length === 0}
                className="btn-secondary min-w-0 whitespace-nowrap px-2.5 py-2 text-xs text-emerald-700 hover:bg-emerald-50 sm:px-4 sm:text-sm"
              >
                <CheckCheck className="h-4 w-4 shrink-0" />
                <span className="truncate">Mark All Present</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmFinalize(true)}
                className="btn-primary min-w-0 whitespace-nowrap px-2.5 py-2 text-xs sm:px-4 sm:text-sm"
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span className="truncate">Finalize Session</span>
              </button>
            </>
          )}
          {isFinalized && isAdmin && !isArchived && (
            <button
              type="button"
              onClick={() => setConfirmReopen(true)}
              className="btn-secondary col-span-2 ml-auto border-amber-300 text-amber-800 hover:bg-amber-50 md:col-span-1"
            >
              <RotateCcw className="h-4 w-4" />
              Reopen Session
            </button>
          )}
        </div>
      </div>

      {/* Info Banner for Pending / Finalized */}
      {!isFinalized && stats?.pendingCount > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
          <Clock className="h-4 w-4 shrink-0" />
          <span>
            <strong>{stats.pendingCount}</strong> student(s) are still Pending. Pending students are
            only converted to Absent after you explicitly confirm session finalization.
          </span>
        </div>
      )}
      {isFinalized && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-navy-200 bg-navy-50 px-3.5 py-2 text-xs text-navy-800">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            This session is finalized.{' '}
            {isAdmin
              ? 'As Admin, any status change requires a correction reason and is logged in Audit Logs.'
              : 'Only an Admin can reopen this session or approve corrections.'}
          </span>
        </div>
      )}

      {/* Mobile Card List (No Horizontal Scrolling) */}
      <div className="space-y-3 md:hidden">
        {entries.length === 0 ? (
          <div className="card px-4 py-10 text-center text-sm text-slate-500">
            <Users className="mx-auto mb-2 h-6 w-6 text-slate-300" />
            No students match the current filter.
          </div>
        ) : (
          entries.map((entry) => {
            const locked = isArchived || (isFinalized && !isAdmin);
            return (
              <div key={entry.studentId} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-bold text-navy-700">
                      {entry.registerNumber}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">{entry.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {entry.department}
                    </p>
                    {entry.phone && (
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                        <span>{entry.phone}</span>
                        {entry.status === 'Absent' && isAdmin && (
                          <CallButton phone={entry.phone} phoneInfo={entry.phoneInfo} compact />
                        )}
                      </div>
                    )}
                  </div>
                  <StatusBadge status={entry.status} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={locked || markMutation.isPending}
                    onClick={() => handleMarkClick(entry, 'Present')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold transition ${
                      entry.status === 'Present'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'border border-emerald-200 bg-emerald-50 text-emerald-700 active:bg-emerald-100'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Present</span>
                  </button>
                  <button
                    type="button"
                    disabled={locked || markMutation.isPending}
                    onClick={() => handleMarkClick(entry, 'Absent')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold transition ${
                      entry.status === 'Absent'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'border border-rose-200 bg-rose-50 text-rose-700 active:bg-rose-100'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Absent</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Attendance Table */}
      <div className="card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Reg. No</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Mark Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    <Users className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    No students match the current filter.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const locked = isArchived || (isFinalized && !isAdmin);
                  return (
                    <tr key={entry.studentId} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-navy-900">
                        {entry.registerNumber}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{entry.name}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        {entry.department}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <span>{entry.phone || '—'}</span>
                          {entry.status === 'Absent' && isAdmin && (
                            <CallButton phone={entry.phone} phoneInfo={entry.phoneInfo} compact />
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge status={entry.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={locked || markMutation.isPending}
                            onClick={() => handleMarkClick(entry, 'Present')}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                              entry.status === 'Present'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            } disabled:cursor-not-allowed disabled:opacity-50`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Present</span>
                          </button>
                          <button
                            type="button"
                            disabled={locked || markMutation.isPending}
                            onClick={() => handleMarkClick(entry, 'Absent')}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                              entry.status === 'Absent'
                                ? 'bg-rose-600 text-white shadow-sm'
                                : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            } disabled:cursor-not-allowed disabled:opacity-50`}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Absent</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Finalize */}
      <ConfirmDialog
        open={confirmFinalize}
        title="Finalize Attendance Session?"
        message={`Finalizing will lock ${getSessionLabel(session?.dayNumber, session?.sessionType)}. Any remaining Pending students (${stats?.pendingCount || 0}) will be marked Absent and Admin will receive absent-student notifications.`}
        confirmLabel="Confirm & Finalize"
        loading={finalizeMutation.isPending}
        onConfirm={() => finalizeMutation.mutate()}
        onCancel={() => setConfirmFinalize(false)}
      />

      {/* Confirm Bulk Mark */}
      <ConfirmDialog
        open={Boolean(confirmBulk)}
        title={`Mark all visible students ${confirmBulk}?`}
        message={`This will mark ${entries.length} currently listed student(s) as ${confirmBulk}.`}
        confirmLabel={`Mark ${confirmBulk}`}
        loading={bulkMutation.isPending}
        onConfirm={() =>
          bulkMutation.mutate({
            status: confirmBulk,
            studentIds: entries.map((e) => e.studentId),
          })
        }
        onCancel={() => setConfirmBulk(null)}
      />

      {/* Admin Reopen Dialog */}
      <ConfirmDialog
        open={confirmReopen}
        title="Reopen Finalized Session?"
        message="This will allow attendance changes again. The action will be recorded in Audit Logs."
        confirmLabel="Reopen Session"
        variant="danger"
        loading={reopenMutation.isPending}
        onConfirm={() => reopenMutation.mutate()}
        onCancel={() => setConfirmReopen(false)}
      >
        <label className="label-text">Reason for reopening</label>
        <input
          type="text"
          value={reopenReason}
          onChange={(e) => setReopenReason(e.target.value)}
          placeholder="e.g., Late entry approval"
          className="input-field"
        />
      </ConfirmDialog>

      {/* Admin Correction Reason Dialog */}
      <ConfirmDialog
        open={Boolean(correctionModal)}
        title="Admin Attendance Correction"
        message={
          correctionModal
            ? `Change ${correctionModal.student.name} (${correctionModal.student.registerNumber}) to ${correctionModal.nextStatus}. A reason is required for the audit log.`
            : ''
        }
        confirmLabel="Save Correction"
        loading={markMutation.isPending}
        onConfirm={() => {
          if (correctionReason.trim().length < 3) {
            toast.error('Please enter a reason (at least 3 characters).');
            return;
          }
          markMutation.mutate({
            studentId: correctionModal.student.studentId,
            status: correctionModal.nextStatus,
            reason: correctionReason.trim(),
          });
        }}
        onCancel={() => setCorrectionModal(null)}
      >
        <label className="label-text">Correction Reason (Required)</label>
        <input
          type="text"
          value={correctionReason}
          onChange={(e) => setCorrectionReason(e.target.value)}
          placeholder="e.g., Verified biometric / late arrival slip"
          className="input-field"
        />
      </ConfirmDialog>
    </div>
  );
}
