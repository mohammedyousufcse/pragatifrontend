import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, CheckCircle2, AlertTriangle, XCircle, FileSpreadsheet } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader, StatusBadge } from '../../components/UI';

export function StudentImportPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [programId, setProgramId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [mode, setMode] = useState('INSERT'); // 'INSERT' | 'UPDATE'
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [importSummary, setImportSummary] = useState(null);

  const { data: programsData } = useQuery({
    queryKey: ['programs'],
    queryFn: async () => (await api.get('/admin/programs')).data,
  });

  const programs = (programsData?.programs || []).filter((p) => p.status !== 'Archived');

  useEffect(() => {
    if (!programId && programs.length > 0) {
      const active = programs.find((p) => p.status === 'Active') || programs[0];
      setProgramId(active._id);
    }
  }, [programs, programId]);

  const { data: batchData } = useQuery({
    queryKey: ['program-batches', programId],
    queryFn: async () => (await api.get(`/admin/programs/${programId}/batches`)).data,
    enabled: Boolean(programId),
  });

  const batches = batchData?.batches || [];

  useEffect(() => {
    if (batches.length > 0 && !batches.some((b) => b._id === batchId)) {
      setBatchId(batches[0]._id);
    }
  }, [batches, batchId]);

  const previewMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', mode);
      return (
        await api.post(`/admin/batches/${batchId}/students/preview-import`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      ).data;
    },
    onSuccess: (res) => {
      setPreview(res);
      setImportSummary(null);
      toast.info('Preview ready. Review valid, duplicate, and invalid rows before confirming.');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      const rows =
        mode === 'UPDATE'
          ? [...(preview.validRows || []), ...(preview.updateCandidateRows || [])]
          : preview.validRows || [];
      return (
        await api.post(`/admin/batches/${batchId}/students/import`, {
          fileName: preview.fileName,
          mode,
          rows,
        })
      ).data;
    },
    onSuccess: (res) => {
      setImportSummary(res.summary);
      setPreview(null);
      setFile(null);
      toast.success(
        `Import complete: ${res.summary.importedCount} added, ${res.summary.updatedCount} updated.`
      );
      queryClient.invalidateQueries({ queryKey: ['program-batches', programId] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rowsToConfirm = preview
    ? mode === 'UPDATE'
      ? (preview.validRows?.length || 0) + (preview.updateCandidateRows?.length || 0)
      : preview.validRows?.length || 0
    : 0;

  return (
    <div>
      <PageHeader
        title="Student Excel Import"
        subtitle="Upload separate .xlsx sheets for Batch 1 and Batch 2. Preview and verify duplicates before confirming."
      />

      <div className="card mb-6 p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="label-text">1. Select Program</label>
            <select
              value={programId}
              onChange={(e) => {
                setProgramId(e.target.value);
                setPreview(null);
              }}
              className="input-field"
            >
              {programs.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.programId} ({p.academicYear})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">2. Select Batch</label>
            <select
              value={batchId}
              onChange={(e) => {
                setBatchId(e.target.value);
                setPreview(null);
              }}
              className="input-field"
            >
              {batches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.batchName} ({b.studentCount} existing)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">3. Import Mode</label>
            <select
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setPreview(null);
              }}
              className="input-field"
            >
              <option value="INSERT">Insert New Only (Safe)</option>
              <option value="UPDATE">Insert & Update Existing</option>
            </select>
          </div>
          <div>
            <label className="label-text">4. Excel File (.xlsx)</label>
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setPreview(null);
                setImportSummary(null);
              }}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-navy-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-navy-800 hover:file:bg-navy-100"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Expected columns: <strong>Register Number</strong>, <strong>Student Name</strong>,{' '}
            <strong>Department</strong>, <strong>Year of Study</strong>, <strong>Phone Number</strong>,{' '}
            Email (optional). Max 5 MB.
          </p>
          <button
            type="button"
            disabled={!file || !batchId || previewMutation.isPending}
            onClick={() => previewMutation.mutate()}
            className="btn-primary w-full shrink-0 sm:w-auto"
          >
            <Upload className="h-4 w-4" />
            {previewMutation.isPending ? 'Parsing...' : 'Preview Excel'}
          </button>
        </div>
      </div>

      {/* Import Summary */}
      {importSummary && (
        <div className="card mb-6 border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="text-sm font-bold text-emerald-900">Import Completed Successfully</h3>
              <p className="mt-1 text-sm text-emerald-800">
                Submitted: <strong>{importSummary.totalSubmitted}</strong> · Added:{' '}
                <strong>{importSummary.importedCount}</strong> · Updated:{' '}
                <strong>{importSummary.updatedCount}</strong> · Skipped:{' '}
                <strong>{importSummary.skippedCount}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Preview Tables */}
      {preview && (
        <div className="space-y-5">
          <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-8 w-8 text-navy-700" />
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  Preview: {preview.fileName} → {preview.batch.batchName}
                </h2>
                <p className="text-xs text-slate-600">
                  Total Rows: {preview.summary.total} ·{' '}
                  <span className="font-semibold text-emerald-700">{preview.summary.valid} Valid</span> ·{' '}
                  <span className="font-semibold text-blue-700">
                    {preview.summary.updateCandidates} Updates
                  </span>{' '}
                  ·{' '}
                  <span className="font-semibold text-amber-700">
                    {preview.summary.duplicates} Duplicates
                  </span>{' '}
                  ·{' '}
                  <span className="font-semibold text-rose-700">
                    {preview.summary.invalid} Invalid
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={rowsToConfirm === 0 || confirmMutation.isPending}
              onClick={() => confirmMutation.mutate()}
              className="btn-primary shrink-0"
            >
              <CheckCircle2 className="h-4 w-4" />
              {confirmMutation.isPending
                ? 'Importing...'
                : `Confirm Import (${rowsToConfirm} rows)`}
            </button>
          </div>

          {/* Duplicate / Conflict Rows */}
          {preview.duplicateRows?.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4" />
                Duplicate / Conflicting Register Numbers ({preview.duplicateRows.length}) — Will be skipped
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 text-left font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2">Row</th>
                      <th className="px-4 py-2">Reg. No</th>
                      <th className="px-4 py-2">Name</th>
                      <th className="px-4 py-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.duplicateRows.map((r, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2">{r.rowNumber}</td>
                        <td className="px-4 py-2 font-mono font-semibold">{r.registerNumber}</td>
                        <td className="px-4 py-2">{r.name}</td>
                        <td className="px-4 py-2 text-amber-700">{r.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Invalid Rows */}
          {preview.invalidRows?.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-900">
                <XCircle className="h-4 w-4" />
                Invalid Rows ({preview.invalidRows.length}) — Fix in Excel and re-upload
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 text-left font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2">Row</th>
                      <th className="px-4 py-2">Reg. No</th>
                      <th className="px-4 py-2">Name</th>
                      <th className="px-4 py-2">Errors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.invalidRows.map((r, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2">{r.rowNumber}</td>
                        <td className="px-4 py-2 font-mono">{r.registerNumber || '—'}</td>
                        <td className="px-4 py-2">{r.name || '—'}</td>
                        <td className="px-4 py-2 text-rose-700">{r.errors.join('; ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Valid Rows Preview */}
          {preview.validRows?.length > 0 && (
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-navy-900">
                Valid New Students ({preview.validRows.length})
              </div>
              <div className="max-h-80 overflow-auto">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="sticky top-0 bg-white text-left font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2">Reg. No</th>
                      <th className="px-4 py-2">Student Name</th>
                      <th className="px-4 py-2">Dept</th>
                      <th className="px-4 py-2">Year</th>
                      <th className="px-4 py-2">Phone</th>
                      <th className="px-4 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.validRows.map((r, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2 font-mono font-semibold text-navy-900">
                          {r.registerNumber}
                        </td>
                        <td className="px-4 py-2 font-medium">{r.name}</td>
                        <td className="px-4 py-2">{r.department}</td>
                        <td className="px-4 py-2">{r.yearOfStudy}</td>
                        <td className="px-4 py-2">{r.phone || '—'}</td>
                        <td className="px-4 py-2">
                          <StatusBadge status="Active" label="Ready" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
