/**
 * Tests for suspendUser handler
 */

import { Context } from 'aws-lambda';
import { handler } from '../../services/admin/handlers/suspendUser';
import { UserManager } from '../../services/admin/lib/user-management/userManager';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

// Mock EventBridge
jest.mock('@aws-sdk/client-eventbridge');

// Mock UserManager
jest.mock('../../services/admin/lib/user-management/userManager');

describe('suspendUser handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as Context;

  const mockUserManager = UserManager as jest.MockedClass<typeof UserManager>;
  const mockEventBridgeClient = EventBridgeClient as jest.MockedClass<typeof EventBridgeClient>;

  const adminIdentity = {
    sub: 'admin-123',
    username: 'admin@example.com',
    claims: {
      email: 'admin@example.com',
      'cognito:groups': ['ADMINISTRATOR'],
    },
  };

  const mockSuspendedUser = {
    userId: 'user-123',
    email: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'PARTICIPANT',
    status: 'SUSPENDED',
    registrationCount: 5,
    eventsCreated: 0,
    lastLoginAt: '2024-01-01T00:00:00.000Z',
    createdAt: '2023-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock EventBridge send
    mockEventBridgeClient.prototype.send = jest.fn().mockResolvedValue({});

    // Mock UserManager methods
    mockUserManager.prototype.suspendUser = jest.fn().mockResolvedValue(mockSuspendedUser);
  });

  describe('successful suspension', () => {
    it('suspends user with valid reason', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          reason: 'Violated community guidelines repeatedly',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockSuspendedUser);
      expect(result.message).toBe('User account suspended');
      expect(mockUserManager.prototype.suspendUser).toHaveBeenCalledWith(
        'user-123',
        'Violated community guidelines repeatedly',
        'admin-123'
      );
    });

    it('publishes event to EventBridge', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          reason: 'Policy violation',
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
          userId: 'user-123',
          reason: 'Account suspension required',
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
  });

  describe('reason validation', () => {
    it('rejects suspension with short reason', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          reason: 'Bad',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Suspension reason must be at least 10 characters');
      expect(mockUserManager.prototype.suspendUser).not.toHaveBeenCalled();
    });

    it('rejects suspension with empty reason', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          reason: '',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Suspension reason must be at least 10 characters');
    });

    it('rejects suspension with whitespace-only reason', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          reason: '    ',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Suspension reason must be at least 10 characters');
    });

    it('accepts reason with exactly 10 characters', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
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
          userId: 'user-123',
          reason: 'Policy violation',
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
      expect(mockUserManager.prototype.suspendUser).not.toHaveBeenCalled();
    });

    it('denies access without cognito groups', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          reason: 'Policy violation',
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
          userId: 'user-123',
          reason: 'Policy violation',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized: Admin access required');
    });
  });

  describe('error handling', () => {
    it('handles user manager errors', async () => {
      mockUserManager.prototype.suspendUser = jest.fn().mockRejectedValue(
        new Error('User not found')
      );

      const event = {
        arguments: {
          userId: 'nonexistent-user',
          reason: 'Policy violation',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User not found');
    });

    it('handles EventBridge publish errors', async () => {
      mockEventBridgeClient.prototype.send = jest.fn().mockRejectedValue(
        new Error('EventBridge error')
      );

      const event = {
        arguments: {
          userId: 'user-123',
          reason: 'Policy violation',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('EventBridge error');
    });

    it('handles errors without message', async () => {
      mockUserManager.prototype.suspendUser = jest.fn().mockRejectedValue(
        new Error()
      );

      const event = {
        arguments: {
          userId: 'user-123',
          reason: 'Policy violation',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to suspend user');
    });
  });
});
