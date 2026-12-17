import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { requestApi } from '../../services/endpoints';
import { formatDateTime } from '../../utils/formatters';
import { NGO_SIDEBAR_ITEMS } from './ngoNav';

export default function NgoHistoryPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = () => {
    setLoading(true);
    setError('');
    requestApi
      .myRequests({ status: 'Completed', limit: 50 })
      .then((res) => setRecords(res.data?.data?.requests || []))
      .catch((err) => setError(err.message || 'Failed to load pickup history'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHistory();
  }, []);

  return (
    <DashboardLayout
      title="Donation History"
      subtitle="Verified completed pickups and meals received by your organization"
      sidebarItems={NGO_SIDEBAR_ITEMS}
    >
      {loading ? (
        <LoadingSpinner label="Loading completed pickups..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadHistory} />
      ) : records.length === 0 ? (
        <EmptyState
          title="No completed pickups yet"
          description="Verified food collections will be recorded here."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Food Item</th>
                  <th className="px-4 py-3.5">Donor</th>
                  <th className="px-4 py-3.5">Collected Quantity</th>
                  <th className="px-4 py-3.5">Beneficiaries</th>
                  <th className="px-4 py-3.5">Completion Date</th>
                  <th className="px-4 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {records.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3.5 font-semibold text-[#1F2937]">
                      {r.donationId?.foodName || 'Food Donation'}
                    </td>
                    <td className="px-4 py-3.5 text-gray-700">
                      {r.donorId?.donorProfile?.organizationName || r.donorId?.name}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#166534]">
                      {r.approvedQuantity || r.requestedQuantity} {r.donationId?.unit || ''}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">{r.beneficiaryCount}</td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">
                      {formatDateTime(r.pickupCompletedAt || r.updatedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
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
