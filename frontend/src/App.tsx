import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { LocaleProvider } from './context/LocaleContext.js';
import { ThemeProvider } from './context/ThemeContext.js';
import { Navbar } from './components/Navbar.js';
import { MobileBottomNav } from './components/MobileBottomNav.js';
import { Footer } from './components/Footer.js';
import { PageErrorBoundary } from './components/PageErrorBoundary.js';

// Public Pages
import { LandingPage } from './pages/public/LandingPage.js';
import { ExploreEvents } from './pages/public/ExploreEvents.js';
import { EventDetail } from './pages/public/EventDetail.js';
import { EventGalleryPage } from './pages/public/EventGalleryPage.js';
import { LeaderboardPage } from './pages/public/LeaderboardPage.js';
import { VerifyCertificate } from './pages/public/VerifyCertificate.js';

// Participant Pages
import { ParticipantDashboard } from './pages/participant/ParticipantDashboard.js';
import { MyTicketsPage } from './pages/participant/MyTicketsPage.js';
import { AttendanceHistoryPage } from './pages/participant/AttendanceHistoryPage.js';
import { CertificatesPage } from './pages/participant/CertificatesPage.js';
import { RewardsPage } from './pages/participant/RewardsPage.js';
import { NotificationsPage } from './pages/participant/NotificationsPage.js';
import { ProfileSettingsPage } from './pages/participant/ProfileSettingsPage.js';

// Organizer Pages

import { HackathonSubmissionsPage } from './pages/organizer/HackathonSubmissionsPage.js';

import { UniversityIntegration } from './pages/evaluation/UniversityIntegration.js';
import { AssessmentPage, PrivacyPage } from './pages/evaluation/AssessmentPage.js';

// Admin Page

const CompetitionOrganizer = lazy(() => import('./pages/evaluation/CompetitionOrganizer.js').then((module) => ({ default: module.CompetitionOrganizer })));
const JudgeAssignments = lazy(() => import('./pages/evaluation/JudgeWorkspace.js').then((module) => ({ default: module.JudgeAssignments })));
const JudgeWorkspace = lazy(() => import('./pages/evaluation/JudgeWorkspace.js').then((module) => ({ default: module.JudgeWorkspace })));
const Login = lazy(() => import('./pages/public/Login.js').then((module) => ({ default: module.Login })));
const Signup = lazy(() => import('./pages/public/Signup.js').then((module) => ({ default: module.Signup })));
const ResetPasswordPage = lazy(() => import('./pages/public/ResetPasswordPage.js').then((module) => ({ default: module.ResetPasswordPage })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.js').then((module) => ({ default: module.AdminDashboard })));
const OrganizerDashboard = lazy(() => import('./pages/organizer/OrganizerDashboard.js').then((module) => ({ default: module.OrganizerDashboard })));
const CreateEditEventPage = lazy(() => import('./pages/organizer/CreateEditEventPage.js').then((module) => ({ default: module.CreateEditEventPage })));
const ManageRegistrationsPage = lazy(() => import('./pages/organizer/ManageRegistrationsPage.js').then((module) => ({ default: module.ManageRegistrationsPage })));
const QRScannerPage = lazy(() => import('./pages/organizer/QRScannerPage.js').then((module) => ({ default: module.QRScannerPage })));
const CertificateEditorPage = lazy(() => import('./pages/organizer/CertificateEditorPage.js').then((module) => ({ default: module.CertificateEditorPage })));
const GalleryManagerPage = lazy(() => import('./pages/organizer/GalleryManagerPage.js').then((module) => ({ default: module.GalleryManagerPage })));
const AgentStudioPage = lazy(() => import('./pages/organizer/AgentStudioPage.js').then((module) => ({ default: module.AgentStudioPage })));

// Protected Route Guard
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: string[];
}> = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <LocaleProvider>
      <AppProviders />
    </LocaleProvider>
  );
};

const AppProviders = () => (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <div className="civic-app min-h-screen flex flex-col">
            <Navbar />
            <main id="main-content" tabIndex={-1} className="flex-1 pb-24 md:pb-0">
              <PageErrorBoundary>
              <Suspense fallback={<p className="civic-container py-8" role="status">Loading page…</p>}>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/events" element={<ExploreEvents defaultType="event" />} />
                <Route path="/hackathons" element={<ExploreEvents defaultType="hackathon" />} />
                <Route path="/events/:identifier" element={<EventDetail />} />
                <Route path="/hackathons/:identifier" element={<EventDetail />} />
                <Route path="/events/:slug/gallery" element={<EventGalleryPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/certificates/verify/:certificateId" element={<VerifyCertificate />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                <Route path="/judging" element={<ProtectedRoute><JudgeAssignments /></ProtectedRoute>} />
                <Route path="/judging/:id" element={<ProtectedRoute><JudgeWorkspace /></ProtectedRoute>} />
                <Route path="/assessments/:id" element={<ProtectedRoute><AssessmentPage /></ProtectedRoute>} />
                <Route path="/organizer/integrations/university" element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><UniversityIntegration /></ProtectedRoute>} />
                <Route path="/privacy" element={<ProtectedRoute><PrivacyPage /></ProtectedRoute>} />

                {/* Participant Protected Routes (Dynamic /participants/:username + legacy /participant/*) */}
                <Route
                  path="/participants/:username"
                  element={
                    <ProtectedRoute>
                      <ParticipantDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participants/:username/tickets"
                  element={
                    <ProtectedRoute>
                      <MyTicketsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participants/:username/history"
                  element={
                    <ProtectedRoute>
                      <AttendanceHistoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participants/:username/certificates"
                  element={
                    <ProtectedRoute>
                      <CertificatesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participants/:username/rewards"
                  element={
                    <ProtectedRoute>
                      <RewardsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participants/:username/notifications"
                  element={
                    <ProtectedRoute>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participants/:username/profile"
                  element={
                    <ProtectedRoute>
                      <ProfileSettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participant/dashboard"
                  element={
                    <ProtectedRoute>
                      <ParticipantDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participant/tickets"
                  element={
                    <ProtectedRoute>
                      <MyTicketsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participant/history"
                  element={
                    <ProtectedRoute>
                      <AttendanceHistoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participant/certificates"
                  element={
                    <ProtectedRoute>
                      <CertificatesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participant/rewards"
                  element={
                    <ProtectedRoute>
                      <RewardsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participant/notifications"
                  element={
                    <ProtectedRoute>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/participant/profile"
                  element={
                    <ProtectedRoute>
                      <ProfileSettingsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Organizer Protected Routes */}
                <Route
                  path="/organizer/:username"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <OrganizerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <OrganizerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/events/new"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <CreateEditEventPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/events/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <CreateEditEventPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/events/:eventId/registrations"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <ManageRegistrationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/events/:eventId/competition"
                  element={<ProtectedRoute allowedRoles={['organizer', 'admin']}><CompetitionOrganizer /></ProtectedRoute>}
                />
                <Route
                  path="/organizer/events/:eventId/submissions"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <HackathonSubmissionsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/scanner"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <QRScannerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/certificates"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <CertificateEditorPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/ai-studio"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <AgentStudioPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organizer/events/:eventId/gallery"
                  element={
                    <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                      <GalleryManagerPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Protected Routes (Dynamic /admin/:username + /admin/dashboard) */}
                <Route
                  path="/admin/:username"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
              </PageErrorBoundary>
            </main>
            <MobileBottomNav />
            <Footer />
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
);

export default App;
