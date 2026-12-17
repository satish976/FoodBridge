import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Trash2, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import ExpiryBadge from '../../components/donations/ExpiryBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { adminApi } from '../../services/endpoints';
import { useToast } from '../../context/ToastContext';
import { FOOD_CATEGORIES, formatDateTime } from '../../utils/formatters';
import { ADMIN_SIDEBAR_ITEMS } from './adminNav';

export default function DonationManagementPage() {
  const toast = useToast();
  const [donations, setDonations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadDonations = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { page, limit: 12 };
    if (search.trim()) params.search = search.trim();
    if (category !== 'All') params.category = category;
    if (status !== 'All') params.status = status;

    adminApi
      .donations(params)
      .then((res) => {
        setDonations(res.data?.data?.donations || []);
        setPagination(res.data?.data?.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => setError(err.message || 'Failed to load donations'))
      .finally(() => setLoading(false));
  }, [page, search, category, status]);

  useEffect(() => {
    const t = setTimeout(loadDonations, 250);
    return () => clearTimeout(t);
  }, [loadDonations]);

  const handleRemove = async () => {
    if (!removeTarget) return;
    try {
      setRemoving(true);
      await adminApi.removeDonation(
        removeTarget._id,
        'Removed by administrator for policy compliance'
      );
      toast.success('Donation listing removed and logged');
      setRemoveTarget(null);
      loadDonations();
    } catch (err) {
      toast.error(err.message || 'Could not remove listing');
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <DashboardLayout
      title="Donation Management"
      subtitle="Monitor all food listings, expiry urgency, remaining quantities, and moderate listings"
      sidebarItems={ADMIN_SIDEBAR_ITEMS}
    >
      <div className="card mb-6 flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <SearchBar
            value={search}
            onChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            placeholder="Search by food name or city..."
          />
        </div>
        <select
          aria-label="Filter by food category"
          className="input-field w-44"
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
        >
          <option value="All">All Categories</option>
          {FOOD_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          className="input-field w-44"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="All">All Statuses</option>
          {['Available', 'Partially Reserved', 'Reserved', 'Completed', 'Expired', 'Removed'].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading donations..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadDonations} />
      ) : donations.length === 0 ? (
        <EmptyState title="No donations match the selected filters" />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Food Item</th>
                  <th className="px-4 py-3.5">Donor</th>
                  <th className="px-4 py-3.5">Remaining / Total</th>
                  <th className="px-4 py-3.5">City</th>
                  <th className="px-4 py-3.5">Expiry Monitoring</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {donations.map((d) => {
                  const canRemove =
                    !['Completed', 'Removed'].includes(d.status) && d.completedQuantity === 0;
                  return (
                    <tr key={d._id}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1F2937]">{d.foodName}</p>
                        <p className="text-xs text-gray-500">{d.category}</p>
                      </td>
                      <td className="px-4 py-3.5 text-gray-700">
                        <p>{d.donorId?.donorProfile?.organizationName || d.donorId?.name}</p>
                        <p className="text-xs text-gray-500">{d.donorId?.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {d.remainingQuantity} / {d.quantity} {d.unit}
                      </td>
                      <td className="px-4 py-3.5 text-gray-600">{d.city}</td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs text-gray-500">{formatDateTime(d.expiryDate)}</p>
                        <div className="mt-1">
                          <ExpiryBadge expiryDate={d.expiryDate} status={d.status} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelected(d)}
                            className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={!canRemove}
                            onClick={() => canRemove && setRemoveTarget(d)}
                            title={
                              canRemove
                                ? 'Remove Listing'
                                : 'Completed or already removed records cannot be altered'
                            }
                            className="rounded-lg border border-gray-200 p-1.5 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">{selected.foodName}</h3>
                <p className="text-xs text-gray-500">{selected.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm text-gray-600">
              <p>
                <strong>Donor:</strong>{' '}
                {selected.donorId?.donorProfile?.organizationName || selected.donorId?.name}
              </p>
              <p>
                <strong>Donor Contact:</strong> {selected.donorId?.email} · {selected.donorId?.phone}
              </p>
              <p>
                <strong>Quantity:</strong> {selected.remainingQuantity} remaining of{' '}
                {selected.quantity} {selected.unit}
              </p>
              <p>
                <strong>Address:</strong> {selected.pickupAddress}, {selected.city},{' '}
                {selected.state} - {selected.pincode}
              </p>
              <p>
                <strong>Prepared:</strong> {formatDateTime(selected.preparationDate)}
              </p>
              <p>
                <strong>Expires:</strong> {formatDateTime(selected.expiryDate)}
              </p>
              {selected.description && (
                <p>
                  <strong>Description:</strong> {selected.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        title="Remove Inappropriate Listing"
        message={`Remove "${removeTarget?.foodName}" from public listings? Pending requests will be cancelled and this action will be recorded in the audit log.`}
        confirmLabel="Remove Listing"
        loading={removing}
        onConfirm={handleRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </DashboardLayout>
  );
}
