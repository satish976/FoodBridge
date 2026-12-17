import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleBasedRoute from './routes/RoleBasedRoute';

import LandingPage from './pages/public/LandingPage';
import LegalPage from './pages/public/LegalPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ProfilePage from './pages/common/ProfilePage';

import DonorOverview from './pages/donor/DonorOverview';
import AddDonationPage from './pages/donor/AddDonationPage';
import MyDonationsPage from './pages/donor/MyDonationsPage';
import DonorRequestsPage from './pages/donor/DonorRequestsPage';
import DonorHistoryPage from './pages/donor/DonorHistoryPage';
import { DONOR_SIDEBAR_ITEMS } from './pages/donor/donorNav';

import NgoOverview from './pages/ngo/NgoOverview';
import ExploreDonationsPage from './pages/ngo/ExploreDonationsPage';
import NgoRequestsPage from './pages/ngo/NgoRequestsPage';
import ApprovedDonationsPage from './pages/ngo/ApprovedDonationsPage';
import PickupVerificationPage from './pages/ngo/PickupVerificationPage';
import NgoHistoryPage from './pages/ngo/NgoHistoryPage';
import { NGO_SIDEBAR_ITEMS } from './pages/ngo/ngoNav';

import AdminOverview from './pages/admin/AdminOverview';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import DonorManagementPage from './pages/admin/DonorManagementPage';
import NgoManagementPage from './pages/admin/NgoManagementPage';
import DonationManagementPage from './pages/admin/DonationManagementPage';
import RequestManagementPage from './pages/admin/RequestManagementPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
      <Route path="/terms" element={<LegalPage type="terms" />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        {/* Donor Routes */}
        <Route element={<RoleBasedRoute allowedRoles={['donor']} />}>
          <Route path="/donor" element={<Navigate to="/donor/overview" replace />} />
          <Route path="/donor/overview" element={<DonorOverview />} />
          <Route path="/donor/add-donation" element={<AddDonationPage />} />
          <Route path="/donor/edit-donation/:id" element={<AddDonationPage />} />
          <Route path="/donor/my-donations" element={<MyDonationsPage />} />
          <Route path="/donor/requests" element={<DonorRequestsPage />} />
          <Route path="/donor/history" element={<DonorHistoryPage />} />
          <Route
            path="/donor/profile"
            element={<ProfilePage sidebarItems={DONOR_SIDEBAR_ITEMS} />}
          />
        </Route>

        {/* NGO Routes */}
        <Route element={<RoleBasedRoute allowedRoles={['ngo']} />}>
          <Route path="/ngo" element={<Navigate to="/ngo/overview" replace />} />
          <Route path="/ngo/overview" element={<NgoOverview />} />
          <Route path="/ngo/explore" element={<ExploreDonationsPage />} />
          <Route path="/ngo/my-requests" element={<NgoRequestsPage />} />
          <Route path="/ngo/approved" element={<ApprovedDonationsPage />} />
          <Route path="/ngo/verify-pickup" element={<PickupVerificationPage />} />
          <Route path="/ngo/history" element={<NgoHistoryPage />} />
          <Route
            path="/ngo/profile"
            element={<ProfilePage sidebarItems={NGO_SIDEBAR_ITEMS} />}
          />
        </Route>

        {/* Admin Routes */}
        <Route element={<RoleBasedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
          <Route path="/admin/overview" element={<AdminOverview />} />
          <Route path="/admin/users" element={<UserManagementPage />} />
          <Route path="/admin/donors" element={<DonorManagementPage />} />
          <Route path="/admin/ngos" element={<NgoManagementPage />} />
          <Route path="/admin/donations" element={<DonationManagementPage />} />
          <Route path="/admin/requests" element={<RequestManagementPage />} />
          <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
