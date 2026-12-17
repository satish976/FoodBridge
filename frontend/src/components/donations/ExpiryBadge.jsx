import React from 'react';
import { Clock } from 'lucide-react';
import { getExpiryUrgency } from '../../utils/formatters';

export default function ExpiryBadge({ expiryDate, status }) {
  if (status === 'Completed' || status === 'Cancelled' || status === 'Removed') {
    return null;
  }

  const urgency = getExpiryUrgency(expiryDate);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${urgency.badgeClass}`}
    >
      <Clock className="h-3 w-3" />
      {urgency.label}
    </span>
  );
}
