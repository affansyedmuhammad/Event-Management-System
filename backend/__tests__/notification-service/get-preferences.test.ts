/**
 * Tests for getPreferences handler
 */

const docSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  GetCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

import { handler } from '../../services/notifications/handlers/getPreferences';
import { NotificationType } from '../../services/notifications/types/notification.types';

describe('getPreferences handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
  });

  const mockPreferences = {
    PK: 'USER#user-123',
    SK: 'PREFERENCES#NOTIFICATION',
    userId: 'user-123',
    emailEnabled: true,
    inAppEnabled: true,
    frequency: {
      digestEnabled: true,
      digestFrequency: 'daily' as const,
      batchNotifications: {
        enabled: true,
        intervalMinutes: 60,
      },
    },
    enabledTypes: {
      [NotificationType.REGISTRATION_CONFIRMED]: true,
      [NotificationType.WAITLIST_ADDED]: true,
      [NotificationType.WAITLIST_PROMOTED]: true,
      [NotificationType.REGISTRATION_CANCELLED]: true,
      [NotificationType.EVENT_REMINDER_24H]: true,
      [NotificationType.EVENT_REMINDER_1H]: true,
      [NotificationType.EVENT_UPDATED]: true,
      [NotificationType.EVENT_CANCELLED]: true,
    },
    doNotDisturb: {
      enabled: true,
      startHour: '22:00',
      endHour: '08:00',
      timezone: 'America/New_York',
    },
    unsubscribedAt: null,
    unsubscribeToken: 'test-token',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  it('returns existing preferences', async () => {
    docSendMock.mockResolvedValue({
      Item: mockPreferences,
    });

    const event = {
      arguments: {
        userId: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(true);
    expect(result.preferences).toEqual(mockPreferences);
  });

  it('handles DynamoDB errors', async () => {
    docSendMock.mockRejectedValue(new Error('DynamoDB error'));

    const event = {
      arguments: {
        userId: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toBe('DynamoDB error');
  });
});
