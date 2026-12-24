import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ShieldCheck, Mail, Server, BookOpen, KeyRound, Eye, EyeOff } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader, StatusBadge } from '../../components/UI';

export function SettingsPage() {
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const { data: health } = useQuery({
    queryKey: ['api-health'],
    queryFn: async () => (await api.get('/health')).data,
  });

  const changePwMutation = useMutation({
    mutationFn: async () =>
      (await api.post('/auth/change-password', { currentPassword, newPassword })).data,
    onSuccess: () => {
      toast.success('Admin password changed successfully. Other sessions were signed out.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match.');
      return;
    }
    changePwMutation.mutate();
  };

  return (
    <div>
      <PageHeader
        title="System Settings & Status"
        subtitle="Manage your Admin password, review security status, and check the annual operating checklist."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Change Admin Password */}
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-navy-900">
              <KeyRound className="h-5 w-5 text-navy-700" />
              Change Admin Password
            </h2>
            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
            >
              {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>
          <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="label-text">Current Password *</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter current password"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">New Password *</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Confirm New Password *</label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between md:col-span-3">
              <p className="text-xs text-slate-500">
                Changing your password keeps you logged in here and signs out any other active Admin sessions.
              </p>
              <button
                type="submit"
                disabled={changePwMutation.isPending}
                className="btn-primary w-full shrink-0 sm:w-auto"
              >
                {changePwMutation.isPending ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>

        {/* Service Health */}
        <div className="card p-6">
          <h2 className="mb-4 inline-flex items-center gap-2 text-base font-bold text-navy-900">
            <Server className="h-5 w-5 text-navy-700" />
            Service Health
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">API Service</span>
              <StatusBadge
                status={health?.status === 'ok' ? 'Active' : 'Pending'}
                label={health?.status === 'ok' ? 'Online' : 'Checking'}
              />
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Environment</span>
              <span className="font-mono text-xs font-semibold uppercase text-slate-800">
                {health?.environment || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <Mail className="h-4 w-4" /> Email Notifications (SMTP)
              </span>
              <StatusBadge
                status={health?.emailNotificationsConfigured ? 'Active' : 'Draft'}
                label={health?.emailNotificationsConfigured ? 'Configured' : 'Not Configured'}
              />
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            In-app notifications work even when SMTP email is not configured. Configure SMTP
            environment variables on Render only if you want email alerts.
          </p>
        </div>

        {/* Annual Checklist */}
        <div className="card p-6">
          <h2 className="mb-4 inline-flex items-center gap-2 text-base font-bold text-navy-900">
            <BookOpen className="h-5 w-5 text-navy-700" />
            Annual Operating Checklist
          </h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>Create the new academic year program (e.g., <strong>PRAGATI-2028</strong>).</li>
            <li>Upload Batch 1 Excel sheet, preview, and confirm import.</li>
            <li>Upload Batch 2 Excel sheet, preview, and confirm import.</li>
            <li>Assign one trainer to Batch 1 and one to Batch 2 in Batch Management.</li>
            <li>Review absent alerts and call students as sessions finalize.</li>
            <li>Export final Excel/PDF reports in Reports.</li>
            <li>Delete or mark completed when ready for the next academic year.</li>
          </ol>
        </div>
      </div>

      <div className="card mt-6 flex items-center gap-3 p-5 text-sm text-slate-700">
        <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-600" />
        <p>
          Authentication uses secure <strong>HttpOnly cookies</strong>, role-based backend
          authorization, batch isolation, rate limiting, Helmet security headers, and strict CORS.
        </p>
      </div>
    </div>
  );
}
