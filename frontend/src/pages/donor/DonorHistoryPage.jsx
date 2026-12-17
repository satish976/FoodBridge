import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { donationApi } from '../../services/endpoints';
import { FOOD_CATEGORIES, formatDate, formatDateTime } from '../../utils/formatters';
import { DONOR_SIDEBAR_ITEMS } from './donorNav';

export default function DonorHistoryPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    category: 'All',
    status: 'history',
    startDate: '',
    endDate: '',
  });

  const loadHistory = useCallback(() => {
    setLoading(true);
    setError('');
    const params = {
      limit: 50,
      status: filters.status,
      category: filters.category,
    };
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;

    donationApi
      .myDonations(params)
      .then((res) => setDonations(res.data?.data?.donations || []))
      .catch((err) => setError(err.message || 'Failed to load donation history'))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <DashboardLayout
      title="Donation History"
      subtitle="Review completed, expired, and past food donations with date and category filters"
      sidebarItems={DONOR_SIDEBAR_ITEMS}
    >
      <div className="card mb-6 grid gap-4 p-4 sm:grid-cols-4">
        <div>
          <label className="label-text">Category</label>
          <select
            className="input-field"
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="All">All Categories</option>
            {FOOD_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label-text">Status</label>
          <select
            className="input-field"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="history">All Past (Completed/Expired/Cancelled)</option>
            <option value="Completed">Completed</option>
            <option value="Expired">Expired</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <label className="label-text">From Date</label>
          <input
            type="date"
            className="input-field"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          />
        </div>

        <div>
          <label className="label-text">To Date</label>
          <input
            type="date"
            className="input-field"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading donation history..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadHistory} />
      ) : donations.length === 0 ? (
        <EmptyState
          title="No historical donations match your filters"
          description="Completed, expired, or cancelled donations will appear here."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Food Item</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Total / Completed</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Expiry Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Listed On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {donations.map((d) => (
                  <tr key={d._id}>
                    <td className="px-4 py-3.5 font-semibold text-[#1F2937]">{d.foodName}</td>
                    <td className="px-4 py-3.5 text-gray-600">{d.category}</td>
                    <td className="px-4 py-3.5">
                      {d.completedQuantity || 0} / {d.quantity} {d.unit}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">{d.city}</td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">
                      {formatDateTime(d.expiryDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">{formatDate(d.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
