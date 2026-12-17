import {
  BarChart3,
  Building2,
  ClipboardList,
  HeartHandshake,
  LayoutDashboard,
  Package,
  Users,
} from 'lucide-react';

export const ADMIN_SIDEBAR_ITEMS = [
  { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/donors', label: 'Donor Management', icon: Building2 },
  { to: '/admin/ngos', label: 'NGO Management', icon: HeartHandshake },
  { to: '/admin/donations', label: 'Donation Management', icon: Package },
  { to: '/admin/requests', label: 'Request Management', icon: ClipboardList },
  { to: '/admin/analytics', label: 'Reports & Analytics', icon: BarChart3 },
];
