/**
 * GraphQL operations for Notifications
 * Week 10 - Frontend Implementation
 */

// ==================== Fragments ====================

export const NOTIFICATION_FRAGMENT = /* GraphQL */ `
  fragment NotificationFields on Notification {
    notificationId
    userId
    type
    priority
    title
    message
    actionUrl
    read
    readAt
    createdAt
    data
  }
`;

export const NOTIFICATION_PREFERENCES_FRAGMENT = /* GraphQL */ `
  fragment NotificationPreferencesFields on NotificationPreferences {
    userId
    channels {
      email
      inApp
      sms
    }
    types {
      registrations
      waitlist
      reminders
      eventUpdates
      marketing
    }
    doNotDisturb {
      enabled
      startTime
      endTime
    }
    frequency {
      digestEnabled
      digestFrequency
      batchNotifications {
        enabled
        intervalMinutes
      }
    }
    unsubscribedAt
    updatedAt
  }
`;

// ==================== Queries ====================

export const LIST_NOTIFICATIONS = /* GraphQL */ `
  query ListNotifications(
    $limit: Int
    $nextToken: String
    $unreadOnly: Boolean
  ) {
    listNotifications(
      limit: $limit
      nextToken: $nextToken
      unreadOnly: $unreadOnly
    ) {
      notifications {
        ...NotificationFields
      }
      nextToken
      unreadCount
    }
  }
  ${NOTIFICATION_FRAGMENT}
`;

export const GET_UNREAD_COUNT = /* GraphQL */ `
  query GetUnreadCount {
    getUnreadCount
  }
`;

export const GET_NOTIFICATION_PREFERENCES = /* GraphQL */ `
  query GetNotificationPreferences {
    getNotificationPreferences {
      ...NotificationPreferencesFields
    }
  }
  ${NOTIFICATION_PREFERENCES_FRAGMENT}
`;

// ==================== Mutations ====================

export const MARK_NOTIFICATION_AS_READ = /* GraphQL */ `
  mutation MarkNotificationAsRead($notificationId: ID!) {
    markNotificationAsRead(notificationId: $notificationId) {
      ...NotificationFields
    }
  }
  ${NOTIFICATION_FRAGMENT}
`;

export const MARK_ALL_NOTIFICATIONS_AS_READ = /* GraphQL */ `
  mutation MarkAllNotificationsAsRead {
    markAllNotificationsAsRead
  }
`;

export const UPDATE_NOTIFICATION_PREFERENCES = /* GraphQL */ `
  mutation UpdateNotificationPreferences($preferences: UpdatePreferencesInput!) {
    updateNotificationPreferences(preferences: $preferences) {
      ...NotificationPreferencesFields
    }
  }
  ${NOTIFICATION_PREFERENCES_FRAGMENT}
`;

// ==================== Subscriptions ====================

export const ON_NOTIFICATION_CREATED = /* GraphQL */ `
  subscription OnNotificationCreated {
    onNotificationCreated {
      ...NotificationFields
    }
  }
  ${NOTIFICATION_FRAGMENT}
`;

export const ON_NOTIFICATION_READ = /* GraphQL */ `
  subscription OnNotificationRead {
    onNotificationRead {
      ...NotificationFields
    }
  }
  ${NOTIFICATION_FRAGMENT}
`;
