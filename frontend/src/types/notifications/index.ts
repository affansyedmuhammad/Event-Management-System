/**
 * Notification Types
 * TypeScript type definitions for the notification system
 * Week 10 - Frontend Implementation
 */

// ==================== Enums ====================

export enum NotificationType {
  REGISTRATION_CONFIRMED = 'REGISTRATION_CONFIRMED',
  WAITLIST_ADDED = 'WAITLIST_ADDED',
  WAITLIST_PROMOTED = 'WAITLIST_PROMOTED',
  REGISTRATION_CANCELLED = 'REGISTRATION_CANCELLED',
  EVENT_UPDATED = 'EVENT_UPDATED',
  EVENT_CANCELLED = 'EVENT_CANCELLED',
  EVENT_REMINDER_24H = 'EVENT_REMINDER_24H',
  EVENT_REMINDER_1H = 'EVENT_REMINDER_1H',
}

export enum NotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

// ==================== Core Types ====================

export interface Notification {
  notificationId: string;
  userId: string;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  actionUrl?: string;
  read: boolean;
  readAt?: string;
  createdAt: string;
  data?: Record<string, any>;
}

export interface NotificationList {
  notifications: Notification[];
  nextToken?: string;
  unreadCount: number;
}

// ==================== Preferences Types ====================

export interface NotificationPreferences {
  userId: string;
  channels: NotificationChannels;
  types: NotificationTypes;
  doNotDisturb: DoNotDisturb;
  frequency: NotificationFrequency;
  unsubscribedAt?: string;
  updatedAt: string;
}

export interface NotificationChannels {
  email: boolean;
  inApp: boolean;
  sms: boolean;
}

export interface NotificationTypes {
  registrations: boolean;
  waitlist: boolean;
  reminders: boolean;
  eventUpdates: boolean;
  marketing: boolean;
}

export interface DoNotDisturb {
  enabled: boolean;
  startTime?: string;
  endTime?: string;
}

export interface NotificationFrequency {
  digestEnabled: boolean;
  digestFrequency?: string;
  batchNotifications?: BatchSettings;
}

export interface BatchSettings {
  enabled: boolean;
  intervalMinutes?: number;
}

// ==================== Input Types ====================

export interface UpdatePreferencesInput {
  channels?: Partial<NotificationChannels>;
  types?: Partial<NotificationTypes>;
  doNotDisturb?: Partial<DoNotDisturb>;
  frequency?: Partial<NotificationFrequency>;
}

export interface NotificationChannelsInput {
  email?: boolean;
  inApp?: boolean;
  sms?: boolean;
}

export interface NotificationTypesInput {
  registrations?: boolean;
  waitlist?: boolean;
  reminders?: boolean;
  eventUpdates?: boolean;
  marketing?: boolean;
}

export interface DoNotDisturbInput {
  enabled?: boolean;
  startTime?: string;
  endTime?: string;
}

export interface NotificationFrequencyInput {
  digestEnabled?: boolean;
  digestFrequency?: string;
  batchNotifications?: BatchSettingsInput;
}

export interface BatchSettingsInput {
  enabled?: boolean;
  intervalMinutes?: number;
}

// ==================== Query Types ====================

export interface ListNotificationsInput {
  limit?: number;
  nextToken?: string;
  unreadOnly?: boolean;
}

// ==================== Response Types ====================

export interface ListNotificationsResponse {
  listNotifications: NotificationList;
}

export interface GetUnreadCountResponse {
  getUnreadCount: number;
}

export interface GetNotificationPreferencesResponse {
  getNotificationPreferences: NotificationPreferences;
}

export interface MarkNotificationAsReadResponse {
  markNotificationAsRead: Notification;
}

export interface MarkAllNotificationsAsReadResponse {
  markAllNotificationsAsRead: number;
}

export interface UpdateNotificationPreferencesResponse {
  updateNotificationPreferences: NotificationPreferences;
}

// ==================== Subscription Types ====================

export interface OnNotificationCreatedData {
  onNotificationCreated: Notification;
}

export interface OnNotificationReadData {
  onNotificationRead: Notification;
}

// ==================== UI Helper Types ====================

export interface NotificationGroup {
  date: string;
  notifications: Notification[];
}

export interface NotificationAction {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
}

// ==================== Hook Return Types ====================

export interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: Error | null;
  hasMore: boolean;
  fetchMore: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refetch: () => Promise<void>;
}

export interface UseNotificationPreferencesReturn {
  preferences: NotificationPreferences | null;
  isLoading: boolean;
  error: Error | null;
  updatePreferences: (input: UpdatePreferencesInput) => Promise<void>;
  refetch: () => Promise<void>;
}
