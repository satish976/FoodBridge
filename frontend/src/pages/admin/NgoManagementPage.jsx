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

export default function NgoManagementPage() {
  const [ngos, setNgos] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailsModal, setDetailsModal] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadNgos = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { page, limit: 10 };
    if (search.trim()) params.search = search.trim();

    adminApi
      .ngos(params)
      .then((res) => {
        setNgos(res.data?.data?.ngos || []);
        setPagination(res.data?.data?.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => setError(err.message || 'Failed to load NGOs'))
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(loadNgos, 250);
    return () => clearTimeout(t);
  }, [loadNgos]);

  const openNgoDetails = async (ngoId) => {
    try {
      setDetailsLoading(true);
      const res = await adminApi.ngoDetails(ngoId);
      setDetailsModal(res.data?.data);
    } catch (err) {
      setError(err.message || 'Failed to load NGO details');
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <DashboardLayout
      title="NGO Management"
      subtitle="Inspect verified partner NGOs, registration details, and request history"
      sidebarItems={ADMIN_SIDEBAR_ITEMS}
    >
      <div className="card mb-6 p-4">
        <SearchBar
          value={search}
          onChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          placeholder="Search NGOs by organization, contact name, email, or location..."
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading NGOs..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadNgos} />
      ) : ngos.length === 0 ? (
        <EmptyState title="No NGOs found" />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Organization</th>
                  <th className="px-4 py-3.5">Contact & Location</th>
                  <th className="px-4 py-3.5">Total Requests</th>
                  <th className="px-4 py-3.5">Completed Pickups</th>
                  <th className="px-4 py-3.5">Meals Received</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {ngos.map((n) => (
                  <tr key={n._id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#1F2937]">
                        {n.ngoProfile?.organizationName || n.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        Reg: {n.ngoProfile?.registrationNumber || 'N/A'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">
                      <p>{n.ngoProfile?.contactPerson || n.name}</p>
                      <p className="text-xs text-gray-500">
                        {n.ngoProfile?.location || '—'} · {n.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold">{n.stats?.totalRequests ?? 0}</td>
                    <td className="px-4 py-3.5">{n.stats?.completedPickups ?? 0}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#166534]">
                      {n.stats?.totalMealsReceived ?? 0} units
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={n.accountStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openNgoDetails(n._id)}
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
                  {detailsModal.ngo?.ngoProfile?.organizationName || detailsModal.ngo?.name}
                </h3>
                <p className="text-xs text-gray-500">
                  Reg #: {detailsModal.ngo?.ngoProfile?.registrationNumber || 'N/A'} ·{' '}
                  {detailsModal.ngo?.email} · {detailsModal.ngo?.phone}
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

            <div className="mt-4 grid grid-cols-4 gap-3 text-center">
              <div className="rounded-xl bg-[#F8FAF7] p-3">
                <p className="text-xs text-gray-500">Requests</p>
                <p className="mt-1 text-lg font-bold text-[#1F2937]">
                  {detailsModal.stats?.totalRequests ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAF7] p-3">
                <p className="text-xs text-gray-500">Pending</p>
                <p className="mt-1 text-lg font-bold text-[#F59E0B]">
                  {detailsModal.stats?.pendingRequests ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAF7] p-3">
                <p className="text-xs text-gray-500">Completed</p>
                <p className="mt-1 text-lg font-bold text-[#166534]">
                  {detailsModal.stats?.completedPickups ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAF7] p-3">
                <p className="text-xs text-gray-500">Meals Received</p>
                <p className="mt-1 text-lg font-bold text-[#166534]">
                  {detailsModal.stats?.totalMealsReceived ?? 0}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-xs text-gray-600 space-y-1">
              <p>
                <strong>Contact Person:</strong> {detailsModal.ngo?.ngoProfile?.contactPerson || '—'} ·{' '}
                <strong>Location:</strong> {detailsModal.ngo?.ngoProfile?.location || '—'}
              </p>
              <p>
                <strong>Address:</strong> {detailsModal.ngo?.ngoProfile?.address || '—'}
              </p>
              {detailsModal.ngo?.ngoProfile?.description && (
                <p>
                  <strong>Description:</strong> {detailsModal.ngo.ngoProfile.description}
                </p>
              )}
            </div>

            <h4 className="mt-5 mb-2 text-sm font-bold text-[#1F2937]">Request History</h4>
            {detailsModal.requests?.length ? (
              <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                {detailsModal.requests.map((reqItem) => (
                  <div key={reqItem._id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2937]">
                        {reqItem.donationId?.foodName || 'Food Donation'}
                      </p>
                      <p className="text-gray-500">
                        From {reqItem.donorId?.donorProfile?.organizationName || reqItem.donorId?.name} ·{' '}
                        {reqItem.requestedQuantity} {reqItem.donationId?.unit || 'units'} ·{' '}
                        {formatDateTime(reqItem.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={reqItem.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-xs text-gray-500">
                No requests submitted by this NGO yet.
              </p>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
