# Terrapin Events Management System
## Backend Services

**Version:** 1.0  
**Runtime:** Node.js 20.x  
**Framework:** Serverless Framework  
**Language:** TypeScript

---

## Directory Structure

```
backend/
├── infrastructure/          # AWS infrastructure definitions
│   ├── dynamodb.yml        # DynamoDB table configuration
│   ├── cognito.yml         # Cognito User Pool setup
│   ├── appsync.yml         # AppSync API configuration
│   ├── eventbridge.yml     # EventBridge event bus
│   ├── sqs.yml             # SQS queues for notifications
│   └── ses.yml             # SES email configuration
├── services/               # Microservices
│   ├── events/            # Event management service
│   ├── registrations/     # Registration & waitlist service
│   ├── search/            # Search & discovery service
│   ├── notifications/     # Notification service (email, in-app)
│   ├── admin/             # Admin dashboard service
│   ├── auth-triggers/     # Cognito triggers
│   └── users/             # User profile service
├── shared/                # Shared utilities
│   ├── types/             # TypeScript type definitions
│   ├── utils/             # Utility functions
│   ├── constants/         # Constants and enums
│   └── validators/        # Input validation schemas
├── layers/                # Lambda layers
│   └── common/            # Common dependencies layer
├── __tests__/             # Tests
│   ├── unit/             # Unit tests
│   ├── integration/      # Integration tests
│   └── fixtures/         # Test data
├── serverless.yml        # Main Serverless config
├── package.json          # Dependencies
└── tsconfig.json         # TypeScript configuration
```

---

## Services

### Events Service
Manages event lifecycle (CRUD operations, publishing, conflict detection).

**Endpoints:**
- `createEvent` - Create new event
- `updateEvent` - Update existing event
- `deleteEvent` - Cancel event
- `publishEvent` - Publish draft event
- `getEvent` - Retrieve single event
- `listEvents` - List events with pagination

**Key Features:**
- Venue conflict detection
- Event status workflow
- Optimistic locking
- EventBridge integration

---

### Registrations Service
Handles event registration, waitlist management, and check-ins.

**Endpoints:**
- `register` - Register for event or join waitlist
- `cancel` - Cancel registration
- `checkIn` - QR code-based check-in
- `acceptPromotion` - Accept waitlist promotion
- `declinePromotion` - Decline promotion
- `listMyRegistrations` - User's registration history

**Key Features:**
- Atomic capacity management
- Waitlist auto-promotion (24h deadline)
- QR code generation
- Idempotency support

---

### Search Service
Provides search, filtering, and calendar aggregation.

**Endpoints:**
- `searchEvents` - Full-text search with ranking
- `getCalendarEvents` - Date-range queries
- `getEventBySlug` - URL slug-based lookup

**Key Features:**
- Relevance scoring
- Faceted filtering
- Search term highlighting
- Caching layer

---

### Notifications Service
Multi-channel notification delivery (email, in-app).

**Endpoints:**
- `processNotification` - Orchestrate notification delivery
- `sendEmail` - SES email delivery
- `createInAppNotification` - In-app notification
- `listNotifications` - User notification feed
- `markAsRead` - Mark notification as read
- `getPreferences` - Get notification preferences
- `updatePreferences` - Update preferences

**Key Features:**
- Template-based emails
- Retry logic with exponential backoff
- Bounce/complaint handling
- User preferences

---

### Admin Service
Administrative functions for event approval and system management.

**Endpoints:**
- `getDashboardMetrics` - System-wide metrics
- `getApprovalQueue` - Pending events
- `approveEvent` - Approve event
- `rejectEvent` - Reject event
- `searchUsers` - User search
- `updateUserRole` - Role management
- `getAuditLogs` - Audit trail
- `generateReport` - Custom reports

**Key Features:**
- Role-based access control
- Audit logging
- Analytics and reporting
- User lifecycle management

---

## Development

### Prerequisites
- Node.js 20.x
- AWS CLI configured
- Serverless Framework: `npm install -g serverless`

### Setup

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your AWS credentials

# Deploy all services
npm run deploy:dev

# Deploy specific service
cd services/events
serverless deploy --stage dev
```

### Environment Variables

```bash
# .env
AWS_ACCOUNT_ID=067970015578
AWS_REGION=us-east-1
STAGE=dev
DYNAMODB_TABLE_NAME=terrapin-events-dynamodb-dev
COGNITO_USER_POOL_ID=us-east-1_s4tyhhMXx
EVENT_BUS_NAME=terrapin-events-lambdas-dev
SES_FROM_EMAIL=shangonade@gmail.com
APPSYNC_API_URL=https://uthe6gs26bcrbh2vueld5ga4ke.appsync-api.us-east-1.amazonaws.com/graphql
```

---

## Testing

### Run Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# With coverage
npm run test:coverage
```

### Test Structure

