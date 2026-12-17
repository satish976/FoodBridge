import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Eye, KeyRound, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { requestApi } from '../../services/endpoints';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/formatters';
import { DONOR_SIDEBAR_ITEMS } from './donorNav';

export default function DonorRequestsPage() {
  const [searchParams] = useSearchParams();
  const donationIdFilter = searchParams.get('donationId') || '';
  const toast = useToast();

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [ngoModal, setNgoModal] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadRequests = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { limit: 50 };
    if (statusFilter !== 'All') params.status = statusFilter;
    if (donationIdFilter) params.donationId = donationIdFilter;

    requestApi
      .received(params)
      .then((res) => setRequests(res.data?.data?.requests || []))
      .catch((err) => setError(err.message || 'Failed to load received requests'))
      .finally(() => setLoading(false));
  }, [statusFilter, donationIdFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleApprove = async () => {
    if (!approveTarget) return;
    try {
      setProcessing(true);
      const res = await requestApi.approve(approveTarget._id);
      const code = res.data?.data?.request?.pickupCode;
      toast.success(
        code
          ? `Request approved! Pickup verification code: ${code}`
          : 'Request approved successfully'
      );
      setApproveTarget(null);
      loadRequests();
    } catch (err) {
      toast.error(err.message || 'Failed to approve request');
      setApproveTarget(null);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      setProcessing(true);
      await requestApi.reject(rejectTarget._id, { rejectionReason: rejectionReason.trim() });
      toast.info('Request rejected');
      setRejectTarget(null);
      setRejectionReason('');
      loadRequests();
    } catch (err) {
      toast.error(err.message || 'Failed to reject request');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardLayout
      title="Donation Requests"
      subtitle="Review NGO requests, approve quantities safely, and view pickup verification codes"
      sidebarItems={DONOR_SIDEBAR_ITEMS}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['All', 'Pending', 'Ready for Pickup', 'Completed', 'Rejected', 'Cancelled'].map(
            (st) => (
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
            )
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading requests..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadRequests} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No donation requests found"
          description="When NGOs request your available food listings, they will appear here for approval."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">NGO & Contact</th>
                  <th className="px-4 py-3.5">Donation Item</th>
                  <th className="px-4 py-3.5">Qty / Beneficiaries</th>
                  <th className="px-4 py-3.5">Request Date</th>
                  <th className="px-4 py-3.5">Status & Pickup Code</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {requests.map((reqItem) => {
                  const ngoName =
                    reqItem.ngoId?.ngoProfile?.organizationName || reqItem.ngoId?.name || 'NGO';
                  return (
                    <tr key={reqItem._id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1F2937]">{ngoName}</p>
                        <p className="text-xs text-gray-500">
                          {reqItem.pickupContact} · {reqItem.pickupPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#1F2937]">
                          {reqItem.donationId?.foodName || 'Deleted Donation'}
                        </p>
                        <p className="text-xs text-gray-500">
                          Avail: {reqItem.donationId?.remainingQuantity ?? 0}{' '}
                          {reqItem.donationId?.unit || ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1F2937]">
                          {reqItem.requestedQuantity} {reqItem.donationId?.unit || ''}
                        </p>
                        <p className="text-xs text-gray-500">
                          {reqItem.beneficiaryCount} beneficiaries
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500">
                        {formatDateTime(reqItem.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={reqItem.status} />
                        {reqItem.pickupCode && (
                          <div className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-bold text-[#166534]">
                            <KeyRound className="h-3 w-3" />
                            <span>Code: {reqItem.pickupCode}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNgoModal(reqItem)}
                            title="View NGO Details"
                            className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {reqItem.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setApproveTarget(reqItem)}
                                title="Approve Request"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#166534] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectTarget(reqItem)}
                                title="Reject Request"
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NGO Details Modal */}
      {ngoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">
                  {ngoModal.ngoId?.ngoProfile?.organizationName || ngoModal.ngoId?.name}
                </h3>
                <p className="text-xs text-gray-500">
                  Reg #: {ngoModal.ngoId?.ngoProfile?.registrationNumber || 'Not provided'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNgoModal(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm text-gray-600">
              <p>
                <strong>Contact Person:</strong> {ngoModal.pickupContact} ({ngoModal.pickupPhone})
              </p>
              <p>
                <strong>Email:</strong> {ngoModal.ngoId?.email}
              </p>
              <p>
                <strong>Location:</strong> {ngoModal.ngoId?.ngoProfile?.address},{' '}
                {ngoModal.ngoId?.ngoProfile?.location}
              </p>
              <p>
                <strong>Beneficiaries:</strong> {ngoModal.beneficiaryCount} people
              </p>
              {ngoModal.ngoId?.ngoProfile?.description && (
                <p>
                  <strong>About NGO:</strong> {ngoModal.ngoId.ngoProfile.description}
                </p>
              )}
              {ngoModal.message && (
                <div className="rounded-lg bg-[#F8FAF7] p-3 text-xs">
                  <strong>NGO Message:</strong> {ngoModal.message}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Approve Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(approveTarget)}
        variant="primary"
        title="Approve Donation Request"
        message={`Approve ${approveTarget?.requestedQuantity} ${
          approveTarget?.donationId?.unit || ''
        } for ${
          approveTarget?.ngoId?.ngoProfile?.organizationName || approveTarget?.ngoId?.name
        }? This reserves the quantity and generates a unique pickup verification code.`}
        confirmLabel="Approve & Generate Code"
        loading={processing}
        onConfirm={handleApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {/* Reject Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleReject}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-[#1F2937]">Reject Request</h3>
            <p className="mt-1 text-xs text-gray-500">
              Optionally provide a brief reason to inform the requesting NGO.
            </p>
            <textarea
              rows={3}
              className="input-field mt-4"
              placeholder="e.g., Reserved for another local shelter or timing conflict"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectionReason('');
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                {processing ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
