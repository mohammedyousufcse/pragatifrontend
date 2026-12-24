import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, CalendarRange, CheckCircle2, Trash2, Pencil } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { programSchema } from '../../validations/schemas';
import { EmptyState, ErrorBanner, LoadingSkeleton, PageHeader, StatusBadge } from '../../components/UI';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

export function ProgramsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    academicYear: '',
    department: '',
    startDate: '',
    endDate: '',
    notes: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['programs'],
    queryFn: async () => (await api.get('/admin/programs')).data,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(programSchema),
    defaultValues: {
      programId: `PRAGATI-${new Date().getFullYear() + 1}`,
      name: '',
      academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
      department: 'All Departments',
      startDate: '',
      endDate: '',
      notes: '',
      status: 'Active',
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values) => (await api.post('/admin/programs', values)).data,
    onSuccess: (res) => {
      toast.success(`Program ${res.program.programId} created with Batch 1, Batch 2, and 8 sessions.`);
      setShowForm(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ programId, payload }) =>
      (await api.patch(`/admin/programs/${programId}`, payload)).data,
    onSuccess: () => {
      toast.success('Program updated successfully.');
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['program-batches'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const openEditProgram = (program) => {
    const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
    setEditTarget(program);
    setEditForm({
      name: program.name || '',
      academicYear: program.academicYear || '',
      department: program.department || '',
      startDate: toDateInput(program.startDate),
      endDate: toDateInput(program.endDate),
      notes: program.notes || '',
    });
  };

  const statusMutation = useMutation({
    mutationFn: async ({ programId, status }) =>
      (await api.patch(`/admin/programs/${programId}`, { status })).data,
    onSuccess: () => {
      toast.success('Program status updated.');
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ programId, confirmationText }) =>
      (await api.delete(`/admin/programs/${programId}`, { data: { confirmationText } })).data,
    onSuccess: (res) => {
      toast.success(res.message || 'Program permanently deleted.');
      setDeleteTarget(null);
      setDeleteConfirmText('');
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['program-batches'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const programs = data?.programs || [];

  return (
    <div>
      <PageHeader
        title="Annual Programs"
        subtitle="Create a new PRAGATI placement training program each academic year. Only one program can be Active at a time."
        actions={
          <button onClick={() => setShowForm((v) => !v)} className="btn-primary w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            {showForm ? 'Close Form' : 'New Program'}
          </button>
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="card mb-6 p-6">
          <h2 className="mb-4 text-base font-bold text-navy-900">Create Annual Program</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label-text">Program ID *</label>
              <input className="input-field" placeholder="PRAGATI-2027" {...register('programId')} />
              {errors.programId && <p className="mt-1 text-xs text-rose-600">{errors.programId.message}</p>}
            </div>
            <div>
              <label className="label-text">Program Name *</label>
              <input className="input-field" placeholder="PRAGATI Placement Training " {...register('name')} />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label-text">Academic Year *</label>
              <input className="input-field" placeholder="2026-2027" {...register('academicYear')} />
              {errors.academicYear && <p className="mt-1 text-xs text-rose-600">{errors.academicYear.message}</p>}
            </div>
            <div>
              <label className="label-text">Start Date *</label>
              <input type="date" className="input-field" {...register('startDate')} />
              {errors.startDate && <p className="mt-1 text-xs text-rose-600">{errors.startDate.message}</p>}
            </div>
            <div>
              <label className="label-text">End Date *</label>
              <input type="date" className="input-field" {...register('endDate')} />
              {errors.endDate && <p className="mt-1 text-xs text-rose-600">{errors.endDate.message}</p>}
            </div>
            <div>
              <label className="label-text">Initial Status</label>
              <select className="input-field" {...register('status')}>
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="label-text">Optional Notes</label>
              <input className="input-field" placeholder="Venue, coordinator notes, or schedule remarks" {...register('notes')} />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary">
              {createMutation.isPending ? 'Creating...' : 'Create Program'}
            </button>
          </div>
        </form>
      )}

      {isLoading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      {!isLoading && !error && programs.length === 0 && (
        <EmptyState
          icon={CalendarRange}
          title="No programs found"
          description="Click New Program to set up this academic year's placement training."
        />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {programs.map((p) => (
          <div key={p._id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-navy-600">{p.programId}</p>
                <h3 className="text-lg font-bold text-slate-900">{p.name}</h3>
                <p className="text-xs text-slate-500">
                  {p.academicYear} · {formatDate(p.startDate)} – {formatDate(p.endDate)}
                </p>
              </div>
              <StatusBadge status={p.status} />
            </div>

            <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
              <span>
                <strong className="text-slate-900">{p.batchCount}</strong> Batches
              </span>
              <span>
                <strong className="text-slate-900">{p.studentCount}</strong> Students
              </span>
              <span>Department: {p.department || 'All'}</span>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
              {p.status !== 'Archived' && p.status !== 'Active' && (
                <button
                  onClick={() => statusMutation.mutate({ programId: p._id, status: 'Active' })}
                  className="btn-secondary w-full text-xs sm:w-auto"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Set Active
                </button>
              )}
              {p.status === 'Active' && (
                <button
                  onClick={() => statusMutation.mutate({ programId: p._id, status: 'Completed' })}
                  className="btn-secondary w-full text-xs sm:w-auto"
                >
                  Mark Completed
                </button>
              )}
              <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex sm:items-center">
                {p.status !== 'Archived' && (
                  <button
                    onClick={() => openEditProgram(p)}
                    className="btn-secondary justify-center text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                )}
                <button
                  onClick={() => {
                    setDeleteTarget(p);
                    setDeleteConfirmText('');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(editTarget)}
        title={`Edit Program - ${editTarget?.programId || ''}`}
        message="Update the program details below."
        confirmLabel="Save Changes"
        loading={updateMutation.isPending}
        onConfirm={() => {
          if (editForm.name.trim().length < 3) {
            toast.error('Program name must be at least 3 characters.');
            return;
          }
          if (!editForm.academicYear.trim()) {
            toast.error('Academic year is required.');
            return;
          }
          if (!editForm.startDate || !editForm.endDate) {
            toast.error('Start and end dates are required.');
            return;
          }
          updateMutation.mutate({
            programId: editTarget._id,
            payload: {
              name: editForm.name.trim(),
              academicYear: editForm.academicYear.trim(),
              department: editForm.department.trim() || 'All Departments',
              startDate: editForm.startDate,
              endDate: editForm.endDate,
              notes: editForm.notes.trim(),
            },
          });
        }}
        onCancel={() => setEditTarget(null)}
      >
        <div className="space-y-3">
          <div>
            <label className="label-text">Program Name *</label>
            <input
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Academic Year *</label>
              <input
                type="text"
                value={editForm.academicYear}
                onChange={(e) => setEditForm((f) => ({ ...f, academicYear: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Department</label>
              <input
                type="text"
                value={editForm.department}
                onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Start Date *</label>
              <input
                type="date"
                value={editForm.startDate}
                onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">End Date *</label>
              <input
                type="date"
                value={editForm.endDate}
                onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">Notes</label>
            <input
              type="text"
              value={editForm.notes}
              onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
              className="input-field"
              placeholder="Optional notes"
            />
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Permanently Delete ${deleteTarget?.programId || ''}?`}
        message={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.name}" along with all its batches, students, sessions, attendance records, and notifications. Download a backup first if needed.`
            : ''
        }
        confirmLabel="Delete Permanently"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          const expected = `DELETE ${deleteTarget.programId}`;
          if (deleteConfirmText.trim() !== expected) {
            toast.error(`Please type "${expected}" exactly to confirm deletion.`);
            return;
          }
          deleteMutation.mutate({
            programId: deleteTarget._id,
            confirmationText: deleteConfirmText.trim(),
          });
        }}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteConfirmText('');
        }}
      >
        {deleteTarget && (
          <div>
            <label className="label-text">
              Type <span className="font-mono text-rose-700">DELETE {deleteTarget.programId}</span> to confirm
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={`DELETE ${deleteTarget.programId}`}
              className="input-field"
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
