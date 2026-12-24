import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserX, PhoneCall } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { EmptyState, ErrorBanner, LoadingSkeleton, PageHeader } from '../../components/UI';
import { CallButton } from '../../components/CallButton';
import { formatDateTime, getSessionLabel } from '../../utils/formatters';

export function AbsentStudentsPage() {
  const [programId, setProgramId] = useState('');
  const [dayNumber, setDayNumber] = useState('');
  const [sessionType, setSessionType] = useState('');

  const { data: programsData } = useQuery({
    queryKey: ['programs'],
    queryFn: async () => (await api.get('/admin/programs')).data,
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['absent-students', programId, dayNumber, sessionType],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (programId) params.set('programId', programId);
      if (dayNumber) params.set('dayNumber', dayNumber);
      if (sessionType) params.set('sessionType', sessionType);
      return (await api.get(`/admin/absent-students?${params}`)).data;
    },
  });

  const programs = programsData?.programs || [];
  const absentStudents = data?.absentStudents || [];

  return (
    <div>
      <PageHeader
        title="Absent Students & Click-to-Call"
        subtitle="Contact absent students directly from your phone. Clicking Call opens your dialer — no calls are placed automatically."
      />

      <div className="card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <div>
          <label className="label-text">Program</label>
          <select value={programId} onChange={(e) => setProgramId(e.target.value)} className="input-field">
            <option value="">All Programs</option>
            {programs.map((p) => (
              <option key={p._id} value={p._id}>
                {p.programId} ({p.academicYear})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-text">Day</label>
          <select value={dayNumber} onChange={(e) => setDayNumber(e.target.value)} className="input-field">
            <option value="">All Days</option>
            <option value="1">Day 1</option>
            <option value="2">Day 2</option>
          </select>
        </div>
        <div>
          <label className="label-text">Session</label>
          <select value={sessionType} onChange={(e) => setSessionType(e.target.value)} className="input-field">
            <option value="">All Sessions</option>
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
          </select>
        </div>
      </div>

      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      {!isLoading && !error && absentStudents.length === 0 && (
        <EmptyState
          icon={UserX}
          title="No absent student records found"
          description="Absent students appear here after trainers mark attendance or finalize sessions."
        />
      )}

      {absentStudents.length > 0 && (
        <>
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-navy-900 md:hidden">
            <PhoneCall className="h-4 w-4 text-emerald-600" />
            <span>{absentStudents.length} Absent Record(s)</span>
          </div>

          {/* Mobile Absent Cards */}
          <div className="space-y-3 md:hidden">
            {absentStudents.map((r) => (
              <div key={r._id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-bold text-navy-700">
                      {r.student.registerNumber}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">{r.student.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {r.batch.batchName} · {getSessionLabel(r.session.dayNumber, r.session.sessionType)}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      Phone: {r.student.phone || 'Not available'}
                    </p>
                  </div>
                  <CallButton phone={r.student.phone} phoneInfo={r.phoneInfo} />
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Absent Table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                <PhoneCall className="h-4 w-4 text-emerald-600" />
                {absentStudents.length} Absent Record(s)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-white text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Reg. No</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Batch / Program</th>
                    <th className="px-4 py-3">Session</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Marked At</th>
                    <th className="px-4 py-3 text-right">Call</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {absentStudents.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-navy-900">
                        {r.student.registerNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{r.student.name}</p>
                        <p className="text-xs text-slate-500">{r.student.department}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        <p className="font-semibold text-slate-800">{r.batch.batchName}</p>
                        <p className="text-slate-500">{r.program?.programId}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-700">
                        {getSessionLabel(r.session.dayNumber, r.session.sessionType)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                        {r.student.phone || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(r.markedAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <CallButton phone={r.student.phone} phoneInfo={r.phoneInfo} />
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
