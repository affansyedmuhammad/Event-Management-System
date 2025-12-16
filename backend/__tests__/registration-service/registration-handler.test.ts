import { AppSyncResolverEvent, Context } from 'aws-lambda';

// ---- AWS mocks shared in this file ----
const docSendMock = jest.fn();
const ebSendMock = jest.fn();

// LibDynamo mock
jest.mock('@aws-sdk/lib-dynamodb', () => {
  return {
    DynamoDBDocumentClient: {
      from: () => ({ send: docSendMock }),
    },
    GetCommand: jest.fn(),
    PutCommand: jest.fn(),
    QueryCommand: jest.fn(),
  };
});

// EventBridge mock
jest.mock('@aws-sdk/client-eventbridge', () => {
  return {
    EventBridgeClient: jest.fn().mockImplementation(() => ({
      send: ebSendMock,
    })),
    PutEventsCommand: jest.fn(),
  };
});

// nanoid mock (stable ID)
jest.mock('nanoid', () => ({
  nanoid: () => 'mockedRegistrationId',
}));

// Cognito utils
jest.mock('../../shared/utils/cognito.utils', () => ({
  getCognitoUserEmail: jest.fn().mockResolvedValue('user@example.com'),
  getCognitoUserDetails: jest.fn(),
}));

// AppSync identity helper
jest.mock('../../shared/types/appsync.types', () => ({
  getUserIdFromIdentity: jest.fn((identity: any) => identity?.sub),
}));

// Business logic
jest.mock('../../services/registrations/business-logic/rate-limiter', () => ({
  checkRateLimit: jest.fn().mockResolvedValue({
    allowed: true,
    remainingAttempts: 4,
    resetAt: new Date(Date.now() + 60000).toISOString(),
  }),
}));

jest.mock('../../services/registrations/business-logic/capacity-check', () => ({
  checkEventCapacity: jest.fn().mockResolvedValue({
    hasCapacity: true,
    availableSlots: 10,
    totalCapacity: 100,
    registeredCount: 90,
  }),
  isUserRegistered: jest.fn().mockResolvedValue(false),
  atomicIncrementRegistered: jest.fn().mockResolvedValue(91),
  getNextWaitlistPosition: jest.fn().mockResolvedValue(1),
}));

jest.mock('../../services/registrations/business-logic/qr-generator', () => ({
  generateQRCode: jest.fn().mockResolvedValue({
    qrCode: 'data:image/png;base64,QRDATA',
    qrCodeData: '{"mock":"qr"}',
  }),
}));

jest.mock('../../services/registrations/business-logic/waitlist-manager', () => ({
  addToWaitlist: jest.fn().mockResolvedValue({}),
}));

// helpers mapper
jest.mock('../../services/registrations/handlers/helpers', () => ({
  toGraphQLRegistration: (item: any) => ({
    id: item.id,
    eventId: item.eventId,
    userId: item.userId,
    status: item.status,
    qrCode: item.qrCode || null,
    waitlistPosition: item.waitlistPosition ?? null,
  }),
}));

// ---- Import handler under test ----
import { handler as registerHandler } from '../../services/registrations/handlers/register';
import { RegistrationStatus } from '../../shared/types/registration.types';

const baseEvent = (overrides: Partial<any> = {}): AppSyncResolverEvent<any> =>
  ({
    arguments: {
      eventId: 'event-1',
      ...overrides.arguments,
    },
    identity: {
      sub: 'user-1',
      claims: {
        email: 'user@example.com',
        name: 'Test User',
      },
    },
  } as any);

const baseContext: Context = {
  awsRequestId: 'req-123',
} as any;

