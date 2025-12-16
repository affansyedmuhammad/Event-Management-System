/**
 * Tests for getApprovalQueue handler
 */

import { Context } from 'aws-lambda';
import { handler } from '../../services/admin/handlers/getApprovalQueue';
import { ApprovalManager } from '../../services/admin/lib/approval/approvalManager';

// Mock ApprovalManager
jest.mock('../../services/admin/lib/approval/approvalManager');

describe('getApprovalQueue handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as Context;

  const mockApprovalManager = ApprovalManager as jest.MockedClass<typeof ApprovalManager>;

  const adminIdentity = {
    sub: 'admin-123',
    username: 'admin@example.com',
    claims: {
      email: 'admin@example.com',
      'cognito:groups': ['ADMINISTRATOR'],
    },
  };

  const mockQueue = {
    items: [
      {
        eventId: 'event-1',
        title: 'Pending Event 1',
        status: 'PENDING',
        submittedBy: 'user-1',
        submittedByEmail: 'user1@example.com',
        submittedAt: '2024-01-01T00:00:00.000Z',
        priority: 'HIGH',
      },
      {
        eventId: 'event-2',
        title: 'Pending Event 2',
        status: 'PENDING',
        submittedBy: 'user-2',
        submittedByEmail: 'user2@example.com',
        submittedAt: '2024-01-02T00:00:00.000Z',
        priority: 'MEDIUM',
      },
    ],
    total: 2,
    nextToken: undefined,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock ApprovalManager methods
    mockApprovalManager.prototype.getApprovalQueue = jest.fn().mockResolvedValue(mockQueue);
  });

  describe('successful queue retrieval', () => {
    it('gets approval queue without filters', async () => {
      const event = {
        arguments: {},
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
      expect(mockApprovalManager.prototype.getApprovalQueue).toHaveBeenCalledWith({});
    });

    it('gets approval queue with empty input', async () => {
      const event = {
        arguments: {
          input: {},
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
      expect(mockApprovalManager.prototype.getApprovalQueue).toHaveBeenCalledWith({});
    });

    it('gets approval queue with status filter', async () => {
      const event = {
        arguments: {
          input: {
            status: 'PENDING',
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
      expect(mockApprovalManager.prototype.getApprovalQueue).toHaveBeenCalledWith({
        status: 'PENDING',
      });
    });

    it('gets approval queue with priority filter', async () => {
      const event = {
        arguments: {
          input: {
            priority: 'HIGH',
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
      expect(mockApprovalManager.prototype.getApprovalQueue).toHaveBeenCalledWith({
        priority: 'HIGH',
      });
    });

    it('gets approval queue with limit', async () => {
      const event = {
        arguments: {
          input: {
            limit: 10,
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
      expect(mockApprovalManager.prototype.getApprovalQueue).toHaveBeenCalledWith({
        limit: 10,
      });
    });

    it('gets approval queue with multiple filters', async () => {
      const event = {
        arguments: {
          input: {
            status: 'PENDING',
            priority: 'HIGH',
            limit: 20,
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
      expect(mockApprovalManager.prototype.getApprovalQueue).toHaveBeenCalledWith({
        status: 'PENDING',
        priority: 'HIGH',
        limit: 20,
      });
    });

    it('works with SUPER_ADMIN group', async () => {
      const event = {
        arguments: {},
        identity: {
          ...adminIdentity,
          claims: {
            ...adminIdentity.claims,
            'cognito:groups': ['SUPER_ADMIN'],
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
    });

    it('works with Administrators group', async () => {
      const event = {
        arguments: {},
        identity: {
          ...adminIdentity,
          claims: {
            ...adminIdentity.claims,
            'cognito:groups': ['Administrators'],
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockQueue);
    });
  });

  describe('authorization', () => {
    it('throws error without admin group', async () => {
      const event = {
        arguments: {},
        identity: {
          sub: 'user-123',
          username: 'user@example.com',
          claims: {
            email: 'user@example.com',
            'cognito:groups': ['PARTICIPANT'],
          },
        },
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Unauthorized: Admin access required'
      );
      expect(mockApprovalManager.prototype.getApprovalQueue).not.toHaveBeenCalled();
    });

    it('throws error without cognito groups', async () => {
      const event = {
        arguments: {},
        identity: {
          sub: 'user-123',
          username: 'user@example.com',
          claims: {
            email: 'user@example.com',
          },
        },
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Unauthorized: Admin access required'
      );
    });

    it('throws error without identity', async () => {
      const event = {
        arguments: {},
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Unauthorized: Admin access required'
      );
    });
  });

  describe('error handling', () => {
    it('throws error when approval manager fails', async () => {
      mockApprovalManager.prototype.getApprovalQueue = jest.fn().mockRejectedValue(
        new Error('Database error')
      );

      const event = {
        arguments: {},
        identity: adminIdentity,
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow('Database error');
    });

    it('throws generic error when no error message provided', async () => {
      mockApprovalManager.prototype.getApprovalQueue = jest.fn().mockRejectedValue(
        new Error()
      );

      const event = {
        arguments: {},
        identity: adminIdentity,
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Failed to retrieve approval queue'
      );
    });
  });
});
