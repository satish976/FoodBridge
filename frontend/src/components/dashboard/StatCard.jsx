import React from 'react';

export default function StatCard({
  title,
  value,
  subtitle = '',
  icon: Icon,
  accent = 'green',
}) {
  const iconBg =
    accent === 'amber'
      ? 'bg-amber-50 text-[#F59E0B]'
      : accent === 'blue'
      ? 'bg-blue-50 text-blue-600'
      : accent === 'red'
      ? 'bg-red-50 text-red-600'
      : 'bg-emerald-50 text-[#166534]';

  return (
    <div className="card p-5 transition hover:shadow-soft">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            {value}
          </p>
          {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
