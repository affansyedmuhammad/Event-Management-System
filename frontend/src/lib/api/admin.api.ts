/**
 * Admin API Service
 * TEMS - Terrapin Events Management System
 * Provides functions to interact with GraphQL API for admin operations
 * 
 * UPDATED: November 24, 2025 - Aligned with backend schema
 */

import { generateClient } from 'aws-amplify/api';
import type { GraphQLResult } from '@aws-amplify/api-graphql';
import {
  GET_DASHBOARD_METRICS,
  SEARCH_USERS,
  GET_USER_DETAIL,
  GET_APPROVAL_QUEUE,
  GET_AUDIT_LOGS,
  GET_SYSTEM_HEALTH,
  UPDATE_USER_ROLE,
  SUSPEND_USER,
  ACTIVATE_USER,
  APPROVE_EVENT,
  REJECT_EVENT,
  BULK_APPROVE_EVENTS,
  GENERATE_REPORT,
  DELETE_USER,
  FORCE_CANCEL_EVENT,
} from '../graphql/admin.graphql';
import type {
  DashboardMetrics,
  UserSearchResult,
  UserDetail,
  ApprovalQueueItem,
  EventApprovalQueueItem,
  AuditLogEntry,
  AuditFilters,
  SystemHealth,
  UserStatus,
  BulkApprovalResult,
  AdminResponse,
  ApprovalStatus,
  ApprovalPriority,
} from '@/types/admin.types';
import { UserRole } from '@/types/admin.types';
import { EventCategory } from '@/types/event.types';

const client = generateClient();

// ============================================================================
// Dashboard & Metrics
// ============================================================================

/**
 * Get Dashboard Metrics
 */
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  try {
    const result = (await client.graphql({
      query: GET_DASHBOARD_METRICS,
    })) as GraphQLResult<{ getDashboardMetrics: DashboardMetrics }>;

    if (!result.data?.getDashboardMetrics) {
      throw new Error('Failed to fetch dashboard metrics');
    }

    return result.data.getDashboardMetrics;
  } catch (error) {
    console.error('Get dashboard metrics error:', error);
    throw error;
  }
}

/**
 * Get System Health
 */
export async function getSystemHealth(): Promise<SystemHealth> {
  try {
    const result = (await client.graphql({
      query: GET_SYSTEM_HEALTH,
    })) as GraphQLResult<{ getSystemHealth: SystemHealth }>;

    if (!result.data?.getSystemHealth) {
      throw new Error('Failed to fetch system health');
    }

    return result.data.getSystemHealth;
  } catch (error) {
    console.error('Get system health error:', error);
    throw error;
  }
}

// ============================================================================
// User Management
// ============================================================================

/**
 * Search Users
 */
export async function searchUsers(
  searchTerm?: string,
  role?: UserRole,
  status?: UserStatus,
  limit: number = 20,
  nextToken?: string
): Promise<{
  items: UserSearchResult[];
  nextToken?: string;
  total?: number;
}> {
  try {
    const result = (await client.graphql({
      query: SEARCH_USERS,
      variables: { query: searchTerm, role, status, limit, nextToken },
    })) as GraphQLResult<{
      searchUsers: {
        users: UserSearchResult[];
        nextToken?: string;
        total?: number;
      };
    }>;

    if (!result.data?.searchUsers) {
      throw new Error('Failed to search users');
    }

    return {
      items: result.data.searchUsers.users,
      nextToken: result.data.searchUsers.nextToken,
      total: result.data.searchUsers.total,
    };
  } catch (error) {
    console.error('Search users error:', error);
    throw error;
  }
}

/**
 * Get User Detail
 */
export async function getUserDetail(userId: string): Promise<UserDetail> {
  try {
    const result = (await client.graphql({
      query: GET_USER_DETAIL,
      variables: { userId },
    })) as GraphQLResult<{ getUserDetail: UserDetail }>;

    if (!result.data?.getUserDetail) {
      throw new Error('Failed to fetch user detail');
    }

    return result.data.getUserDetail;
  } catch (error) {
    console.error('Get user detail error:', error);
    throw error;
  }
}

