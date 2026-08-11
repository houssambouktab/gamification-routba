import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout';
import ProtectedRoute from '../../components/layout/ProtectedRoute';
import LoginPage from '../../pages/LoginPage';
import RegisterPage from '../../pages/RegisterPage';
import DashboardPage, { AdminDashboard, ManagerDashboard } from '../../pages/DashboardPage';
import TasksPage from '../../pages/TasksPage';
import CreateTaskPage from '../../pages/CreateTaskPage';
import TeamPage from '../../pages/TeamPage';
import PendingAccountsPage from '../../pages/PendingAccountsPage';
import AchievementsPage from '../../pages/AchievementsPage';
import ProfilePage from '../../pages/ProfilePage.tsx';
import SettingsPage from '../../pages/SettingsPage';
import NotFoundPage from '../../pages/NotFoundPage';
import ForbiddenPage from '../../pages/ForbiddenPage';
import AnalyticsPage from '../../pages/AnalyticsPage';
import NotificationsPage from '../../pages/NotificationsPage';
import BadgeManagementPage from '../../pages/BadgeManagementPage';
import UsersPage from '../../pages/UsersPage';
import ActivityLogsPage from '../../pages/ActivityLogsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    element: <AppLayout />,
    children: [
      {
        element: <ProtectedRoute />, // Base protection
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/analytics', element: <AnalyticsPage /> },
          { path: '/profile', element: <ProfilePage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ]
      },
      {
        element: <ProtectedRoute allowedRoles={['user', 'manager']} />, // User and Manager
        children: [
          { path: '/tasks', element: <TasksPage /> },
          { path: '/achievements', element: <AchievementsPage /> },
        ]
      },
      {
        element: <ProtectedRoute allowedRoles={['manager']} />, // Manager only
        children: [
          { path: '/manager', element: <ManagerDashboard /> },
          { path: '/team', element: <TeamPage /> },
          { path: '/tasks/create', element: <CreateTaskPage /> },
        ]
      },
      {
        element: <ProtectedRoute allowedRoles={['admin']} />, // Admin only
        children: [
          { path: '/admin', element: <AdminDashboard /> },
          { path: '/users', element: <UsersPage /> },
          { path: '/pending-accounts', element: <PendingAccountsPage /> },
          { path: '/badge-management', element: <BadgeManagementPage /> },
          { path: '/activity-logs', element: <ActivityLogsPage /> },
        ]
      }
    ],
  },
  {
        path: '/403',
        element: <ForbiddenPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
]);
