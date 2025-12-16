const docSendMock = jest.fn();
const ebSendMock = jest.fn();
const sesSendMock = jest.fn();

// Dynamo & EventBridge & SES
jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: { from: () => ({ send: docSendMock }) },
  GetCommand: jest.fn(),
  QueryCommand: jest.fn(),
  UpdateCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-eventbridge', () => ({
  EventBridgeClient: jest.fn().mockImplementation(() => ({ send: ebSendMock })),
  PutEventsCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-ses', () => ({
  SESClient: jest.fn().mockImplementation(() => ({ send: sesSendMock })),
  SendEmailCommand: jest.fn(),
  SendRawEmailCommand: jest.fn(),
}));

jest.mock('../../shared/types/appsync.types', () => ({
  getUserIdFromIdentity: jest.fn((identity: any) => identity?.sub),
}));

// QR verifier
jest.mock('../../services/registrations/business-logic/qr-generator', () => ({
  verifyQRCode: jest.fn(),
}));

// Email service
jest.mock('../../services/registrations/business-logic/email-service', () => ({
  sendRegistrationEmail: jest.fn().mockResolvedValue(undefined),
}));

// Helpers
jest.mock('../../services/registrations/handlers/helpers', () => ({
  toGraphQLRegistration: (item: any) => ({
    id: item.id,
    eventId: item.eventId,
    userId: item.userId,
    status: item.status,
  }),
  toGraphQLRegistrations: (items: any[]) =>
    items.map((i) => ({
      id: i.id,
      eventId: i.eventId,
      userId: i.userId,
      status: i.status,
    })),
}));

import { handler as checkinHandler } from '../../services/registrations/handlers/checkin';
import { handler as getRegistrationHandler } from '../../services/registrations/handlers/getRegistration';
import { handler as checkUserRegistrationHandler } from '../../services/registrations/handlers/checkUserRegistration';
import { handler as listRegistrationsHandler } from '../../services/registrations/handlers/list';
import { handler as getEventCapacityHandler } from '../../services/registrations/handlers/getEventCapacity';
import { handler as emailHandler } from '../../services/registrations/handlers/email-handler';
import { RegistrationStatus } from '../../shared/types/registration.types';

describe('checkin.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    ebSendMock.mockReset();
    sesSendMock.mockReset();
  });

  test('checks in user when QR is valid and registration is eligible', async () => {
    const { verifyQRCode } = require('../../services/registrations/business-logic/qr-generator');
    (verifyQRCode as jest.Mock).mockReturnValue({
      isValid: true,
      data: {
        registrationId: 'reg-1',
        eventId: 'event-1',
        userId: 'user-1',
        timestamp: new Date().toISOString(),
        signature: 'sig',
      },
    });

    // First Get: registration
    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'USER#user-1',
        SK: 'REGISTRATION#reg-1',
        id: 'reg-1',
        userId: 'user-1',
        eventId: 'event-1',
        status: RegistrationStatus.REGISTERED,
      },
    });

    const event = {
      arguments: {
        input: {
          registrationId: 'reg-1',
          qrCodeData: '{"qr":"data"}',
        },
      },
      identity: { sub: 'checker-1' },
    } as any;

    const result = await checkinHandler(event, {} as any);

    expect(result.status).toBe(RegistrationStatus.ATTENDED);
  });

  test('throws error when QR is invalid', async () => {
    const { verifyQRCode } = require('../../services/registrations/business-logic/qr-generator');
    (verifyQRCode as jest.Mock).mockReturnValue({
      isValid: false,
      error: 'Invalid QR code signature',
    });

    const event = {
      arguments: {
        input: {
          registrationId: 'reg-1',
          qrCodeData: '{"qr":"invalid"}',
        },
      },
      identity: { sub: 'checker-1' },
    } as any;

    await expect(checkinHandler(event, {} as any)).rejects.toThrow(/Invalid QR code signature/);
  });
});

describe('getRegistration.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
  });

  test('returns registration when owned by user', async () => {
    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'USER#user-1',
        SK: 'REGISTRATION#reg-1',
        id: 'reg-1',
        userId: 'user-1',
        eventId: 'event-1',
        status: RegistrationStatus.REGISTERED,
      },
    });

    const event = {
      arguments: { id: 'reg-1' },
      identity: { sub: 'user-1' },
    } as any;

    const result = await getRegistrationHandler(event, {} as any);
    expect(result).toBeDefined();
    expect(result!.id).toBe('reg-1');
  });

  test('throws when registration does not exist', async () => {
    docSendMock.mockResolvedValueOnce({ Item: undefined });

    const event = {
      arguments: { id: 'reg-404' },
      identity: { sub: 'user-1' },
    } as any;

    await expect(getRegistrationHandler(event, {} as any)).rejects.toThrow(/NOT_FOUND/);
  });

  test('handles error parsing in catch block', async () => {
    docSendMock.mockRejectedValueOnce(new Error('Database connection lost'));

    const event = {
      arguments: { id: 'reg-1' },
      identity: { sub: 'user-1' },
    } as any;

    await expect(getRegistrationHandler(event, {} as any)).rejects.toThrow('Database connection lost');
  });
});

