/**
 * Admin Types for TEMS Frontend
 * Aligned with backend GraphQL schema from Week 11
 * Terrapin Events Management System
 * 
 * UPDATED: November 24, 2025 - Schema alignment fixes
 */

import { EventCategory } from './event.types';

// ============================================================================
// User Management Types
// ============================================================================

export enum UserRole {
  PARTICIPANT = 'PARTICIPANT',
  ORGANIZER = 'ORGANIZER',
  ADMINISTRATOR = 'ADMINISTRATOR',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
  DELETED = 'DELETED',
}

export interface UserSearchResult {
  userId: string;
  email: string;
  givenName: string;
  familyName: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  lastLoginAt?: string;
  registrationCount: number;
  eventsOrganized?: number;
  eventsAttended?: number;
  waitlistCount?: number;
}

export interface UserDetail extends UserSearchResult {
  phoneNumber?: string;
  activityLog?: UserActivity[];
}

export interface UserActivity {
  timestamp: string;
  action: string;
  details: string;
  ipAddress?: string;
}

export interface UserConnection {
  items: UserSearchResult[];
  nextToken?: string;
  total?: number;
}

// ============================================================================
// Dashboard Metrics Types (UPDATED to match backend schema)
// ============================================================================

export interface DashboardMetrics {
  systemHealth: SystemHealth;
  eventStats: EventStats;
  userStats: UserStats;
  registrationStats: RegistrationStats;
  topEvents: TopEventMetric[];
  recentActivity?: ActivityMetric[];
  trends: TrendData;
  lastUpdated: string;
}

// Convenience getters for backward compatibility
export function getTotalEventsFromMetrics(metrics: DashboardMetrics): number {
  return metrics.eventStats.totalEvents;
}

export function getTotalUsersFromMetrics(metrics: DashboardMetrics): number {
  return metrics.userStats.totalUsers;
}

export function getTotalRegistrationsFromMetrics(metrics: DashboardMetrics): number {
  return metrics.registrationStats.totalRegistrations;
}

export function getPendingApprovalsFromMetrics(metrics: DashboardMetrics): number {
  return metrics.eventStats.pendingApproval;
}

// ============================================================================
// Stats Types (Nested structure from backend)
// ============================================================================

export interface EventStats {
  totalEvents: number;
  publishedEvents: number;
  draftEvents: number;
  pendingApproval: number;
  completedEvents: number;
  cancelledEvents: number;
  averageCapacity: number;
  averageAttendance: number;
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  organizersCount: number;
  participantsCount: number;
  adminsCount: number;
  newUsersThisMonth: number;
  newUsersThisWeek: number;
}

export interface RegistrationStats {
  totalRegistrations: number;
  activeRegistrations: number;
  waitlistedRegistrations: number;
  attendedRegistrations: number;
  cancelledRegistrations: number;
  noShowRegistrations: number;
  averageWaitlistTime: number;
  conversionRate: number;
}

// Legacy type for backward compatibility
export interface EventStatusBreakdown {
  draft: number;
  pendingApproval: number;
  published: number;
  cancelled: number;
  completed: number;
}

export interface UserRoleBreakdown {
  participant: number;
  organizer: number;
  administrator: number;
  superAdmin: number;
}

export interface TrendData {
  events: TrendDataPoint[];
  registrations: TrendDataPoint[];
  users: TrendDataPoint[];
}

export interface TrendDataPoint {
  date: string;
  value: number;
  change?: number;
}

// Legacy - for backward compatibility
export type { TrendDataPoint as RegistrationTrendPoint };

export interface TopEventMetric {
  eventId: string;
  title: string;
  registrationCount: number;
  attendanceRate: number;
  category: EventCategory;
  organizerName: string;
}

export interface ActivityMetric {
  timestamp: string;
  type: string;
  description: string;
  userId?: string;
  userName?: string;
  metadata?: Record<string, any>;
}

// ============================================================================
// System Health Types
// ============================================================================

export enum HealthStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
}

export interface SystemHealth {
  status: HealthStatus;
  uptime: number;
  responseTime: number;
  errorRate: number;
  activeUsers: number;
}

// Legacy type mapping
export interface ResponseTimeMetrics {
  p50: number;
  p95: number;
  p99: number;
}

// ============================================================================
// Event Approval Types (UPDATED to match backend schema)
// ============================================================================

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  NEEDS_REVISION = 'NEEDS_REVISION',
}

export enum ApprovalPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export interface ApprovalQueueItem {
  eventId: string;
  event?: {
    id: string;
    title: string;
    description: string;
    startDateTime: string;
    endDateTime: string;
    category: EventCategory;
    capacity: number;
    location: {
      name: string;
      building: string;
    };
  };
  organizerId: string;
  organizer?: UserSearchResult;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewer?: UserSearchResult;
  status: ApprovalStatus;
  notes?: string;
  priority: ApprovalPriority;
}

