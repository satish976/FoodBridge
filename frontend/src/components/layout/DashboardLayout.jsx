import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import NotificationDropdown from '../notifications/NotificationDropdown';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout({ title, subtitle, sidebarItems, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  const orgName =
    user?.role === 'donor'
      ? user?.donorProfile?.organizationName
      : user?.role === 'ngo'
      ? user?.ngoProfile?.organizationName
      : 'Administration Panel';

  return (
    <div className="flex min-h-screen bg-[#F8FAF7]">
      <Sidebar
        items={sidebarItems}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-[#1F2937] sm:text-xl">{title}</h1>
                {subtitle && <p className="truncate text-xs text-gray-500">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {orgName && (
                <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#166534] sm:inline-block">
                  {orgName}
                </span>
              )}
              <NotificationDropdown />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
