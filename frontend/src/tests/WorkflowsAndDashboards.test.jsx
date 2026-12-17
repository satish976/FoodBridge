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

describe('Donor Donation Creation, NGO Explore & Filters, Requests & Notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    endpoints.notificationApi.list.mockResolvedValue({
      data: {
        data: {
          notifications: [
            {
              _id: 'notif1',
              title: 'New Food Donation Request',
              message: 'Hope Harvest requested 20 Meals.',
              isRead: false,
              createdAt: new Date().toISOString(),
            },
          ],
          unreadCount: 1,
        },
      },
    });
    endpoints.notificationApi.markAsRead.mockResolvedValue({ data: { success: true } });
  });

  it('creates a food donation from Donor Add Donation page and navigates to My Donations', async () => {
    const user = userEvent.setup();
    endpoints.authApi.me.mockResolvedValue({
      data: {
        data: {
          user: {
            _id: 'd1',
            name: 'Donor User',
            email: 'donor@example.com',
            role: 'donor',
            donorProfile: {
              organizationName: 'Green Leaf Kitchen',
              location: 'Jayanagar',
              address: '4th Block, Jayanagar',
            },
          },
        },
      },
    });
    endpoints.donationApi.create.mockResolvedValue({
      data: { data: { donation: { _id: 'don1', foodName: 'Vegetable Rice' } } },
    });
    endpoints.donationApi.myDonations.mockResolvedValue({
      data: {
        data: {
          donations: [
            {
              _id: 'don1',
              foodName: 'Vegetable Rice',
              category: 'Cooked Meals',
              quantity: 40,
              remainingQuantity: 40,
              unit: 'Meals',
              expiryDate: new Date(Date.now() + 8 * 3600000).toISOString(),
              status: 'Available',
              requestCount: 0,
              pendingRequestCount: 0,
              completedRequestCount: 0,
              createdAt: new Date().toISOString(),
            },
          ],
        },
      },
    });

    renderApp('/donor/add-donation');

    await user.type(await screen.findByLabelText(/Food Name/i), 'Vegetable Rice');
    await user.type(screen.getByLabelText(/^Quantity \*/i), '40');
    await user.type(screen.getByLabelText(/Pincode/i), '560011');
    await user.click(screen.getByRole('button', { name: /Publish Donation/i }));

    await waitFor(() => {
      expect(endpoints.donationApi.create).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText('Vegetable Rice')).toBeInTheDocument();
  });

  it('allows NGO to search, filter, request a donation, and open notifications', async () => {
    const user = userEvent.setup();
    endpoints.authApi.me.mockResolvedValue({
      data: {
        data: {
          user: {
            _id: 'n1',
            name: 'NGO Coordinator',
            email: 'ngo@example.com',
            phone: '+91 99001 22002',
            role: 'ngo',
            ngoProfile: {
              organizationName: 'Hope Harvest Foundation',
              contactPerson: 'Divya',
              location: 'Jayanagar',
            },
          },
        },
      },
    });

    const sampleDonation = {
      _id: 'don10',
      foodName: 'Steamed Idli & Chutney',
      category: 'Cooked Meals',
      quantity: 60,
      remainingQuantity: 60,
      unit: 'Meals',
      preparationDate: new Date(Date.now() - 3600000).toISOString(),
      expiryDate: new Date(Date.now() + 5 * 3600000).toISOString(),
      pickupAddress: '24th Main, JP Nagar',
      city: 'JP Nagar',
      state: 'Karnataka',
      pincode: '560078',
      status: 'Available',
      donorId: { name: 'Meenakshi', donorProfile: { organizationName: 'Dakshin Grand' } },
    };

    endpoints.donationApi.list.mockResolvedValue({
      data: { data: { donations: [sampleDonation] } },
    });
    endpoints.donationApi.recommended.mockResolvedValue({
      data: { data: { recommendations: [] } },
    });
    endpoints.requestApi.create.mockResolvedValue({
      data: { data: { request: { _id: 'req1', status: 'Pending' } } },
    });

    renderApp('/ngo/explore');

    expect(await screen.findByText('Steamed Idli & Chutney')).toBeInTheDocument();

    // Open notification bell dropdown and verify notification
    await user.click(screen.getByRole('button', { name: /Notifications/i }));
    expect(await screen.findByText(/Hope Harvest requested 20 Meals/i)).toBeInTheDocument();

    // Filter by search
    const searchInput = screen.getByPlaceholderText(/Search food name or donor/i);
    await user.type(searchInput, 'Idli');
    await waitFor(() => {
      expect(endpoints.donationApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Idli' })
      );
    });

    // Submit request workflow
    await user.click(screen.getByRole('button', { name: /Request Food/i }));
    await user.click(screen.getByRole('button', { name: /Submit Request/i }));

    await waitFor(() => {
      expect(endpoints.requestApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ donationId: 'don10' })
      );
    });
  });
});
