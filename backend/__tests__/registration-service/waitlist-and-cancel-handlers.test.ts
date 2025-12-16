import { EventBridgeEvent } from 'aws-lambda';

// This env var is required by cognito.utils
process.env.COGNITO_USER_POOL_ID = 'test-pool-id';

// Shared EventBridge + Dynamo mocks
const docSendMock = jest.fn();
const ebSendMock = jest.fn();
const dynamoClientSendMock = jest.fn();

// MOCK all external dependencies

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: docSendMock }) },
  GetCommand: jest.fn(),
  UpdateCommand: jest.fn(),
  DeleteCommand: jest.fn(),
  PutCommand: jest.fn(),
  QueryCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn().mockImplementation(() => ({ send: dynamoClientSendMock })),
  UpdateItemCommand: jest.fn(),
}));

jest.mock('@aws-sdk/util-dynamodb', () => ({
  marshall: jest.fn((obj) => obj),
  unmarshall: jest.fn((obj) => obj),
}));

jest.mock('@aws-sdk/client-eventbridge', () => ({
  EventBridgeClient: jest.fn().mockImplementation(() => ({ send: ebSendMock })),
  PutEventsCommand: jest.fn(),
}));

// This mock is critical to prevent the dynamic import error in the Cognito utility
jest.mock('../../shared/utils/cognito.utils', () => ({
  getCognitoUserEmail: jest.fn().mockResolvedValue('test@example.com'),
}));

jest.mock('../../shared/types/appsync.types', () => ({
  getUserIdFromIdentity: jest.fn((identity: any) => identity?.sub),
}));

jest.mock('../../services/registrations/business-logic/waitlist-manager', () => ({
  promoteFromWaitlist: jest.fn().mockResolvedValue(undefined),
  removeFromWaitlist: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../services/registrations/business-logic/capacity-check', () => ({
  atomicIncrementRegistered: jest.fn().mockResolvedValue(0),
  atomicIncrementWaitlist: jest.fn().mockResolvedValue(0),
}));

jest.mock('../../services/registrations/business-logic/rate-limiter', () => ({
  checkRateLimit: jest.fn().mockResolvedValue({
    allowed: true,
    remainingAttempts: 5,
    resetAt: new Date(Date.now() + 300000).toISOString(),
  }),
}));

jest.mock('../../services/registrations/handlers/helpers', () => ({
  toGraphQLRegistration: (item: any) => item,
}));

import { handler as cancelHandler } from '../../services/registrations/handlers/cancel';
import { handler as acceptPromotionHandler } from '../../services/registrations/handlers/acceptPromotion';
import { handler as declinePromotionHandler } from '../../services/registrations/handlers/declinePromotion';
import { handler as promoteWaitlistEventHandler } from '../../services/registrations/handlers/promote-waitlist';
import { RegistrationStatus } from '../../shared/types/registration.types';

describe('cancel.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
    dynamoClientSendMock.mockClear();
  });

  function makeAppSyncEvent(registrationId: string) {
    return {
      arguments: { registrationId },
      identity: { sub: 'user-1', claims: {} },
    } as any;
  }

  test('cancels REGISTERED registration and emits event', async () => {
    docSendMock
      .mockResolvedValueOnce({
        Item: {
          id: 'reg-1',
          userId: 'user-1',
          eventId: 'event-1',
          eventTitle: 'Test Event',
          status: RegistrationStatus.REGISTERED,
        },
      })
      .mockResolvedValueOnce({
        Item: {
          status: 'PUBLISHED',
          startDateTime: new Date(Date.now() + 3600000).toISOString(),
          endDateTime: new Date(Date.now() + 7200000).toISOString(), // Added endDateTime
        },
      });

    const result = await cancelHandler(makeAppSyncEvent('reg-1'), { awsRequestId: 'req-1' } as any);

    expect(result.status).toBe(RegistrationStatus.CANCELLED);
    expect(ebSendMock).toHaveBeenCalled();
  });

  test('cancelling WAITLISTED registration removes from waitlist', async () => {
    const { removeFromWaitlist } = require('../../services/registrations/business-logic/waitlist-manager');

    docSendMock
      .mockResolvedValueOnce({
        Item: {
          id: 'reg-2',
          userId: 'user-1',
          eventId: 'event-1',
          status: RegistrationStatus.WAITLISTED,
          waitlistPosition: 2,
        },
      })
      .mockResolvedValueOnce({
        Item: {
          status: 'PUBLISHED',
          startDateTime: new Date(Date.now() + 3600000).toISOString(),
          endDateTime: new Date(Date.now() + 7200000).toISOString(), // Added endDateTime
        },
      });

    const result = await cancelHandler(makeAppSyncEvent('reg-2'), { awsRequestId: 'req-1' } as any);

    expect(result.status).toBe(RegistrationStatus.CANCELLED);
    expect(removeFromWaitlist).toHaveBeenCalledWith('reg-2', 'event-1', 'user-1', 2);
  });

  test('throws error if event is in the past', async () => {
    docSendMock
      .mockResolvedValueOnce({
        Item: {
          id: 'reg-3',
          userId: 'user-1',
          eventId: 'event-1',
          status: RegistrationStatus.REGISTERED,
        },
      })
      .mockResolvedValueOnce({
        Item: {
          startDateTime: new Date(Date.now() - 7200000).toISOString(),
          endDateTime: new Date(Date.now() - 3600000).toISOString()
        },
      });

    await expect(
      cancelHandler(makeAppSyncEvent('reg-3'), { awsRequestId: 'req-1' } as any)
    ).rejects.toThrow(/Cannot cancel registration for past event/);
  });
});