```
__tests__/
├── unit/
│   ├── events/
│   │   ├── createEvent.test.ts
│   │   └── updateEvent.test.ts
│   ├── registrations/
│   └── notifications/
├── integration/
│   ├── event-registration-flow.test.ts
│   └── waitlist-promotion.test.ts
└── fixtures/
    ├── events.json
    └── users.json
```

---

## Deployment

### Deploy All Services

```bash
# Deploy to dev
npm run deploy:dev

# Deploy to production
npm run deploy:prod
```

### Deploy Single Service

```bash
cd services/events
serverless deploy --stage dev --verbose
```

### Remove Deployment

```bash
serverless remove --stage dev
```

---

## Monitoring

### CloudWatch Logs

```bash
# View logs for a function
serverless logs --function createEvent --stage dev --tail

# View logs for specific time range
serverless logs --function createEvent --stage dev --startTime 1h
```

### Metrics

Key metrics to monitor:
- Lambda invocation count
- Lambda errors
- Lambda duration
- DynamoDB throttling
- SQS queue depth

---

## Shared Utilities

### Types
Common TypeScript types and interfaces used across services.

```typescript
import { Event, Registration, User } from '@/shared/types';
```

### Utils
Helper functions for common operations.

```typescript
import { generateId, formatDate, sendEvent } from '@/shared/utils';
```

### Validators
Input validation using Zod schemas.

```typescript
import { eventSchema, registrationSchema } from '@/shared/validators';
```

---

## Lambda Layers

### Common Layer
Shared dependencies across all Lambda functions.

**Includes:**
- AWS SDK v3
- Database utilities
- Logging utilities
- Error handling

**Usage:**
```yaml
# serverless.yml
functions:
  myFunction:
    layers:
      - arn:aws:lambda:us-east-1:067970015578:layer:tems-common-layer-dev:1
```

---

## Architecture Patterns

### Event-Driven Architecture
Services communicate via EventBridge events.

```typescript
// Publish event
await eventBridge.putEvents({
  Entries: [{
    Source: 'tems.registrations',
    DetailType: 'UserRegistered',
    Detail: JSON.stringify({ eventId, userId, registrationId })
  }]
});

// Subscribe to event (EventBridge Rule)
- eventPattern:
    source: [tems.registrations]
    detail-type: [UserRegistered]
```

### CQRS Pattern
Separate read and write operations.

```typescript
// Command (Write)
mutation CreateEvent → Lambda → DynamoDB → EventBridge

// Query (Read)
query GetEvent → Lambda → DynamoDB (or AppSync Direct Resolver)
```

---

## Database Access

### DynamoDB Single-Table Design

```typescript
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

// Get item
const { Item } = await docClient.get({
  TableName: process.env.DYNAMODB_TABLE_NAME,
  Key: { PK: `EVENT#${eventId}`, SK: 'METADATA' }
});

// Query with GSI
const { Items } = await docClient.query({
  TableName: process.env.DYNAMODB_TABLE_NAME,
  IndexName: 'GSI1',
  KeyConditionExpression: 'GSI1PK = :pk',
  ExpressionAttributeValues: { ':pk': 'EVENT#DATE' }
});
```

---

## Best Practices

### Error Handling

```typescript
try {
  // Business logic
} catch (error) {
  logger.error('Operation failed', { error, context });
  
  if (error instanceof ValidationError) {
    return formatError('VALIDATION_ERROR', error.message);
  }
  
  return formatError('INTERNAL_ERROR', 'Operation failed');
}
```

### Logging

```typescript
import { logger } from '@/shared/utils/logger';

logger.info('Event created', {
  eventId: event.id,
  userId: user.id,
  correlationId: context.requestId
});
```

### Idempotency

```typescript
// Use idempotency keys for critical operations
const idempotencyKey = `${userId}-${eventId}-${Date.now()}`;

// Store key in DynamoDB
await docClient.put({
  TableName: process.env.DYNAMODB_TABLE_NAME,
  Item: { PK: `IDEMPOTENCY#${idempotencyKey}`, ... },
  ConditionExpression: 'attribute_not_exists(PK)'
});
```

---

## Troubleshooting

### Common Issues

**Lambda Timeout:**
- Increase timeout in `serverless.yml`
- Optimize database queries
- Add indexes to DynamoDB

**DynamoDB Throttling:**
- Check capacity mode (on-demand vs. provisioned)
- Review access patterns
- Add caching layer

**EventBridge Delivery Failures:**
- Check event pattern matching
- Verify target Lambda permissions
- Review Dead Letter Queue

---

## Contributing

1. Create a feature branch
2. Write tests for new functionality
3. Ensure all tests pass: `npm test`
4. Run linter: `npm run lint`
5. Submit pull request

---

## Support

**Issues:** [GitHub Issues](https://github.com/your-org/terrapin-events/issues)  
**Documentation:** [/docs](/docs)  
**Email:** dev-team@tems.umd.edu

---

**Version:** 1.0  
**Last Updated:** December 6, 2025  
**Maintained By:** Backend Team
