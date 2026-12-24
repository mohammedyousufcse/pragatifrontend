import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Layers, Users, UserCheck, FileSpreadsheet, ClipboardCheck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorBanner, LoadingSkeleton, PageHeader, StatusBadge } from '../../components/UI';
import { sortSessions } from '../../utils/formatters';

export function BatchManagementPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [selectedProgramId, setSelectedProgramId] = useState('');

  const { data: programsData } = useQuery({
    queryKey: ['programs'],
    queryFn: async () => (await api.get('/admin/programs')).data,
  });

  const { data: trainersData } = useQuery({
    queryKey: ['admin-trainers'],
    queryFn: async () => (await api.get('/admin/trainers')).data,
  });

  const programs = programsData?.programs || [];
  const trainers = (trainersData?.trainers || []).filter((t) => t.status === 'ACTIVE');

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

  const assignMutation = useMutation({
    mutationFn: async ({ batchId, trainerIds }) =>
      (await api.put(`/admin/batches/${batchId}/trainers`, { trainerIds })).data,
    onSuccess: () => {
      toast.success('Trainer assignment updated.');
      queryClient.invalidateQueries({ queryKey: ['program-batches', selectedProgramId] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const batches = batchData?.batches || [];
  const program = batchData?.program;

  return (
    <div>
      <PageHeader
        title="Batch Management"
        subtitle="Manage Batch 1 and Batch 2 independently and assign placement trainers from the database."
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

      {isLoading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {batches.map((b) => {
          const assignedIds = (b.assignedTrainerIds || []).map((t) => t._id);
          const isArchived = program?.status === 'Archived';

          return (
            <div key={b._id} className="card overflow-hidden">
              <div className="flex items-center justify-between bg-navy-900 px-5 py-4 text-white">
                <div>
                  <p className="font-mono text-xs text-navy-200">{b.batchId}</p>
                  <h2 className="text-lg font-bold">{b.batchName}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">
                    <Users className="h-3.5 w-3.5" />
                    {b.studentCount} Students
                  </span>
                </div>
              </div>

              <div className="p-5">
                <div className="mb-4">
                  <div className="flex items-center justify-between">
                    <label className="label-text mb-0 inline-flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5" />
                      Assigned Trainer
                    </label>
                    {assignedIds.length > 0 && !isArchived && (
                      <button
                        type="button"
                        disabled={assignMutation.isPending}
                        onClick={() => assignMutation.mutate({ batchId: b._id, trainerIds: [] })}
                        className="text-[11px] font-semibold text-slate-400 hover:text-rose-600"
                      >
                        Unassign
                      </button>
                    )}
                  </div>
                  <div className="mt-2 space-y-2">
                    {trainers.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No active trainer accounts.{' '}
                        <Link to="/admin/trainers" className="font-semibold text-navy-700 underline">
                          Create a trainer first.
                        </Link>
                      </p>
                    ) : (
                      trainers.map((t) => {
                        const selected = assignedIds[0] === t._id;
                        return (
                          <label
                            key={t._id}
                            className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-sm transition ${selected
                              ? 'border-navy-600 bg-navy-50 text-navy-900'
                              : 'border-slate-200 hover:bg-slate-50'
                              }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="radio"
                                name={`trainer-${b._id}`}
                                disabled={isArchived || assignMutation.isPending}
                                checked={selected}
                                onChange={() =>
                                  assignMutation.mutate({ batchId: b._id, trainerIds: [t._id] })
                                }
                                className="h-4 w-4 border-slate-300 text-navy-800 focus:ring-navy-500"
                              />
                              <span className="font-semibold">{t.displayName}</span>
                              <span className="text-xs text-slate-500">@{t.username}</span>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Sessions Status */}
                <div className="mb-4 border-t border-slate-100 pt-4">
                  <p className="label-text">Four Sessions</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {sortSessions(b.sessions || []).map((s) => (
                      <div
                        key={s._id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="whitespace-nowrap font-medium text-slate-700">
                          Day {s.dayNumber} - {s.sessionType}
                        </span>
                        <StatusBadge status={s.status} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                  <Link
                    to="/admin/import"
                    className="btn-secondary min-w-0 whitespace-nowrap px-2.5 py-2 text-xs sm:px-4"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Import Excel</span>
                  </Link>
                  <Link
                    to="/admin/attendance"
                    className="btn-primary min-w-0 whitespace-nowrap px-2.5 py-2 text-xs sm:px-4"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">Attendance</span>
                    <span className="hidden sm:inline">View Attendance</span>
                  </Link>
                </div>

                {/* Import History */}
                {b.importHistory?.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-400">
                      Recent Imports ({b.importHistory.length})
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Last: <strong>{b.importHistory[b.importHistory.length - 1].fileName}</strong> —{' '}
                      {b.importHistory[b.importHistory.length - 1].importedCount} added,{' '}
                      {b.importHistory[b.importHistory.length - 1].updatedCount} updated
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!isLoading && batches.length === 0 && (
        <div className="card p-8 text-center text-sm text-slate-500">
          <Layers className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          Select or create a program to manage batches.
        </div>
      )}
    </div>
  );
}