// Legacy interface for backward compatibility
export interface EventApprovalQueueItem {
  eventId: string;
  title: string;
  organizerId: string;
  organizerName: string;
  organizerEmail?: string;
  category: EventCategory;
  startDateTime: string;
  location: string;
  capacity: number;
  submittedAt: string;
  pendingDays: number;
}

export interface BulkApprovalResult {
  successCount: number;
  failureCount: number;
  results: ApprovalResult[];
}

export interface ApprovalResult {
  eventId: string;
  success: boolean;
  message?: string;
}

// Legacy type
export interface ApprovalError {
  eventId: string;
  error: string;
}

// ============================================================================
// Audit Logging Types (UPDATED to match backend schema)
// ============================================================================

export enum AuditAction {
  USER_ROLE_UPDATED = 'USER_ROLE_UPDATED',
  USER_SUSPENDED = 'USER_SUSPENDED',
  USER_ACTIVATED = 'USER_ACTIVATED',
  EVENT_APPROVED = 'EVENT_APPROVED',
  EVENT_REJECTED = 'EVENT_REJECTED',
  EVENT_FORCE_CANCELLED = 'EVENT_FORCE_CANCELLED',
  SYSTEM_CONFIG_UPDATED = 'SYSTEM_CONFIG_UPDATED',
  BULK_OPERATION = 'BULK_OPERATION',
  DATA_EXPORT = 'DATA_EXPORT',
  PERMISSION_CHANGED = 'PERMISSION_CHANGED',
}

// Legacy enum values for backward compatibility
export const LegacyAuditAction = {
  USER_ROLE_CHANGED: 'USER_ROLE_UPDATED',
  USER_CREATED: 'PERMISSION_CHANGED',
  EVENT_DELETED: 'EVENT_FORCE_CANCELLED',
  REPORT_GENERATED: 'DATA_EXPORT',
  SYSTEM_SETTINGS_CHANGED: 'SYSTEM_CONFIG_UPDATED',
} as const;

export enum AuditStatus {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  PENDING = 'PENDING',
}

export enum EntityType {
  USER = 'USER',
  EVENT = 'EVENT',
  REGISTRATION = 'REGISTRATION',
  SYSTEM = 'SYSTEM',
}

export interface AuditLogEntry {
  auditId: string;
  timestamp: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  action: AuditAction;
  resource: string;
  resourceId: string;
  entityType?: EntityType;
  entityId?: string;
  details?: Record<string, any>;
  beforeState?: Record<string, any>;
  afterState?: Record<string, any>;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
  status: AuditStatus;
}

export interface AuditLogConnection {
  items: AuditLogEntry[];
  nextToken?: string;
}

export interface AuditFilters {
  userId?: string;
  action?: AuditAction;
  entityType?: EntityType;
  resource?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  nextToken?: string;
}

// ============================================================================
// Admin Response Types
// ============================================================================

export interface AdminResponse<T = any> {
  success: boolean;
  data?: T;
  error?: AdminError;
}

export interface AdminError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get color class for user role badge
 */
export function getUserRoleColor(role: UserRole): string {
  const colors: Record<UserRole, string> = {
    [UserRole.PARTICIPANT]: 'gray',
    [UserRole.ORGANIZER]: 'blue',
    [UserRole.ADMINISTRATOR]: 'purple',
    [UserRole.SUPER_ADMIN]: 'red',
  };
  return colors[role];
}

/**
 * Get label for user role
 */
export function getUserRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    [UserRole.PARTICIPANT]: 'Participant',
    [UserRole.ORGANIZER]: 'Organizer',
    [UserRole.ADMINISTRATOR]: 'Administrator',
    [UserRole.SUPER_ADMIN]: 'Super Admin',
  };
  return labels[role];
}

/**
 * Get color class for user status badge
 */
export function getUserStatusColor(status: UserStatus): string {
  const colors: Record<UserStatus, string> = {
    [UserStatus.ACTIVE]: 'green',
    [UserStatus.SUSPENDED]: 'red',
    [UserStatus.PENDING_VERIFICATION]: 'yellow',
    [UserStatus.DELETED]: 'gray',
  };
  return colors[status];
}

/**
 * Get label for user status
 */
export function getUserStatusLabel(status: UserStatus): string {
  const labels: Record<UserStatus, string> = {
    [UserStatus.ACTIVE]: 'Active',
    [UserStatus.SUSPENDED]: 'Suspended',
    [UserStatus.PENDING_VERIFICATION]: 'Pending Verification',
    [UserStatus.DELETED]: 'Deleted',
  };
  return labels[status];
}

