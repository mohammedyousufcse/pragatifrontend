import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Layers, Users, ArrowRight, CalendarRange, CheckCircle2, Clock } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, ErrorBanner, LoadingSkeleton, PageHeader, StatusBadge } from '../../components/UI';
import { getSessionLabel, sortSessions } from '../../utils/formatters';

export function TrainerDashboard() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trainer-batches'],
    queryFn: async () => (await api.get('/trainer/batches')).data,
  });

  const batches = data?.batches || [];

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.displayName || 'Trainer'}`}
        subtitle="Select your allotted batch below to mark and manage session attendance."
      />

      {isLoading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      {!isLoading && !error && batches.length === 0 && (
        <EmptyState
          icon={Layers}
          title="No batches assigned yet"
          description="Ask the Placement Coordinator (Admin) to assign your trainer account to Batch 1 or Batch 2."
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {batches.map((batch) => {
          const program = batch.programId || {};
          const sessions = sortSessions(batch.sessions || []);
          const finalizedCount = sessions.filter((s) => s.status === 'Finalized').length;
          const progressPct = sessions.length
            ? Math.round((finalizedCount / sessions.length) * 100)
            : 0;
          const trainerNames =
            batch.assignedTrainerIds?.map((t) => t.displayName).join(', ') || user?.displayName;

          return (
            <div key={batch._id} className="card flex flex-col overflow-hidden">
              <div className="bg-navy-900 px-5 py-4 text-white">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-200">
                      Your allotted batch
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold">
                      {program.name || 'PRAGATI'} - {batch.batchName}
                    </h2>
                  </div>
                  <StatusBadge status={program.status || batch.status} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-navy-100">
                  <span className="inline-flex items-center gap-1">
                    <CalendarRange className="h-3.5 w-3.5" />
                    {program.academicYear || '-'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {batch.studentCount} Students
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="mb-4 flex items-center justify-between text-sm">
                  <span className="text-slate-500">Assigned Trainer</span>
                  <span className="font-semibold text-slate-900">{trainerNames}</span>
                </div>

                {/* 4 Session Statuses */}
                <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {sessions.map((s) => (
                    <div
                      key={s._id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                    >
                      <span className="text-xs font-semibold text-slate-700">
                        {getSessionLabel(s.dayNumber, s.sessionType)}
                      </span>
                      <StatusBadge status={s.status} />
                    </div>
                  ))}
                </div>

                {/* Progress bar */}
                <div className="mb-5">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      {finalizedCount === sessions.length && sessions.length > 0 ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                      )}
                      Attendance Progress
                    </span>
                    <span className="font-bold text-navy-800">
                      {finalizedCount}/{sessions.length} Finalized ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-navy-700 transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <Link
                  to={`/trainer/batches/${batch._id}`}
                  className="btn-primary mt-auto w-full py-2.5"
                >
                  <span>Open Batch</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
