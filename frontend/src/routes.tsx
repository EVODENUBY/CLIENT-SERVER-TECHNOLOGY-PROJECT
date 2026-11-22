import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AuthLayout } from './components/layout/AuthLayout';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { RouteErrorPage } from './components/layout/RouteErrorPage';
import { AdminDashboardPage } from './features/admin/AdminDashboardPage';
import { AnalyticsReportsPage } from './features/admin/AnalyticsReportsPage';
import { CollectionMonitoringPage } from './features/admin/CollectionMonitoringPage';
import { ResidentManagementPage } from './features/admin/ResidentManagementPage';
import { ScheduleManagementPage } from './features/admin/ScheduleManagementPage';
import { SettingsPage } from './features/admin/SettingsPage';
import { TrucksPage } from './features/admin/TrucksPage';
import { ZonesPage } from './features/admin/ZonesPage';
import { LoginPage } from './features/auth/LoginPage';
import { RedirectIfAuthenticated, RequireAuth } from './features/auth/RequireAuth';
import { PublicHomePage } from './features/public/PublicHomePage';
import { SchedulePage } from './features/public/SchedulePage';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { CollectionHistoryPage, CollectionSchedulesPage, ResidentZonePage, UpcomingPickupsPage } from './features/resident/ResidentPages';
import { ResidentHomePage } from './features/resident/ResidentHomePage';
import { ResidentSettingsPage } from './features/resident/ResidentSettingsPage';

export const router = createBrowserRouter([
  {
    element: <Outlet />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <PublicHomePage /> },
          { path: 'schedule', element: <SchedulePage /> }
        ]
      },
      {
        element: <RedirectIfAuthenticated><AuthLayout /></RedirectIfAuthenticated>,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <LoginPage /> }
        ]
      },
      {
        element: <RequireAuth role="ADMIN"><DashboardLayout /></RequireAuth>,
        children: [
          { path: 'admin', element: <AdminDashboardPage /> },
          { path: 'admin/notifications', element: <NotificationsPage /> },
          { path: 'admin/zones', element: <ZonesPage /> },
          { path: 'admin/trucks', element: <TrucksPage /> },
          { path: 'admin/schedules', element: <ScheduleManagementPage /> },
          { path: 'admin/collections', element: <CollectionMonitoringPage /> },
          { path: 'admin/residents', element: <ResidentManagementPage /> },
          { path: 'admin/analytics', element: <AnalyticsReportsPage /> },
          { path: 'admin/settings', element: <SettingsPage /> }
        ]
      },
      {
        element: <RequireAuth role="RESIDENT"><DashboardLayout /></RequireAuth>,
         children: [
           { path: 'resident', element: <ResidentHomePage /> },
           { path: 'resident/zone', element: <ResidentZonePage /> },
           { path: 'resident/schedules', element: <CollectionSchedulesPage /> },
           { path: 'resident/pickups', element: <UpcomingPickupsPage /> },
           { path: 'resident/history', element: <CollectionHistoryPage /> },
           { path: 'resident/notifications', element: <NotificationsPage /> },
           { path: 'resident/settings', element: <ResidentSettingsPage /> }
         ]
      },
      { path: '*', element: <Navigate to="/" replace /> }
    ]
  }
]);
