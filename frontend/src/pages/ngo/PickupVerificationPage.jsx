import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { requestApi } from '../../services/endpoints';
import { useToast } from '../../context/ToastContext';
import { NGO_SIDEBAR_ITEMS } from './ngoNav';

export default function PickupVerificationPage() {
  const toast = useToast();
  const [readyRequests, setReadyRequests] = useState([]);
  const [codes, setCodes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [verifyingId, setVerifyingId] = useState(null);

  const loadReadyRequests = useCallback(() => {
    setLoading(true);
    setError('');
    requestApi
      .myRequests({ status: 'approved_group', limit: 50 })
      .then((res) => setReadyRequests(res.data?.data?.requests || []))
      .catch((err) => setError(err.message || 'Failed to load pending pickups'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadReadyRequests();
  }, [loadReadyRequests]);

  const handleVerify = async (e, requestId) => {
    e.preventDefault();
    const code = (codes[requestId] || '').trim();
    if (!code) {
      toast.error('Please enter the pickup verification code');
      return;
    }

    try {
      setVerifyingId(requestId);
      await requestApi.verifyPickup(requestId, { pickupCode: code });
      toast.success('Pickup verified and completed! Impact stats updated.');
      setCodes((prev) => ({ ...prev, [requestId]: '' }));
      loadReadyRequests();
    } catch (err) {
      toast.error(err.message || 'Verification failed. Please double-check the code.');
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Pickup Verification"
      subtitle="Enter the donor's unique verification code when collecting approved food"
      sidebarItems={NGO_SIDEBAR_ITEMS}
    >
      {loading ? (
        <LoadingSpinner label="Loading pickups awaiting verification..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadReadyRequests} />
      ) : readyRequests.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No pickups pending verification"
          description="When donors approve your requests, they appear here so you can verify collection with their one-time pickup code."
        />
      ) : (
        <div className="space-y-4">
          {readyRequests.map((reqItem) => (
            <div key={reqItem._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-bold text-[#1F2937]">
                      {reqItem.donationId?.foodName}
                    </h3>
                    <StatusBadge status={reqItem.status} />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Donor: {reqItem.donorId?.donorProfile?.organizationName || reqItem.donorId?.name}{' '}
                    · Quantity:{' '}
                    <strong>
                      {reqItem.approvedQuantity || reqItem.requestedQuantity}{' '}
                      {reqItem.donationId?.unit}
                    </strong>
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Pickup Address: {reqItem.donationId?.pickupAddress}, {reqItem.donationId?.city}
                  </p>
                  {reqItem.pickupCode && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#166534]">
                      <KeyRound className="h-3.5 w-3.5" />
                      Authorized Code: <span className="font-mono">{reqItem.pickupCode}</span>
                    </p>
                  )}
                </div>

                <form
                  onSubmit={(e) => handleVerify(e, reqItem._id)}
                  className="flex w-full flex-wrap items-center gap-2 sm:w-auto"
                >
                  <input
                    type="text"
                    placeholder="Enter code (e.g. FB-XXXX)"
                    className="input-field w-full font-mono uppercase sm:w-52"
                    value={codes[reqItem._id] || ''}
                    onChange={(e) =>
                      setCodes((prev) => ({ ...prev, [reqItem._id]: e.target.value }))
                    }
                    required
                  />
                  <button
                    type="submit"
                    disabled={verifyingId === reqItem._id}
                    className="btn-primary w-full sm:w-auto"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {verifyingId === reqItem._id ? 'Verifying...' : 'Verify & Complete'}
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
