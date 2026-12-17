import {
  ClipboardList,
  History,
  LayoutDashboard,
  Package,
  PlusCircle,
  UserCircle,
} from 'lucide-react';

export const DONOR_SIDEBAR_ITEMS = [
  { to: '/donor/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/donor/add-donation', label: 'Add Donation', icon: PlusCircle },
  { to: '/donor/my-donations', label: 'My Donations', icon: Package },
  { to: '/donor/requests', label: 'Donation Requests', icon: ClipboardList },
  { to: '/donor/history', label: 'Donation History', icon: History },
  { to: '/donor/profile', label: 'Profile', icon: UserCircle },
];