describe('checkUserRegistration.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
  });

  test('returns active registration when found', async () => {
    docSendMock.mockResolvedValueOnce({
      Items: [
        {
          PK: 'USER#user-1',
          SK: 'REGISTRATION#reg-1',
          id: 'reg-1',
          userId: 'user-1',
          eventId: 'event-1',
          status: RegistrationStatus.REGISTERED,
        },
      ],
    });

    const event = {
      arguments: { eventId: 'event-1' },
      identity: { sub: 'user-1' },
    } as any;

    const result = await checkUserRegistrationHandler(event, {} as any);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('reg-1');
  });

  test('returns null if no active registration', async () => {
    docSendMock.mockResolvedValueOnce({ Items: [] });

    const event = {
      arguments: { eventId: 'event-1' },
      identity: { sub: 'user-1' },
    } as any;

    const result = await checkUserRegistrationHandler(event, {} as any);
    expect(result).toBeNull();
  });

  test('throws AUTHORIZATION_ERROR when user not authenticated', async () => {
    const { getUserIdFromIdentity } = require('../../shared/types/appsync.types');
    (getUserIdFromIdentity as jest.Mock).mockReturnValueOnce(null);

    const event = {
      arguments: { eventId: 'event-1' },
      identity: null,
    } as any;

    await expect(
      checkUserRegistrationHandler(event, {} as any)
    ).rejects.toThrow(/AUTHORIZATION_ERROR/);
  });

  test('handles error parsing in catch block', async () => {
    // Mock getUserIdFromIdentity to throw a non-JSON error
    const { getUserIdFromIdentity } = require('../../shared/types/appsync.types');
    (getUserIdFromIdentity as jest.Mock).mockImplementationOnce(() => {
      throw new Error('Random DB error');
    });

    const event = {
      arguments: { eventId: 'event-1' },
      identity: { sub: 'user-1' },
    } as any;

    await expect(
      checkUserRegistrationHandler(event, {} as any)
    ).rejects.toThrow('Random DB error');
  });
});

describe('list.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
  });

  test('returns sorted registrations list', async () => {
    docSendMock.mockResolvedValueOnce({
      Items: [
        { id: 'reg-2', userId: 'user-1', eventId: 'event-2', status: RegistrationStatus.REGISTERED },
        { id: 'reg-1', userId: 'user-1', eventId: 'event-1', status: RegistrationStatus.REGISTERED },
      ],
    });

    const event = { identity: { sub: 'user-1' } } as any;
    const result = await listRegistrationsHandler(event, {} as any);

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('reg-2'); // order preserved by mapper
  });

  test('returns empty list when no registrations', async () => {
    docSendMock.mockResolvedValueOnce({ Items: [] });
    const result = await listRegistrationsHandler({ identity: { sub: 'user-1' } } as any, {} as any);
    expect(result).toEqual([]);
  });

  
  test('throws AUTHORIZATION_ERROR when user not authenticated', async () => {
    const { getUserIdFromIdentity } = require('../../shared/types/appsync.types');
    (getUserIdFromIdentity as jest.Mock).mockReturnValueOnce(null);

    const event = {
      arguments: {},
      identity: null,
    } as any;

    await expect(
      listRegistrationsHandler(event, {} as any)
    ).rejects.toThrow(/AUTHORIZATION_ERROR/);
  });

  test('handles error parsing in catch block', async () => {
    // Mock docClient to throw a non-JSON error
    docSendMock.mockRejectedValueOnce(new Error('DynamoDB connection error'));

    const event = {
      arguments: {},
      identity: { sub: 'user-1' },
    } as any;

    await expect(
      listRegistrationsHandler(event, {} as any)
    ).rejects.toThrow('DynamoDB connection error');
  });
});

