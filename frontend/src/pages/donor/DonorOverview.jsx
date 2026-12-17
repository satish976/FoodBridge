import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Package,
  PlusCircle,
  Sparkles,
  Utensils,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { dashboardApi } from '../../services/endpoints';
import { formatDateTime } from '../../utils/formatters';
import { DONOR_SIDEBAR_ITEMS } from './donorNav';

export default function DonorOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = () => {
    setLoading(true);
    setError('');
    dashboardApi
      .donor()
      .then((res) => setData(res.data?.data))
      .catch((err) => setError(err.message || 'Failed to load donor overview'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const stats = data?.stats || {};

  return (
    <DashboardLayout
      title="Donor Overview"
      subtitle="Monitor your surplus food listings, incoming NGO requests, and completed impact"
      sidebarItems={DONOR_SIDEBAR_ITEMS}
    >
      {loading ? (
        <LoadingSpinner label="Loading donor dashboard..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchDashboard} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Total Donations" value={stats.totalDonations ?? 0} icon={Package} />
            <StatCard
              title="Available Donations"
              value={stats.availableDonations ?? 0}
              icon={Sparkles}
              accent="green"
            />
            <StatCard
              title="Pending Requests"
              value={stats.pendingRequests ?? 0}
              icon={ClipboardList}
              accent="amber"
            />
            <StatCard
              title="Completed Donations"
              value={stats.completedDonations ?? 0}
              icon={CheckCircle2}
              accent="blue"
            />
            <StatCard
              title="Total Meals Donated"
              value={stats.totalMealsDonated ?? 0}
              icon={Utensils}
              accent="green"
            />
          </div>

          {/* Quick Actions */}
          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">Quick Actions</h2>
              <p className="text-xs text-gray-500">
                Publish new surplus food or review waiting NGO pickup requests
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/donor/add-donation" className="btn-primary">
                <PlusCircle className="h-4 w-4" />
                Add Food Donation
              </Link>
              <Link to="/donor/requests" className="btn-secondary">
                <ClipboardList className="h-4 w-4" />
                Review Requests ({stats.pendingRequests ?? 0})
              </Link>
            </div>
          </div>

          {/* Recent Lists & Status Overview */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1F2937]">Recent Donations</h2>
                <Link
                  to="/donor/my-donations"
                  className="text-xs font-semibold text-[#166534] hover:underline"
                >
                  View all
                </Link>
              </div>
              {data?.recentDonations?.length ? (
                <div className="divide-y divide-gray-100">
                  {data.recentDonations.map((d) => (
                    <div key={d._id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1F2937]">
                          {d.foodName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {d.remainingQuantity}/{d.quantity} {d.unit} remaining · Expires{' '}
                          {formatDateTime(d.expiryDate)}
                        </p>
                      </div>
                      <StatusBadge status={d.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-gray-500">
                  No donations listed yet. Click "Add Food Donation" to get started.
                </p>
              )}
            </div>

            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">Donation Status Overview</h2>
              {data?.statusOverview?.length ? (
                <div className="space-y-3">
                  {data.statusOverview.map((row) => (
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
                <p className="py-6 text-center text-sm text-gray-500">No status data yet.</p>
              )}
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1F2937]">Recent NGO Requests</h2>
              <Link
                to="/donor/requests"
                className="text-xs font-semibold text-[#166534] hover:underline"
              >
                Manage requests
              </Link>
            </div>
            {data?.recentRequests?.length ? (
              <div className="divide-y divide-gray-100">
                {data.recentRequests.map((reqItem) => (
                  <div
                    key={reqItem._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1F2937]">
                        {reqItem.ngoId?.ngoProfile?.organizationName || reqItem.ngoId?.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        Requested {reqItem.requestedQuantity}{' '}
                        {reqItem.donationId?.unit || 'units'} of{' '}
                        {reqItem.donationId?.foodName || 'Food'} · {reqItem.beneficiaryCount}{' '}
                        beneficiaries
                      </p>
                    </div>
                    <StatusBadge status={reqItem.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-gray-500">No NGO requests received yet.</p>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
