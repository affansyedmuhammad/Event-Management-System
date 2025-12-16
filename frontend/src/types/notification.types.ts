/**
 * TEMS Frontend - Notification Type Definitions
 * 
 * TypeScript types for the notification system matching GraphQL schema.
 * Provides type safety for notifications, preferences, and real-time updates.
 * 
 * @module types/notifications
 */

// ============================================================================
// ENUMS
// ============================================================================

/**
 * Types of notifications - matches GraphQL enum
 */
export enum NotificationType {
  REGISTRATION_CONFIRMED = 'REGISTRATION_CONFIRMED',
  WAITLIST_ADDED = 'WAITLIST_ADDED',
  WAITLIST_PROMOTED = 'WAITLIST_PROMOTED',
  REGISTRATION_CANCELLED = 'REGISTRATION_CANCELLED',
  EVENT_REMINDER_24H = 'EVENT_REMINDER_24H',
  EVENT_REMINDER_1H = 'EVENT_REMINDER_1H',
  EVENT_UPDATED = 'EVENT_UPDATED',
  EVENT_CANCELLED = 'EVENT_CANCELLED',
}

/**
 * Priority levels for notifications
 */
export enum NotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

// ============================================================================
// NOTIFICATION INTERFACES
// ============================================================================

/**
 * Notification entity from GraphQL
 */
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
  read: boolean;
  readAt?: string;
  priority: NotificationPriority;
  createdAt: string;
}

/**
 * Notification list response with pagination
 */
export interface NotificationList {
  items: Notification[];
  nextToken?: string;
  unreadCount: number;
}

/**
 * Parameters for listing notifications
 */
export interface ListNotificationsInput {
  limit?: number;
  nextToken?: string;
  unreadOnly?: boolean;
}

// ============================================================================
// PREFERENCE INTERFACES
// ============================================================================

/**
 * Notification channel settings
 */
export interface NotificationChannels {
  email: boolean;
  inApp: boolean;
  sms: boolean;
}

/**
 * Granular notification type preferences
 */
export interface NotificationTypes {
  registrations: boolean;
  waitlist: boolean;
  reminders: boolean;
  eventUpdates: boolean;
  marketing: boolean;
}

/**
 * Do Not Disturb settings
 */
export interface DoNotDisturb {
  enabled: boolean;
  startTime: string;  // "22:00"
  endTime: string;    // "08:00"
}

/**
 * Batch notification settings
 */
export interface BatchSettings {
  enabled: boolean;
  intervalMinutes: number;
}

/**
 * Notification frequency settings
 */
export interface NotificationFrequency {
  digestEnabled: boolean;
  digestFrequency: string;  // "DAILY" | "WEEKLY"
  batchNotifications: BatchSettings;
}

/**
 * Complete notification preferences
 */
export interface NotificationPreferences {
  userId: string;
  channels: NotificationChannels;
  types: NotificationTypes;
  doNotDisturb: DoNotDisturb;
  frequency: NotificationFrequency;
  createdAt: string;
  updatedAt: string;
}

/**
 * Input for updating preferences
 */
export interface UpdatePreferencesInput {
  channels?: Partial<NotificationChannels>;
  types?: Partial<NotificationTypes>;
  doNotDisturb?: Partial<DoNotDisturb>;
  frequency?: Partial<NotificationFrequency>;
}

// ============================================================================
// UI STATE TYPES
// ============================================================================

/**
 * Notification bell state
 */
export interface NotificationBellState {
  isOpen: boolean;
  unreadCount: number;
  notifications: Notification[];
  loading: boolean;
  error?: string;
}

/**
 * Toast notification for real-time alerts
 */
export interface ToastNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  variant: 'default' | 'success' | 'warning' | 'error';
  duration?: number;
  actionLabel?: string;
  actionUrl?: string;
}

/**
 * Notification filter options
 */
export interface NotificationFilter {
  type?: NotificationType;
  read?: boolean;
  priority?: NotificationPriority;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

// ============================================================================
// SUBSCRIPTION TYPES
// ============================================================================

/**
 * Subscription event for new notifications
 */
export interface NotificationCreatedEvent {
  onNotificationCreated: Notification;
}

/**
 * Subscription event for notification read status change
 */
export interface NotificationReadEvent {
  onNotificationRead: Notification;
}

// ============================================================================
// HELPER TYPES
// ============================================================================

/**
 * Notification icon mapping
 */
export type NotificationIcon = {
  [key in NotificationType]: string;
};

/**
 * Notification color mapping for UI
 */
export type NotificationColor = {
  [key in NotificationType]: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
};

/**
 * Notification metadata by type
 */
export interface RegistrationMetadata {
  eventId: string;
  eventTitle: string;
  registrationId: string;
  qrCodeUrl?: string;
}

export interface WaitlistMetadata {
  eventId: string;
  eventTitle: string;
  position: number;
}

export interface EventUpdateMetadata {
  eventId: string;
  eventTitle: string;
  changes: string[];
}

export interface ReminderMetadata {
  eventId: string;
  eventTitle: string;
  hoursUntil: number;
}

// ============================================================================
// DEFAULT VALUES
// ============================================================================

/**
 * Default notification preferences for new users
 */
export const DEFAULT_NOTIFICATION_PREFERENCES: Omit<NotificationPreferences, 'userId' | 'createdAt' | 'updatedAt'> = {
  channels: {
    email: true,
    inApp: true,
    sms: false,
  },
  types: {
    registrations: true,
    waitlist: true,
    reminders: true,
    eventUpdates: true,
    marketing: false,
  },
  doNotDisturb: {
    enabled: true,
    startTime: '22:00',
    endTime: '08:00',
  },
  frequency: {
    digestEnabled: false,
    digestFrequency: 'DAILY',
    batchNotifications: {
      enabled: false,
      intervalMinutes: 60,
    },
  },
};

/**
 * Notification icon configuration
 */
export const NOTIFICATION_ICONS: NotificationIcon = {
  [NotificationType.REGISTRATION_CONFIRMED]: 'check-circle',
  [NotificationType.WAITLIST_ADDED]: 'clock',
  [NotificationType.WAITLIST_PROMOTED]: 'arrow-up-circle',
  [NotificationType.REGISTRATION_CANCELLED]: 'x-circle',
  [NotificationType.EVENT_REMINDER_24H]: 'bell',
  [NotificationType.EVENT_REMINDER_1H]: 'bell-ring',
  [NotificationType.EVENT_UPDATED]: 'info',
  [NotificationType.EVENT_CANCELLED]: 'alert-triangle',
};

/**
 * Notification color configuration
 */
export const NOTIFICATION_COLORS: NotificationColor = {
  [NotificationType.REGISTRATION_CONFIRMED]: 'green',
  [NotificationType.WAITLIST_ADDED]: 'blue',
  [NotificationType.WAITLIST_PROMOTED]: 'purple',
  [NotificationType.REGISTRATION_CANCELLED]: 'red',
  [NotificationType.EVENT_REMINDER_24H]: 'yellow',
  [NotificationType.EVENT_REMINDER_1H]: 'yellow',
  [NotificationType.EVENT_UPDATED]: 'blue',
  [NotificationType.EVENT_CANCELLED]: 'red',
};
