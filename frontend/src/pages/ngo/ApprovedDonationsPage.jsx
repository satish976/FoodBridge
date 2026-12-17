import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, KeyRound, MapPin, Phone } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { requestApi } from '../../services/endpoints';
import { formatDateTime } from '../../utils/formatters';
import { NGO_SIDEBAR_ITEMS } from './ngoNav';

export default function ApprovedDonationsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApproved = () => {
    setLoading(true);
    setError('');
    requestApi
      .myRequests({ status: 'approved_group', limit: 50 })
      .then((res) => setRequests(res.data?.data?.requests || []))
      .catch((err) => setError(err.message || 'Failed to load approved donations'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadApproved();
  }, []);

  return (
    <DashboardLayout
      title="Approved Donations"
      subtitle="View pickup addresses, donor contacts, and verification codes for approved collections"
      sidebarItems={NGO_SIDEBAR_ITEMS}
    >
      {loading ? (
        <LoadingSpinner label="Loading approved pickups..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadApproved} />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No approved donations awaiting pickup"
          description="Once a donor approves your request, pickup details and verification info appear here."
          action={
            <Link to="/ngo/explore" className="btn-primary">
              Explore Available Donations
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {requests.map((r) => (
            <div key={r._id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#1F2937]">
                      {r.donationId?.foodName}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Donor: {r.donorId?.donorProfile?.organizationName || r.donorId?.name}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>

                <div className="mt-4 space-y-2 text-sm text-gray-600">
                  <p>
                    <strong>Approved Quantity:</strong>{' '}
                    <span className="font-semibold text-[#166534]">
                      {r.approvedQuantity || r.requestedQuantity} {r.donationId?.unit}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
                    <span>
                      {r.donationId?.pickupAddress}, {r.donationId?.city},{' '}
                      {r.donationId?.state} - {r.donationId?.pincode}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#166534]" />
                    <span>{r.donorId?.phone}</span>
                  </p>
                  {r.donationId?.storageInstructions && (
                    <p className="rounded-lg bg-[#F8FAF7] p-2.5 text-xs">
                      <strong>Pickup / Storage Instructions:</strong>{' '}
                      {r.donationId.storageInstructions}
                    </p>
                  )}
                  <p className="text-xs text-gray-500">
                    Expires: {formatDateTime(r.donationId?.expiryDate)}
                  </p>
                </div>

                {r.pickupCode && (
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#166534]">
                      <KeyRound className="h-4 w-4" />
                      <span>Pickup Verification Code:</span>
                    </div>
                    <span className="font-mono text-sm font-bold tracking-wider text-[#166534]">
                      {r.pickupCode}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex justify-end border-t border-gray-100 pt-4">
                <Link to="/ngo/verify-pickup" className="btn-primary text-xs">
                  <ClipboardCheck className="h-4 w-4" />
                  Proceed to Pickup Verification
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
