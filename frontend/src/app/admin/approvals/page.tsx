/**
 * Admin Approvals Page
 * TEMS - Terrapin Events Management System
 * Event approval queue interface
 */

'use client';

import { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Calendar, 
  MapPin, 
  Users, 
  Clock, 
  AlertCircle,
  CheckSquare
} from 'lucide-react';
import type { EventApprovalQueueItem } from '@/types/admin.types';
import { formatDateTime } from '@/types/admin.types';
import { ConfirmationModal, Pagination } from '@/components/admin';
import * as adminApi from '@/lib/api/admin.api';

export default function AdminApprovalsPage() {
  const [events, setEvents] = useState<EventApprovalQueueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Filter states
  const [filterOrganizer, setFilterOrganizer] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Modal states
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [bulkApproveModalOpen, setBulkApproveModalOpen] = useState(false);

  // Bulk selection
  const [selectedEventIds, setSelectedEventIds] = useState<Set<string>>(new Set());

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    loadApprovalQueue();
  }, []);

  const loadApprovalQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminApi.getApprovalQueue(50);
      setEvents(result);
      setSelectedEventIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load approval queue'));
      console.error('Failed to load approval queue:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter events locally
  const filteredEvents = events.filter((event) => {
    const matchesOrganizer = !filterOrganizer || 
      event.organizerName.toLowerCase().includes(filterOrganizer.toLowerCase());
    const matchesCategory = !filterCategory || event.category === filterCategory;
    return matchesOrganizer && matchesCategory;
  });

  // Paginate filtered results
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedEvents = filteredEvents.slice(startIndex, startIndex + itemsPerPage);

  // Single approval handlers
  const handleOpenApprove = (eventId: string) => {
    setSelectedEventId(eventId);
    setApproveModalOpen(true);
  };

  const handleOpenReject = (eventId: string) => {
    setSelectedEventId(eventId);
    setRejectModalOpen(true);
  };

  const handleApprove = async (reason?: string) => {
    if (!selectedEventId) return;
    await adminApi.approveEvent(selectedEventId, reason);
    await loadApprovalQueue();
  };

  const handleReject = async (reason?: string) => {
    if (!selectedEventId) return;
    await adminApi.rejectEvent(selectedEventId, reason || 'No reason provided');
    await loadApprovalQueue();
  };

  // Bulk approval handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedEventIds(new Set(paginatedEvents.map((e) => e.eventId)));
    } else {
      setSelectedEventIds(new Set());
    }
  };

  const handleSelectEvent = (eventId: string, checked: boolean) => {
    const newSelection = new Set(selectedEventIds);
    if (checked) {
      newSelection.add(eventId);
    } else {
      newSelection.delete(eventId);
    }
    setSelectedEventIds(newSelection);
  };

  const handleBulkApprove = async (reason?: string) => {
    if (selectedEventIds.size === 0) return;
    await adminApi.bulkApproveEvents(Array.from(selectedEventIds), reason);
    await loadApprovalQueue();
  };

  const isAllSelected = paginatedEvents.length > 0 && selectedEventIds.size === paginatedEvents.length;
  const isSomeSelected = selectedEventIds.size > 0 && !isAllSelected;

  const selectedEvent = events.find((e) => e.eventId === selectedEventId);

  // Get unique categories for filter
  const categories = Array.from(new Set(events.map((e) => e.category)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Event Approval Queue</h1>
        <p className="text-gray-600 mt-1">Review and approve pending events</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending Approval</p>
              <p className="text-3xl font-bold text-gray-900">{events.length}</p>
            </div>
            <Clock className="w-10 h-10 text-yellow-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Selected</p>
              <p className="text-3xl font-bold text-purple-600">{selectedEventIds.size}</p>
            </div>
            <CheckSquare className="w-10 h-10 text-purple-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Filtered Results</p>
              <p className="text-3xl font-bold text-gray-900">{filteredEvents.length}</p>
            </div>
            <Calendar className="w-10 h-10 text-blue-500" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Organizer Name
            </label>
            <input
              type="text"
              value={filterOrganizer}
              onChange={(e) => setFilterOrganizer(e.target.value)}
              placeholder="Search by organizer..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectedEventIds.size > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckSquare className="w-5 h-5 text-purple-600" />
            <span className="text-sm font-medium text-purple-900">
              {selectedEventIds.size} event(s) selected
            </span>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setBulkApproveModalOpen(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm"
            >
              <CheckCircle className="w-4 h-4 inline mr-2" />
              Approve Selected
            </button>
            <button
              onClick={() => setSelectedEventIds(new Set())}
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

      {/* Approval Queue Table */}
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
                  Event
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Organizer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Capacity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Submitted
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedEvents.map((event) => (
                <tr key={event.eventId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedEventIds.has(event.eventId)}
                      onChange={(e) => handleSelectEvent(event.eventId, e.target.checked)}
                      className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        {event.title}
                      </div>
                      <div className="text-xs text-gray-500 flex items-center mt-1">
                        <MapPin className="w-3 h-3 mr-1" />
                        {event.location}
                      </div>
                      <div className="mt-1">
                        <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                          {event.category}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{event.organizerName}</div>
                    <div className="text-xs text-gray-500">{event.organizerEmail}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      {formatDateTime(event.startDateTime)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Users className="w-4 h-4 mr-2 text-gray-400" />
                      {event.capacity}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {formatDateTime(event.submittedAt)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleOpenApprove(event.eventId)}
                        className="text-green-600 hover:text-green-900"
                        title="Approve"
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleOpenReject(event.eventId)}
                        className="text-red-600 hover:text-red-900"
                        title="Reject"
                      >
                        <XCircle className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {paginatedEvents.length === 0 && !loading && (
          <div className="text-center py-12">
            <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No events pending approval</p>
            <p className="text-sm text-gray-500 mt-1">
              All events have been reviewed
            </p>
          </div>
        )}

        {/* Pagination */}
        {filteredEvents.length > itemsPerPage && (
          <Pagination
            currentPage={currentPage}
            totalItems={filteredEvents.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            loading={loading}
          />
        )}
      </div>

      {/* Modals */}
      {selectedEvent && (
        <>
          <ConfirmationModal
            isOpen={approveModalOpen}
            onClose={() => setApproveModalOpen(false)}
            onConfirm={handleApprove}
            title="Approve Event"
            message={`Are you sure you want to approve "${selectedEvent.title}"? This will publish the event and make it visible to all users.`}
            confirmText="Approve Event"
            confirmButtonClass="bg-green-600 hover:bg-green-700"
            requireReason={false}
            reasonLabel="Approval Notes (Optional)"
            reasonPlaceholder="Add any notes about this approval..."
          />

          <ConfirmationModal
            isOpen={rejectModalOpen}
            onClose={() => setRejectModalOpen(false)}
            onConfirm={handleReject}
            title="Reject Event"
            message={`Are you sure you want to reject "${selectedEvent.title}"? The organizer will be notified of this decision.`}
            confirmText="Reject Event"
            confirmButtonClass="bg-red-600 hover:bg-red-700"
            requireReason={true}
            reasonLabel="Rejection Reason"
            reasonPlaceholder="Provide a clear reason for rejection..."
          />
        </>
      )}

      <ConfirmationModal
        isOpen={bulkApproveModalOpen}
        onClose={() => setBulkApproveModalOpen(false)}
        onConfirm={handleBulkApprove}
        title="Bulk Approve Events"
        message={`Are you sure you want to approve ${selectedEventIds.size} event(s)? All selected events will be published immediately.`}
        confirmText={`Approve ${selectedEventIds.size} Events`}
        confirmButtonClass="bg-green-600 hover:bg-green-700"
        requireReason={false}
        reasonLabel="Bulk Approval Notes (Optional)"
        reasonPlaceholder="Add any notes about this bulk approval..."
      />
    </div>
  );
}