describe('getEventCapacity.handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
  });

  test('returns capacity info when event exists', async () => {
    docSendMock.mockResolvedValueOnce({
      Item: {
        PK: 'EVENT#event-1',
        SK: 'METADATA',
        capacity: 100,
        registeredCount: 60,
        waitlistCount: 5,
      },
    });

    const result = await getEventCapacityHandler({ arguments: { eventId: 'event-1' } } as any, {} as any);

    expect(result.capacity).toBe(100);
    expect(result.registeredCount).toBe(60);
    expect(result.waitlistCount).toBe(5);
    expect(result.availableSeats).toBe(40);
    expect(result.isFull).toBe(false);
  });

  test('throws NOT_FOUND_ERROR if event not found', async () => {
    docSendMock.mockResolvedValueOnce({ Item: undefined });
    await expect(
      getEventCapacityHandler({ arguments: { eventId: 'missing' } } as any, {} as any)
    ).rejects.toThrow(/NOT_FOUND/);
  });

  test('handles error parsing in catch block', async () => {
    docSendMock.mockRejectedValueOnce(new Error('DynamoDB timeout'));

    await expect(
      getEventCapacityHandler({ arguments: { eventId: 'event-1' } } as any, {} as any)
    ).rejects.toThrow('DynamoDB timeout');
  });
});

describe('email-handler (EventBridge)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    sesSendMock.mockReset();
  });

  test('handles RegistrationCreated event and calls sendRegistrationEmail', async () => {
    const { sendRegistrationEmail } = require('../../services/registrations/business-logic/email-service');

    const event = {
      'detail-type': 'RegistrationCreated',
      detail: {
        registrationId: 'reg-1',
        eventId: 'event-1',
        eventTitle: 'Test Event',
        userId: 'user-1',
        userEmail: 'user@example.com',
        userName: 'Test User',
        qrCode: 'data:image/png;base64,QR',
        timestamp: new Date().toISOString(),
      },
    } as any;

    const response = await emailHandler(event);
    expect(response.statusCode).toBe(200);
    expect(sendRegistrationEmail).toHaveBeenCalled();
  });

  test('returns 400 on unknown event detail-type', async () => {
    const event = {
      'detail-type': 'UnknownType',
      detail: {},
    } as any;

    const response = await emailHandler(event);
    expect(response.statusCode).toBe(400);
  });

  test('handles WaitlistAdded event', async () => {
    const { sendRegistrationEmail } = require('../../services/registrations/business-logic/email-service');

    const event = {
      'detail-type': 'WaitlistAdded',
      detail: {
        registrationId: 'reg-2',
        eventId: 'event-1',
        eventTitle: 'Test Event',
        userEmail: 'user@example.com',
        userName: 'Test User',
        position: 5,
        timestamp: new Date().toISOString(),
      },
    } as any;

    const response = await emailHandler(event);
    expect(response.statusCode).toBe(200);
    expect(sendRegistrationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'WAITLIST_ADDED',
        waitlistPosition: 5,
      })
    );
  });

  test('handles WaitlistPromoted event', async () => {
    const { sendRegistrationEmail } = require('../../services/registrations/business-logic/email-service');

    const event = {
      'detail-type': 'WaitlistPromoted',
      detail: {
        registrationId: 'reg-3',
        eventId: 'event-1',
        userEmail: 'promoted@example.com',
        userName: 'Promoted User',
        qrCode: 'data:image/png;base64,PROMOTED',
        promotionDeadline: new Date(Date.now() + 86400000).toISOString(),
        timestamp: new Date().toISOString(),
      },
    } as any;

    const response = await emailHandler(event);
    expect(response.statusCode).toBe(200);
    expect(sendRegistrationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'WAITLIST_PROMOTED',
        qrCode: 'data:image/png;base64,PROMOTED',
      })
    );
  });

  test('handles RegistrationCancelled event', async () => {
    const { sendRegistrationEmail } = require('../../services/registrations/business-logic/email-service');

    const event = {
      'detail-type': 'RegistrationCancelled',
      detail: {
        registrationId: 'reg-4',
        eventId: 'event-1',
        eventTitle: 'Cancelled Event',
        userEmail: 'cancelled@example.com',
        timestamp: new Date().toISOString(),
      },
    } as any;

    const response = await emailHandler(event);
    expect(response.statusCode).toBe(200);
    expect(sendRegistrationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'REGISTRATION_CANCELLED',
        eventTitle: 'Cancelled Event',
      })
    );
  });

  test('returns 500 when email service fails', async () => {
    const { sendRegistrationEmail } = require('../../services/registrations/business-logic/email-service');
    (sendRegistrationEmail as jest.Mock).mockRejectedValueOnce(new Error('SES error'));

    const event = {
      'detail-type': 'RegistrationCreated',
      detail: {
        registrationId: 'reg-fail',
        eventId: 'event-1',
        eventTitle: 'Test Event',
        userId: 'user-1',
        userEmail: 'fail@example.com',
        userName: 'Fail User',
        qrCode: 'data:image/png;base64,QR',
        timestamp: new Date().toISOString(),
      },
    } as any;

    const response = await emailHandler(event);
    expect(response.statusCode).toBe(500);
    expect(response.body).toContain('Failed to send email');
  });
});
