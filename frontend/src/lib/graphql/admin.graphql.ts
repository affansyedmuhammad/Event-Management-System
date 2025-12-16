/**
 * Admin GraphQL Queries and Mutations
 * TEMS - Terrapin Events Management System
 * Week 12: Admin Frontend Implementation
 * 
 * UPDATED: November 24, 2025 - Aligned with backend schema
 */

// ============================================================================
// QUERIES
// ============================================================================

export const GET_DASHBOARD_METRICS = /* GraphQL */ `
  query GetDashboardMetrics {
    getDashboardMetrics {
      systemHealth {
        status
        uptime
        responseTime
        errorRate
        activeUsers
      }
      eventStats {
        totalEvents
        publishedEvents
        draftEvents
        pendingApproval
        completedEvents
        cancelledEvents
        averageCapacity
        averageAttendance
      }
      userStats {
        totalUsers
        activeUsers
        suspendedUsers
        organizersCount
        participantsCount
        adminsCount
        newUsersThisMonth
        newUsersThisWeek
      }
      registrationStats {
        totalRegistrations
        activeRegistrations
        waitlistedRegistrations
        attendedRegistrations
        cancelledRegistrations
        noShowRegistrations
        averageWaitlistTime
        conversionRate
      }
      topEvents {
        eventId
        title
        registrationCount
        attendanceRate
        category
        organizerName
      }
      recentActivity {
        timestamp
        type
        description
        userId
        userName
        metadata
      }
      trends {
        events {
          date
          value
          change
        }
        registrations {
          date
          value
          change
        }
        users {
          date
          value
          change
        }
      }
      lastUpdated
    }
  }
`;

export const SEARCH_USERS = /* GraphQL */ `
  query SearchUsers(
    $query: String
    $role: UserRole
    $status: UserStatus
    $limit: Int
    $nextToken: String
  ) {
    searchUsers(
      input: {
        query: $query
        role: $role
        status: $status
        limit: $limit
        nextToken: $nextToken
      }
    ) {
      users {
        userId
        email
        givenName
        familyName
        role
        status
        createdAt
        lastLoginAt
        registrationCount
        eventsOrganized
        eventsAttended
        waitlistCount
      }
      total
      nextToken
    }
  }
`;

export const GET_USER_DETAIL = /* GraphQL */ `
  query GetUserDetail($userId: ID!) {
    getUserDetail(userId: $userId) {
      userId
      email
      givenName
      familyName
      role
      status
      phoneNumber
      createdAt
      lastLoginAt
      registrationCount
      eventsOrganized
      eventsAttended
      waitlistCount
      activityLog {
        timestamp
        action
        details
        ipAddress
      }
    }
  }
`;

export const GET_USER_ACTIVITY = /* GraphQL */ `
  query GetUserActivity($userId: ID!) {
    getUserActivity(userId: $userId) {
      userId
      eventsOrganized
      eventsAttended
      activeRegistrations
      waitlistCount
      noShowCount
      lastActivity
    }
  }
`;

export const GET_APPROVAL_QUEUE = /* GraphQL */ `
  query GetApprovalQueue(
    $status: ApprovalStatus
    $priority: ApprovalPriority
    $limit: Int
    $nextToken: String
  ) {
    getApprovalQueue(
      input: {
        status: $status
        priority: $priority
        limit: $limit
        nextToken: $nextToken
      }
    ) {
      items {
        eventId
        event {
          id
          title
          description
          startDateTime
          endDateTime
          category
          capacity
          location {
            name
            building
            room
            address
          }
        }
        organizerId
        organizer {
          userId
          email
          givenName
          familyName
          role
          status
        }
        submittedAt
        reviewedAt
        reviewedBy
        reviewer {
          userId
          givenName
          familyName
        }
        status
        notes
        priority
      }
      total
      nextToken
    }
  }
`;

export const GET_AUDIT_LOGS = /* GraphQL */ `
  query GetAuditLogs(
    $startDate: AWSDateTime!
    $endDate: AWSDateTime!
    $action: AuditAction
    $userId: ID
    $resource: String
    $limit: Int
    $nextToken: String
  ) {
    getAuditLogs(
      input: {
        startDate: $startDate
        endDate: $endDate
        action: $action
        userId: $userId
        resource: $resource
        limit: $limit
        nextToken: $nextToken
      }
    ) {
      logs {
        auditId
        timestamp
        userId
        userName
        action
        resource
        resourceId
        details
        ipAddress
        userAgent
        status
      }
      total
      nextToken
    }
  }
`;

export const GET_SYSTEM_HEALTH = /* GraphQL */ `
  query GetSystemHealth {
    getSystemHealth {
      status
      uptime
      responseTime
      errorRate
      activeUsers
    }
  }
`;

// ============================================================================
// MUTATIONS
// ============================================================================

export const UPDATE_USER_ROLE = /* GraphQL */ `
  mutation UpdateUserRole($userId: ID!, $newRole: UserRole!, $reason: String) {
    updateUserRole(userId: $userId, newRole: $newRole, reason: $reason) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

export const SUSPEND_USER = /* GraphQL */ `
  mutation SuspendUser($userId: ID!, $reason: String!) {
    suspendUser(userId: $userId, reason: $reason) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

export const ACTIVATE_USER = /* GraphQL */ `
  mutation ActivateUser($userId: ID!, $reason: String) {
    activateUser(userId: $userId, reason: $reason) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

export const APPROVE_EVENT = /* GraphQL */ `
  mutation ApproveEvent($eventId: ID!, $notes: String) {
    approveEvent(eventId: $eventId, notes: $notes) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

export const REJECT_EVENT = /* GraphQL */ `
  mutation RejectEvent($eventId: ID!, $notes: String!) {
    rejectEvent(eventId: $eventId, notes: $notes) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

export const BULK_APPROVE_EVENTS = /* GraphQL */ `
  mutation BulkApproveEvents($eventIds: [ID!]!, $notes: String) {
    bulkApproveEvents(eventIds: $eventIds, notes: $notes) {
      successCount
      failureCount
      results {
        eventId
        success
        message
      }
    }
  }
`;

export const GENERATE_REPORT = /* GraphQL */ `
  mutation GenerateReport(
    $reportType: String!
    $startDate: AWSDateTime
    $endDate: AWSDateTime
    $filters: AWSJSON
  ) {
    generateReport(
      reportType: $reportType
      startDate: $startDate
      endDate: $endDate
      filters: $filters
    ) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

export const DELETE_USER = /* GraphQL */ `
  mutation DeleteUser($userId: ID!, $reason: String!) {
    deleteUser(userId: $userId, reason: $reason) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

export const FORCE_CANCEL_EVENT = /* GraphQL */ `
  mutation ForceCancelEvent($eventId: ID!, $reason: String!) {
    forceCancelEvent(eventId: $eventId, reason: $reason) {
      success
      data
      error {
        code
        message
        details
      }
    }
  }
`;

// ============================================================================
// SUBSCRIPTIONS (Optional - for real-time updates)
// ============================================================================

export const ON_ADMIN_ACTION = /* GraphQL */ `
  subscription OnAdminAction {
    onAdminAction {
      action
      userId
      timestamp
      details
    }
  }
`;

export const ON_APPROVAL_QUEUE_UPDATE = /* GraphQL */ `
  subscription OnApprovalQueueUpdate {
    onApprovalQueueUpdate {
      eventId
      status
      timestamp
    }
  }
`;
