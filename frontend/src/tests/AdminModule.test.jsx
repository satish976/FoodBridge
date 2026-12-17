import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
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

function renderApp(initialRoute) {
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

describe('Admin Module UI & Workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    endpoints.notificationApi.list.mockResolvedValue({
      data: { data: { notifications: [], unreadCount: 0 } },
    });
  });

  it('authenticates via Admin Login portal and displays Admin Dashboard database stats', async () => {
    const user = userEvent.setup();
    endpoints.authApi.me.mockRejectedValue(new Error('Unauthenticated'));
    endpoints.authApi.adminLogin.mockResolvedValue({
      data: {
        data: {
          token: 'admin-jwt-token',
          user: {
            _id: 'a1',
            name: 'Platform Administrator',
            email: 'admin@foodbridge.local',
            role: 'admin',
          },
        },
      },
    });
    endpoints.adminApi.dashboard.mockResolvedValue({
      data: {
        data: {
          stats: {
            totalUsers: 11,
            totalDonors: 5,
            totalNgos: 5,
            totalDonations: 15,
            availableDonations: 10,
            completedDonations: 3,
            pendingRequests: 3,
            totalMealsRedistributed: 260,
            completionRate: 20,
          },
          charts: {
            donationActivity: [],
            categoryDistribution: [],
            monthlyDonations: [],
            requestStatus: [],
            donationCompletionStats: [],
          },
        },
      },
    });

    renderApp('/admin/login');

    expect(await screen.findByText(/Administrator Portal/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Administrator Email/i), 'admin@foodbridge.local');
    await user.type(screen.getByLabelText(/^Password/i), 'Admin@FoodBridge2026');
    await user.click(screen.getByRole('button', { name: /Sign In to Admin Console/i }));

    expect(await screen.findByText(/Admin Overview/i)).toBeInTheDocument();
    expect(screen.getByText('260')).toBeInTheDocument();
    expect(screen.getByText('11')).toBeInTheDocument();
  });

  it('renders paginated User Management and allows activating/deactivating accounts', async () => {
    const user = userEvent.setup();
    endpoints.authApi.me.mockResolvedValue({
      data: {
        data: {
          user: { _id: 'a1', name: 'Admin', email: 'admin@foodbridge.local', role: 'admin' },
        },
      },
    });
    endpoints.adminApi.users.mockResolvedValue({
      data: {
        data: {
          users: [
            {
              _id: 'u2',
              name: 'Raghavendra Rao',
              email: 'donor@foodbridge.demo',
              phone: '+91 98451 11001',
              role: 'donor',
              accountStatus: 'active',
              createdAt: new Date().toISOString(),
              donorProfile: { organizationName: 'Green Leaf Kitchen' },
            },
          ],
          pagination: { page: 1, pages: 2, total: 11 },
        },
      },
    });
    endpoints.adminApi.updateUserStatus.mockResolvedValue({ data: { success: true } });

    renderApp('/admin/users');

    expect(await screen.findByText('Green Leaf Kitchen')).toBeInTheDocument();
    expect(screen.getByText(/11 total records/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Deactivate/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /^Deactivate$/i }));

    await waitFor(() => {
      expect(endpoints.adminApi.updateUserStatus).toHaveBeenCalledWith('u2', 'inactive');
    });
  });

  it('displays Donor Management and opens Donor Donation History modal', async () => {
    const user = userEvent.setup();
    endpoints.authApi.me.mockResolvedValue({
      data: {
        data: {
          user: { _id: 'a1', name: 'Admin', email: 'admin@foodbridge.local', role: 'admin' },
        },
      },
    });
    endpoints.adminApi.donors.mockResolvedValue({
      data: {
        data: {
          donors: [
            {
              _id: 'd1',
              name: 'Raghavendra Rao',
              email: 'donor@foodbridge.demo',
              accountStatus: 'active',
              donorProfile: {
                organizationName: 'Green Leaf Kitchen',
                category: 'Restaurant',
                location: 'Jayanagar',
              },
              stats: { totalDonations: 3, activeDonations: 2, completedQuantity: 90 },
            },
          ],
          pagination: { page: 1, pages: 1, total: 1 },
        },
      },
    });
    endpoints.adminApi.donorDetails.mockResolvedValue({
      data: {
        data: {
          donor: {
            _id: 'd1',
            name: 'Raghavendra Rao',
            email: 'donor@foodbridge.demo',
            phone: '+91 98451 11001',
            donorProfile: {
              organizationName: 'Green Leaf Kitchen',
              category: 'Restaurant',
              location: 'Jayanagar',
              address: '4th Block, Jayanagar',
            },
          },
          stats: { totalDonations: 3, completedDonations: 1, completedQuantity: 90 },
          donations: [
            {
              _id: 'don1',
              foodName: 'Vegetable Rice & Sambar Packs',
              category: 'Cooked Meals',
              quantity: 80,
              remainingQuantity: 50,
              unit: 'Meals',
              status: 'Partially Reserved',
              createdAt: new Date().toISOString(),
            },
          ],
        },
      },
    });

    renderApp('/admin/donors');

    expect(await screen.findByText('Green Leaf Kitchen')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /History/i }));
    expect(await screen.findByText('Vegetable Rice & Sambar Packs')).toBeInTheDocument();
  });

  it('displays NGO Management and opens NGO Request History modal', async () => {
    const user = userEvent.setup();
    endpoints.authApi.me.mockResolvedValue({
      data: {
        data: {
          user: { _id: 'a1', name: 'Admin', email: 'admin@foodbridge.local', role: 'admin' },
        },
      },
    });
    endpoints.adminApi.ngos.mockResolvedValue({
      data: {
        data: {
          ngos: [
            {
              _id: 'n1',
              name: 'Divya Krishnan',
              phone: '+91 99001 22002',
              accountStatus: 'active',
              ngoProfile: {
                organizationName: 'Hope Harvest Foundation',
                registrationNumber: 'BLR-NGO-2020-218',
                contactPerson: 'Divya Krishnan',
                location: 'Jayanagar',
              },
              stats: { totalRequests: 2, completedPickups: 1, totalMealsReceived: 90 },
            },
          ],
          pagination: { page: 1, pages: 1, total: 1 },
        },
      },
    });
    endpoints.adminApi.ngoDetails.mockResolvedValue({
      data: {
        data: {
          ngo: {
            _id: 'n1',
            name: 'Divya Krishnan',
            email: 'ngo@foodbridge.demo',
            phone: '+91 99001 22002',
            ngoProfile: {
              organizationName: 'Hope Harvest Foundation',
              registrationNumber: 'BLR-NGO-2020-218',
              contactPerson: 'Divya Krishnan',
              location: 'Jayanagar',
              address: '9th Block, Jayanagar',
              description: 'Community meal rescue.',
            },
          },
          stats: { totalRequests: 2, pendingRequests: 0, completedPickups: 1, totalMealsReceived: 90 },
          requests: [
            {
              _id: 'req1',
              requestedQuantity: 90,
              status: 'Completed',
              createdAt: new Date().toISOString(),
              donationId: { foodName: 'Dal Tadka & Rice', unit: 'Meals' },
              donorId: { donorProfile: { organizationName: 'Green Leaf Kitchen' } },
            },
          ],
        },
      },
    });

    renderApp('/admin/ngos');

    expect(await screen.findByText('Hope Harvest Foundation')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /History/i }));
    expect(await screen.findByText('Dal Tadka & Rice')).toBeInTheDocument();
  });
});