/**
 * Update User Role
 */
export async function updateUserRole(
  userId: string,
  newRole: UserRole,
  reason?: string
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: UPDATE_USER_ROLE,
      variables: { userId, newRole, reason },
    })) as GraphQLResult<{ updateUserRole: AdminResponse }>;

    if (!result.data?.updateUserRole) {
      throw new Error('Failed to update user role');
    }

    return result.data.updateUserRole;
  } catch (error) {
    console.error('Update user role error:', error);
    throw error;
  }
}

/**
 * Suspend User
 */
export async function suspendUser(
  userId: string,
  reason: string
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: SUSPEND_USER,
      variables: { userId, reason },
    })) as GraphQLResult<{ suspendUser: AdminResponse }>;

    if (!result.data?.suspendUser) {
      throw new Error('Failed to suspend user');
    }

    return result.data.suspendUser;
  } catch (error) {
    console.error('Suspend user error:', error);
    throw error;
  }
}

/**
 * Activate User
 */
export async function activateUser(
  userId: string,
  reason?: string
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: ACTIVATE_USER,
      variables: { userId, reason },
    })) as GraphQLResult<{ activateUser: AdminResponse }>;

    if (!result.data?.activateUser) {
      throw new Error('Failed to activate user');
    }

    return result.data.activateUser;
  } catch (error) {
    console.error('Activate user error:', error);
    throw error;
  }
}

/**
 * Delete User (soft delete)
 */
export async function deleteUser(
  userId: string,
  reason: string
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: DELETE_USER,
      variables: { userId, reason },
    })) as GraphQLResult<{ deleteUser: AdminResponse }>;

    if (!result.data?.deleteUser) {
      throw new Error('Failed to delete user');
    }

    return result.data.deleteUser;
  } catch (error) {
    console.error('Delete user error:', error);
    throw error;
  }
}

// ============================================================================
// Event Approval
// ============================================================================

/**
 * Get Approval Queue
 */
export async function getApprovalQueue(
  limit: number = 50,
  status?: ApprovalStatus,
  priority?: ApprovalPriority,
  nextToken?: string
): Promise<EventApprovalQueueItem[]> {
  try {
    const result = (await client.graphql({
      query: GET_APPROVAL_QUEUE,
      variables: { limit, status, priority, nextToken },
    })) as GraphQLResult<{
      getApprovalQueue: {
        items: ApprovalQueueItem[];
        total?: number;
        nextToken?: string;
      };
    }>;

    if (!result.data?.getApprovalQueue) {
      throw new Error('Failed to fetch approval queue');
    }

    // Transform backend ApprovalQueueItem[] to EventApprovalQueueItem[]
    return result.data.getApprovalQueue.items.map(formatApprovalQueueItem);
  } catch (error) {
    console.error('Get approval queue error:', error);
    throw error;
  }
}

/**
 * Approve Event
 */
export async function approveEvent(
  eventId: string,
  notes?: string
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: APPROVE_EVENT,
      variables: { eventId, notes },
    })) as GraphQLResult<{ approveEvent: AdminResponse }>;

    if (!result.data?.approveEvent) {
      throw new Error('Failed to approve event');
    }

    return result.data.approveEvent;
  } catch (error) {
    console.error('Approve event error:', error);
    throw error;
  }
}

/**
 * Reject Event
 */
export async function rejectEvent(
  eventId: string,
  notes: string
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: REJECT_EVENT,
      variables: { eventId, notes },
    })) as GraphQLResult<{ rejectEvent: AdminResponse }>;

    if (!result.data?.rejectEvent) {
      throw new Error('Failed to reject event');
    }

    return result.data.rejectEvent;
  } catch (error) {
    console.error('Reject event error:', error);
    throw error;
  }
}

/**
 * Bulk Approve Events
 */
export async function bulkApproveEvents(
  eventIds: string[],
  notes?: string
): Promise<BulkApprovalResult> {
  try {
    const result = (await client.graphql({
      query: BULK_APPROVE_EVENTS,
      variables: { eventIds, notes },
    })) as GraphQLResult<{ bulkApproveEvents: BulkApprovalResult }>;

    if (!result.data?.bulkApproveEvents) {
      throw new Error('Failed to bulk approve events');
    }

    return result.data.bulkApproveEvents;
  } catch (error) {
    console.error('Bulk approve events error:', error);
    throw error;
  }
}

