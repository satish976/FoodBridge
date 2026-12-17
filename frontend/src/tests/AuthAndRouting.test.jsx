import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import * as endpoints from '../services/endpoints';

vi.mock('../services/endpoints', () => ({
  authApi: {
    me: vi.fn(),
    login: vi.fn(),
    adminLogin: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
  dashboardApi: {
    publicImpact: vi.fn(),
    donor: vi.fn(),
    ngo: vi.fn(),
    admin: vi.fn(),
  },
  donationApi: {
    create: vi.fn(),
    list: vi.fn(),
    recommended: vi.fn(),
    myDonations: vi.fn(),
    getById: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
  requestApi: {
    create: vi.fn(),
    myRequests: vi.fn(),
    received: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    cancel: vi.fn(),
    verifyPickup: vi.fn(),
  },
  notificationApi: {
    list: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
  adminApi: {
    dashboard: vi.fn(),
    users: vi.fn(),
    updateUserStatus: vi.fn(),
    donors: vi.fn(),
    donorDetails: vi.fn(),
    ngos: vi.fn(),
    ngoDetails: vi.fn(),
    donations: vi.fn(),
    removeDonation: vi.fn(),
    requests: vi.fn(),
    analytics: vi.fn(),
    auditLogs: vi.fn(),
  },
  userApi: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}));

function renderApp(initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Frontend Auth, Landing Page & Role-Based Redirection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    endpoints.authApi.me.mockRejectedValue(new Error('Unauthenticated'));
    endpoints.notificationApi.list.mockResolvedValue({
      data: { data: { notifications: [], unreadCount: 0 } },
    });
  });

  it('renders public landing page with backend-driven impact statistics', async () => {
    endpoints.dashboardApi.publicImpact.mockResolvedValue({
      data: {
        data: {
          totalDonations: 15,
          mealsRedistributed: 260,
          registeredDonors: 5,
          partnerNgos: 5,
          completedPickups: 3,
          totalBeneficiariesServed: 310,
        },
      },
    });

    renderApp('/');

    expect(await screen.findByText(/Good Food Deserves a/i)).toBeInTheDocument();
    expect(await screen.findByText('15')).toBeInTheDocument();
    expect(screen.getByText('260')).toBeInTheDocument();
  });

  it('logs in as Donor and redirects to Donor Dashboard', async () => {
    const user = userEvent.setup();
    endpoints.authApi.login.mockResolvedValue({
      data: {
        data: {
          token: 'jwt-donor-token',
          user: {
            _id: 'd1',
            name: 'Raghavendra Rao',
            email: 'donor@example.com',
            role: 'donor',
            donorProfile: { organizationName: 'Green Leaf Kitchen' },
          },
        },
      },
    });
    endpoints.dashboardApi.donor.mockResolvedValue({
      data: {
        data: {
          stats: {
            totalDonations: 4,
            availableDonations: 2,
            pendingRequests: 1,
            completedDonations: 1,
            totalMealsDonated: 80,
          },
          recentDonations: [],
          recentRequests: [],
          statusOverview: [],
        },
      },
    });

    renderApp('/login');

    await user.type(await screen.findByLabelText(/Email Address/i), 'donor@example.com');
    await user.type(screen.getByLabelText(/^Password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /^Login$/i }));

    expect(await screen.findByText(/Donor Overview/i)).toBeInTheDocument();
    expect(screen.getByText('80')).toBeInTheDocument();
  });

  it('registers a new NGO user and redirects to NGO Overview', async () => {
    const user = userEvent.setup();
    endpoints.authApi.register.mockResolvedValue({
      data: {
        data: {
          token: 'jwt-ngo-token',
          user: {
            _id: 'n1',
            name: 'Divya Krishnan',
            email: 'ngo@example.com',
            role: 'ngo',
            ngoProfile: { organizationName: 'Hope Harvest', location: 'Jayanagar' },
          },
        },
      },
    });
    endpoints.dashboardApi.ngo.mockResolvedValue({
      data: {
        data: {
          stats: {
            availableDonations: 10,
            totalRequests: 2,
            approvedRequests: 1,
            completedPickups: 1,
            totalMealsReceived: 50,
          },
          recentRequests: [],
          recommendedDonations: [],
          requestStatusSummary: [],
        },
      },
    });

    renderApp('/register?role=ngo');

    await user.type(await screen.findByLabelText(/Full Name/i), 'Divya Krishnan');
    await user.type(screen.getByLabelText(/Phone Number/i), '+91 99001 22002');
    await user.type(screen.getByLabelText(/Email Address/i), 'ngo@example.com');
    await user.type(screen.getByLabelText(/Password \(min 8 chars\)/i), 'Password123!');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'Password123!');
    await user.type(screen.getByLabelText(/Organization Name/i), 'Hope Harvest');
    await user.type(screen.getByLabelText(/Contact Person/i), 'Divya Krishnan');
    await user.type(screen.getByLabelText(/City \/ Area Location/i), 'Jayanagar');
    await user.type(screen.getByLabelText(/Organization Address/i), '9th Block Jayanagar');
    await user.type(screen.getByLabelText(/Organization Description/i), 'Serving shelters');

    await user.click(screen.getByRole('button', { name: /Register as NGO/i }));

    await waitFor(() => {
      expect(screen.getByText(/NGO Overview/i)).toBeInTheDocument();
    });
  });

  it('blocks NGO user from accessing Donor or Admin routes', async () => {
    endpoints.authApi.me.mockResolvedValue({
      data: {
        data: {
          user: {
            _id: 'n1',
            name: 'NGO User',
            email: 'ngo@example.com',
            role: 'ngo',
            ngoProfile: { organizationName: 'Hope Harvest' },
          },
        },
      },
    });
    endpoints.dashboardApi.ngo.mockResolvedValue({
      data: {
        data: {
          stats: {
            availableDonations: 5,
            totalRequests: 0,
            approvedRequests: 0,
            completedPickups: 0,
            totalMealsReceived: 0,
          },
          recentRequests: [],
          recommendedDonations: [],
          requestStatusSummary: [],
        },
      },
    });

    renderApp('/admin/overview');
    expect(await screen.findByText(/NGO Overview/i)).toBeInTheDocument();
  });
});
