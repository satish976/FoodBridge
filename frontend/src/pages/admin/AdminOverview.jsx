import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  HeartHandshake,
  Package,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { adminApi } from '../../services/endpoints';
import { ADMIN_SIDEBAR_ITEMS } from './adminNav';

const PIE_COLORS = ['#166534', '#16A34A', '#F59E0B', '#0EA5E9', '#8B5CF6', '#EC4899', '#64748B'];

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = () => {
    setLoading(true);
    setError('');
    adminApi
      .dashboard()
      .then((res) => setData(res.data?.data))
      .catch((err) => setError(err.message || 'Failed to load admin overview'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = data?.stats || {};
  const charts = data?.charts || {};

  return (
    <DashboardLayout
      title="Admin Overview"
      subtitle="Platform-wide monitoring, user metrics, and live redistribution analytics"
      sidebarItems={ADMIN_SIDEBAR_ITEMS}
    >
      {loading ? (
        <LoadingSpinner label="Aggregating platform metrics..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadDashboard} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Registered Users" value={stats.totalUsers ?? 0} icon={Users} />
            <StatCard title="Total Donors" value={stats.totalDonors ?? 0} icon={Building2} />
            <StatCard
              title="Total NGOs"
              value={stats.totalNgos ?? 0}
              icon={HeartHandshake}
              accent="amber"
            />
            <StatCard title="Total Food Donations" value={stats.totalDonations ?? 0} icon={Package} />
            <StatCard
              title="Available Donations"
              value={stats.availableDonations ?? 0}
              icon={Sparkles}
              accent="green"
            />
            <StatCard
              title="Completed Donations"
              value={stats.completedDonations ?? 0}
              subtitle={`${stats.completionRate ?? 0}% completion rate`}
              icon={CheckCircle2}
              accent="blue"
            />
            <StatCard
              title="Pending Requests"
              value={stats.pendingRequests ?? 0}
              icon={ClipboardList}
              accent="amber"
            />
            <StatCard
              title="Total Meals Redistributed"
              value={stats.totalMealsRedistributed ?? 0}
              icon={Utensils}
              accent="green"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* 1. Donation Activity Line Chart */}
            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">
                Donation Activity (Last 30 Days)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.donationActivity || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="donations"
                      name="Donations"
                      stroke="#166534"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="quantity"
                      name="Quantity"
                      stroke="#F59E0B"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Food Category Distribution Pie Chart */}
            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">
                Food Category Distribution
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.categoryDistribution || []}
                      dataKey="count"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {(charts.categoryDistribution || []).map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 3. Monthly Food Redistribution Trends Bar Chart */}
            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">
                Monthly Food Redistribution Trends
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.monthlyDonations || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="quantity" name="Listed Qty" fill="#16A34A" radius={[6, 6, 0, 0]} />
                    <Bar
                      dataKey="redistributed"
                      name="Redistributed Qty"
                      fill="#166534"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 4. Request Status Distribution */}
            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">
                Request Status Distribution
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.requestStatus || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Requests" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 5. Donation Completion Statistics */}
          <div className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1F2937]">
                Donation Completion Statistics
              </h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#166534]">
                Completion Rate: {stats.completionRate ?? 0}%
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.donationCompletionStats || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" name="Listings" fill="#166534" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="quantity" name="Total Units" fill="#16A34A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
