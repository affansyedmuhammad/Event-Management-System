/**
 * Admin Audit Logs Page
 * TEMS - Terrapin Events Management System
 * Audit log viewer with comprehensive filters
 */

'use client';

import { useState, useEffect } from 'react';
import { FileText, Filter, Calendar, User, AlertCircle, Eye, Search } from 'lucide-react';
import type { AuditLogEntry } from '@/types/admin.types';
import { 
  AuditAction, 
  EntityType,
  formatDateTime, 
  getAuditActionLabel, 
  getAuditActionColor 
} from '@/types/admin.types';
import { Pagination } from '@/components/admin';
import * as adminApi from '@/lib/api/admin.api';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Filter states
  const [filterAction, setFilterAction] = useState<AuditAction | ''>('');
  const [filterEntityType, setFilterEntityType] = useState<EntityType | ''>('');
  const [filterUserId, setFilterUserId] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [_nextToken, setNextToken] = useState<string | undefined>(undefined);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 20;

  // Detail modal
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  useEffect(() => {
    loadAuditLogs();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAuditLogs = async (page: number = 1, token?: string) => {
    setLoading(true);
    setError(null);
    try {
      const filters: Record<string, string | number | undefined> = {
        limit: itemsPerPage,
        nextToken: token,
      };

      if (filterAction) filters.action = filterAction;
      if (filterEntityType) filters.entityType = filterEntityType;
      if (filterUserId) filters.userId = filterUserId;
      if (filterStartDate) filters.startDate = new Date(filterStartDate).toISOString();
      if (filterEndDate) filters.endDate = new Date(filterEndDate).toISOString();

      const result = await adminApi.getAuditLogs(filters);
      setLogs(result.items);
      setNextToken(result.nextToken);
      setTotalItems(result.items.length); // This would ideally come from backend
      setCurrentPage(page);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load audit logs'));
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadAuditLogs(1);
  };

  const handleClearFilters = () => {
    setFilterAction('');
    setFilterEntityType('');
    setFilterUserId('');
    setFilterStartDate('');
    setFilterEndDate('');
    loadAuditLogs(1);
  };

  const handleViewDetail = (log: AuditLogEntry) => {
    setSelectedLog(log);
    setDetailModalOpen(true);
  };

  const auditActions: AuditAction[] = [
    AuditAction.USER_ROLE_UPDATED,
    AuditAction.USER_SUSPENDED,
    AuditAction.USER_ACTIVATED,
    AuditAction.EVENT_APPROVED,
    AuditAction.EVENT_REJECTED,
    AuditAction.EVENT_FORCE_CANCELLED,
    AuditAction.SYSTEM_CONFIG_UPDATED,
    AuditAction.BULK_OPERATION,
    AuditAction.DATA_EXPORT,
    AuditAction.PERMISSION_CHANGED,
  ];

  const entityTypes: EntityType[] = [
    EntityType.USER,
    EntityType.EVENT,
    EntityType.REGISTRATION,
    EntityType.SYSTEM,
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
        <p className="text-gray-600 mt-1">Track all administrative actions in the system</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Logs</p>
              <p className="text-3xl font-bold text-gray-900">{logs.length}</p>
            </div>
            <FileText className="w-10 h-10 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Filters</p>
              <p className="text-3xl font-bold text-purple-600">
                {[filterAction, filterEntityType, filterUserId, filterStartDate, filterEndDate].filter(
                  Boolean
                ).length}
              </p>
            </div>
            <Filter className="w-10 h-10 text-purple-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Latest Entry</p>
              <p className="text-sm font-medium text-gray-900">
                {logs.length > 0 ? formatDateTime(logs[0].timestamp).split(',')[1] : 'N/A'}
              </p>
            </div>
            <Calendar className="w-10 h-10 text-green-500" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Action</label>
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value as AuditAction | '')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">All Actions</option>
                {auditActions.map((action) => (
                  <option key={action} value={action}>
                    {getAuditActionLabel(action)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Entity Type
              </label>
              <select
                value={filterEntityType}
                onChange={(e) => setFilterEntityType(e.target.value as EntityType | '')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">All Types</option>
                {entityTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                User ID
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={filterUserId}
                  onChange={(e) => setFilterUserId(e.target.value)}
                  placeholder="Filter by user ID..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Date
              </label>
              <input
                type="date"
                value={filterEndDate}
                onChange={(e) => setFilterEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex space-x-3">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Apply Filters'}
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              disabled={loading}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
            >
              Clear Filters
            </button>
          </div>
        </form>
      </div>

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

      {/* Audit Logs Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Entity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  IP Address
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {logs.map((log) => (
                <tr key={log.auditId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-${getAuditActionColor(
                        log.action
                      )}-100 text-${getAuditActionColor(log.action)}-800`}
                    >
                      {getAuditActionLabel(log.action)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="w-4 h-4 text-gray-400 mr-2" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {log.userEmail || 'System'}
                        </div>
                        <div className="text-xs text-gray-500">{log.userId}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{log.entityType}</div>
                    <div className="text-xs text-gray-500">{log.entityId}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {log.ipAddress || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleViewDetail(log)}
                      className="text-purple-600 hover:text-purple-900 flex items-center"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {logs.length === 0 && !loading && (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No audit logs found</p>
            <p className="text-sm text-gray-500 mt-1">Try adjusting your filters</p>
          </div>
        )}

        {/* Pagination */}
        {logs.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={(page) => loadAuditLogs(page)}
            loading={loading}
          />
        )}
      </div>

      {/* Detail Modal */}
      {selectedLog && detailModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
            onClick={() => setDetailModalOpen(false)}
          />

          <div className="flex min-h-screen items-center justify-center p-4">
            <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full">
              {/* Header */}
              <div className="bg-purple-600 text-white px-6 py-4 flex items-center justify-between rounded-t-lg">
                <div className="flex items-center space-x-3">
                  <FileText className="w-6 h-6" />
                  <h2 className="text-xl font-bold">Audit Log Details</h2>
                </div>
                <button
                  onClick={() => setDetailModalOpen(false)}
                  className="text-white hover:bg-purple-700 rounded-lg p-2 transition-colors"
                >
                  ×
                </button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Timestamp</p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDateTime(selectedLog.timestamp)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Action</p>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-${getAuditActionColor(
                        selectedLog.action
                      )}-100 text-${getAuditActionColor(selectedLog.action)}-800`}
                    >
                      {getAuditActionLabel(selectedLog.action)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">User Email</p>
                    <p className="text-sm font-medium text-gray-900">
                      {selectedLog.userEmail || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">User ID</p>
                    <p className="text-sm font-medium text-gray-900">{selectedLog.userId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Entity Type</p>
                    <p className="text-sm font-medium text-gray-900">
                      {selectedLog.entityType}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Entity ID</p>
                    <p className="text-sm font-medium text-gray-900">{selectedLog.entityId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">IP Address</p>
                    <p className="text-sm font-medium text-gray-900">
                      {selectedLog.ipAddress || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">User Agent</p>
                    <p className="text-sm font-medium text-gray-900 truncate" title={selectedLog.userAgent}>
                      {selectedLog.userAgent || 'N/A'}
                    </p>
                  </div>
                </div>

                {selectedLog.details && Object.keys(selectedLog.details).length > 0 && (
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Additional Details</p>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <pre className="text-xs text-gray-900 overflow-auto">
                        {JSON.stringify(selectedLog.details, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="bg-gray-50 px-6 py-4 flex justify-end rounded-b-lg">
                <button
                  onClick={() => setDetailModalOpen(false)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
