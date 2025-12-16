# TEMS Technical Manual
## System Architecture & Operations Guide

**Version:** 1.0  
**Last Updated:** December 6, 2025  
**Status:** Production

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Infrastructure](#infrastructure)
4. [Services & Components](#services--components)
5. [Deployment](#deployment)
6. [Monitoring & Operations](#monitoring--operations)
7. [Security](#security)
8. [Database Schema](#database-schema)
9. [Development Workflow](#development-workflow)
10. [Troubleshooting](#troubleshooting)

---

## System Overview

### Technology Stack

**Backend:**
- **Runtime**: Node.js 20.x
- **Framework**: Serverless Framework
- **Language**: TypeScript
- **API**: AWS AppSync (GraphQL)
- **Compute**: AWS Lambda
- **Database**: DynamoDB (single-table design)
- **Event Bus**: Amazon EventBridge
- **Storage**: Amazon S3
- **CDN**: Amazon CloudFront
- **Email**: Amazon SES
- **Authentication**: Amazon Cognito

**Frontend:**
- **Framework**: Next.js 14+
- **Language**: TypeScript
- **UI Library**: shadcn/ui + Tailwind CSS
- **State Management**: React Context + Hooks
- **Forms**: React Hook Form + Zod
- **Calendar**: React Big Calendar
- **HTTP Client**: GraphQL Code Generator + AWS Amplify

**DevOps:**
- **CI/CD**: GitHub Actions
- **Infrastructure as Code**: Serverless Framework
- **Monitoring**: CloudWatch
- **Logging**: CloudWatch Logs
- **Version Control**: Git + GitHub

### System Characteristics

- **Architecture Pattern**: Event-Driven Microservices
- **Design Pattern**: CQRS (Command Query Responsibility Segregation)
- **Data Pattern**: Single-Table Design
- **Deployment**: Multi-stage (dev, staging, prod)
- **Scalability**: Auto-scaling via Lambda
- **Availability**: Multi-AZ deployment
- **Performance**: <500ms API response time
- **Security**: IAM roles, encryption at rest/transit

---

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          Users                                   │
│              (Web Browser / Mobile Device)                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ HTTPS
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Amazon CloudFront                           │
│                    (CDN + SSL Termination)                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │
         ┌───────────────┴───────────────┐
         │                               │
         ▼                               ▼
┌──────────────────┐          ┌──────────────────────────┐
│   Frontend       │          │    Backend Services      │
│   (Next.js)      │          │                          │
│   - S3 + CF      │          │  AWS AppSync (GraphQL)   │
│   - SSR/Static   │          │         │                │
└──────────────────┘          │         │                │
                              │         ▼                │
                              │  ┌──────────────────┐    │
                              │  │ Lambda Functions │    │
                              │  │  (50+ handlers)  │    │
                              │  └────────┬─────────┘    │
                              │           │              │
                              │           ▼              │
                              │  ┌──────────────────┐    │
                              │  │   DynamoDB       │    │
                              │  │ (Single Table)   │    │
                              │  └──────────────────┘    │
                              │           │              │
                              │           ▼              │
                              │  ┌──────────────────┐    │
                              │  │  EventBridge     │    │
                              │  │  (Event Bus)     │    │
                              │  └────────┬─────────┘    │
                              │           │              │
                              │           ▼              │
                              │  ┌──────────────────┐    │
                              │  │  SES + SQS       │    │
                              │  │ (Notifications)  │    │
                              │  └──────────────────┘    │
                              └──────────────────────────┘
```

### Microservices Architecture

**Service Boundaries:**

1. **Events Service** (`/backend/services/events`)
   - Create, read, update, delete events
   - Publish/unpublish events
   - Event validation and conflict detection

2. **Registrations Service** (`/backend/services/registrations`)
   - Event registration management
   - Waitlist automation
   - Check-in functionality
   - Capacity management

3. **Search Service** (`/backend/services/search`)
   - Full-text event search
   - Advanced filtering
   - Calendar aggregation
   - Slug-based lookup

4. **Notifications Service** (`/backend/services/notifications`)
   - Email notifications (SES)
   - In-app notifications
   - Preference management
   - Delivery tracking

5. **Admin Service** (`/backend/services/admin`)
   - Event approval workflow
   - User management
   - Analytics and reporting
   - Audit logging

6. **Auth Service** (`/backend/services/auth-triggers`)
   - Post-confirmation hooks
   - User initialization
   - Profile creation

### Event-Driven Architecture

**EventBridge Event Flow:**

```
Domain Events:
- UserRegistered → Triggers: Send email, Create in-app notification
- UserWaitlisted → Triggers: Send waitlist confirmation
- WaitlistPromoted → Triggers: Send promotion email (24h deadline)
- RegistrationCancelled → Triggers: Promote waitlist, Send cancellation email
- EventPublished → Triggers: Notify interested users
- EventCancelled → Triggers: Notify all registrants
- EventUpdated → Triggers: Notify registrants if significant changes
```

### CQRS Pattern Implementation

**Command Path (Writes):**
```
GraphQL Mutation
  → Lambda Validation
  → Business Logic
  → DynamoDB Write
  → EventBridge Publish
  → Response
```

**Query Path (Reads):**
```
GraphQL Query
  → AppSync Direct Resolver (for simple queries)
  OR
  → Lambda Resolver (for complex aggregations)
  → DynamoDB Read
  → Response
```

---

## Infrastructure

### AWS Services Configuration

#### DynamoDB Table

**Table Name:** `terrapin-events-dynamodb-dev`  
**Billing Mode:** On-Demand  
**Encryption:** AWS Managed (AES-256)  
**Point-in-Time Recovery:** Enabled  
**TTL Attribute:** `ttl`

**Primary Key:**
- Partition Key (PK): String
- Sort Key (SK): String

**Global Secondary Indexes:**

1. **GSI1** - Date-based queries
   - PK: `GSI1PK` (e.g., `EVENT#DATE`)
   - SK: `GSI1SK` (e.g., `2025-12-06T10:00:00Z#evt-123`)
   - Projection: ALL

2. **GSI2** - Category queries
   - PK: `GSI2PK` (e.g., `EVENT#CATEGORY#TECH`)
   - SK: `GSI2SK` (e.g., `2025-12-06T10:00:00Z#evt-123`)
   - Projection: ALL

3. **GSI3** - Location queries
   - PK: `GSI3PK` (e.g., `EVENT#LOCATION#IRIBE`)
   - SK: `GSI3SK` (e.g., `ROOM#1200#evt-123`)
   - Projection: ALL

4. **GSI4** - Slug lookup
   - PK: `GSI4PK` (e.g., `EVENT#SLUG#tech-talk-aws`)
   - SK: `GSI4SK` (`METADATA`)
   - Projection: ALL

#### Lambda Functions

**Total Deployed:** 54 functions  
**Runtime:** Node.js 20.x  
**Memory:** 256MB - 1024MB (varies by function)  
**Timeout:** 15s - 60s (varies by function)  
**Environment:** dev, staging, prod

**Function Categories:**
- **Events**: 5 functions (create, update, delete, publish, list)
- **Registrations**: 8 functions (register, cancel, check-in, waitlist management)
- **Search**: 3 functions (search, calendar, slug lookup)
- **Notifications**: 10 functions (send email, in-app, preferences, tracking)
- **Admin**: 12 functions (approval, user management, analytics, reports)
- **Auth**: 2 functions (post-confirmation, user initialization)

#### Cognito User Pool

**Pool ID:** `us-east-1_s4tyhhMXx`  
**Region:** us-east-1  
**Domain:** `terrapin-events-auth-dev`

**Password Policy:**
- Minimum length: 12 characters
- Require uppercase: Yes
- Require lowercase: Yes
- Require numbers: Yes
- Require symbols: Yes

**MFA:** Optional (TOTP-based)

**Custom Attributes:**
- `custom:role` (Student, Organizer, Admin)
- `custom:studentId`
- `custom:department`

#### AppSync API

**API ID:** `uthe6gs26bcrbh2vueld5ga4ke`  
**Endpoint:** `https://uthe6gs26bcrbh2vueld5ga4ke.appsync-api.us-east-1.amazonaws.com/graphql`  
**Authentication:**
- API Key (development/testing)
- Amazon Cognito User Pools (production)

**Schema:** GraphQL with 40+ queries, 30+ mutations, 5+ subscriptions

#### EventBridge

**Event Bus Name:** `terrapin-events-lambdas-dev`  
**Rules:** 15+ event patterns  
**Targets:** Lambda functions, SQS queues

**Event Patterns:**
- `UserRegistered`
- `UserWaitlisted`
- `WaitlistPromoted`
- `RegistrationCancelled`
- `EventPublished`
- `EventCancelled`
- `EventUpdated`

#### SES Configuration

**Configuration Set:** `tems-email-tracking-dev`  
**From Email:** `shangonade@gmail.com`  
**Reply-To:** `shangonade@gmail.com`

**Tracking:**
- Open tracking: Enabled
- Click tracking: Enabled
- Bounce handling: SNS topic
- Complaint handling: SNS topic

#### SQS Queues

1. **Notification Retry Queue:** `tems-notification-retry-dev`
   - Visibility Timeout: 30s
   - Message Retention: 14 days
   - Dead Letter Queue: Yes

2. **Notification DLQ:** `tems-notification-dlq-dev`
   - Message Retention: 14 days
   - Alarms: Configured for message count

---

## Services & Components

### Backend Services

#### Events Service

**Handlers:**
- `createEvent`: Validates input, checks conflicts, creates event
- `updateEvent`: Updates event with version checking
- `deleteEvent`: Soft delete with notification to registrants
- `publishEvent`: Moves event from DRAFT to PUBLISHED
- `getEvent`: Retrieves single event by ID
- `listEvents`: Lists events with pagination

**Key Features:**
- Venue conflict detection
- Capacity validation
- Optimistic locking (version field)
- Event status workflow (DRAFT → PENDING → PUBLISHED)

#### Registrations Service

**Handlers:**
- `register`: Creates registration or adds to waitlist
- `cancel`: Cancels registration, promotes waitlist
- `checkUserRegistration`: Checks if user is registered
- `listMyRegistrations`: User's registration history
- `getEventCapacity`: Current capacity status
- `checkIn`: QR code-based check-in
- `acceptPromotion`: Accept waitlist promotion
- `declinePromotion`: Decline promotion, promote next
- `promoteWaitlist`: EventBridge trigger for auto-promotion

**Key Features:**
- Atomic capacity management
- Waitlist auto-promotion with 24h deadline
- QR code generation
- Idempotency keys for duplicate prevention

#### Search Service

**Handlers:**
- `searchEvents`: Full-text search with ranking
- `getCalendarEvents`: Date-range queries for calendar
- `getEventBySlug`: URL slug-based lookup

**Key Features:**
- Relevance scoring algorithm
- Faceted filtering
- Search term highlighting
- Caching layer for popular queries

#### Notifications Service

**Handlers:**
- `processNotification`: EventBridge trigger, orchestrates delivery
- `sendEmail`: SES integration for email delivery
- `createInAppNotification`: Creates in-app notification
- `listNotifications`: User's notification feed
- `markAsRead`: Marks notification as read
- `markAllAsRead`: Bulk mark as read
- `getUnreadCount`: Badge count for UI
- `getPreferences`: User notification preferences
- `updatePreferences`: Update preferences
- `handleBounce`: SES bounce handler
- `handleComplaint`: SES complaint handler
- `retryFailedNotification`: SQS trigger for retries

**Key Features:**
- Multi-channel delivery (email, in-app)
- User preference management
- Retry logic with exponential backoff
- Bounce and complaint tracking
- Template-based emails

#### Admin Service

**Handlers:**
- `getDashboardMetrics`: System-wide metrics
- `getApprovalQueue`: Pending events list
- `approveEvent`: Approve event for publication
- `rejectEvent`: Reject event with feedback
- `bulkApproveEvents`: Batch approval
- `forceCancelEvent`: Admin-initiated cancellation
- `searchUsers`: User search and filtering
- `getUserDetail`: Detailed user information
- `getUserActivity`: User activity logs
- `updateUserRole`: Change user role
- `suspendUser`: Suspend user account
- `activateUser`: Reactivate account
- `deleteUser`: Soft delete user
- `getAuditLogs`: System audit trail
- `getSystemHealth`: Health check metrics
- `generateReport`: Custom report generation

**Key Features:**
- Role-based access control
- Audit logging for all actions
- Analytics and reporting
- User lifecycle management

### Frontend Components

**Key Components:**
- `EventCard`: Event display card
- `EventCalendar`: React Big Calendar integration
- `EventFilters`: Advanced filter UI
- `RegistrationFlow`: Multi-step registration
- `NotificationBell`: Notification center
- `UserDashboard`: User's event dashboard
- `AdminPanel`: Admin dashboard
- `QRCodeDisplay`: Registration QR code

---

## Deployment

### Deployment Pipeline

**GitHub Actions Workflow:**

```yaml
name: Deploy to AWS
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - Checkout code
      - Setup Node.js
      - Install dependencies
      - Run tests
      - Deploy to dev (on develop branch)
      - Deploy to prod (on main branch)

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - Checkout code
      - Setup Node.js
      - Build Next.js app
      - Deploy to S3 + CloudFront
```

### Deployment Commands

**Backend Deployment:**
```bash
# Deploy all services to dev
cd backend
npm run deploy:dev

# Deploy specific service
cd backend/services/events
serverless deploy --stage dev

# Deploy with verbose logging
serverless deploy --stage dev --verbose
```

**Frontend Deployment:**
```bash
# Build and deploy frontend
cd frontend
npm run build
npm run deploy:dev

# Deploy to production
npm run deploy:prod
```

---

## Monitoring & Operations

### CloudWatch Metrics

**Key Metrics:**
- Lambda invocation count
- Lambda error count
- Lambda duration
- DynamoDB read/write capacity
- API Gateway 4xx/5xx errors
- SQS queue depth

**Alarms Configured:**
- High error rate (>5%)
- Long Lambda duration (>10s)
- DynamoDB throttling
- SQS DLQ message count

### Logging

**Log Groups:**
- `/aws/lambda/terrapin-events-*`
- `/aws/appsync/apis/*`

**Log Retention:** 30 days (dev), 90 days (prod)

**Structured Logging:**
```typescript
logger.info('Event created', {
  eventId: event.id,
  userId: user.id,
  timestamp: new Date().toISOString(),
  correlationId: context.requestId
});
```

---

## Security

### IAM Roles

**Lambda Execution Roles:**
- DynamoDB read/write permissions
- EventBridge PutEvents
- SES SendEmail
- CloudWatch Logs
- Secrets Manager read

**Least Privilege Principle:** Each Lambda has minimal required permissions

### Encryption

- **At Rest**: DynamoDB encryption with AWS managed keys
- **In Transit**: TLS 1.2+ for all API calls
- **Secrets**: Stored in AWS Secrets Manager

### Authentication & Authorization

**Cognito Integration:**
- JWT-based authentication
- Role-based access control
- MFA support

**API Authorization:**
```graphql
type Mutation {
  createEvent: Event @auth(requires: [ORGANIZER, ADMIN])
  deleteUser: User @auth(requires: [ADMIN])
}
```

---

## Database Schema

### Entity Types

**User:**
```
PK: USER#<userId>
SK: METADATA
```

**Event:**
```
PK: EVENT#<eventId>
SK: METADATA
```

**Registration:**
```
PK: USER#<userId>
SK: REGISTRATION#<eventId>#<registrationId>
```

**Notification:**
```
PK: USER#<userId>
SK: NOTIFICATION#<timestamp>#<notificationId>
```

**Audit Log:**
```
PK: AUDIT#<date>
SK: LOG#<timestamp>#<action>
```

### Access Patterns

1. Get user by ID: `PK = USER#<userId>, SK = METADATA`
2. Get event by ID: `PK = EVENT#<eventId>, SK = METADATA`
3. List events by date: `GSI1, PK = EVENT#DATE, SK begins_with 2025-12`
4. List events by category: `GSI2, PK = EVENT#CATEGORY#TECH`
5. Get event by slug: `GSI4, PK = EVENT#SLUG#<slug>`
6. Get user registrations: `PK = USER#<userId>, SK begins_with REGISTRATION#`

---

## Development Workflow

### Local Development

**Backend:**
```bash
# Install dependencies
cd backend
npm install

# Run tests
npm test

# Run specific service locally
cd services/events
serverless invoke local --function createEvent --path test-event.json
```

**Frontend:**
```bash
# Install dependencies
cd frontend
npm install

# Run dev server
npm run dev

# Open http://localhost:3000
```

### Testing

**Unit Tests:**
```bash
npm test
```

**Integration Tests:**
```bash
npm run test:integration
```

**E2E Tests:**
```bash
npm run test:e2e
```

### Code Quality

**Linting:**
```bash
npm run lint
npm run lint:fix
```

**Type Checking:**
```bash
npm run type-check
```

---

## Troubleshooting

### Common Issues

**Lambda Timeout:**
- Increase timeout in serverless.yml
- Optimize database queries
- Add caching layer

**DynamoDB Throttling:**
- Check capacity mode (on-demand vs. provisioned)
- Review access patterns
- Add caching with DAX

**High SES Bounce Rate:**
- Verify email addresses
- Check sender reputation
- Review email content for spam triggers

**EventBridge Delivery Failures:**
- Check event pattern matching
- Verify target Lambda permissions
- Review DLQ for failed events

---

**Document Version:** 1.0  
**Last Updated:** December 6, 2025  
**Maintained By:** DevOps Team
