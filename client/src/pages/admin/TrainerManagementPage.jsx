import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus, KeyRound, Power, Users, Pencil, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { trainerSchema } from '../../validations/schemas';
import { EmptyState, ErrorBanner, LoadingSkeleton, PageHeader, StatusBadge } from '../../components/UI';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDateTime } from '../../utils/formatters';

export function TrainerManagementPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-trainers'],
    queryFn: async () => (await api.get('/admin/trainers')).data,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(trainerSchema),
    defaultValues: { username: '', displayName: '', password: '' },
  });

  const createMutation = useMutation({
    mutationFn: async (values) => (await api.post('/admin/trainers', values)).data,
    onSuccess: (res) => {
      toast.success(`Trainer account "${res.trainer.displayName}" created.`);
      setShowForm(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['admin-trainers'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ trainerId, payload }) =>
      (await api.patch(`/admin/trainers/${trainerId}`, payload)).data,
    onSuccess: () => {
      toast.success('Trainer account updated.');
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin-trainers'] });
      queryClient.invalidateQueries({ queryKey: ['program-batches'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (trainerId) => (await api.delete(`/admin/trainers/${trainerId}`)).data,
    onSuccess: (res) => {
      toast.success(res.message || 'Trainer account deleted.');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin-trainers'] });
      queryClient.invalidateQueries({ queryKey: ['program-batches'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const resetPwMutation = useMutation({
    mutationFn: async ({ trainerId, password }) =>
      (await api.post(`/admin/trainers/${trainerId}/reset-password`, { newPassword: password })).data,
    onSuccess: () => {
      toast.success('Trainer password reset successfully.');
      setResetTarget(null);
      setNewPassword('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openEdit = (trainer) => {
    setEditTarget(trainer);
    setEditDisplayName(trainer.displayName || '');
    setEditUsername(trainer.username || '');
  };

  const trainers = data?.trainers || [];

  return (
    <div>
      <PageHeader
        title="Trainer Management"
        subtitle="Create, edit, delete trainer accounts, reset passwords, disable accounts, and inspect assigned batches."
        actions={
          <button onClick={() => setShowForm((v) => !v)} className="btn-primary w-full sm:w-auto">
            <UserPlus className="h-4 w-4" />
            {showForm ? 'Close Form' : 'Create Trainer'}
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="card mb-6 p-6">
          <h2 className="mb-4 text-base font-bold text-navy-900">New Trainer Account</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Display Name *</label>
              <input className="input-field" placeholder="e.g., Dr. Kavitha S" {...register('displayName')} />
              {errors.displayName && <p className="mt-1 text-xs text-rose-600">{errors.displayName.message}</p>}
            </div>
            <div>
              <label className="label-text">Username *</label>
              <input className="input-field" placeholder="trainer1" {...register('username')} />
              {errors.username && <p className="mt-1 text-xs text-rose-600">{errors.username.message}</p>}
            </div>
            <div>
              <label className="label-text">Initial Password *</label>
              <input type="password" className="input-field" placeholder="Min. 8 characters" {...register('password')} />
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary">
              {createMutation.isPending ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      )}

      {isLoading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      {!isLoading && !error && trainers.length === 0 && (
        <EmptyState
          icon={Users}
          title="No trainers created yet"
          description="Create accounts for your two placement trainers and assign them in Batch Management."
        />
      )}

      {trainers.length > 0 && (
        <>
          {/* Mobile Trainer Cards */}
          <div className="space-y-3 md:hidden">
            {trainers.map((t) => (
              <div key={t._id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">{t.displayName}</p>
                    <p className="text-xs text-slate-500">@{t.username}</p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>

                <div className="mt-3 text-xs">
                  <p className="mb-1 font-semibold uppercase tracking-wide text-slate-400">
                    Assigned Batches
                  </p>
                  {t.assignedBatches?.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {t.assignedBatches.map((b) => (
                        <span
                          key={b._id}
                          className="rounded-md bg-navy-50 px-2 py-0.5 font-semibold text-navy-800"
                        >
                          {b.program?.programId} · {b.batchName}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-400">Unassigned</span>
                  )}
                </div>

                <p className="mt-2.5 text-[11px] text-slate-400">
                  Last login: {formatDateTime(t.lastLoginAt)}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => openEdit(t)}
                    className="btn-secondary justify-center px-2.5 py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setResetTarget(t);
                      setNewPassword('');
                    }}
                    className="btn-secondary justify-center px-2.5 py-2 text-xs"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Reset PW
                  </button>
                  <button
                    onClick={() =>
                      updateMutation.mutate({
                        trainerId: t._id,
                        payload: {
                          status: t.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE',
                        },
                      })
                    }
                    className="btn-secondary justify-center px-2.5 py-2 text-xs"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {t.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => setDeleteTarget(t)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Trainer Table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Trainer</th>
                    <th className="px-4 py-3">Assigned Batches</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last Login</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {trainers.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{t.displayName}</p>
                        <p className="text-xs text-slate-500">@{t.username}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {t.assignedBatches?.length ? (
                          <div className="flex flex-wrap gap-1.5">
                            {t.assignedBatches.map((b) => (
                              <span
                                key={b._id}
                                className="rounded-md bg-navy-50 px-2 py-0.5 font-semibold text-navy-800"
                              >
                                {b.program?.programId} · {b.batchName}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(t.lastLoginAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEdit(t)}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              setResetTarget(t);
                              setNewPassword('');
                            }}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Reset PW
                          </button>
                          <button
                            onClick={() =>
                              updateMutation.mutate({
                                trainerId: t._id,
                                payload: {
                                  status: t.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE',
                                },
                              })
                            }
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            <Power className="h-3.5 w-3.5" />
                            {t.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => setDeleteTarget(t)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Edit Trainer Dialog */}
      <ConfirmDialog
        open={Boolean(editTarget)}
        title={`Edit Trainer — ${editTarget?.displayName || ''}`}
        message="Update the trainer's display name or username."
        confirmLabel="Save Changes"
        loading={updateMutation.isPending}
        onConfirm={() => {
          const cleanName = editDisplayName.trim();
          const cleanUser = editUsername.trim().toLowerCase();
          if (cleanName.length < 2) {
            toast.error('Display name must be at least 2 characters.');
            return;
          }
          if (!/^[a-z0-9._-]{3,60}$/.test(cleanUser)) {
            toast.error('Username must be 3+ chars (lowercase letters, numbers, ., _, -).');
            return;
          }
          updateMutation.mutate({
            trainerId: editTarget._id,
            payload: { displayName: cleanName, username: cleanUser },
          });
        }}
        onCancel={() => setEditTarget(null)}
      >
        <div className="space-y-3">
          <div>
            <label className="label-text">Display Name</label>
            <input
              type="text"
              value={editDisplayName}
              onChange={(e) => setEditDisplayName(e.target.value)}
              className="input-field"
              placeholder="e.g., Trainer One"
            />
          </div>
          <div>
            <label className="label-text">Username</label>
            <input
              type="text"
              value={editUsername}
              onChange={(e) => setEditUsername(e.target.value)}
              className="input-field"
              placeholder="e.g., trainer1"
            />
          </div>
        </div>
      </ConfirmDialog>

      {/* Reset Password Dialog */}
      <ConfirmDialog
        open={Boolean(resetTarget)}
        title={`Reset password for ${resetTarget?.displayName || ''}`}
        message="This will immediately invalidate the trainer's existing login sessions."
        confirmLabel="Reset Password"
        loading={resetPwMutation.isPending}
        onConfirm={() => {
          if (newPassword.length < 8) {
            toast.error('Password must be at least 8 characters.');
            return;
          }
          resetPwMutation.mutate({ trainerId: resetTarget._id, password: newPassword });
        }}
        onCancel={() => setResetTarget(null)}
      >
        <label className="label-text">New Password (min 8 characters)</label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="input-field"
          placeholder="Enter new strong password"
        />
      </ConfirmDialog>

      {/* Delete Trainer Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.displayName || 'trainer'}?`}
        message={`This will permanently delete @${deleteTarget?.username || ''} and unassign them from any batches. Previous attendance records marked by this trainer remain preserved.`}
        confirmLabel="Delete Trainer"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
