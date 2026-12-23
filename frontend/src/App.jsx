import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LoadingState } from './components/ui';
import AppShell from './components/layout/AppShell';

import LandingPage from './pages/public/LandingPage';
import AuthPage from './pages/auth/AuthPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ProfilePage from './pages/shared/ProfilePage';
import NotificationsPage from './pages/shared/NotificationsPage';

import AdminOverview from './pages/admin/AdminOverview';
import AdminAttendance from './pages/admin/AdminAttendance';
import AdminBatches from './pages/admin/AdminBatches';
import AdminLearners from './pages/admin/AdminLearners';
import AdminTrainers from './pages/admin/AdminTrainers';
import AdminLeaves from './pages/admin/AdminLeaves';
import AdminReports from './pages/admin/AdminReports';
import AdminHolidays from './pages/admin/AdminHolidays';
import AdminSettings from './pages/admin/AdminSettings';

import TrainerOverview from './pages/trainer/TrainerOverview';
import TrainerBatches from './pages/trainer/TrainerBatches';
import TrainerMarkAttendance from './pages/trainer/TrainerMarkAttendance';
import TrainerHistory from './pages/trainer/TrainerHistory';
import TrainerAtRisk from './pages/trainer/TrainerAtRisk';
import TrainerMyLeaves from './pages/trainer/TrainerMyLeaves';

import LearnerOverview from './pages/learner/LearnerOverview';
import LearnerAttendance from './pages/learner/LearnerAttendance';
import LearnerCalendar from './pages/learner/LearnerCalendar';
import LearnerApplyLeave from './pages/learner/LearnerApplyLeave';
import LearnerLeaves from './pages/learner/LearnerLeaves';
import LearnerInsights from './pages/learner/LearnerInsights';

function homeForRole(role) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'TRAINER') return '/trainer';
  if (role === 'LEARNER') return '/learner';
  return '/login';
}

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingState message="Checking session..." /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }
  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingState /></div>;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;
  return <LandingPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Navigate to="/login/student" replace />} />
            <Route path="/login/admin" element={<AuthPage initialTab="login" rolePreset="ADMIN" />} />
            <Route path="/login/trainer" element={<AuthPage initialTab="login" rolePreset="TRAINER" />} />
            <Route path="/login/student" element={<AuthPage initialTab="login" rolePreset="LEARNER" />} />
            <Route path="/register" element={<Navigate to="/register/student" replace />} />
            <Route path="/register/admin" element={<AuthPage initialTab="register" rolePreset="ADMIN" />} />
            <Route path="/register/trainer" element={<AuthPage initialTab="register" rolePreset="TRAINER" />} />
            <Route path="/register/student" element={<AuthPage initialTab="register" rolePreset="LEARNER" />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/" element={<RootRedirect />} />

            {/* Authenticated Shell */}
            <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
              <Route path="/profile" element={<ProfilePage />} />

              {/* Admin Portal */}
              <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminOverview /></ProtectedRoute>} />
              <Route path="/admin/attendance" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAttendance /></ProtectedRoute>} />
              <Route path="/admin/batches" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminBatches /></ProtectedRoute>} />
              <Route path="/admin/learners" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLearners /></ProtectedRoute>} />
              <Route path="/admin/trainers" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminTrainers /></ProtectedRoute>} />
              <Route path="/admin/leaves" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLeaves rolePrefix="/admin" /></ProtectedRoute>} />
              <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminReports rolePrefix="/admin" /></ProtectedRoute>} />
              <Route path="/admin/notifications" element={<ProtectedRoute allowedRoles={['ADMIN']}><NotificationsPage /></ProtectedRoute>} />
              <Route path="/admin/holidays" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminHolidays /></ProtectedRoute>} />
              <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSettings /></ProtectedRoute>} />

              {/* Trainer Portal */}
              <Route path="/trainer" element={<ProtectedRoute allowedRoles={['TRAINER']}><TrainerOverview /></ProtectedRoute>} />
              <Route path="/trainer/batches" element={<ProtectedRoute allowedRoles={['TRAINER']}><TrainerBatches /></ProtectedRoute>} />
              <Route path="/trainer/mark-attendance" element={<ProtectedRoute allowedRoles={['TRAINER']}><TrainerMarkAttendance /></ProtectedRoute>} />
              <Route path="/trainer/history" element={<ProtectedRoute allowedRoles={['TRAINER']}><TrainerHistory /></ProtectedRoute>} />
              <Route path="/trainer/leaves" element={<ProtectedRoute allowedRoles={['TRAINER']}><AdminLeaves rolePrefix="/trainer" /></ProtectedRoute>} />
              <Route path="/trainer/my-leaves" element={<ProtectedRoute allowedRoles={['TRAINER']}><TrainerMyLeaves /></ProtectedRoute>} />
              <Route path="/trainer/at-risk" element={<ProtectedRoute allowedRoles={['TRAINER']}><TrainerAtRisk /></ProtectedRoute>} />
              <Route path="/trainer/reports" element={<ProtectedRoute allowedRoles={['TRAINER']}><AdminReports rolePrefix="/trainer" /></ProtectedRoute>} />
              <Route path="/trainer/notifications" element={<ProtectedRoute allowedRoles={['TRAINER']}><NotificationsPage /></ProtectedRoute>} />

              {/* Learner Portal */}
              <Route path="/learner" element={<ProtectedRoute allowedRoles={['LEARNER']}><LearnerOverview /></ProtectedRoute>} />
              <Route path="/learner/attendance" element={<ProtectedRoute allowedRoles={['LEARNER']}><LearnerAttendance /></ProtectedRoute>} />
              <Route path="/learner/calendar" element={<ProtectedRoute allowedRoles={['LEARNER']}><LearnerCalendar /></ProtectedRoute>} />
              <Route path="/learner/apply-leave" element={<ProtectedRoute allowedRoles={['LEARNER']}><LearnerApplyLeave /></ProtectedRoute>} />
              <Route path="/learner/leaves" element={<ProtectedRoute allowedRoles={['LEARNER']}><LearnerLeaves /></ProtectedRoute>} />
              <Route path="/learner/insights" element={<ProtectedRoute allowedRoles={['LEARNER']}><LearnerInsights /></ProtectedRoute>} />
              <Route path="/learner/notifications" element={<ProtectedRoute allowedRoles={['LEARNER']}><NotificationsPage /></ProtectedRoute>} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
