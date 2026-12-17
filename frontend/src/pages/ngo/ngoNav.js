import {
  CheckCircle,
  ClipboardCheck,
  History,
  LayoutDashboard,
  ListChecks,
  Search,
  UserCircle,
} from 'lucide-react';

export const NGO_SIDEBAR_ITEMS = [
  { to: '/ngo/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/ngo/explore', label: 'Explore Donations', icon: Search },
  { to: '/ngo/my-requests', label: 'My Requests', icon: ListChecks },
  { to: '/ngo/approved', label: 'Approved Donations', icon: CheckCircle },
  { to: '/ngo/verify-pickup', label: 'Pickup Verification', icon: ClipboardCheck },
  { to: '/ngo/history', label: 'Donation History', icon: History },
  { to: '/ngo/profile', label: 'Profile', icon: UserCircle },
];
