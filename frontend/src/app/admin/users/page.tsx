/**
 * Admin Users Page
 * TEMS - Terrapin Events Management System
 * User management interface with enhanced functionality
 */

'use client';

import { useState, useEffect } from 'react';
import { useAdmin } from '@/hooks/useAdmin';
import { Users as UsersIcon, Search, AlertCircle, CheckSquare } from 'lucide-react';
import type { UserSearchResult, UserRole, UserStatus, UserDetail } from '@/types/admin.types';
import {
  getUserRoleLabel,
  getUserStatusLabel,
  getUserRoleColor,
  getUserStatusColor,
  formatDateTime,
} from '@/types/admin.types';
import {
  UserDetailModal,
  RoleUpdateModal,
  ConfirmationModal,
  Pagination,
} from '@/components/admin';
import * as adminApi from '@/lib/api/admin.api';

export default function AdminUsersPage() {
  const { loading: _hookLoading } = useAdmin();
  const [users, setUsers] = useState<UserSearchResult[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('');
  const [selectedStatus, setSelectedStatus] = useState<UserStatus | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [_nextToken, setNextToken] = useState<string | undefined>(undefined);
  const itemsPerPage = 20;

  // Modal states
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'activate' | null>(null);

  // Bulk selection state
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  const loadUsers = async (page: number = 1, token?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminApi.searchUsers(
        searchTerm || undefined,
        selectedRole || undefined,
        selectedStatus || undefined,
        itemsPerPage,
        token
      );
      setUsers(result.items);
      setNextToken(result.nextToken);
      setTotalItems(result.total || result.items.length);
      setCurrentPage(page);
      setSelectedUserIds(new Set()); // Clear selections on new search
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load users'));
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers(1);
  };

  const handlePageChange = (page: number) => {
    // Note: For proper pagination, you'd need to track tokens for each page
    // This is a simplified implementation
    loadUsers(page);
  };

  // User detail handlers
  const handleViewDetails = (userId: string) => {
    setSelectedUserId(userId);
    setDetailModalOpen(true);
  };

  const handleLoadUserDetail = async (userId: string): Promise<UserDetail> => {
    return await adminApi.getUserDetail(userId);
  };

  // Role update handlers
  const handleOpenRoleModal = (userId: string) => {
    setSelectedUserId(userId);
    setDetailModalOpen(false);
    setRoleModalOpen(true);
  };

  const handleUpdateRole = async (
    userId: string,
    newRole: UserRole,
    reason?: string
  ) => {
    await adminApi.updateUserRole(userId, newRole, reason);
    // Refresh the list
    await loadUsers(currentPage);
  };

  // Suspend/Activate handlers
  const handleOpenSuspendModal = (userId: string) => {
    setSelectedUserId(userId);
    setConfirmAction('suspend');
    setDetailModalOpen(false);
    setConfirmModalOpen(true);
  };

  const handleOpenActivateModal = (userId: string) => {
    setSelectedUserId(userId);
    setConfirmAction('activate');
    setDetailModalOpen(false);
    setConfirmModalOpen(true);
  };

  const handleConfirmAction = async (reason?: string) => {
    if (!selectedUserId || !confirmAction) return;

    if (confirmAction === 'suspend') {
      await adminApi.suspendUser(selectedUserId, reason || 'No reason provided');
    } else {
      await adminApi.activateUser(selectedUserId, reason);
    }

    // Refresh the list
    await loadUsers(currentPage);
  };

  // Bulk selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedUserIds(new Set(users.map((u) => u.userId)));
    } else {
      setSelectedUserIds(new Set());
    }
  };

  const handleSelectUser = (userId: string, checked: boolean) => {
    const newSelection = new Set(selectedUserIds);
    if (checked) {
      newSelection.add(userId);
    } else {
      newSelection.delete(userId);
    }
    setSelectedUserIds(newSelection);
  };

  const handleBulkSuspend = async () => {
    if (selectedUserIds.size === 0) return;
    
    const confirmed = window.confirm(
      `Are you sure you want to suspend ${selectedUserIds.size} user(s)?`
    );
    if (!confirmed) return;

    setBulkActionLoading(true);
    try {
      // Suspend users one by one (you could optimize this with a bulk API)
      for (const userId of Array.from(selectedUserIds)) {
        await adminApi.suspendUser(userId, 'Bulk suspension');
      }
      setSelectedUserIds(new Set());
      await loadUsers(currentPage);
    } catch (err) {
      console.error('Bulk suspend failed:', err);
      alert('Some suspensions may have failed. Please review the results.');
    } finally {
      setBulkActionLoading(false);
    }
  };

  const selectedUser = users.find((u) => u.userId === selectedUserId);
  const isAllSelected = users.length > 0 && selectedUserIds.size === users.length;
  const isSomeSelected = selectedUserIds.size > 0 && !isAllSelected;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
        <p className="text-gray-600 mt-1">Search and manage system users</p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Name or email..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole | '')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">All Roles</option>
                <option value="PARTICIPANT">Participant</option>
                <option value="ORGANIZER">Organizer</option>
                <option value="ADMINISTRATOR">Administrator</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as UserStatus | '')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="PENDING_VERIFICATION">Pending Verification</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectedUserIds.size > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckSquare className="w-5 h-5 text-purple-600" />
            <span className="text-sm font-medium text-purple-900">
              {selectedUserIds.size} user(s) selected
            </span>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={handleBulkSuspend}
              disabled={bulkActionLoading}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium text-sm disabled:opacity-50"
            >
              {bulkActionLoading ? 'Processing...' : 'Suspend Selected'}
            </button>
            <button
              onClick={() => setSelectedUserIds(new Set())}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-3" />
          <div>
            <h3 className="text-sm font-semibold text-red-900">Error</h3>
            <p className="text-sm text-red-700">{error.message}</p>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isSomeSelected;
                    }}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Registrations
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.userId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedUserIds.has(user.userId)}
                      onChange={(e) => handleSelectUser(user.userId, e.target.checked)}
                      className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {user.givenName} {user.familyName}
                      </div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-${getUserRoleColor(
                        user.role
                      )}-100 text-${getUserRoleColor(user.role)}-800`}
                    >
                      {getUserRoleLabel(user.role)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-${getUserStatusColor(
                        user.status
                      )}-100 text-${getUserStatusColor(user.status)}-800`}
                    >
                      {getUserStatusLabel(user.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {user.registrationCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {formatDateTime(user.createdAt)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleViewDetails(user.userId)}
                      className="text-purple-600 hover:text-purple-900"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {users.length === 0 && !loading && (
          <div className="text-center py-12">
            <UsersIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No users found</p>
            <p className="text-sm text-gray-500 mt-1">
              Try adjusting your search filters
            </p>
          </div>
        )}

        {/* Pagination */}
        {users.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            loading={loading}
          />
        )}
      </div>

      {/* Modals */}
      {selectedUserId && selectedUser && (
        <>
          <UserDetailModal
            userId={selectedUserId}
            isOpen={detailModalOpen}
            onClose={() => setDetailModalOpen(false)}
            onLoadUser={handleLoadUserDetail}
            onUpdateRole={handleOpenRoleModal}
            onSuspend={handleOpenSuspendModal}
            onActivate={handleOpenActivateModal}
          />

          <RoleUpdateModal
            isOpen={roleModalOpen}
            onClose={() => setRoleModalOpen(false)}
            userId={selectedUserId}
            currentRole={selectedUser.role}
            userName={`${selectedUser.givenName} ${selectedUser.familyName}`}
            onUpdate={handleUpdateRole}
          />

          <ConfirmationModal
            isOpen={confirmModalOpen}
            onClose={() => setConfirmModalOpen(false)}
            onConfirm={handleConfirmAction}
            title={
              confirmAction === 'suspend' ? 'Suspend User' : 'Activate User'
            }
            message={
              confirmAction === 'suspend'
                ? `Are you sure you want to suspend ${selectedUser.givenName} ${selectedUser.familyName}? This will prevent them from accessing the system.`
                : `Are you sure you want to activate ${selectedUser.givenName} ${selectedUser.familyName}? This will restore their system access.`
            }
            confirmText={confirmAction === 'suspend' ? 'Suspend' : 'Activate'}
            confirmButtonClass={
              confirmAction === 'suspend'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-green-600 hover:bg-green-700'
            }
            requireReason={true}
            reasonLabel={
              confirmAction === 'suspend'
                ? 'Suspension Reason'
                : 'Activation Reason (Optional)'
            }
            reasonPlaceholder={
              confirmAction === 'suspend'
                ? 'Provide a reason for suspension...'
                : 'Provide a reason for activation...'
            }
          />
        </>
      )}
    </div>
  );
}