describe('register.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
  });

  test('successfully registers when event has capacity', async () => {
    // Mock: event metadata lookup
    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'EVENT#event-1',
        SK: 'METADATA',
        title: 'Test Event',
        status: 'PUBLISHED',
        startDateTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour in future
        capacity: 100,
        registeredCount: 90,
      },
    });

    const result = await registerHandler(baseEvent(), baseContext);

    expect(result).toEqual({
      id: 'reg_mockedRegistrationId',
      eventId: 'event-1',
      userId: 'user-1',
      status: RegistrationStatus.REGISTERED,
      qrCode: 'data:image/png;base64,QRDATA',
      waitlistPosition: null,
    });

    // Should write user registration, event registration, and publish event
    expect(docSendMock).toHaveBeenCalled();
    expect(ebSendMock).toHaveBeenCalled();
  });

  test('adds user to waitlist when event is full', async () => {
    const { checkEventCapacity, getNextWaitlistPosition } = require('../../services/registrations/business-logic/capacity-check');
    (checkEventCapacity as jest.Mock).mockResolvedValueOnce({
      hasCapacity: false,
      availableSlots: 0,
      totalCapacity: 100,
      registeredCount: 100,
    });
    (getNextWaitlistPosition as jest.Mock).mockResolvedValueOnce(3);

    // Mock: event metadata lookup
    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'EVENT#event-1',
        SK: 'METADATA',
        title: 'Test Event',
        status: 'PUBLISHED',
        startDateTime: new Date(Date.now() + 3600000).toISOString(),
        capacity: 100,
        registeredCount: 100,
      },
    });

    const result = await registerHandler(baseEvent(), baseContext);

    expect(result.status).toBe(RegistrationStatus.WAITLISTED);
    expect(result.waitlistPosition).toBe(3);
    expect(result.qrCode).toBeNull(); // waitlist registrations do not have QR
  });

  test('throws AUTHORIZATION_ERROR when user is not authenticated', async () => {
    const { getUserIdFromIdentity } = require('../../shared/types/appsync.types');
    (getUserIdFromIdentity as jest.Mock).mockReturnValueOnce(null);

    await expect(
      registerHandler(baseEvent(), baseContext)
    ).rejects.toThrow(/AUTHORIZATION_ERROR/);
  });

  test('throws BUSINESS_RULE_ERROR when event already started', async () => {
    // Mock: event metadata lookup - event in the past
    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'EVENT#event-1',
        SK: 'METADATA',
        title: 'Past Event',
        status: 'PUBLISHED',
        startDateTime: new Date(Date.now() - 3600000).toISOString(), // past
      },
    });

    await expect(
      registerHandler(baseEvent(), baseContext)
    ).rejects.toThrow(/Cannot register for past event/);
  });

  test('rate limit error is surfaced as RATE_LIMIT_ERROR', async () => {
    const { checkRateLimit } = require('../../services/registrations/business-logic/rate-limiter');
    (checkRateLimit as jest.Mock).mockResolvedValueOnce({
      allowed: false,
      remainingAttempts: 0,
      resetAt: '2099-01-01T00:00:00.000Z',
    });

    await expect(
      registerHandler(baseEvent(), baseContext)
    ).rejects.toThrow(/RATE_LIMIT_ERROR/);
  });

  test('idempotency key returns cached registration if present', async () => {
    docSendMock.mockReset();

    const registrationId = 'reg_cached';

    // 1st GetCommand: idempotency record exists
    docSendMock
      .mockResolvedValueOnce({
        Item: {
          PK: 'IDEMPOTENCY#idem-123',
          SK: 'METADATA',
          registrationId,
        },
      })
      // 2nd GetCommand: existing registration
      .mockResolvedValueOnce({
        Item: {
          PK: 'USER#user-1',
          SK: `REGISTRATION#${registrationId}`,
          id: registrationId,
          eventId: 'event-1',
          userId: 'user-1',
          status: RegistrationStatus.REGISTERED,
        },
      });

    const event = baseEvent({ arguments: { eventId: 'event-1', idempotencyKey: 'idem-123' } });
    const result = await registerHandler(event, baseContext);

    expect(result.id).toBe(registrationId);
    expect(docSendMock).toHaveBeenCalledTimes(2);
  });

  test('throws error when event is cancelled', async () => {
    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'EVENT#event-1',
        SK: 'METADATA',
        title: 'Cancelled Event',
        status: 'CANCELLED',
        startDateTime: new Date(Date.now() + 3600000).toISOString(),
      },
    });

    await expect(
      registerHandler(baseEvent(), baseContext)
    ).rejects.toThrow(/cancelled event/);
  });

  test('throws error when user is already registered', async () => {
    const { isUserRegistered } = require('../../services/registrations/business-logic/capacity-check');
    (isUserRegistered as jest.Mock).mockResolvedValueOnce(true);

    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'EVENT#event-1',
        SK: 'METADATA',
        title: 'Test Event',
        status: 'PUBLISHED',
        startDateTime: new Date(Date.now() + 3600000).toISOString(),
      },
    });

    await expect(
      registerHandler(baseEvent(), baseContext)
    ).rejects.toThrow(/already registered/);
  });
});