/**
 * Get color class for health status
 */
export function getHealthStatusColor(status: HealthStatus): string {
  const colors: Record<HealthStatus, string> = {
    [HealthStatus.HEALTHY]: 'green',
    [HealthStatus.DEGRADED]: 'yellow',
    [HealthStatus.DOWN]: 'red',
  };
  return colors[status];
}

/**
 * Get color class for approval status
 */
export function getApprovalStatusColor(status: ApprovalStatus): string {
  const colors: Record<ApprovalStatus, string> = {
    [ApprovalStatus.PENDING]: 'yellow',
    [ApprovalStatus.APPROVED]: 'green',
    [ApprovalStatus.REJECTED]: 'red',
    [ApprovalStatus.NEEDS_REVISION]: 'orange',
  };
  return colors[status];
}

/**
 * Get label for approval status
 */
export function getApprovalStatusLabel(status: ApprovalStatus): string {
  const labels: Record<ApprovalStatus, string> = {
    [ApprovalStatus.PENDING]: 'Pending',
    [ApprovalStatus.APPROVED]: 'Approved',
    [ApprovalStatus.REJECTED]: 'Rejected',
    [ApprovalStatus.NEEDS_REVISION]: 'Needs Revision',
  };
  return labels[status];
}

/**
 * Get label for audit action
 */
export function getAuditActionLabel(action: AuditAction): string {
  const labels: Record<AuditAction, string> = {
    [AuditAction.USER_ROLE_UPDATED]: 'User Role Updated',
    [AuditAction.USER_SUSPENDED]: 'User Suspended',
    [AuditAction.USER_ACTIVATED]: 'User Activated',
    [AuditAction.EVENT_APPROVED]: 'Event Approved',
    [AuditAction.EVENT_REJECTED]: 'Event Rejected',
    [AuditAction.EVENT_FORCE_CANCELLED]: 'Event Force Cancelled',
    [AuditAction.SYSTEM_CONFIG_UPDATED]: 'System Config Updated',
    [AuditAction.BULK_OPERATION]: 'Bulk Operation',
    [AuditAction.DATA_EXPORT]: 'Data Export',
    [AuditAction.PERMISSION_CHANGED]: 'Permission Changed',
  };
  return labels[action];
}

/**
 * Get color class for audit action
 */
export function getAuditActionColor(action: AuditAction): string {
  const colors: Record<AuditAction, string> = {
    [AuditAction.USER_ROLE_UPDATED]: 'blue',
    [AuditAction.USER_SUSPENDED]: 'red',
    [AuditAction.USER_ACTIVATED]: 'green',
    [AuditAction.EVENT_APPROVED]: 'green',
    [AuditAction.EVENT_REJECTED]: 'red',
    [AuditAction.EVENT_FORCE_CANCELLED]: 'red',
    [AuditAction.SYSTEM_CONFIG_UPDATED]: 'purple',
    [AuditAction.BULK_OPERATION]: 'blue',
    [AuditAction.DATA_EXPORT]: 'gray',
    [AuditAction.PERMISSION_CHANGED]: 'orange',
  };
  return colors[action];
}

/**
 * Get label for entity type
 */
export function getEntityTypeLabel(type: EntityType): string {
  const labels: Record<EntityType, string> = {
    [EntityType.USER]: 'User',
    [EntityType.EVENT]: 'Event',
    [EntityType.REGISTRATION]: 'Registration',
    [EntityType.SYSTEM]: 'System',
  };
  return labels[type];
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format date and time for display
 */
export function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Calculate percentage
 */
export function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
}

/**
 * Format number with commas
 */
export function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

/**
 * Get relative time string (e.g., "2 days ago")
 */
export function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
    }
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  }

  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} week${weeks !== 1 ? 's' : ''} ago`;
  }

  const months = Math.floor(diffDays / 30);
  return `${months} month${months !== 1 ? 's' : ''} ago`;
}

/**
 * Convert EventStats to legacy EventStatusBreakdown
 */
export function eventStatsToStatusBreakdown(stats: EventStats): EventStatusBreakdown {
  return {
    draft: stats.draftEvents,
    pendingApproval: stats.pendingApproval,
    published: stats.publishedEvents,
    cancelled: stats.cancelledEvents,
    completed: stats.completedEvents,
  };
}

/**
 * Convert UserStats to legacy UserRoleBreakdown
 */
export function userStatsToRoleBreakdown(stats: UserStats): UserRoleBreakdown {
  return {
    participant: stats.participantsCount,
    organizer: stats.organizersCount,
    administrator: stats.adminsCount,
    superAdmin: 0, // Not tracked separately in backend
  };
}
