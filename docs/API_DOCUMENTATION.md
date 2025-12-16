# TEMS API Documentation
## GraphQL API Reference

**Version:** 1.0  
**Last Updated:** December 6, 2025  
**API Endpoint:** `https://uthe6gs26bcrbh2vueld5ga4ke.appsync-api.us-east-1.amazonaws.com/graphql`

---

## Table of Contents

1. [Authentication](#authentication)
2. [Queries](#queries)
3. [Mutations](#mutations)
4. [Subscriptions](#subscriptions)
5. [Types](#types)
6. [Error Handling](#error-handling)
7. [Rate Limiting](#rate-limiting)
8. [Examples](#examples)

---

## Authentication

### Authorization Header

```
Authorization: Bearer <JWT_TOKEN>
```

### Obtaining JWT Token

Use AWS Cognito authentication:
```typescript
import { Auth } from '@aws-amplify/auth';

const { accessToken } = await Auth.currentSession();
// Use accessToken.jwtToken in Authorization header
```

### Required Scopes

- **Public**: Read published events
- **Authenticated**: Register for events, manage profile
- **Organizer**: Create and manage events
- **Admin**: Approve events, manage users

---

## Queries

### Events

#### `getEvent`
Retrieve a single event by ID.

**Arguments:**
- `id: ID!` - Event ID

**Returns:** `Event`

**Example:**
```graphql
query GetEvent {
  getEvent(id: "evt-123") {
    id
    title
    description
    startDateTime
    endDateTime
    location {
      building
      room
      address
    }
    capacity
    registeredCount
    availableSeats
    status
    organizerId
    category
    tags
  }
}
```

---

#### `listEvents`
List all published events with pagination and filters.

**Arguments:**
- `filter: EventFilterInput` - Filter criteria
- `limit: Int` - Max results (default: 20, max: 100)
- `nextToken: String` - Pagination token

**Returns:** `EventConnection`

**Example:**
```graphql
query ListEvents {
  listEvents(
    filter: {
      category: TECH
      startDateAfter: "2025-12-06T00:00:00Z"
      availableSeatsGt: 0
    }
    limit: 20
  ) {
    items {
      id
      title
      startDateTime
      location {
        building
      }
      availableSeats
    }
    nextToken
  }
}
```

---

#### `searchEvents`
Full-text search with relevance ranking.

**Arguments:**
- `query: String!` - Search query
- `filter: EventFilterInput` - Additional filters
- `limit: Int` - Max results

**Returns:** `[Event!]!`

**Example:**
```graphql
query SearchEvents {
  searchEvents(
    query: "machine learning workshop"
    filter: { category: TECH }
    limit: 10
  ) {
    id
    title
    description
    relevanceScore
    startDateTime
    availableSeats
  }
}
```

---

#### `getCalendarEvents`
Retrieve events for calendar view with date range.

**Arguments:**
- `startDate: AWSDateTime!` - Range start
- `endDate: AWSDateTime!` - Range end
- `filter: EventFilterInput` - Optional filters

**Returns:** `[Event!]!`

**Example:**
```graphql
query GetCalendarEvents {
  getCalendarEvents(
    startDate: "2025-12-01T00:00:00Z"
    endDate: "2025-12-31T23:59:59Z"
  ) {
    id
    title
    startDateTime
    endDateTime
    location {
      building
    }
    category
  }
}
```

---

### Registrations

#### `getMyRegistrations`
Get current user's registrations.

**Arguments:**
- `status: RegistrationStatus` - Filter by status
- `limit: Int`
- `nextToken: String`

**Returns:** `RegistrationConnection`

**Example:**
```graphql
query GetMyRegistrations {
  getMyRegistrations(status: CONFIRMED, limit: 20) {
    items {
      id
      eventId
      event {
        title
        startDateTime
        location {
          building
        }
      }
      qrCode
      status
      checkedInAt
    }
    nextToken
  }
}
```

---

#### `getRegistration`
Get a specific registration by ID.

**Arguments:**
- `id: ID!` - Registration ID

**Returns:** `Registration`

**Example:**
```graphql
query GetRegistration {
  getRegistration(id: "reg-123") {
    id
    userId
    eventId
    qrCode
    status
    waitlistPosition
    registeredAt
    checkedInAt
  }
}
```

---

#### `checkUserRegistration`
Check if user is registered for an event.

**Arguments:**
- `eventId: ID!` - Event ID

**Returns:** `Registration`

**Example:**
```graphql
query CheckUserRegistration {
  checkUserRegistration(eventId: "evt-123") {
    id
    status
    waitlistPosition
  }
}
```

---

### Notifications

#### `listNotifications`
Get user's notifications with pagination.

**Arguments:**
- `filter: NotificationFilterInput`
- `limit: Int`
- `nextToken: String`

**Returns:** `NotificationConnection`

**Example:**
```graphql
query ListNotifications {
  listNotifications(
    filter: { isRead: false }
    limit: 20
  ) {
    items {
      id
      type
      title
      message
      data
      isRead
      createdAt
    }
    nextToken
  }
}
```

---

#### `getUnreadNotificationCount`
Get count of unread notifications.

**Returns:** `Int!`

**Example:**
```graphql
query GetUnreadCount {
  getUnreadNotificationCount
}
```

---

#### `getNotificationPreferences`
Get user's notification preferences.

**Returns:** `NotificationPreferences`

**Example:**
```graphql
query GetNotificationPreferences {
  getNotificationPreferences {
    emailEnabled
    inAppEnabled
    registrationConfirmation
    waitlistUpdates
    eventReminders
    eventChanges
    marketingEmails
  }
}
```

---

### Admin Queries

#### `getDashboardMetrics`
Get system-wide metrics. **Requires: ADMIN role**

**Arguments:**
- `timeRange: TimeRange!` - Time period

**Returns:** `DashboardMetrics`

**Example:**
```graphql
query GetDashboardMetrics {
  getDashboardMetrics(timeRange: LAST_30_DAYS) {
    totalEvents
    totalUsers
    totalRegistrations
    activeEvents
    pendingApprovals
    categoryBreakdown {
      category
      count
    }
    registrationTrend {
      date
      count
    }
  }
}
```

---

#### `getApprovalQueue`
Get events pending approval. **Requires: ADMIN role**

**Arguments:**
- `limit: Int`
- `nextToken: String`

**Returns:** `EventConnection`

**Example:**
```graphql
query GetApprovalQueue {
  getApprovalQueue(limit: 20) {
    items {
      id
      title
      organizerId
      organizer {
        name
        email
      }
      submittedAt
      category
    }
    nextToken
  }
}
```

---

## Mutations

### Event Management

#### `createEvent`
Create a new event. **Requires: ORGANIZER or ADMIN role**

**Arguments:**
- `input: CreateEventInput!`

**Returns:** `Event`

**Example:**
```graphql
mutation CreateEvent {
  createEvent(input: {
    title: "Tech Talk: Serverless AWS"
    description: "Learn about serverless architectures on AWS"
    startDateTime: "2025-12-15T18:00:00Z"
    endDateTime: "2025-12-15T19:30:00Z"
    location: {
      building: "Iribe Center"
      room: "1200"
      address: "8125 Paint Branch Dr, College Park, MD 20742"
    }
    category: TECH
    capacity: 100
    tags: ["aws", "serverless", "tech"]
  }) {
    id
    title
    status
    createdAt
  }
}
```

---

#### `updateEvent`
Update an existing event. **Requires: Event owner or ADMIN role**

**Arguments:**
- `id: ID!`
- `input: UpdateEventInput!`

**Returns:** `Event`

**Example:**
```graphql
mutation UpdateEvent {
  updateEvent(
    id: "evt-123"
    input: {
      title: "Tech Talk: Advanced Serverless AWS"
      capacity: 150
    }
  ) {
    id
    title
    capacity
    updatedAt
  }
}
```

---

#### `publishEvent`
Publish a draft event. **Requires: Event owner or ADMIN role**

**Arguments:**
- `id: ID!`

**Returns:** `Event`

**Example:**
```graphql
mutation PublishEvent {
  publishEvent(id: "evt-123") {
    id
    status
    publishedAt
  }
}
```

---

#### `deleteEvent`
Cancel an event. **Requires: Event owner or ADMIN role**

**Arguments:**
- `id: ID!`
- `reason: String`

**Returns:** `Event`

**Example:**
```graphql
mutation DeleteEvent {
  deleteEvent(
    id: "evt-123"
    reason: "Venue no longer available"
  ) {
    id
    status
    cancelledAt
  }
}
```

---

### Registration Management

#### `registerForEvent`
Register for an event or join waitlist.

**Arguments:**
- `eventId: ID!`
- `idempotencyKey: String` - Prevent duplicate registrations

**Returns:** `Registration`

**Example:**
```graphql
mutation RegisterForEvent {
  registerForEvent(
    eventId: "evt-123"
    idempotencyKey: "user-456-evt-123-1733508000000"
  ) {
    id
    status
    qrCode
    waitlistPosition
    message
  }
}
```

---

#### `cancelRegistration`
Cancel a registration.

**Arguments:**
- `registrationId: ID!`

**Returns:** `Registration`

**Example:**
```graphql
mutation CancelRegistration {
  cancelRegistration(registrationId: "reg-123") {
    id
    status
    cancelledAt
  }
}
```

---

#### `acceptWaitlistPromotion`
Accept promotion from waitlist.

**Arguments:**
- `registrationId: ID!`

**Returns:** `Registration`

**Example:**
```graphql
mutation AcceptPromotion {
  acceptWaitlistPromotion(registrationId: "reg-123") {
    id
    status
    qrCode
    promotedAt
  }
}
```

---

#### `declineWaitlistPromotion`
Decline promotion from waitlist.

**Arguments:**
- `registrationId: ID!`

**Returns:** `Registration`

**Example:**
```graphql
mutation DeclinePromotion {
  declineWaitlistPromotion(registrationId: "reg-123") {
    id
    status
  }
}
```

---

#### `checkInAttendee`
Check in an attendee using QR code. **Requires: Event owner or ADMIN role**

**Arguments:**
- `qrCode: String!`
- `eventId: ID!`

**Returns:** `Registration`

**Example:**
```graphql
mutation CheckInAttendee {
  checkInAttendee(
    qrCode: "QR-REG-123-ABC"
    eventId: "evt-123"
  ) {
    id
    status
    checkedInAt
    attendee {
      name
      email
    }
  }
}
```

---

### Notification Management

#### `markNotificationAsRead`
Mark a notification as read.

**Arguments:**
- `id: ID!`

**Returns:** `Notification`

**Example:**
```graphql
mutation MarkAsRead {
  markNotificationAsRead(id: "notif-123") {
    id
    isRead
    readAt
  }
}
```

---

#### `markAllNotificationsAsRead`
Mark all notifications as read.

**Returns:** `Int!` - Count of updated notifications

**Example:**
```graphql
mutation MarkAllAsRead {
  markAllNotificationsAsRead
}
```

---

#### `updateNotificationPreferences`
Update notification preferences.

**Arguments:**
- `input: NotificationPreferencesInput!`

**Returns:** `NotificationPreferences`

**Example:**
```graphql
mutation UpdatePreferences {
  updateNotificationPreferences(input: {
    emailEnabled: true
    inAppEnabled: true
    registrationConfirmation: true
    waitlistUpdates: true
    eventReminders: true
    eventChanges: true
    marketingEmails: false
  }) {
    emailEnabled
    inAppEnabled
    updatedAt
  }
}
```

---

### Admin Mutations

#### `approveEvent`
Approve an event for publication. **Requires: ADMIN role**

**Arguments:**
- `id: ID!`
- `feedback: String`

**Returns:** `Event`

**Example:**
```graphql
mutation ApproveEvent {
  approveEvent(
    id: "evt-123"
    feedback: "Event approved. Great topic!"
  ) {
    id
    status
    approvedAt
  }
}
```

---

#### `rejectEvent`
Reject an event submission. **Requires: ADMIN role**

**Arguments:**
- `id: ID!`
- `reason: String!`

**Returns:** `Event`

**Example:**
```graphql
mutation RejectEvent {
  rejectEvent(
    id: "evt-123"
    reason: "Duplicate event. Please check existing listings."
  ) {
    id
    status
    rejectedAt
  }
}
```

---

#### `updateUserRole`
Update a user's role. **Requires: ADMIN role**

**Arguments:**
- `userId: ID!`
- `role: UserRole!`

**Returns:** `User`

**Example:**
```graphql
mutation UpdateUserRole {
  updateUserRole(
    userId: "user-456"
    role: ORGANIZER
  ) {
    id
    role
    updatedAt
  }
}
```

---

#### `suspendUser`
Suspend a user account. **Requires: ADMIN role**

**Arguments:**
- `userId: ID!`
- `reason: String!`

**Returns:** `User`

**Example:**
```graphql
mutation SuspendUser {
  suspendUser(
    userId: "user-456"
    reason: "Violation of community guidelines"
  ) {
    id
    status
    suspendedAt
  }
}
```

---

## Subscriptions

#### `onEventUpdated`
Subscribe to event updates.

**Arguments:**
- `eventId: ID` - Optional, subscribe to specific event

**Returns:** `Event`

**Example:**
```graphql
subscription OnEventUpdated {
  onEventUpdated(eventId: "evt-123") {
    id
    title
    availableSeats
    updatedAt
  }
}
```

---

#### `onNotificationReceived`
Subscribe to new notifications.

**Returns:** `Notification`

**Example:**
```graphql
subscription OnNotificationReceived {
  onNotificationReceived {
    id
    type
    title
    message
    createdAt
  }
}
```

---

## Types

### Event
```graphql
type Event {
  id: ID!
  title: String!
  description: String!
  slug: String!
  startDateTime: AWSDateTime!
  endDateTime: AWSDateTime!
  location: Location!
  category: EventCategory!
  tags: [String!]!
  capacity: Int!
  registeredCount: Int!
  waitlistCount: Int!
  availableSeats: Int!
  status: EventStatus!
  organizerId: ID!
  organizer: User
  imageUrl: String
  createdAt: AWSDateTime!
  updatedAt: AWSDateTime!
  publishedAt: AWSDateTime
  cancelledAt: AWSDateTime
}
```

### Registration
```graphql
type Registration {
  id: ID!
  userId: ID!
  eventId: ID!
  user: User
  event: Event
  status: RegistrationStatus!
  qrCode: String
  waitlistPosition: Int
  registeredAt: AWSDateTime!
  checkedInAt: AWSDateTime
  cancelledAt: AWSDateTime
  promotedAt: AWSDateTime
}
```

### Notification
```graphql
type Notification {
  id: ID!
  userId: ID!
  type: NotificationType!
  title: String!
  message: String!
  data: AWSJSON
  isRead: Boolean!
  createdAt: AWSDateTime!
  readAt: AWSDateTime
}
```

### Enums

```graphql
enum EventCategory {
  ACADEMIC
  SOCIAL
  SPORTS
  ARTS
  TECH
  CAREER
  OTHER
}

enum EventStatus {
  DRAFT
  PENDING_APPROVAL
  PUBLISHED
  CANCELLED
  COMPLETED
}

enum RegistrationStatus {
  CONFIRMED
  WAITLISTED
  CANCELLED
  CHECKED_IN
}

enum NotificationType {
  REGISTRATION_CONFIRMED
  WAITLIST_JOINED
  WAITLIST_PROMOTED
  REGISTRATION_CANCELLED
  EVENT_REMINDER
  EVENT_UPDATED
  EVENT_CANCELLED
}

enum UserRole {
  STUDENT
  ORGANIZER
  ADMIN
}
```

---

## Error Handling

### Error Response Format
```json
{
  "errors": [
    {
      "message": "Event not found",
      "extensions": {
        "code": "EVENT_NOT_FOUND",
        "eventId": "evt-123"
      }
    }
  ]
}
```

### Common Error Codes
- `UNAUTHORIZED`: Not authenticated
- `FORBIDDEN`: Insufficient permissions
- `EVENT_NOT_FOUND`: Event doesn't exist
- `EVENT_FULL`: No available seats
- `ALREADY_REGISTERED`: User already registered
- `VALIDATION_ERROR`: Input validation failed
- `CONFLICT`: Resource conflict (e.g., venue booking)
- `RATE_LIMIT_EXCEEDED`: Too many requests

---

## Rate Limiting

**Limits:**
- Anonymous: 100 requests/minute
- Authenticated: 1000 requests/minute
- Admin: 5000 requests/minute

**Headers:**
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 950
X-RateLimit-Reset: 1733509200
```

---

## Examples

### Complete Registration Flow

```typescript
// 1. Search for events
const events = await API.graphql({
  query: searchEvents,
  variables: {
    query: "tech talk",
    filter: { startDateAfter: new Date().toISOString() }
  }
});

// 2. Check if user is registered
const registration = await API.graphql({
  query: checkUserRegistration,
  variables: { eventId: "evt-123" }
});

// 3. Register if not already registered
if (!registration) {
  const newRegistration = await API.graphql({
    query: registerForEvent,
    variables: {
      eventId: "evt-123",
      idempotencyKey: `${userId}-${eventId}-${Date.now()}`
    }
  });
}

// 4. Get QR code
const myRegistrations = await API.graphql({
  query: getMyRegistrations,
  variables: { status: "CONFIRMED" }
});
```

---

**Document Version:** 1.0  
**Last Updated:** December 6, 2025
