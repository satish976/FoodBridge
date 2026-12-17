import React, { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, HeartHandshake, Package, Utensils } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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
import { formatDateTime } from '../../utils/formatters';
import { ADMIN_SIDEBAR_ITEMS } from './adminNav';

const PIE_COLORS = ['#166534', '#16A34A', '#F59E0B', '#0EA5E9', '#8B5CF6', '#EC4899', '#64748B'];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(() => {
    setLoading(true);
    setError('');
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    Promise.all([adminApi.analytics(params), adminApi.auditLogs({ limit: 15 })])
      .then(([analyticsRes, logsRes]) => {
        setData(analyticsRes.data?.data);
        setAuditLogs(logsRes.data?.data?.logs || []);
      })
      .catch((err) => setError(err.message || 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [startDate, endDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const summary = data?.summary || {};

  return (
    <DashboardLayout
      title="Reports & Analytics"
      subtitle="Date-filtered redistribution metrics, completion stats, and administrative audit logs"
      sidebarItems={ADMIN_SIDEBAR_ITEMS}
    >
      <div className="card mb-6 flex flex-wrap items-end gap-4 p-4">
        <div>
          <label className="label-text">Start Date</label>
          <input
            type="date"
            className="input-field"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <label className="label-text">End Date</label>
          <input
            type="date"
            className="input-field"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        {(startDate || endDate) && (
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="btn-secondary"
          >
            Clear Date Filter
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Generating reports..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadReports} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Total Donations" value={summary.totalDonations ?? 0} icon={Package} />
            <StatCard
              title="Total Quantity Donated"
              value={summary.totalQuantityDonated ?? 0}
              icon={Utensils}
            />
            <StatCard
              title="Completed Donations"
              value={summary.completedDonations ?? 0}
              subtitle={`${summary.completionRate ?? 0}% completion rate`}
              icon={CheckCircle2}
              accent="blue"
            />
            <StatCard
              title="Meals Redistributed"
              value={summary.totalMealsRedistributed ?? 0}
              icon={Utensils}
              accent="green"
            />
            <StatCard
              title="Active Donors / NGOs"
              value={`${summary.activeDonorsCount ?? 0} / ${summary.activeNgosCount ?? 0}`}
              subtitle="Contributing organizations"
              icon={Building2}
              accent="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">
                Most Donated Food Categories
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.topCategories || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="totalQuantity"
                      name="Total Qty"
                      fill="#166534"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar dataKey="count" name="Listings" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-4 text-base font-bold text-[#1F2937]">Monthly Donation Trends</h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.monthlyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="totalQuantity"
                      name="Listed Qty"
                      fill="#16A34A"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="redistributedQuantity"
                      name="Redistributed Qty"
                      fill="#166534"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Donation Completion Breakdown */}
          <div className="card p-5">
            <h2 className="mb-4 text-base font-bold text-[#1F2937]">
              Donation Completion Statistics
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data?.donationCompletionStats || []}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {(data?.donationCompletionStats || []).map((entry, idx) => (
                      <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Audit Logs */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
              <HeartHandshake className="h-5 w-5 text-[#166534]" />
              <h2 className="text-base font-bold text-[#1F2937]">Administrative Audit Log</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Performed By</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                        No audit events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log._id}>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[#166534]">
                          {log.action}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-700">
                          {log.performedBy?.name || 'Admin'}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600">{log.targetType}</td>
                        <td className="px-4 py-3 text-xs text-gray-600">{log.description}</td>
                        <td className="px-4 py-3 text-xs text-gray-500">
                          {formatDateTime(log.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
