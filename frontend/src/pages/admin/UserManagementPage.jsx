import React, { useCallback, useEffect, useState } from 'react';
import { Eye, ShieldAlert, UserCheck, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { adminApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { ADMIN_SIDEBAR_ITEMS } from './adminNav';

export default function UserManagementPage() {
  const { user: currentAdmin } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [updating, setUpdating] = useState(false);

  const loadUsers = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { page, limit: 10 };
    if (search.trim()) params.search = search.trim();
    if (roleFilter !== 'All') params.role = roleFilter;

    adminApi
      .users(params)
      .then((res) => {
        setUsers(res.data?.data?.users || []);
        setPagination(res.data?.data?.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => setError(err.message || 'Failed to load users'))
      .finally(() => setLoading(false));
  }, [page, search, roleFilter]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 250);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.accountStatus === 'active' ? 'inactive' : 'active';
    try {
      setUpdating(true);
      await adminApi.updateUserStatus(statusTarget._id, nextStatus);
      toast.success(
        `Account ${nextStatus === 'active' ? 'activated' : 'deactivated'} successfully`
      );
      setStatusTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to update account status');
      setStatusTarget(null);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <DashboardLayout
      title="User Management"
      subtitle="Search registered users, inspect profile details, and manage account access"
      sidebarItems={ADMIN_SIDEBAR_ITEMS}
    >
      <div className="card mb-6 flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-[240px] flex-1">
          <SearchBar
            value={search}
            onChange={(val) => {
              setPage(1);
              setSearch(val);
            }}
            placeholder="Search by name, email, or organization..."
          />
        </div>
        <select
          aria-label="Filter users by role"
          className="input-field w-44"
          value={roleFilter}
          onChange={(e) => {
            setPage(1);
            setRoleFilter(e.target.value);
          }}
        >
          <option value="All">All Roles</option>
          <option value="donor">Donors</option>
          <option value="ngo">NGOs</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Adjust your search or role filter." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-[#F8FAF7] text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Organization</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {users.map((u) => {
                  const org =
                    u.donorProfile?.organizationName ||
                    u.ngoProfile?.organizationName ||
                    'Platform Admin';
                  const isSelf = u._id === currentAdmin?._id;
                  return (
                    <tr key={u._id}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1F2937]">{u.name}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-gray-700">{org}</td>
                      <td className="px-4 py-3.5 capitalize font-medium text-gray-700">
                        {u.role}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={u.accountStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setStatusTarget(u)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                                u.accountStatus === 'active'
                                  ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                  : 'bg-[#166534] text-white hover:bg-[#14532D]'
                              }`}
                            >
                              {u.accountStatus === 'active' ? (
                                <>
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" />
                                  Activate
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </div>
      )}

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">{selectedUser.name}</h3>
                <p className="text-xs capitalize text-gray-500">{selectedUser.role} Account</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm text-gray-600">
              <p>
                <strong>Email:</strong> {selectedUser.email}
              </p>
              <p>
                <strong>Phone:</strong> {selectedUser.phone}
              </p>
              <p>
                <strong>Status:</strong> <StatusBadge status={selectedUser.accountStatus} />
              </p>
              {selectedUser.donorProfile && (
                <div className="mt-3 rounded-lg bg-[#F8FAF7] p-3 text-xs space-y-1">
                  <p>
                    <strong>Donor Org:</strong> {selectedUser.donorProfile.organizationName}
                  </p>
                  <p>
                    <strong>Category:</strong> {selectedUser.donorProfile.category}
                  </p>
                  <p>
                    <strong>Location:</strong> {selectedUser.donorProfile.location}
                  </p>
                  <p>
                    <strong>Address:</strong> {selectedUser.donorProfile.address}
                  </p>
                </div>
              )}
              {selectedUser.ngoProfile && (
                <div className="mt-3 rounded-lg bg-[#F8FAF7] p-3 text-xs space-y-1">
                  <p>
                    <strong>NGO Org:</strong> {selectedUser.ngoProfile.organizationName}
                  </p>
                  <p>
                    <strong>Reg #:</strong> {selectedUser.ngoProfile.registrationNumber || 'N/A'}
                  </p>
                  <p>
                    <strong>Contact Person:</strong> {selectedUser.ngoProfile.contactPerson}
                  </p>
                  <p>
                    <strong>Location:</strong> {selectedUser.ngoProfile.location}
                  </p>
                  <p>
                    <strong>Address:</strong> {selectedUser.ngoProfile.address}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        variant={statusTarget?.accountStatus === 'active' ? 'danger' : 'primary'}
        title={
          statusTarget?.accountStatus === 'active' ? 'Deactivate Account' : 'Activate Account'
        }
        message={`Are you sure you want to ${
          statusTarget?.accountStatus === 'active' ? 'deactivate' : 'activate'
        } ${statusTarget?.name} (${statusTarget?.email})? This action is recorded in the audit log.`}
        confirmLabel={statusTarget?.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
        loading={updating}
        onConfirm={handleToggleStatus}
        onCancel={() => setStatusTarget(null)}
      />
    </DashboardLayout>
  );
}
