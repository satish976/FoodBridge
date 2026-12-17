import React from 'react';

const STATUS_MAP = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Partially Reserved': 'bg-amber-50 text-amber-800 border-amber-200',
  Reserved: 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Expired: 'bg-gray-100 text-gray-600 border-gray-300',
  Cancelled: 'bg-gray-100 text-gray-600 border-gray-300',
  Removed: 'bg-red-50 text-red-700 border-red-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Approved: 'bg-blue-50 text-blue-700 border-blue-200',
  'Ready for Pickup': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-red-50 text-red-700 border-red-200',
};

export default function StatusBadge({ status, className = '' }) {
  const style = STATUS_MAP[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  const label = status === 'active' ? 'Active' : status === 'inactive' ? 'Inactive' : status;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {label}
    </span>
  );
}
