import React, { useCallback, useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { adminApi } from '../../services/endpoints';
import { formatDateTime } from '../../utils/formatters';
import { ADMIN_SIDEBAR_ITEMS } from './adminNav';

export default function DonorManagementPage() {
  const [donors, setDonors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailsModal, setDetailsModal] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadDonors = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { page, limit: 10 };
    if (search.trim()) params.search = search.trim();

    adminApi
      .donors(params)
      .then((res) => {
        setDonors(res.data?.data?.donors || []);
        setPagination(res.data?.data?.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => setError(err.message || 'Failed to load donors'))
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(loadDonors, 250);
    return () => clearTimeout(t);
  }, [loadDonors]);

  const openDonorDetails = async (donorId) => {
    try {
      setDetailsLoading(true);
      const res = await adminApi.donorDetails(donorId);
      setDetailsModal(res.data?.data);
    } catch (err) {
      setError(err.message || 'Failed to load donor details');
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <DashboardLayout
      title="Donor Management"
      subtitle="Monitor registered food donors, inspect profiles, and review donation history"
      sidebarItems={ADMIN_SIDEBAR_ITEMS}
    >
      <div className="card mb-6 p-4">
        <SearchBar
          value={search}
          onChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          placeholder="Search donors by name, organization, email, or location..."
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading donors..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadDonors} />
      ) : donors.length === 0 ? (
        <EmptyState title="No donors found" />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Donor / Organization</th>
                  <th className="px-4 py-3.5">Category & Location</th>
                  <th className="px-4 py-3.5">Total Donations</th>
                  <th className="px-4 py-3.5">Active</th>
                  <th className="px-4 py-3.5">Completed Qty</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {donors.map((d) => (
                  <tr key={d._id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1F2937]">
                        {d.donorProfile?.organizationName || d.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {d.name} · {d.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">
                      <p>{d.donorProfile?.category || '—'}</p>
                      <p className="text-xs text-gray-500">{d.donorProfile?.location || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">{d.stats?.totalDonations ?? 0}</td>
                    <td className="px-4 py-3.5">{d.stats?.activeDonations ?? 0}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#166534]">
                      {d.stats?.completedQuantity ?? 0} units
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={d.accountStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openDonorDetails(d._id)}
                        disabled={detailsLoading}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        History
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

      {detailsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">
                  {detailsModal.donor?.donorProfile?.organizationName || detailsModal.donor?.name}
                </h3>
                <p className="text-xs text-gray-500">
                  {detailsModal.donor?.name} · {detailsModal.donor?.email} ·{' '}
                  {detailsModal.donor?.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailsModal(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#F8FAF7] p-3">
                <p className="text-xs text-gray-500">Total Donations</p>
                <p className="mt-1 text-lg font-bold text-[#1F2937]">
                  {detailsModal.stats?.totalDonations ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAF7] p-3">
                <p className="text-xs text-gray-500">Completed</p>
                <p className="mt-1 text-lg font-bold text-[#166534]">
                  {detailsModal.stats?.completedDonations ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAF7] p-3">
                <p className="text-xs text-gray-500">Completed Units</p>
                <p className="mt-1 text-lg font-bold text-[#F59E0B]">
                  {detailsModal.stats?.completedQuantity ?? 0}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-xs text-gray-600">
              <p>
                <strong>Category:</strong> {detailsModal.donor?.donorProfile?.category || '—'} ·{' '}
                <strong>Location:</strong> {detailsModal.donor?.donorProfile?.location || '—'}
              </p>
              <p className="mt-1">
                <strong>Address:</strong> {detailsModal.donor?.donorProfile?.address || '—'}
              </p>
            </div>

            <h4 className="mt-5 mb-2 text-sm font-bold text-[#1F2937]">Donation History</h4>
            {detailsModal.donations?.length ? (
              <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                {detailsModal.donations.map((don) => (
                  <div key={don._id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2937]">{don.foodName}</p>
                      <p className="text-gray-500">
                        {don.category} · {don.remainingQuantity}/{don.quantity} {don.unit} ·{' '}
                        {formatDateTime(don.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={don.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-xs text-gray-500">
                No donations created by this donor yet.
              </p>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
