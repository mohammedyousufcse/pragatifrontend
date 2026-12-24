import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { EmptyState, ErrorBanner, LoadingSkeleton, PageHeader } from '../../components/UI';
import { formatDateTime } from '../../utils/formatters';

export function AuditLogsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs?limit=100')).data,
  });

  const logs = data?.logs || [];

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        subtitle="Immutable record of logins, program changes, Excel imports, session finalizations, reopenings, and attendance corrections."
      />

      {isLoading && <LoadingSkeleton rows={6} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      {!isLoading && !error && logs.length === 0 && (
        <EmptyState icon={History} title="No audit logs yet" description="System actions will appear here." />
      )}

      {logs.length > 0 && (
        <>
          {/* Mobile Audit Log Cards */}
          <div className="space-y-3 md:hidden">
            {logs.map((log) => (
              <div key={log._id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-navy-800">
                    {log.action}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{log.changeSummary}</p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-800">{log.userDisplayName}</span> ({log.userRole}) · {log.entityType}
                </p>
              </div>
            ))}
          </div>

          {/* Desktop Audit Log Table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50 text-left font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Entity</th>
                    <th className="px-4 py-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <span className="font-semibold text-slate-900">{log.userDisplayName}</span>{' '}
                        <span className="text-[10px] text-slate-400">({log.userRole})</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-navy-800">
                          {log.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                        {log.entityType}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{log.changeSummary}</td>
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
