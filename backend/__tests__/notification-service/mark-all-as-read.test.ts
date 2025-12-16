/**
 * Tests for markAllAsRead handler
 */

const docSendMock = jest.fn();
const ebSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  QueryCommand: jest.fn(),
  BatchWriteCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

jest.mock('@aws-sdk/client-eventbridge', () => ({
  EventBridgeClient: jest.fn().mockImplementation(() => ({ send: ebSendMock })),
  PutEventsCommand: jest.fn(),
}));

import { handler } from '../../services/notifications/handlers/markAllAsRead';

describe('markAllAsRead handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    ebSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
    process.env.EVENT_BUS_NAME = 'test-bus';
  });

  const mockUnreadNotifications = [
    {
      PK: 'USER#user-123',
      SK: 'NOTIFICATION#notif-1',
      notificationId: 'notif-1',
      read: false,
    },
  ];

  it('marks all unread notifications as read', async () => {
    docSendMock.mockResolvedValueOnce({ Items: mockUnreadNotifications });
    docSendMock.mockResolvedValueOnce({});
    ebSendMock.mockResolvedValue({});

    const event = {
      arguments: {},
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(true);
    expect(result.updatedCount).toBe(1);
  });

  it('returns success with 0 count when no unread notifications', async () => {
    docSendMock.mockResolvedValue({ Items: [] });

    const event = {
      arguments: {},
      identity: {
        sub: 'user-123',
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(true);
    expect(result.updatedCount).toBe(0);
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
});
