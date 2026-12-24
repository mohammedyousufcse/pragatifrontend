import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Check } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorBanner, LoadingSkeleton, PageHeader, StatusBadge } from '../../components/UI';
import { CallButton } from '../../components/CallButton';
import { formatDateTime, getSessionLabel } from '../../utils/formatters';

export function NotificationsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: async () => (await api.get('/admin/notifications')).data,
  });

  const markReadMutation = useMutation({
    mutationFn: async (id) => (await api.patch(`/admin/notifications/${id}/read`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const markAllMutation = useMutation({
    mutationFn: async () => (await api.post('/admin/notifications/read-all')).data,
    onSuccess: () => {
      toast.success('All notifications marked as read.');
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <div>
      <PageHeader
        title="Absent-Student Notifications"
        subtitle={`${unreadCount} unread in-app notification(s) generated automatically when sessions are finalized.`}
        actions={
          unreadCount > 0 && (
            <button onClick={() => markAllMutation.mutate()} className="btn-secondary w-full sm:w-auto">
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </button>
          )
        }
      />

      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorBanner message={getErrorMessage(error)} onRetry={refetch} />}

      {!isLoading && !error && notifications.length === 0 && (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Notifications are created automatically when a trainer finalizes a session with absent students."
        />
      )}

      <div className="space-y-3">
        {notifications.map((n) => {
          const isUnread = n.deliveryStatus?.inApp === 'DELIVERED';
          return (
            <div
              key={n._id}
              className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                isUnread ? 'border-l-4 border-l-rose-500' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {n.studentId?.name || 'Student'} ({n.studentId?.registerNumber})
                  </p>
                  <StatusBadge status={n.deliveryStatus?.inApp} label={isUnread ? 'Unread' : 'Read'} />
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                    Email: {n.deliveryStatus?.email || 'NOT_CONFIGURED'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {n.programId?.name} · <strong>{n.batchId?.batchName}</strong> ·{' '}
                  {n.sessionId ? getSessionLabel(n.sessionId.dayNumber, n.sessionId.sessionType) : ''} ·{' '}
                  Phone: {n.studentId?.phone || 'N/A'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <CallButton phone={n.studentId?.phone} phoneInfo={n.phoneInfo} />
                {isUnread && (
                  <button
                    onClick={() => markReadMutation.mutate(n._id)}
                    className="btn-secondary px-2.5 py-1.5 text-xs"
                    title="Mark as read"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Read
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
