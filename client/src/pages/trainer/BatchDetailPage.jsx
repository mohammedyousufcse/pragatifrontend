import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Users, ClipboardCheck, Lock, User } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { ErrorBanner, LoadingSkeleton, PageHeader, StatusBadge } from '../../components/UI';
import { formatDate, formatDateTime, getSessionLabel, sortSessions } from '../../utils/formatters';

export function BatchDetailPage() {
  const { batchId } = useParams();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trainer-batch', batchId],
    queryFn: async () => (await api.get(`/trainer/batches/${batchId}`)).data,
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />;

  const batch = data?.batch;
  const program = batch?.programId || {};
  const sessions = sortSessions(batch?.sessions || []);
  const trainerNames = batch?.assignedTrainerIds?.map((t) => t.displayName).join(', ') || 'Unassigned';

  return (
    <div>
      <Link
        to="/trainer"
        className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Batches
      </Link>

      <PageHeader
        title={`${program.name || 'PRAGATI'} - ${batch?.batchName}`}
        subtitle={`Academic Year: ${program.academicYear} · Assigned Trainer: ${trainerNames}`}
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Total Students</p>
            <p className="text-lg font-bold text-slate-900">{batch?.studentCount || 0}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <User className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Assigned Trainer</p>
            <p className="truncate text-sm font-bold text-slate-900">{trainerNames}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Training Dates</p>
            <p className="text-sm font-bold text-slate-900">
              {formatDate(program.startDate)} – {formatDate(program.endDate)}
            </p>
          </div>
        </div>
      </div>

      <h2 className="mb-3 text-base font-bold text-navy-900">Attendance Sessions (4 Independent Sessions)</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sessions.map((s) => (
          <div key={s._id} className="card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-navy-600">
                    Day {s.dayNumber}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900">
                    {getSessionLabel(s.dayNumber, s.sessionType)}
                  </h3>
                </div>
                <StatusBadge status={s.status} />
              </div>

              {s.status === 'Finalized' && s.finalizedAt && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  Finalized on {formatDateTime(s.finalizedAt)}
                </p>
              )}
            </div>

            <Link
              to={`/attendance/${batch._id}/sessions/${s._id}`}
              className={`mt-5 w-full ${s.status === 'Finalized' ? 'btn-secondary' : 'btn-primary'}`}
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>{s.status === 'Finalized' ? 'View Finalized Attendance' : 'Mark Attendance'}</span>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
