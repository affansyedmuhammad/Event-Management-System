/**
 * Tests for createInAppNotification handler
 */

const docSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  PutCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

import { handler } from '../../services/notifications/handlers/createInAppNotification';
import { NotificationType, NotificationPriority } from '../../services/notifications/types/notification.types';

describe('createInAppNotification handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
  });

  it('creates notification with all fields provided', async () => {
    docSendMock.mockResolvedValue({});

    const event = {
      arguments: {
        input: {
          userId: 'user-123',
          type: NotificationType.REGISTRATION_CONFIRMED,
          priority: NotificationPriority.HIGH,
          title: 'Registration Confirmed',
          message: 'You are registered for Test Event',
          actionUrl: '/events/event-123',
          data: { eventId: 'event-123', eventTitle: 'Test Event' },
          metadata: { source: 'test' },
        },
      },
    };

    const result = await handler(event, {} as any);

    expect(result.userId).toBe('user-123');
    expect(result.type).toBe(NotificationType.REGISTRATION_CONFIRMED);
    expect(result.priority).toBe(NotificationPriority.HIGH);
    expect(result.title).toBe('Registration Confirmed');
    expect(result.message).toBe('You are registered for Test Event');
    expect(result.actionUrl).toBe('/events/event-123');
    expect(result.read).toBe(false);
    expect(result.notificationId).toBeDefined();
    expect(result.createdAt).toBeDefined();
  });

  it('generates default title and message when not provided', async () => {
    docSendMock.mockResolvedValue({});

    const event = {
      arguments: {
        input: {
          userId: 'user-123',
          type: NotificationType.WAITLIST_ADDED,
          priority: NotificationPriority.MEDIUM,
          data: { eventTitle: 'Test Event', waitlistPosition: 5 },
        },
      },
    };

    const result = await handler(event, {} as any);

    expect(result.title).toBe('⏳ Added to Waitlist');
    expect(result.message).toContain("You're #5 on the waitlist");
    expect(result.message).toContain('Test Event');
  });

  it('handles all notification types correctly', async () => {
    docSendMock.mockResolvedValue({});

    const notificationTypes = [
      NotificationType.REGISTRATION_CONFIRMED,
      NotificationType.WAITLIST_ADDED,
      NotificationType.WAITLIST_PROMOTED,
      NotificationType.REGISTRATION_CANCELLED,
      NotificationType.EVENT_UPDATED,
      NotificationType.EVENT_CANCELLED,
      NotificationType.EVENT_REMINDER_24H,
      NotificationType.EVENT_REMINDER_1H,
    ];

    for (const type of notificationTypes) {
      const event = {
        arguments: {
          input: {
            userId: 'user-123',
            type,
            priority: NotificationPriority.MEDIUM,
            data: {
              eventTitle: 'Test Event',
              eventDate: '2024-12-25',
              eventTime: '10:00 AM',
              eventLocation: 'Test Hall',
              waitlistPosition: 5,
            },
          },
        },
      };

      const result = await handler(event, {} as any);
      expect(result.type).toBe(type);
      expect(result.title).toBeDefined();
      expect(result.message).toBeDefined();
    }
  });

  it('handles DynamoDB errors', async () => {
    docSendMock.mockRejectedValue(new Error('DynamoDB error'));

    const event = {
      arguments: {
        input: {
          userId: 'user-123',
          type: NotificationType.REGISTRATION_CONFIRMED,
          priority: NotificationPriority.HIGH,
          data: {},
        },
      },
    };

    await expect(handler(event, {} as any)).rejects.toThrow('Failed to create notification');
  });

  it('accepts input without arguments wrapper', async () => {
    docSendMock.mockResolvedValue({});

    const event = {
      userId: 'user-123',
      type: NotificationType.REGISTRATION_CONFIRMED,
      priority: NotificationPriority.HIGH,
      data: {},
    };

    const result = await handler(event, {} as any);
    expect(result.userId).toBe('user-123');
  });
});