describe('acceptPromotion.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
    dynamoClientSendMock.mockClear();
  });

  test('accepts promotion when status is PROMOTION_PENDING and not expired', async () => {
    docSendMock.mockResolvedValueOnce({
      Item: {
        id: 'reg-4',
        userId: 'user-1',
        eventId: 'event-1',
        status: RegistrationStatus.PROMOTION_PENDING, // CORRECTED STATUS
        promotionDeadline: new Date(Date.now() + 3600000).toISOString(),
      },
    });

    dynamoClientSendMock.mockResolvedValueOnce({});

    const event = {
      arguments: { id: 'reg-4' },
      identity: { sub: 'user-1' },
    } as any;

    const result = await acceptPromotionHandler(event, {} as any);

    expect(result.status).toBe(RegistrationStatus.REGISTERED);
    expect(ebSendMock).toHaveBeenCalled();
  });

  test('throws error if promotion deadline expired', async () => {
    docSendMock.mockResolvedValueOnce({
      Item: {
        id: 'reg-5',
        userId: 'user-1', // CORRECTED to match identity
        eventId: 'event-1',
        status: RegistrationStatus.PROMOTION_PENDING,
        promotionDeadline: new Date(Date.now() - 3600000).toISOString(),
      },
    });

    const event = {
      arguments: { registrationId: 'reg-5' },
      identity: { sub: 'user-1' }, // Matches userId now
    } as any;

    await expect(acceptPromotionHandler(event, {} as any)).rejects.toThrow(/Promotion deadline has passed/);
  });
});

describe('declinePromotion.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
    dynamoClientSendMock.mockClear();
  });

  test('declines promotion and triggers promoteFromWaitlist', async () => {
    const { promoteFromWaitlist } = require('../../services/registrations/business-logic/waitlist-manager');

    docSendMock.mockResolvedValueOnce({
      Item: {
        id: 'reg-6',
        userId: 'user-1',
        eventId: 'event-1',
        status: RegistrationStatus.PROMOTION_PENDING, // CORRECTED STATUS
        promotionDeadline: new Date(Date.now() + 3600000).toISOString(),
      },
    });

    dynamoClientSendMock.mockResolvedValueOnce({});

    const event = {
      arguments: { id: 'reg-6' },
      identity: { sub: 'user-1' },
    } as any;

    const result = await declinePromotionHandler(event, {} as any);

    expect(result.status).toBe(RegistrationStatus.CANCELLED);
    expect(promoteFromWaitlist).toHaveBeenCalledWith('event-1');
  });
});

describe('promote-waitlist EventBridge handler', () => {
  beforeEach(() => jest.clearAllMocks());

  test('invokes promoteFromWaitlist and returns 200', async () => {
    const { promoteFromWaitlist } = require('../../services/registrations/business-logic/waitlist-manager');

    const event: EventBridgeEvent<'RegistrationCancelled', any> = {
      'detail-type': 'RegistrationCancelled',
      source: 'test',
      id: 'evt-1',
      account: '123',
      region: 'us-east-1',
      'detail': { eventId: 'event-1' },
      resources: [],
      time: new Date().toISOString(),
      version: '0',
    };

    const response = await promoteWaitlistEventHandler(event);

    expect(promoteFromWaitlist).toHaveBeenCalledWith('event-1');
    expect(response.statusCode).toBe(200);
  });

  test('returns 500 on error', async () => {
    const { promoteFromWaitlist } = require('../../services/registrations/business-logic/waitlist-manager');
    (promoteFromWaitlist as jest.Mock).mockRejectedValueOnce(new Error('boom'));

    const event: EventBridgeEvent<'RegistrationCancelled', any> = {
      'detail-type': 'RegistrationCancelled',
      source: 'test',
      id: 'evt-2',
      account: '123',
      region: 'us-east-1',
      detail: { eventId: 'event-1' },
      resources: [],
      time: new Date().toISOString(),
      version: '0',
    };

    const response = await promoteWaitlistEventHandler(event);
    expect(response.statusCode).toBe(500);
  });
});
