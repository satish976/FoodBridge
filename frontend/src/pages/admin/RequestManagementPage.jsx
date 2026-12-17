import React, { useCallback, useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { adminApi } from '../../services/endpoints';
import { formatDateTime } from '../../utils/formatters';
import { ADMIN_SIDEBAR_ITEMS } from './adminNav';

export default function RequestManagementPage() {
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const loadRequests = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { page, limit: 12 };
    if (statusFilter !== 'All') params.status = statusFilter;

    adminApi
      .requests(params)
      .then((res) => {
        setRequests(res.data?.data?.requests || []);
        setPagination(res.data?.data?.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => setError(err.message || 'Failed to load requests'))
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  return (
    <DashboardLayout
      title="Request Management"
      subtitle="Monitor donation requests, associated donors, and completed pickups across the platform"
      sidebarItems={ADMIN_SIDEBAR_ITEMS}
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          'All',
          'Pending',
          'Approved',
          'Ready for Pickup',
          'Completed',
          'Rejected',
          'Cancelled',
        ].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setPage(1);
              setStatusFilter(s);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === s
                ? 'bg-[#166534] text-white'
                : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading platform requests..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadRequests} />
      ) : requests.length === 0 ? (
        <EmptyState title="No requests match this status" />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Food Item</th>
                  <th className="px-4 py-3.5">Donor</th>
                  <th className="px-4 py-3.5">NGO</th>
                  <th className="px-4 py-3.5">Qty / Beneficiaries</th>
                  <th className="px-4 py-3.5">Requested On</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {requests.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3.5 font-semibold text-[#1F2937]">
                      {r.donationId?.foodName || 'Listing'}
                    </td>
                    <td className="px-4 py-3.5 text-gray-700">
                      {r.donorId?.donorProfile?.organizationName || r.donorId?.name}
                    </td>
                    <td className="px-4 py-3.5 text-gray-700">
                      <p>{r.ngoId?.ngoProfile?.organizationName || r.ngoId?.name}</p>
                      <p className="text-xs text-gray-500">
                        {r.pickupContact} · {r.pickupPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      {r.requestedQuantity} {r.donationId?.unit || ''} · {r.beneficiaryCount}{' '}
                      people
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(r)}
                        className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100"
                        title="View Request Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">
                  {selected.donationId?.foodName || 'Donation Request'}
                </h3>
                <p className="text-xs text-gray-500">
                  Requested on {formatDateTime(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm text-gray-600">
              <p>
                <strong>Status:</strong> <StatusBadge status={selected.status} />
              </p>
              <p>
                <strong>Donor:</strong>{' '}
                {selected.donorId?.donorProfile?.organizationName || selected.donorId?.name} (
                {selected.donorId?.email})
              </p>
              <p>
                <strong>NGO:</strong>{' '}
                {selected.ngoId?.ngoProfile?.organizationName || selected.ngoId?.name} (
                {selected.ngoId?.email})
              </p>
              <p>
                <strong>Pickup Contact:</strong> {selected.pickupContact} ({selected.pickupPhone})
              </p>
              <p>
                <strong>Quantity:</strong> {selected.requestedQuantity}{' '}
                {selected.donationId?.unit || ''} for {selected.beneficiaryCount} beneficiaries
              </p>
              {selected.donationId?.pickupAddress && (
                <p>
                  <strong>Pickup Address:</strong> {selected.donationId.pickupAddress},{' '}
                  {selected.donationId.city}
                </p>
              )}
              {selected.message && (
                <p className="rounded-lg bg-[#F8FAF7] p-2.5 text-xs">
                  <strong>Message:</strong> {selected.message}
                </p>
              )}
              {selected.rejectionReason && (
                <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
                  <strong>Rejection / Cancellation Note:</strong> {selected.rejectionReason}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
