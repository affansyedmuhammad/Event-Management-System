/**
 * Tests for rejectEvent handler
 */

import { Context } from 'aws-lambda';
import { handler } from '../../services/admin/handlers/rejectEvent';
import { ApprovalManager } from '../../services/admin/lib/approval/approvalManager';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

// Mock EventBridge
jest.mock('@aws-sdk/client-eventbridge');

// Mock ApprovalManager
jest.mock('../../services/admin/lib/approval/approvalManager');

describe('rejectEvent handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as Context;

  const mockApprovalManager = ApprovalManager as jest.MockedClass<typeof ApprovalManager>;
  const mockEventBridgeClient = EventBridgeClient as jest.MockedClass<typeof EventBridgeClient>;

  const adminIdentity = {
    sub: 'admin-123',
    username: 'admin@example.com',
    claims: {
      email: 'admin@example.com',
      'cognito:groups': ['ADMINISTRATOR'],
    },
  };

  const mockRejectedItem = {
    eventId: 'event-123',
    title: 'Test Event',
    status: 'REJECTED',
    submittedBy: 'user-123',
    submittedByEmail: 'user@example.com',
    submittedAt: '2024-01-01T00:00:00.000Z',
    reviewedBy: 'admin-123',
    reviewedAt: '2024-01-02T00:00:00.000Z',
    priority: 'MEDIUM',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock EventBridge send
    mockEventBridgeClient.prototype.send = jest.fn().mockResolvedValue({});

    // Mock ApprovalManager methods
    mockApprovalManager.prototype.rejectEvent = jest.fn().mockResolvedValue(mockRejectedItem);
  });

  describe('successful rejection', () => {
    it('rejects event with valid reason', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Does not meet community guidelines',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
      expect(result.item).toEqual(mockRejectedItem);
      expect(result.message).toBe('Event rejected and returned to draft');
      expect(mockApprovalManager.prototype.rejectEvent).toHaveBeenCalledWith(
        'event-123',
        'Does not meet community guidelines',
        'admin-123'
      );
    });

    it('publishes event to EventBridge', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Content violation',
        },
        identity: adminIdentity,
      } as any;

      await handler(event, mockContext);

      expect(mockEventBridgeClient.prototype.send).toHaveBeenCalled();
      const call = (mockEventBridgeClient.prototype.send as jest.Mock).mock.calls[0][0];
      expect(call).toBeInstanceOf(PutEventsCommand);
    });

    it('works with SUPER_ADMIN group', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Needs revision',
        },
        identity: {
          ...adminIdentity,
          claims: {
            ...adminIdentity.claims,
            'cognito:groups': ['SUPER_ADMIN'],
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
    });

    it('works with Administrators group', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Inappropriate content',
        },
        identity: {
          ...adminIdentity,
          claims: {
            ...adminIdentity.claims,
            'cognito:groups': ['Administrators'],
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
    });
  });

  describe('reason validation', () => {
    it('rejects event rejection with short reason', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Bad',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Rejection reason must be at least 10 characters');
      expect(mockApprovalManager.prototype.rejectEvent).not.toHaveBeenCalled();
    });

    it('rejects event rejection with empty reason', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: '',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Rejection reason must be at least 10 characters');
    });

    it('rejects event rejection with whitespace-only reason', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: '    ',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Rejection reason must be at least 10 characters');
    });

    it('accepts reason with exactly 10 characters', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: '0123456789',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
    });
  });

  describe('authorization', () => {
    it('denies access without admin group', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Content violation',
        },
        identity: {
          sub: 'user-456',
          username: 'user@example.com',
          claims: {
            email: 'user@example.com',
            'cognito:groups': ['PARTICIPANT'],
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized: Admin access required');
      expect(mockApprovalManager.prototype.rejectEvent).not.toHaveBeenCalled();
    });

    it('denies access without cognito groups', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Content violation',
        },
        identity: {
          sub: 'user-456',
          username: 'user@example.com',
          claims: {
            email: 'user@example.com',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized: Admin access required');
    });

    it('denies access without identity', async () => {
      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Content violation',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized: Admin access required');
    });
  });

  describe('error handling', () => {
    it('handles approval manager errors', async () => {
      mockApprovalManager.prototype.rejectEvent = jest.fn().mockRejectedValue(
        new Error('Event not found')
      );

      const event = {
        arguments: {
          eventId: 'nonexistent-event',
          reason: 'Content violation',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Event not found');
    });

    it('handles EventBridge publish errors', async () => {
      mockEventBridgeClient.prototype.send = jest.fn().mockRejectedValue(
        new Error('EventBridge error')
      );

      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Content violation',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('EventBridge error');
    });

    it('handles errors without message', async () => {
      mockApprovalManager.prototype.rejectEvent = jest.fn().mockRejectedValue(
        new Error()
      );

      const event = {
        arguments: {
          eventId: 'event-123',
          reason: 'Content violation',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to reject event');
    });
  });
});
