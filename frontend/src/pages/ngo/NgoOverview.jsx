import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  ListChecks,
  PackageSearch,
  Sparkles,
  Utensils,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import ExpiryBadge from '../../components/donations/ExpiryBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { dashboardApi } from '../../services/endpoints';
import { formatDateTime } from '../../utils/formatters';
import { NGO_SIDEBAR_ITEMS } from './ngoNav';

export default function NgoOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = () => {
    setLoading(true);
    setError('');
    dashboardApi
      .ngo()
      .then((res) => setData(res.data?.data))
      .catch((err) => setError(err.message || 'Failed to load NGO overview'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = data?.stats || {};

  return (
    <DashboardLayout
      title="NGO Overview"
      subtitle="Discover nearby surplus food, track requests, and manage verified pickups"
      sidebarItems={NGO_SIDEBAR_ITEMS}
    >
      {loading ? (
        <LoadingSpinner label="Loading NGO dashboard..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadDashboard} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              title="Available Donations"
              value={stats.availableDonations ?? 0}
              icon={PackageSearch}
              accent="green"
            />
            <StatCard
              title="Total Requests"
              value={stats.totalRequests ?? 0}
              icon={ListChecks}
            />
            <StatCard
              title="Approved Requests"
              value={stats.approvedRequests ?? 0}
              icon={ClipboardCheck}
              accent="amber"
            />
            <StatCard
              title="Completed Pickups"
              value={stats.completedPickups ?? 0}
              icon={CheckCircle2}
              accent="blue"
            />
            <StatCard
              title="Total Meals Received"
              value={stats.totalMealsReceived ?? 0}
              icon={Utensils}
              accent="green"
            />
          </div>

          {/* Recommended Donations for Your Organization */}
          <div className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#F59E0B]" />
                <h2 className="text-base font-bold text-[#1F2937]">
                  Recommended Donations for Your Organization
                </h2>
              </div>
              <Link
                to="/ngo/explore"
                className="text-xs font-semibold text-[#166534] hover:underline"
              >
                Explore all donations →
              </Link>
            </div>

            {data?.recommendedDonations?.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {data.recommendedDonations.map(({ donation, matchReasons }) => (
                  <div
                    key={donation._id}
                    className="flex flex-col justify-between rounded-xl border border-emerald-100 bg-[#F8FAF7] p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#1F2937]">{donation.foodName}</p>
                          <p className="text-xs text-gray-500">
                            {donation.donorId?.donorProfile?.organizationName ||
                              donation.donorId?.name}{' '}
                            · {donation.city}
                          </p>
                        </div>
                        <ExpiryBadge expiryDate={donation.expiryDate} status={donation.status} />
                      </div>
                      <p className="mt-2 text-xs font-semibold text-[#166534]">
                        {donation.remainingQuantity} {donation.unit} available
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {matchReasons.map((reason) => (
                          <span
                            key={reason}
                            className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#166534] shadow-xs"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <Link to="/ngo/explore" className="btn-primary px-3 py-1.5 text-xs">
                        View & Request
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-gray-500">
                No matching donations available right now.
              </p>
            )}
          </div>

          {/* Recent Requests & Request Summary */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1F2937]">Recent Requests</h2>
                <Link
                  to="/ngo/my-requests"
                  className="text-xs font-semibold text-[#166534] hover:underline"
                >
                  View all
                </Link>
              </div>
              {data?.recentRequests?.length ? (
                <div className="divide-y divide-gray-100">
                  {data.recentRequests.map((r) => (
                    <div key={r._id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1F2937]">
                          {r.donationId?.foodName || 'Food Listing'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {r.requestedQuantity} {r.donationId?.unit || ''} ·{' '}
                          {r.donorId?.donorProfile?.organizationName || r.donorId?.name} ·{' '}
                          {formatDateTime(r.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-gray-500">
                  No requests submitted yet.
                </p>
              )}
            </div>

            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">Request Status Summary</h2>
              {data?.requestStatusSummary?.length ? (
                <div className="space-y-3">
                  {data.requestStatusSummary.map((row) => (
                    <div
                      key={row.status}
                      className="flex items-center justify-between rounded-lg bg-[#F8FAF7] px-3.5 py-2.5"
                    >
                      <StatusBadge status={row.status} />
                      <span className="text-sm font-bold text-[#1F2937]">{row.count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-gray-500">No requests yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
