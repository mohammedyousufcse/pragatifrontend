import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, FileText, Download } from 'lucide-react';
import { api, downloadProtectedFile, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ErrorBanner, LoadingSkeleton, PageHeader } from '../../components/UI';

export function ReportsPage() {
  const toast = useToast();
  const [programId, setProgramId] = useState('');
  const [batchFilter, setBatchFilter] = useState('all');
  const [downloading, setDownloading] = useState('');

  const { data: programsData } = useQuery({
    queryKey: ['programs'],
    queryFn: async () => (await api.get('/admin/programs')).data,
  });

  const programs = programsData?.programs || [];

  useEffect(() => {
    if (!programId && programs.length > 0) {
      const active = programs.find((p) => p.status === 'Active') || programs[0];
      setProgramId(active._id);
    }
  }, [programs, programId]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['report-preview', programId, batchFilter],
    queryFn: async () =>
      (await api.get(`/reports/preview?programId=${programId}&batch=${batchFilter}`)).data,
    enabled: Boolean(programId),
  });

  const handleExport = async (key, url, filename) => {
    setDownloading(key);
    try {
      await downloadProtectedFile(url, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download report.'));
    } finally {
      setDownloading('');
    }
  };

  const rows = data?.rows || [];
  const trainerSummary = data?.trainerSummary || [];
  const program = data?.program;

  const quickExports = [
    { key: 'comb-xlsx', label: 'Combined Attendance', type: 'combined', batch: 'all', fmt: 'excel' },
    { key: 'comb-pdf', label: 'Combined Attendance', type: 'combined', batch: 'all', fmt: 'pdf' },
    { key: 'b1-xlsx', label: 'Batch 1 Complete', type: 'batch', batch: '1', fmt: 'excel' },
    { key: 'b2-xlsx', label: 'Batch 2 Complete', type: 'batch', batch: '2', fmt: 'excel' },
    { key: 'b1-stu', label: 'Batch 1 Student List', type: 'students', batch: '1', fmt: 'excel' },
    { key: 'b2-stu', label: 'Batch 2 Student List', type: 'students', batch: '2', fmt: 'excel' },
    { key: 'abs-xlsx', label: 'Absent Students', type: 'absent', batch: 'all', fmt: 'excel' },
    { key: 'abs-pdf', label: 'Absent Students', type: 'absent', batch: 'all', fmt: 'pdf' },
  ];

  const sessionExports = [
    { code: 'd1m', label: 'Day 1 Morning' },
    { code: 'd1a', label: 'Day 1 Afternoon' },
    { code: 'd2m', label: 'Day 2 Morning' },
    { code: 'd2a', label: 'Day 2 Afternoon' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports & Official Exports"
        subtitle="Generate Excel (.xlsx) and PDF reports. Attendance % is strictly calculated from finalized sessions only."
        actions={
          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto">
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="input-field w-full sm:w-56"
            >
              {programs.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.programId} ({p.academicYear})
                </option>
              ))}
            </select>
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="input-field w-full sm:w-36"
            >
              <option value="all">Both Batches</option>
              <option value="1">Batch 1</option>
              <option value="2">Batch 2</option>
            </select>
          </div>
        }
      />

      {/* Quick Export Cards */}
      <div className="card mb-6 p-5">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-navy-900">
          One-Click Official Downloads
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {quickExports.map((item) => {
            const url = `/reports/export/${item.fmt}?programId=${programId}&type=${item.type}&batch=${item.batch}`;
            const ext = item.fmt === 'excel' ? 'xlsx' : 'pdf';
            const filename = `${program?.programId || 'PRAGATI'}-${item.type}-b${item.batch}.${ext}`;
            return (
              <button
                key={item.key}
                disabled={!programId || Boolean(downloading)}
                onClick={() => handleExport(item.key, url, filename)}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-800 transition hover:border-navy-400 hover:bg-navy-50"
              >
                <span className="flex items-center gap-2">
                  {item.fmt === 'excel' ? (
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <FileText className="h-4 w-4 text-rose-600" />
                  )}
                  <span>
                    {item.label} <span className="uppercase text-slate-500">({ext})</span>
                  </span>
                </span>
                <Download className="h-3.5 w-3.5 text-slate-400" />
              </button>
            );
          })}
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Session-Specific Reports
          </p>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {sessionExports.map((s) => (
              <button
                key={s.code}
                disabled={!programId || Boolean(downloading)}
                onClick={() =>
                  handleExport(
                    `sess-${s.code}`,
                    `/reports/export/excel?programId=${programId}&type=session&batch=${batchFilter}&session=${s.code}`,
                    `${program?.programId || 'PRAGATI'}-${s.code}.xlsx`
                  )
                }
                className="btn-secondary min-w-0 justify-center px-2.5 py-2 text-[11px] sm:px-4 sm:text-xs"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="truncate">{s.label} (.xlsx)</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Trainer / Session Summary */}
      {trainerSummary.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {trainerSummary.map((t) => (
            <div key={t.batchId} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-navy-600">{t.batchId}</p>
                  <h3 className="text-base font-bold text-slate-900">{t.batchName}</h3>
                  <p className="text-xs text-slate-500">Trainer: {t.trainers}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-navy-800">{t.averageAttendancePercentage}%</p>
                  <p className="text-[11px] text-slate-500">
                    {t.finalizedSessions}/{t.totalSessions} Finalized · {t.totalStudents} Students
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      {/* Live Preview: Mobile Cards + Desktop Table */}
      {!isLoading && !error && (
        <>
          <div className="mb-2 text-sm font-bold text-navy-900 md:hidden">
            Attendance Matrix Preview ({rows.length} students)
          </div>
          <div className="space-y-3 md:hidden">
            {rows.map((r) => (
              <div key={r.studentId} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-navy-700">{r.registerNumber}</p>
                    <p className="text-sm font-bold text-slate-900">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.batchName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-navy-800">{r.attendancePercentage}%</p>
                    <button
                      onClick={() =>
                        handleExport(
                          `stu-${r.studentId}`,
                          `/reports/students/${r.studentId}/pdf?programId=${programId}`,
                          `${r.registerNumber}-report.pdf`
                        )
                      }
                      className="text-xs font-semibold text-navy-700 underline"
                    >
                      PDF
                    </button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-slate-100 pt-2.5 text-center text-[10px]">
                  <div className="rounded bg-slate-50 py-1">
                    <p className="font-semibold text-slate-400">D1 AM</p>
                    <p className="font-bold text-slate-800">{r.day1Morning}</p>
                  </div>
                  <div className="rounded bg-slate-50 py-1">
                    <p className="font-semibold text-slate-400">D1 PM</p>
                    <p className="font-bold text-slate-800">{r.day1Afternoon}</p>
                  </div>
                  <div className="rounded bg-slate-50 py-1">
                    <p className="font-semibold text-slate-400">D2 AM</p>
                    <p className="font-bold text-slate-800">{r.day2Morning}</p>
                  </div>
                  <div className="rounded bg-slate-50 py-1">
                    <p className="font-semibold text-slate-400">D2 PM</p>
                    <p className="font-bold text-slate-800">{r.day2Afternoon}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card hidden overflow-hidden md:block">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-navy-900">
              Attendance Matrix Preview ({rows.length} students)
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-white text-left font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Reg. No</th>
                    <th className="px-3 py-2.5">Student</th>
                    <th className="px-3 py-2.5">Batch</th>
                    <th className="px-3 py-2.5">D1 M</th>
                    <th className="px-3 py-2.5">D1 A</th>
                    <th className="px-3 py-2.5">D2 M</th>
                    <th className="px-3 py-2.5">D2 A</th>
                    <th className="px-3 py-2.5 text-center">P / A / Pend</th>
                    <th className="px-3 py-2.5 text-right">% (Fin.)</th>
                    <th className="px-3 py-2.5 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {rows.map((r) => (
                    <tr key={r.studentId} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-navy-900">
                        {r.registerNumber}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900">{r.name}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600">{r.batchName}</td>
                      <td className="px-3 py-2">{r.day1Morning}</td>
                      <td className="px-3 py-2">{r.day1Afternoon}</td>
                      <td className="px-3 py-2">{r.day2Morning}</td>
                      <td className="px-3 py-2">{r.day2Afternoon}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-center font-semibold">
                        <span className="text-emerald-700">{r.totalPresent}</span> /{' '}
                        <span className="text-rose-700">{r.totalAbsent}</span> /{' '}
                        <span className="text-amber-700">{r.totalPending}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-bold text-navy-800">
                        {r.attendancePercentage}%
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        <button
                          onClick={() =>
                            handleExport(
                              `stu-${r.studentId}`,
                              `/reports/students/${r.studentId}/pdf?programId=${programId}`,
                              `${r.registerNumber}-report.pdf`
                            )
                          }
                          className="font-semibold text-navy-700 hover:underline"
                        >
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
