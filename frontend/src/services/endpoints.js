import api from './api';

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  adminLogin: (data) => api.post('/auth/admin/login', data),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const donationApi = {
  create: (formData) =>
    api.post('/donations', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: (params) => api.get('/donations', { params }),
  recommended: (params) => api.get('/donations/recommended', { params }),
  myDonations: (params) => api.get('/donations/my-donations', { params }),
  getById: (id) => api.get(`/donations/${id}`),
  update: (id, formData) =>
    api.put(`/donations/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  remove: (id) => api.delete(`/donations/${id}`),
};

export const requestApi = {
  create: (data) => api.post('/requests', data),
  myRequests: (params) => api.get('/requests/my-requests', { params }),
  received: (params) => api.get('/requests/received', { params }),
  getById: (id) => api.get(`/requests/${id}`),
  approve: (id) => api.patch(`/requests/${id}/approve`),
  reject: (id, data) => api.patch(`/requests/${id}/reject`, data),
  cancel: (id) => api.patch(`/requests/${id}/cancel`),
  verifyPickup: (id, data) => api.post(`/requests/${id}/verify-pickup`, data),
};

export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
};

export const dashboardApi = {
  publicImpact: () => api.get('/dashboard/public-impact'),
  donor: () => api.get('/dashboard/donor'),
  ngo: () => api.get('/dashboard/ngo'),
  admin: () => api.get('/dashboard/admin'),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, accountStatus) =>
    api.patch(`/admin/users/${id}/status`, { accountStatus }),
  donors: (params) => api.get('/admin/donors', { params }),
  donorDetails: (id) => api.get(`/admin/donors/${id}`),
  ngos: (params) => api.get('/admin/ngos', { params }),
  ngoDetails: (id) => api.get(`/admin/ngos/${id}`),
  donations: (params) => api.get('/admin/donations', { params }),
  removeDonation: (id, reason) => api.delete(`/admin/donations/${id}`, { data: { reason } }),
  requests: (params) => api.get('/admin/requests', { params }),
  analytics: (params) => api.get('/admin/analytics', { params }),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }),
};

export const userApi = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.patch('/users/change-password', data),
};
