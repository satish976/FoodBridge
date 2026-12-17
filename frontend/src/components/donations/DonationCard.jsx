import React from 'react';
import { Calendar, MapPin, Package, Utensils } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import ExpiryBadge from './ExpiryBadge';
import { formatDateTime, resolveImageUrl } from '../../utils/formatters';

export default function DonationCard({
  donation,
  matchReasons = null,
  onViewDetails,
  onRequest = null,
}) {
  const donorOrg =
    donation.donorId?.donorProfile?.organizationName || donation.donorId?.name || 'Verified Donor';
  const imageUrl = resolveImageUrl(donation.image);

  return (
    <div className="card flex flex-col overflow-hidden transition hover:shadow-soft">
      <div className="relative h-40 w-full bg-emerald-50">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={donation.foodName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#166534]/70">
            <Utensils className="h-9 w-9" />
            <span className="text-xs font-medium">{donation.category}</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={donation.status} />
        </div>
        <div className="absolute right-3 top-3">
          <ExpiryBadge expiryDate={donation.expiryDate} status={donation.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-[#16A34A]">
              {donation.category}
            </span>
            <h3 className="mt-0.5 text-base font-bold text-[#1F2937]">{donation.foodName}</h3>
          </div>
        </div>

        <p className="mt-1 text-xs font-medium text-gray-500">By {donorOrg}</p>

        {matchReasons && matchReasons.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {matchReasons.slice(0, 2).map((reason) => (
              <span
                key={reason}
                className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#166534]"
              >
                {reason}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 space-y-2 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 shrink-0 text-[#166534]" />
            <span>
              <strong className="text-[#1F2937]">
                {donation.remainingQuantity} / {donation.quantity} {donation.unit}
              </strong>{' '}
              available
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#166534]" />
            <span className="truncate">
              {donation.pickupAddress}, {donation.city}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Prepared: {formatDateTime(donation.preparationDate)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>Expires: {formatDateTime(donation.expiryDate)}</span>
          </div>
        </div>

        <div className="mt-5 flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onViewDetails(donation)}
            className="btn-secondary flex-1 py-2 text-xs"
          >
            View Details
          </button>
          {onRequest && (
            <button
              type="button"
              onClick={() => onRequest(donation)}
              className="btn-primary flex-1 py-2 text-xs"
            >
              Request Food
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
