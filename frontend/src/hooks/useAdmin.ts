/**
 * useAdmin Hook
 * TEMS - Terrapin Events Management System
 * Custom hook for admin operations
 */

'use client';

import { useState, useCallback } from 'react';
import * as adminApi from '@/lib/api/admin.api';
import type {
  DashboardMetrics,
  UserSearchResult,
  UserDetail,
  EventApprovalQueueItem,
  AuditLogEntry,
  AuditFilters,
  SystemHealth,
  UserRole,
  UserStatus,
  BulkApprovalResult,
  AdminResponse,
} from '@/types/admin.types';

export function useAdmin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // ============================================================================
  // Dashboard & Metrics
  // ============================================================================

  const getDashboardMetrics = useCallback(
    async (): Promise<DashboardMetrics> => {
      setLoading(true);
      setError(null);
      try {
        const metrics = await adminApi.getDashboardMetrics();
        return metrics;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const getSystemHealth = useCallback(async (): Promise<SystemHealth> => {
    setLoading(true);
    setError(null);
    try {
      const health = await adminApi.getSystemHealth();
      return health;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // ============================================================================
  // User Management
  // ============================================================================

  const searchUsers = useCallback(
    async (
      searchTerm?: string,
      role?: UserRole,
      status?: UserStatus,
      limit?: number,
      nextToken?: string
    ): Promise<{
      items: UserSearchResult[];
      nextToken?: string;
      total?: number;
    }> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.searchUsers(
          searchTerm,
          role,
          status,
          limit,
          nextToken
        );
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const getUserDetail = useCallback(async (userId: string): Promise<UserDetail> => {
    setLoading(true);
    setError(null);
    try {
      const detail = await adminApi.getUserDetail(userId);
      return detail;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateUserRole = useCallback(
    async (
      userId: string,
      newRole: UserRole,
      reason?: string
    ): Promise<AdminResponse> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.updateUserRole(userId, newRole, reason);
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const suspendUser = useCallback(
    async (userId: string, reason: string): Promise<AdminResponse> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.suspendUser(userId, reason);
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const activateUser = useCallback(
    async (userId: string, reason?: string): Promise<AdminResponse> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.activateUser(userId, reason);
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // ============================================================================
  // Event Approval
  // ============================================================================

  const getApprovalQueue = useCallback(
    async (limit?: number): Promise<EventApprovalQueueItem[]> => {
      setLoading(true);
      setError(null);
      try {
        const queue = await adminApi.getApprovalQueue(limit);
        return queue;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const approveEvent = useCallback(
    async (eventId: string, reason?: string): Promise<AdminResponse> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.approveEvent(eventId, reason);
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const rejectEvent = useCallback(
    async (eventId: string, reason: string): Promise<AdminResponse> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.rejectEvent(eventId, reason);
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const bulkApproveEvents = useCallback(
    async (
      eventIds: string[],
      reason?: string
    ): Promise<BulkApprovalResult> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.bulkApproveEvents(eventIds, reason);
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // ============================================================================
  // Audit Logs
  // ============================================================================

  const getAuditLogs = useCallback(
    async (
      filters: AuditFilters
    ): Promise<{ items: AuditLogEntry[]; nextToken?: string }> => {
      setLoading(true);
      setError(null);
      try {
        const logs = await adminApi.getAuditLogs(filters);
        return logs;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // ============================================================================
  // Reports
  // ============================================================================

  const generateReport = useCallback(
    async (
      reportType: string,
      startDate?: string,
      endDate?: string,
      filters?: Record<string, any>
    ): Promise<AdminResponse> => {
      setLoading(true);
      setError(null);
      try {
        const result = await adminApi.generateReport(
          reportType,
          startDate,
          endDate,
          filters
        );
        return result;
      } catch (err) {
        setError(err as Error);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // ============================================================================
  // Utilities
  // ============================================================================

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // State
    loading,
    error,

    // Dashboard & Metrics
    getDashboardMetrics,
    getSystemHealth,

    // User Management
    searchUsers,
    getUserDetail,
    updateUserRole,
    suspendUser,
    activateUser,

    // Event Approval
    getApprovalQueue,
    approveEvent,
    rejectEvent,
    bulkApproveEvents,

    // Audit Logs
    getAuditLogs,

    // Reports
    generateReport,

    // Utilities
    clearError,
  };
}
