export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Computes real-time expiry urgency indicator from expiry timestamp:
 * - green: > 24 hours remaining
 * - orange: < 24 hours remaining
 * - red: < 6 hours remaining
 * - expired: <= 0 hours remaining
 */
export function getExpiryUrgency(expiryDate) {
  if (!expiryDate) {
    return { level: 'green', label: 'Valid', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  const diffMs = new Date(expiryDate).getTime() - Date.now();
  const hours = diffMs / (1000 * 60 * 60);

  if (hours <= 0) {
    return {
      level: 'expired',
      label: 'Expired',
      remainingText: 'Expired',
      badgeClass: 'bg-gray-100 text-gray-700 border-gray-300',
    };
  }
  if (hours < 6) {
    const mins = Math.max(1, Math.round(hours * 60));
    const timeText = hours >= 1 ? `${Math.floor(hours)}h ${Math.round((hours % 1) * 60)}m left` : `${mins}m left`;
    return {
      level: 'red',
      label: `Urgent (${timeText})`,
      remainingText: timeText,
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
    };
  }
  if (hours < 24) {
    return {
      level: 'orange',
      label: `${Math.round(hours)}h remaining`,
      remainingText: `${Math.round(hours)}h left`,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    };
  }
  const days = Math.floor(hours / 24);
  return {
    level: 'green',
    label: days >= 1 ? `${days}d ${Math.round(hours % 24)}h left` : `${Math.round(hours)}h left`,
    remainingText: days >= 1 ? `${days}d left` : `${Math.round(hours)}h left`,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
}

export function getRoleDashboardPath(role) {
  if (role === 'donor') return '/donor/overview';
  if (role === 'ngo') return '/ngo/overview';
  if (role === 'admin') return '/admin/overview';
  return '/';
}

export function resolveImageUrl(imagePath) {
  if (!imagePath) return '';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  const base = import.meta.env.VITE_API_ORIGIN || '';
  return `${base}${imagePath}`;
}

export const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Fruits',
  'Vegetables',
  'Bakery Products',
  'Packaged Food',
  'Dairy Products',
  'Other',
];

export const QUANTITY_UNITS = ['Meals', 'Kilograms', 'Litres', 'Packets', 'Pieces'];
