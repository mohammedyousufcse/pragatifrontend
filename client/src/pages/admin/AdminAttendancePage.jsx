import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ClipboardCheck, ArrowRight, UserCheck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { ErrorBanner, LoadingSkeleton, PageHeader, StatusBadge } from '../../components/UI';
import { formatDateTime, getSessionLabel, sortSessions } from '../../utils/formatters';

export function AdminAttendancePage() {
  const [selectedProgramId, setSelectedProgramId] = useState('');

  const { data: programsData } = useQuery({
    queryKey: ['programs'],
    queryFn: async () => (await api.get('/admin/programs')).data,
  });

  const programs = programsData?.programs || [];

  useEffect(() => {
    if (!selectedProgramId && programs.length > 0) {
      const active = programs.find((p) => p.status === 'Active') || programs[0];
      setSelectedProgramId(active._id);
    }
  }, [programs, selectedProgramId]);

  const { data: batchData, isLoading, error, refetch } = useQuery({
    queryKey: ['program-batches', selectedProgramId],
    queryFn: async () => (await api.get(`/admin/programs/${selectedProgramId}/batches`)).data,
    enabled: Boolean(selectedProgramId),
  });

  const batches = batchData?.batches || [];
  const program = batchData?.program;

  return (
    <div>
      <PageHeader
        title="Attendance Overview"
        subtitle="Select any batch and session to review attendance, reopen finalized sessions, or record audited corrections."
        actions={
          <select
            value={selectedProgramId}
            onChange={(e) => setSelectedProgramId(e.target.value)}
            className="input-field sm:w-64"
          >
            {programs.map((p) => (
              <option key={p._id} value={p._id}>
                {p.programId} ({p.academicYear}) - {p.status}
              </option>
            ))}
          </select>
        }
      />

      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      <div className="space-y-6">
        {batches.map((b) => {
          const trainerNames =
            b.assignedTrainerIds?.map((t) => t.displayName).join(', ') || 'Unassigned';

          return (
            <div key={b._id} className="card overflow-hidden">
              <div className="flex flex-col gap-2 bg-navy-900 px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-200">
                    {program?.name} ({program?.academicYear}) · {b.batchId}
                  </p>
                  <h2 className="text-lg font-bold">{b.batchName}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-navy-100">
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5" />
                    Trainer: {trainerNames}
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold">
                    {b.studentCount} Students
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
                {sortSessions(b.sessions || []).map((s) => (
                  <div
                    key={s._id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {getSessionLabel(s.dayNumber, s.sessionType)}
                        </p>
                        <StatusBadge status={s.status} />
                      </div>
                      {s.finalizedAt && (
                        <p className="mt-1.5 text-[11px] text-slate-500">
                          Finalized {formatDateTime(s.finalizedAt)}
                        </p>
                      )}
                    </div>

                    <Link
                      to={`/attendance/${b._id}/sessions/${s._id}`}
                      className="btn-secondary mt-4 w-full text-xs"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>Manage Session</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
