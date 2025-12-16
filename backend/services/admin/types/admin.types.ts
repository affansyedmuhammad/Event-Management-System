/**
 * Admin Service Type Definitions
 * Week 11: Admin Backend System
 * 
 * Comprehensive type definitions for admin dashboard, user management,
 * event approval, and audit logging functionality.
 */

// ============================================================================
// Dashboard Metrics Types
// ============================================================================

export interface DashboardMetrics {
  systemHealth: SystemHealth;
  eventStats: EventStats;
  userStats: UserStats;
  registrationStats: RegistrationStats;
  topEvents: TopEventMetric[];
  recentActivity: ActivityMetric[];
  trends: TrendData;
  lastUpdated: string;
}

export interface SystemHealth {
  status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  uptime: number; // in seconds
  responseTime: number; // in milliseconds
  errorRate: number; // percentage
  activeUsers: number;
}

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
  averageWaitlistTime: number; // in hours
  conversionRate: number; // percentage
}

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

export interface TrendData {
  events: TrendDataPoint[];
  registrations: TrendDataPoint[];
  users: TrendDataPoint[];
}

export interface TrendDataPoint {
  date: string; // YYYY-MM-DD format
  value: number;
  change?: number; // percentage change from previous period
}

// ============================================================================
// User Management Types
// ============================================================================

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

export interface UserList {
  users: UserSearchResult[];
  total: number;
  nextToken?: string;
}

export interface UserActivitySummary {
  userId: string;
  eventsOrganized: number;
  eventsAttended: number;
  activeRegistrations: number;
  waitlistCount: number;
  noShowCount: number;
  lastActivity?: string;
}

export interface UserSearchInput {
  query?: string; // Search term for name/email
  role?: UserRole;
  status?: UserStatus;
  limit?: number;
  nextToken?: string;
}

export enum UserRole {
  PARTICIPANT = 'PARTICIPANT',
  ORGANIZER = 'ORGANIZER',
  ADMINISTRATOR = 'ADMINISTRATOR',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  DELETED = 'DELETED',
}

// ============================================================================
// Event Approval Types
// ============================================================================

export interface ApprovalQueueItem {
  eventId: string;
  event: EventDetails;
  organizerId: string;
  organizer: UserSearchResult;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewer?: UserSearchResult;
  status: ApprovalStatus;
  notes?: string;
  priority: ApprovalPriority;
}

export interface ApprovalQueue {
  items: ApprovalQueueItem[];
  total: number;
  nextToken?: string;
}

export interface EventDetails {
  id: string;
  title: string;
  description: string;
  startDateTime: string;
  endDateTime: string;
  location: EventLocation;
  category: EventCategory;
  capacity: number;
  tags?: string[];
  imageUrl?: string;
}

export interface EventLocation {
  name: string;
  building: string;
  room?: string;
  address: string;
}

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

export interface ApprovalQueueInput {
  status?: ApprovalStatus;
  priority?: ApprovalPriority;
  limit?: number;
  nextToken?: string;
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

// ============================================================================
// Audit Log Types
// ============================================================================

export interface AuditLogEntry {
  auditId: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: AuditAction;
  resource: string;
  resourceId: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  status: AuditStatus;
}

export interface AuditLogList {
  logs: AuditLogEntry[];
  total: number;
  nextToken?: string;
}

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

export enum AuditStatus {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  PENDING = 'PENDING',
}

export interface AuditLogInput {
  startDate: string;
  endDate: string;
  action?: AuditAction;
  userId?: string;
  resource?: string;
  limit?: number;
  nextToken?: string;
}

// ============================================================================
// Shared Types
// ============================================================================

export enum EventCategory {
  ACADEMIC = 'ACADEMIC',
  SOCIAL = 'SOCIAL',
  SPORTS = 'SPORTS',
  ARTS = 'ARTS',
  TECH = 'TECH',
  CAREER = 'CAREER',
  OTHER = 'OTHER',
}

export enum EventStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

// ============================================================================
// DynamoDB Key Patterns for GSI5
// ============================================================================

export const GSI5_PATTERNS = {
  // User Management Queries
  USER_BY_ROLE: (role: UserRole) => ({
    PK: `ADMIN#USER#ROLE`,
    SK: `${role}#`,
  }),
  USER_BY_STATUS: (status: UserStatus) => ({
    PK: `ADMIN#USER#STATUS`,
    SK: `${status}#`,
  }),
  
  // Event Approval Queue
  APPROVAL_QUEUE: (status: ApprovalStatus) => ({
    PK: `ADMIN#APPROVAL`,
    SK: `${status}#`,
  }),
  APPROVAL_BY_PRIORITY: (priority: ApprovalPriority) => ({
    PK: `ADMIN#APPROVAL#PRIORITY`,
    SK: `${priority}#`,
  }),
  
  // Audit Logs
  AUDIT_BY_DATE: (date: string) => ({
    PK: `ADMIN#AUDIT#${date}`,
    SK: 'LOG#',
  }),
  AUDIT_BY_USER: (userId: string) => ({
    PK: `ADMIN#AUDIT#USER#${userId}`,
    SK: 'LOG#',
  }),
  AUDIT_BY_ACTION: (action: AuditAction, date: string) => ({
    PK: `ADMIN#AUDIT#ACTION#${action}`,
    SK: `${date}#`,
  }),
} as const;

// ============================================================================
// Lambda Handler Event Types
// ============================================================================

export interface AdminContext {
  userId: string;
  userName: string;
  userEmail: string;
  groups: string[];
  ipAddress?: string;
  userAgent?: string;
}

export interface DashboardMetricsEvent {
  context: AdminContext;
}

export interface UserSearchEvent {
  input: UserSearchInput;
  context: AdminContext;
}

export interface UserManagementEvent {
  userId: string;
  role?: UserRole;
  reason?: string;
  context: AdminContext;
}

export interface ApprovalEvent {
  eventId?: string;
  eventIds?: string[];
  notes?: string;
  reason?: string;
  context: AdminContext;
}

export interface AuditQueryEvent {
  input: AuditLogInput;
  context: AdminContext;
}

// ============================================================================
// Response Types
// ============================================================================

export interface AdminResponse {
  success: boolean;
  message?: string;
  data?: string;
  error?: AdminErrorResponse;
}

export interface AdminErrorResponse {
  code: string;
  message: string;
  details?: any;
}

// ============================================================================
// Error Types
// ============================================================================

export class AdminError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'AdminError';
  }
}

export class UnauthorizedError extends AdminError {
  constructor(message: string = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 403);
  }
}

export class ValidationError extends AdminError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 'VALIDATION_ERROR', 400, details);
  }
}

export class NotFoundError extends AdminError {
  constructor(resource: string, id: string) {
    super(`${resource} not found: ${id}`, 'NOT_FOUND', 404);
  }
}