/**
 * Force Cancel Event
 */
export async function forceCancelEvent(
  eventId: string,
  reason: string
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: FORCE_CANCEL_EVENT,
      variables: { eventId, reason },
    })) as GraphQLResult<{ forceCancelEvent: AdminResponse }>;

    if (!result.data?.forceCancelEvent) {
      throw new Error('Failed to force cancel event');
    }

    return result.data.forceCancelEvent;
  } catch (error) {
    console.error('Force cancel event error:', error);
    throw error;
  }
}

// ============================================================================
// Audit Logs
// ============================================================================

/**
 * Get Audit Logs
 */
export async function getAuditLogs(
  filters: AuditFilters
): Promise<{
  items: AuditLogEntry[];
  nextToken?: string;
}> {
  try {
    const result = (await client.graphql({
      query: GET_AUDIT_LOGS,
      variables: {
        startDate: filters.startDate,
        endDate: filters.endDate,
        action: filters.action,
        userId: filters.userId,
        resource: filters.resource,
        limit: filters.limit,
        nextToken: filters.nextToken,
      },
    })) as GraphQLResult<{
      getAuditLogs: {
        logs: AuditLogEntry[];
        total?: number;
        nextToken?: string;
      };
    }>;

    if (!result.data?.getAuditLogs) {
      throw new Error('Failed to fetch audit logs');
    }

    return {
      items: result.data.getAuditLogs.logs,
      nextToken: result.data.getAuditLogs.nextToken,
    };
  } catch (error) {
    console.error('Get audit logs error:', error);
    throw error;
  }
}

// ============================================================================
// Reports
// ============================================================================

/**
 * Generate Report
 */
export async function generateReport(
  reportType: string,
  startDate?: string,
  endDate?: string,
  filters?: Record<string, unknown>
): Promise<AdminResponse> {
  try {
    const result = (await client.graphql({
      query: GENERATE_REPORT,
      variables: {
        reportType,
        startDate,
        endDate,
        filters: filters ? JSON.stringify(filters) : undefined,
      },
    })) as GraphQLResult<{ generateReport: AdminResponse }>;

    if (!result.data?.generateReport) {
      throw new Error('Failed to generate report');
    }

    return result.data.generateReport;
  } catch (error) {
    console.error('Generate report error:', error);
    throw error;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Check if user has admin permissions
 */
export function isAdmin(role?: UserRole): boolean {
  return role === UserRole.ADMINISTRATOR || role === UserRole.SUPER_ADMIN;
}

/**
 * Check if user has super admin permissions
 */
export function isSuperAdmin(role?: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN;
}

/**
 * Format approval queue item for backward compatibility
 */
export function formatApprovalQueueItem(item: ApprovalQueueItem): EventApprovalQueueItem {
  return {
    eventId: item.eventId,
    title: item.event?.title || 'Unknown Event',
    organizerId: item.organizerId,
    organizerName: item.organizer
      ? `${item.organizer.givenName} ${item.organizer.familyName}`
      : 'Unknown Organizer',
    organizerEmail: item.organizer?.email,
    category: item.event?.category || EventCategory.OTHER,
    startDateTime: item.event?.startDateTime || '',
    location: item.event?.location?.name || 'Unknown Location',
    capacity: item.event?.capacity || 0,
    submittedAt: item.submittedAt,
    pendingDays: Math.floor(
      (new Date().getTime() - new Date(item.submittedAt).getTime()) /
        (1000 * 60 * 60 * 24)
    ),
  };
}

/**
 * Format audit log entry for backward compatibility
 */
export function formatAuditLogEntry(log: AuditLogEntry) {
  return {
    ...log,
    userEmail: log.userName || log.userEmail,
    entityType: log.resource.toUpperCase() as string,
    entityId: log.resourceId,
    metadata: log.details,
  };
}
