/**
 * Tests for markAsRead handler
 */

const docSendMock = jest.fn();
const ebSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  UpdateCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

jest.mock('@aws-sdk/client-eventbridge', () => ({
  EventBridgeClient: jest.fn().mockImplementation(() => ({ send: ebSendMock })),
  PutEventsCommand: jest.fn(),
}));

import { handler } from '../../services/notifications/handlers/markAsRead';

describe('markAsRead handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    ebSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
    process.env.EVENT_BUS_NAME = 'test-bus';
  });

  it('marks notification as read successfully', async () => {
    docSendMock.mockResolvedValue({
      Attributes: {
        notificationId: 'notif-123',
        userId: 'user-123',
        type: 'REGISTRATION_CONFIRMED',
        priority: 'HIGH',
        title: 'Test Notification',
        message: 'Test message',
        read: true,
        readAt: '2024-01-01T00:00:00.000Z',
        createdAt: '2024-01-01T00:00:00.000Z',
      },
    });

    ebSendMock.mockResolvedValue({});

    const event = {
      arguments: {
        notificationId: 'notif-123',
      },
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(true);
    expect(result.notification).toBeDefined();
    expect(result.notification?.notificationId).toBe('notif-123');
    expect(result.notification?.read).toBe(true);
    expect(result.notification?.readAt).toBeDefined();
  });

  it('publishes EventBridge event after marking as read', async () => {
    docSendMock.mockResolvedValue({
      Attributes: {
        notificationId: 'notif-123',
        userId: 'user-123',
        type: 'EVENT_UPDATED',
        priority: 'MEDIUM',
        title: 'Test',
        message: 'Test',
        read: true,
        createdAt: '2024-01-01T00:00:00.000Z',
      },
    });

    ebSendMock.mockResolvedValue({});

    const event = {
      arguments: {
        notificationId: 'notif-123',
      },
      identity: {
        sub: 'user-123',
      },
    } as any;

    await handler(event, {} as any);

    expect(ebSendMock).toHaveBeenCalled();
  });

  it('returns error when user is not authenticated', async () => {
    const event = {
      arguments: {
        notificationId: 'notif-123',
      },
      identity: {},
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toBe('User not authenticated');
  });

  it('returns error when notification does not exist', async () => {
    docSendMock.mockRejectedValue({
      name: 'ConditionalCheckFailedException',
      message: 'The conditional request failed',
    });

    const event = {
      arguments: {
        notificationId: 'nonexistent-123',
      },
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Notification not found');
  });

  it('handles DynamoDB errors', async () => {
    docSendMock.mockRejectedValue(new Error('DynamoDB error'));

    const event = {
      arguments: {
        notificationId: 'notif-123',
      },
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toBe('DynamoDB error');
  });
});
