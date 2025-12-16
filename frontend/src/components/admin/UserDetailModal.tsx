/**
 * User Detail Modal Component
 * TEMS - Terrapin Events Management System
 * Displays comprehensive user information with tabs
 */

'use client';

import { useState, useEffect } from 'react';
import { X, User, Activity, Calendar, Mail, Phone, Clock, Shield, AlertCircle } from 'lucide-react';
import type { UserDetail } from '@/types/admin.types';
import {
  getUserRoleLabel,
  getUserStatusLabel,
  getUserRoleColor,
  getUserStatusColor,
  formatDateTime,
} from '@/types/admin.types';

interface UserDetailModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  onLoadUser: (userId: string) => Promise<UserDetail>;
  onUpdateRole?: (userId: string) => void;
  onSuspend?: (userId: string) => void;
  onActivate?: (userId: string) => void;
}

type TabType = 'overview' | 'activity' | 'registrations';

export default function UserDetailModal({
  userId,
  isOpen,
  onClose,
  onLoadUser,
  onUpdateRole,
  onSuspend,
  onActivate,
}: UserDetailModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && userId) {
      loadUserDetail();
    } else {
      // Reset state when modal closes
      setUser(null);
      setActiveTab('overview');
      setError(null);
    }
  }, [isOpen, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadUserDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await onLoadUser(userId);
      setUser(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user details');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'activity', label: 'Activity Log', icon: Activity },
    { id: 'registrations', label: 'Registrations', icon: Calendar },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="bg-purple-600 text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <User className="w-6 h-6" />
              <div>
                <h2 className="text-xl font-bold">User Details</h2>
                {user && (
                  <p className="text-purple-100 text-sm">
                    {user.givenName} {user.familyName}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-purple-700 rounded-lg p-2 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading user details...</p>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="p-6">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-3" />
                <div>
                  <h3 className="text-sm font-semibold text-red-900">Error</h3>
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Content */}
          {!loading && !error && user && (
            <>
              {/* Tabs */}
              <div className="border-b border-gray-200">
                <div className="flex space-x-8 px-6">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center space-x-2 py-4 border-b-2 transition-colors ${
                          activeTab === tab.id
                            ? 'border-purple-600 text-purple-600'
                            : 'border-transparent text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="font-medium">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
                {activeTab === 'overview' && (
                  <OverviewTab
                    user={user}
                    onUpdateRole={onUpdateRole}
                    onSuspend={onSuspend}
                    onActivate={onActivate}
                  />
                )}
                {activeTab === 'activity' && <ActivityTab user={user} />}
                {activeTab === 'registrations' && <RegistrationsTab user={user} />}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Overview Tab Component
// ============================================================================

interface OverviewTabProps {
  user: UserDetail;
  onUpdateRole?: (userId: string) => void;
  onSuspend?: (userId: string) => void;
  onActivate?: (userId: string) => void;
}

function OverviewTab({ user, onUpdateRole, onSuspend, onActivate }: OverviewTabProps) {
  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h3>
        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
          <div className="flex items-start">
            <Mail className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
            <div>
              <p className="text-sm text-gray-600">Email</p>
              <p className="text-sm font-medium text-gray-900">{user.email}</p>
            </div>
          </div>

          {user.phoneNumber && (
            <div className="flex items-start">
              <Phone className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="text-sm font-medium text-gray-900">{user.phoneNumber}</p>
              </div>
            </div>
          )}

          <div className="flex items-start">
            <Shield className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
            <div>
              <p className="text-sm text-gray-600">Role</p>
              <span
                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-${getUserRoleColor(
                  user.role
                )}-100 text-${getUserRoleColor(user.role)}-800`}
              >
                {getUserRoleLabel(user.role)}
              </span>
            </div>
          </div>

          <div className="flex items-start">
            <Activity className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <span
                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-${getUserStatusColor(
                  user.status
                )}-100 text-${getUserStatusColor(user.status)}-800`}
              >
                {getUserStatusLabel(user.status)}
              </span>
            </div>
          </div>

          <div className="flex items-start">
            <Clock className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
            <div>
              <p className="text-sm text-gray-600">Member Since</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDateTime(user.createdAt)}
              </p>
            </div>
          </div>

          {user.lastLoginAt && (
            <div className="flex items-start">
              <Clock className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
              <div>
                <p className="text-sm text-gray-600">Last Login</p>
                <p className="text-sm font-medium text-gray-900">
                  {formatDateTime(user.lastLoginAt)}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Statistics */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-600 font-medium">Registrations</p>
            <p className="text-2xl font-bold text-blue-900">{user.registrationCount}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-green-600 font-medium">Events Organized</p>
            <p className="text-2xl font-bold text-green-900">{user.eventsOrganized || 0}</p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4">
            <p className="text-sm text-purple-600 font-medium">Events Attended</p>
            <p className="text-2xl font-bold text-purple-900">{user.eventsAttended || 0}</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-4">
            <p className="text-sm text-orange-600 font-medium">Waitlisted</p>
            <p className="text-2xl font-bold text-orange-900">{user.waitlistCount || 0}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>
        <div className="flex flex-wrap gap-3">
          {onUpdateRole && (
            <button
              onClick={() => onUpdateRole(user.userId)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
            >
              Update Role
            </button>
          )}

          {onSuspend && user.status === 'ACTIVE' && (
            <button
              onClick={() => onSuspend(user.userId)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
            >
              Suspend User
            </button>
          )}

          {onActivate && user.status === 'SUSPENDED' && (
            <button
              onClick={() => onActivate(user.userId)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
            >
              Activate User
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Activity Tab Component
// ============================================================================

function ActivityTab({ user }: { user: UserDetail }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>

      {user.activityLog && user.activityLog.length > 0 ? (
        <div className="space-y-3">
          {user.activityLog.map((activity, index) => (
            <div
              key={index}
              className="bg-gray-50 rounded-lg p-4 border-l-4 border-purple-600"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                  {activity.details && (
                    <p className="text-sm text-gray-600 mt-1">{activity.details}</p>
                  )}
                  {activity.ipAddress && (
                    <p className="text-xs text-gray-500 mt-1">IP: {activity.ipAddress}</p>
                  )}
                </div>
                <span className="text-xs text-gray-500 whitespace-nowrap ml-4">
                  {formatDateTime(activity.timestamp)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No recent activity</p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Registrations Tab Component
// ============================================================================

function RegistrationsTab({ user }: { user: UserDetail }) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Event Registrations</h3>

      <div className="text-center py-12">
        <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600">Registration details available through main registrations view</p>
        <p className="text-sm text-gray-500 mt-2">Total registrations: {user.registrationCount}</p>
      </div>
    </div>
  );
}
