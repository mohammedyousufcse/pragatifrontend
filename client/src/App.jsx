import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ProgramsPage } from './pages/admin/ProgramsPage';
import { BatchManagementPage } from './pages/admin/BatchManagementPage';
import { StudentImportPage } from './pages/admin/StudentImportPage';
import { AdminAttendancePage } from './pages/admin/AdminAttendancePage';
import { AbsentStudentsPage } from './pages/admin/AbsentStudentsPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { TrainerManagementPage } from './pages/admin/TrainerManagementPage';
import { NotificationsPage } from './pages/admin/NotificationsPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { SettingsPage } from './pages/admin/SettingsPage';
import { TrainerDashboard } from './pages/trainer/TrainerDashboard';
import { BatchDetailPage } from './pages/trainer/BatchDetailPage';
import { AttendanceSessionPage } from './pages/shared/AttendanceSessionPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* Admin Routes */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route element={<AppLayout />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/programs" element={<ProgramsPage />} />
                <Route path="/admin/batches" element={<BatchManagementPage />} />
                <Route path="/admin/import" element={<StudentImportPage />} />
                <Route path="/admin/attendance" element={<AdminAttendancePage />} />
                <Route path="/admin/absent" element={<AbsentStudentsPage />} />
                <Route path="/admin/reports" element={<ReportsPage />} />
                <Route path="/admin/trainers" element={<TrainerManagementPage />} />
                <Route path="/admin/notifications" element={<NotificationsPage />} />
                <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
                <Route path="/admin/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Trainer Routes */}
            <Route element={<ProtectedRoute allowedRoles={['TRAINER', 'ADMIN']} />}>
              <Route element={<AppLayout />}>
                <Route path="/trainer" element={<TrainerDashboard />} />
                <Route path="/trainer/batches/:batchId" element={<BatchDetailPage />} />
                <Route
                  path="/attendance/:batchId/sessions/:sessionId"
                  element={<AttendanceSessionPage />}
                />
              </Route>
            </Route>

            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
