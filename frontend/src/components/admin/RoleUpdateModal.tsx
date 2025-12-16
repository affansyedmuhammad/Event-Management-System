/**
 * Role Update Modal Component
 * TEMS - Terrapin Events Management System
 * Allows administrators to update user roles
 */

'use client';

import { useState } from 'react';
import { X, Shield, AlertCircle } from 'lucide-react';
import { UserRole } from '@/types/admin.types';
import { getUserRoleLabel } from '@/types/admin.types';

interface RoleUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  currentRole: UserRole;
  userName: string;
  onUpdate: (userId: string, newRole: UserRole, reason?: string) => Promise<void>;
}

export default function RoleUpdateModal({
  isOpen,
  onClose,
  userId,
  currentRole,
  userName,
  onUpdate,
}: RoleUpdateModalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(currentRole);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedRole === currentRole) {
      setError('Please select a different role');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onUpdate(userId, selectedRole, reason || undefined);
      // Reset form
      setReason('');
      setSelectedRole(currentRole);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setReason('');
      setSelectedRole(currentRole);
      setError(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  const roles: UserRole[] = [
    UserRole.PARTICIPANT,
    UserRole.ORGANIZER,
    UserRole.ADMINISTRATOR,
    UserRole.SUPER_ADMIN,
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full">
          {/* Header */}
          <div className="bg-purple-600 text-white px-6 py-4 flex items-center justify-between rounded-t-lg">
            <div className="flex items-center space-x-3">
              <Shield className="w-6 h-6" />
              <h2 className="text-xl font-bold">Update User Role</h2>
            </div>
            <button
              onClick={handleClose}
              disabled={loading}
              className="text-white hover:bg-purple-700 rounded-lg p-2 transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* User Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600">User</p>
              <p className="text-sm font-semibold text-gray-900">{userName}</p>
              <p className="text-xs text-gray-500 mt-1">
                Current Role: {getUserRoleLabel(currentRole)}
              </p>
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-2 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Role <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                disabled={loading}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50"
              >
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {getUserRoleLabel(role)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Select the new role for this user
              </p>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason (Optional)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={loading}
                rows={3}
                placeholder="Provide a reason for this role change..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none disabled:opacity-50"
              />
              <p className="text-xs text-gray-500 mt-1">
                This will be recorded in the audit log
              </p>
            </div>

            {/* Warning for Admin Roles */}
            {(selectedRole === UserRole.ADMINISTRATOR ||
              selectedRole === UserRole.SUPER_ADMIN) && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 mr-2 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-yellow-900">Warning</p>
                    <p className="text-sm text-yellow-700 mt-1">
                      {selectedRole === UserRole.SUPER_ADMIN
                        ? 'Super Admin role grants full system access including user management and system configuration.'
                        : 'Administrator role grants elevated privileges including user management and event moderation.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || selectedRole === currentRole}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Updating...' : 'Update Role'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
