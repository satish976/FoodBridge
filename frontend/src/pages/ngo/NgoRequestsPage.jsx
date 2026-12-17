import React, { useCallback, useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { requestApi } from '../../services/endpoints';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/formatters';
import { NGO_SIDEBAR_ITEMS } from './ngoNav';

export default function NgoRequestsPage() {
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRequests = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { limit: 50 };
    if (statusFilter !== 'All') params.status = statusFilter;

    requestApi
      .myRequests(params)
      .then((res) => setRequests(res.data?.data?.requests || []))
      .catch((err) => setError(err.message || 'Failed to load your requests'))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      await requestApi.cancel(cancelTarget._id);
      toast.info('Request cancelled');
      setCancelTarget(null);
      loadRequests();
    } catch (err) {
      toast.error(err.message || 'Unable to cancel request');
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardLayout
      title="My Requests"
      subtitle="Track status of all food donation requests submitted by your organization"
      sidebarItems={NGO_SIDEBAR_ITEMS}
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {['All', 'Pending', 'Ready for Pickup', 'Completed', 'Rejected', 'Cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === st
                ? 'bg-[#166534] text-white'
                : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your requests..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadRequests} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No requests found"
          description="Browse available food listings in Explore Donations to submit your first request."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Donation Name</th>
                  <th className="px-4 py-3.5">Donor</th>
                  <th className="px-4 py-3.5">Requested Qty</th>
                  <th className="px-4 py-3.5">Request Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {requests.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1F2937]">
                        {r.donationId?.foodName || 'Donation Listing'}
                      </p>
                      <p className="text-xs text-gray-500">{r.donationId?.city || ''}</p>
                    </td>
                    <td className="px-4 py-3.5 text-gray-700">
                      {r.donorId?.donorProfile?.organizationName || r.donorId?.name || 'Donor'}
                    </td>
                    <td className="px-4 py-3.5 font-medium">
                      {r.requestedQuantity} {r.donationId?.unit || ''}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.status} />
                      {r.rejectionReason && r.status === 'Rejected' && (
                        <p className="mt-1 text-xs text-red-600">{r.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {r.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Request"
        message={`Cancel your pending request for "${cancelTarget?.donationId?.foodName}"?`}
        confirmLabel="Cancel Request"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
}
