import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/common/SearchBar';
import DonationCard from '../../components/donations/DonationCard';
import ExpiryBadge from '../../components/donations/ExpiryBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import { donationApi, requestApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { FOOD_CATEGORIES, formatDateTime, resolveImageUrl } from '../../utils/formatters';
import { NGO_SIDEBAR_ITEMS } from './ngoNav';

export default function ExploreDonationsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [donations, setDonations] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [city, setCity] = useState('');
  const [minQuantity, setMinQuantity] = useState('');
  const [expiryWindow, setExpiryWindow] = useState('all');
  const [availability, setAvailability] = useState('All');
  const [sort, setSort] = useState('newest');

  const [detailsModal, setDetailsModal] = useState(null);
  const [requestModal, setRequestModal] = useState(null);
  const [requestForm, setRequestForm] = useState({
    requestedQuantity: '',
    beneficiaryCount: '',
    pickupContact: user?.ngoProfile?.contactPerson || user?.name || '',
    pickupPhone: user?.phone || '',
    message: '',
  });
  const [requestError, setRequestError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDonations = useCallback(() => {
    setLoading(true);
    setError('');
    const params = {
      limit: 30,
      sort,
    };
    if (search.trim()) params.search = search.trim();
    if (category !== 'All') params.category = category;
    if (city.trim()) params.city = city.trim();
    if (minQuantity) params.minQuantity = minQuantity;
    if (expiryWindow !== 'all') params.expiryWindow = expiryWindow;
    if (availability !== 'All') params.availability = availability;

    Promise.all([donationApi.list(params), donationApi.recommended({ limit: 3 })])
      .then(([listRes, recRes]) => {
        setDonations(listRes.data?.data?.donations || []);
        setRecommendations(recRes.data?.data?.recommendations || []);
      })
      .catch((err) => setError(err.message || 'Failed to load donations'))
      .finally(() => setLoading(false));
  }, [search, category, city, minQuantity, expiryWindow, availability, sort]);

  useEffect(() => {
    const timer = setTimeout(loadDonations, 250);
    return () => clearTimeout(timer);
  }, [loadDonations]);

  const openDetails = async (donation) => {
    try {
      const res = await donationApi.getById(donation._id);
      setDetailsModal(res.data?.data);
    } catch {
      setDetailsModal({ donation, existingActiveRequest: null });
    }
  };

  const openRequestModal = (donation) => {
    setRequestError('');
    setRequestForm({
      requestedQuantity: String(Math.min(10, donation.remainingQuantity)),
      beneficiaryCount: String(Math.min(10, donation.remainingQuantity)),
      pickupContact: user?.ngoProfile?.contactPerson || user?.name || '',
      pickupPhone: user?.phone || '',
      message: '',
    });
    setRequestModal(donation);
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setRequestError('');
    const qty = Number(requestForm.requestedQuantity);
    const ben = Number(requestForm.beneficiaryCount);

    if (!qty || qty <= 0) {
      setRequestError('Requested quantity must be greater than zero.');
      return;
    }
    if (qty > requestModal.remainingQuantity) {
      setRequestError(
        `Requested quantity cannot exceed available quantity (${requestModal.remainingQuantity} ${requestModal.unit}).`
      );
      return;
    }
    if (!ben || ben < 1) {
      setRequestError('Please specify the number of beneficiaries.');
      return;
    }
    if (!requestForm.pickupContact.trim() || !requestForm.pickupPhone.trim()) {
      setRequestError('Pickup contact person and phone number are required.');
      return;
    }

    try {
      setSubmitting(true);
      await requestApi.create({
        donationId: requestModal._id,
        requestedQuantity: qty,
        beneficiaryCount: ben,
        pickupContact: requestForm.pickupContact.trim(),
        pickupPhone: requestForm.pickupPhone.trim(),
        message: requestForm.message.trim(),
      });
      toast.success('Donation request submitted! The donor has been notified.');
      setRequestModal(null);
      setDetailsModal(null);
      loadDonations();
    } catch (err) {
      setRequestError(err.message || 'Unable to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Explore Donations"
      subtitle="Search, filter, and request available surplus food donations near your NGO"
      sidebarItems={NGO_SIDEBAR_ITEMS}
    >
      {/* Recommended Section */}
      {recommendations.length > 0 && !search && category === 'All' && !city && (
        <div className="mb-7">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#F59E0B]" />
            <h2 className="text-base font-bold text-[#1F2937]">
              Recommended Donations for Your Organization
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {recommendations.map(({ donation, matchReasons }) => (
              <DonationCard
                key={`rec-${donation._id}`}
                donation={donation}
                matchReasons={matchReasons}
                onViewDetails={openDetails}
                onRequest={openRequestModal}
              />
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Panel */}
      <div className="card mb-6 p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search food name or donor..."
            />
          </div>
          <div className="md:col-span-2">
            <select
              aria-label="Filter by food category"
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <input
              type="text"
              aria-label="Filter by city"
              className="input-field"
              placeholder="City / Area"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <select
              aria-label="Filter by expiry"
              className="input-field"
              value={expiryWindow}
              onChange={(e) => setExpiryWindow(e.target.value)}
            >
              <option value="all">Any Expiry</option>
              <option value="6h">Expiring &lt; 6h</option>
              <option value="24h">Expiring &lt; 24h</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              aria-label="Sort donations"
              className="input-field"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="expiring_soon">Expiring Soon</option>
              <option value="highest_quantity">Highest Quantity</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-500">Min Qty:</span>
            <input
              type="number"
              min="1"
              placeholder="Any"
              className="w-24 rounded-lg border border-gray-300 px-2.5 py-1 text-xs"
              value={minQuantity}
              onChange={(e) => setMinQuantity(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-500">Availability:</span>
            <select
              className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
            >
              <option value="All">All Available</option>
              <option value="Available">Fully Available</option>
              <option value="Partially Reserved">Partially Reserved</option>
            </select>
          </div>
          {(search || category !== 'All' || city || minQuantity || expiryWindow !== 'all' || availability !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setCity('');
                setMinQuantity('');
                setExpiryWindow('all');
                setAvailability('All');
                setSort('newest');
              }}
              className="ml-auto font-semibold text-[#166534] hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <LoadingSpinner label="Finding available donations..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadDonations} />
      ) : donations.length === 0 ? (
        <EmptyState
          title="No eligible food donations found"
          description="Try broadening your city, category, or quantity filters."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {donations.map((donation) => (
            <DonationCard
              key={donation._id}
              donation={donation}
              onViewDetails={openDetails}
              onRequest={openRequestModal}
            />
          ))}
        </div>
      )}

      {/* Donation Details Modal */}
      {detailsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">
                  {detailsModal.donation.foodName}
                </h3>
                <p className="text-xs text-gray-500">
                  {detailsModal.donation.category} · Listed by{' '}
                  {detailsModal.donation.donorId?.donorProfile?.organizationName ||
                    detailsModal.donation.donorId?.name}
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

            {detailsModal.donation.image && (
              <img
                src={resolveImageUrl(detailsModal.donation.image)}
                alt={detailsModal.donation.foodName}
                className="mt-4 h-44 w-full rounded-xl object-cover"
              />
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <ExpiryBadge
                expiryDate={detailsModal.donation.expiryDate}
                status={detailsModal.donation.status}
              />
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-gray-500">Remaining Quantity</dt>
                <dd className="font-bold text-[#166534]">
                  {detailsModal.donation.remainingQuantity} / {detailsModal.donation.quantity}{' '}
                  {detailsModal.donation.unit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Donor Contact</dt>
                <dd>{detailsModal.donation.donorId?.phone || 'Available after approval'}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Prepared At</dt>
                <dd>{formatDateTime(detailsModal.donation.preparationDate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Expires At</dt>
                <dd>{formatDateTime(detailsModal.donation.expiryDate)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-gray-500">Pickup Location</dt>
                <dd>
                  {detailsModal.donation.pickupAddress}, {detailsModal.donation.city},{' '}
                  {detailsModal.donation.state} - {detailsModal.donation.pincode}
                </dd>
              </div>
              {detailsModal.donation.storageInstructions && (
                <div className="col-span-2">
                  <dt className="text-xs text-gray-500">Storage Instructions</dt>
                  <dd>{detailsModal.donation.storageInstructions}</dd>
                </div>
              )}
              {detailsModal.donation.description && (
                <div className="col-span-2">
                  <dt className="text-xs text-gray-500">Description</dt>
                  <dd>{detailsModal.donation.description}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setDetailsModal(null)}
                className="btn-secondary"
              >
                Close
              </button>
              {detailsModal.existingActiveRequest ? (
                <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                  Active Request ({detailsModal.existingActiveRequest.status})
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const target = detailsModal.donation;
                    setDetailsModal(null);
                    openRequestModal(target);
                  }}
                  className="btn-primary"
                >
                  Request Donation
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Request Donation Modal */}
      {requestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSubmitRequest}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            noValidate
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">Request Food Donation</h3>
                <p className="text-xs text-gray-500">
                  {requestModal.foodName} ({requestModal.remainingQuantity} {requestModal.unit}{' '}
                  available)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestModal(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {requestError && (
              <div className="mt-4">
                <ErrorMessage message={requestError} />
              </div>
            )}

            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Requested Qty ({requestModal.unit}) *</label>
                  <input
                    type="number"
                    min="1"
                    max={requestModal.remainingQuantity}
                    className="input-field"
                    value={requestForm.requestedQuantity}
                    onChange={(e) =>
                      setRequestForm({ ...requestForm, requestedQuantity: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="label-text">Beneficiaries *</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    value={requestForm.beneficiaryCount}
                    onChange={(e) =>
                      setRequestForm({ ...requestForm, beneficiaryCount: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Pickup Contact Person *</label>
                <input
                  type="text"
                  className="input-field"
                  value={requestForm.pickupContact}
                  onChange={(e) =>
                    setRequestForm({ ...requestForm, pickupContact: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <label className="label-text">Contact Number *</label>
                <input
                  type="tel"
                  className="input-field"
                  value={requestForm.pickupPhone}
                  onChange={(e) =>
                    setRequestForm({ ...requestForm, pickupPhone: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <label className="label-text">Additional Message</label>
                <textarea
                  rows={2}
                  className="input-field"
                  placeholder="Expected pickup arrival time or vehicle details..."
                  value={requestForm.message}
                  onChange={(e) => setRequestForm({ ...requestForm, message: e.target.value })}
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRequestModal(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
