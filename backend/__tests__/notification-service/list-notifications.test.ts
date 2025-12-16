/**
 * Tests for listNotifications handler
 */

const docSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  QueryCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

import { handler } from '../../services/notifications/handlers/listNotifications';

describe('listNotifications handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
  });

  const mockNotifications = [
    {
      notificationId: 'notif-1',
      userId: 'user-123',
      type: 'REGISTRATION_CONFIRMED',
      priority: 'HIGH',
      title: 'Registration Confirmed',
      message: 'You are registered',
      read: false,
      createdAt: '2024-01-01T00:00:00.000Z',
    },
  ];

  it('lists notifications successfully', async () => {
    docSendMock
      .mockResolvedValueOnce({ Items: mockNotifications })
      .mockResolvedValueOnce({ Count: 1 });

    const event = {
      arguments: {},
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(true);
    expect(result.notifications).toHaveLength(1);
    expect(result.unreadCount).toBe(1);
  });

  it('returns error when user is not authenticated', async () => {
    const event = {
      arguments: {},
      identity: {},
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toBe('User not authenticated');
  });

  it('handles DynamoDB errors', async () => {
    docSendMock.mockRejectedValue(new Error('DynamoDB error'));

    const event = {
      arguments: {},
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toBe('DynamoDB error');
  });

  it('returns empty list when no notifications found', async () => {
    docSendMock.mockResolvedValue({ Items: [], Count: 0 });

    const event = {
      arguments: {},
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(true);
    expect(result.notifications).toEqual([]);
  });
});
