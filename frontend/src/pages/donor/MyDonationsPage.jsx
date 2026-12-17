import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Edit3, Eye, PlusCircle, Trash2, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ExpiryBadge from '../../components/donations/ExpiryBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { donationApi } from '../../services/endpoints';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, resolveImageUrl } from '../../utils/formatters';
import { DONOR_SIDEBAR_ITEMS } from './donorNav';

export default function MyDonationsPage() {
  const toast = useToast();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDonations = useCallback(() => {
    setLoading(true);
    setError('');
    donationApi
      .myDonations({ limit: 50 })
      .then((res) => setDonations(res.data?.data?.donations || []))
      .catch((err) => setError(err.message || 'Failed to load your donations'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await donationApi.remove(deleteTarget._id);
      toast.success('Donation deleted successfully');
      setDeleteTarget(null);
      loadDonations();
    } catch (err) {
      toast.error(err.message || 'Could not delete donation');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Donations"
      subtitle="Track quantities, expiry windows, incoming requests, and manage your listings"
      sidebarItems={DONOR_SIDEBAR_ITEMS}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">{donations.length} total listings</p>
        <Link to="/donor/add-donation" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Add Donation
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your donations..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadDonations} />
      ) : donations.length === 0 ? (
        <EmptyState
          title="No donations created yet"
          description="List your first surplus food donation so verified NGOs nearby can request and collect it."
          action={
            <Link to="/donor/add-donation" className="btn-primary">
              Add First Donation
            </Link>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Donation</th>
                  <th className="px-4 py-3.5">Quantity</th>
                  <th className="px-4 py-3.5">Expiry</th>
                  <th className="px-4 py-3.5">Requests</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {donations.map((d) => {
                  const canEdit = ['Available', 'Partially Reserved'].includes(d.status);
                  const hasCompleted = d.status === 'Completed' || d.completedQuantity > 0 || d.completedRequestCount > 0;
                  const canDelete = !hasCompleted;

                  return (
                    <tr key={d._id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1F2937]">{d.foodName}</p>
                        <p className="text-xs text-gray-500">{d.category}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#1F2937]">
                          {d.remainingQuantity} / {d.quantity} {d.unit}
                        </p>
                        <p className="text-xs text-gray-500">Remaining / Total</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs text-gray-700">{formatDateTime(d.expiryDate)}</p>
                        <div className="mt-1">
                          <ExpiryBadge expiryDate={d.expiryDate} status={d.status} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/donor/requests?donationId=${d._id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#166534] hover:bg-emerald-100"
                        >
                          <ClipboardList className="h-3.5 w-3.5" />
                          {d.requestCount ?? 0} total
                          {d.pendingRequestCount > 0 && ` (${d.pendingRequestCount} pending)`}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500">
                        {formatDate(d.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedDonation(d)}
                            title="View Details"
                            className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {canEdit && (
                            <Link
                              to={`/donor/edit-donation/${d._id}`}
                              title="Edit Donation"
                              className="rounded-lg border border-gray-200 p-1.5 text-[#166534] hover:bg-emerald-50"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => canDelete && setDeleteTarget(d)}
                            disabled={!canDelete}
                            title={
                              canDelete
                                ? 'Delete Donation'
                                : 'Cannot delete donation with completed transactions'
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
        </div>
      )}

      {/* Details Modal */}
      {selectedDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">{selectedDonation.foodName}</h3>
                <p className="text-xs text-gray-500">{selectedDonation.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDonation(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {selectedDonation.image && (
              <img
                src={resolveImageUrl(selectedDonation.image)}
                alt={selectedDonation.foodName}
                className="mt-4 h-44 w-full rounded-xl object-cover"
              />
            )}
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-gray-500">Total Quantity</dt>
                <dd className="font-semibold">
                  {selectedDonation.quantity} {selectedDonation.unit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Remaining Quantity</dt>
                <dd className="font-semibold">
                  {selectedDonation.remainingQuantity} {selectedDonation.unit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Prepared At</dt>
                <dd>{formatDateTime(selectedDonation.preparationDate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Expires At</dt>
                <dd>{formatDateTime(selectedDonation.expiryDate)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-gray-500">Pickup Address</dt>
                <dd>
                  {selectedDonation.pickupAddress}, {selectedDonation.city},{' '}
                  {selectedDonation.state} - {selectedDonation.pincode}
                </dd>
              </div>
              {selectedDonation.storageInstructions && (
                <div className="col-span-2">
                  <dt className="text-xs text-gray-500">Storage Instructions</dt>
                  <dd>{selectedDonation.storageInstructions}</dd>
                </div>
              )}
              {selectedDonation.description && (
                <div className="col-span-2">
                  <dt className="text-xs text-gray-500">Description</dt>
                  <dd>{selectedDonation.description}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Donation"
        message={`Are you sure you want to delete "${deleteTarget?.foodName}"? Any pending requests on it will be cancelled.`}
        confirmLabel="Delete Listing"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
