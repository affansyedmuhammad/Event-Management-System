/**
 * Tests for updateUserRole handler
 */

import { Context } from 'aws-lambda';
import { handler } from '../../services/admin/handlers/updateUserRole';
import { UserManager } from '../../services/admin/lib/user-management/userManager';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

// Mock EventBridge
jest.mock('@aws-sdk/client-eventbridge');

// Mock UserManager
jest.mock('../../services/admin/lib/user-management/userManager');

describe('updateUserRole handler', () => {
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

  const superAdminIdentity = {
    sub: 'superadmin-123',
    username: 'superadmin@example.com',
    claims: {
      email: 'superadmin@example.com',
      'cognito:groups': ['SUPER_ADMIN'],
    },
  };

  const mockUpdatedUser = {
    userId: 'user-123',
    email: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'ORGANIZER',
    status: 'ACTIVE',
    registrationCount: 5,
    eventsCreated: 2,
    lastLoginAt: '2024-01-01T00:00:00.000Z',
    createdAt: '2023-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock EventBridge send
    mockEventBridgeClient.prototype.send = jest.fn().mockResolvedValue({});

    // Mock UserManager methods
    mockUserManager.prototype.updateUserRole = jest.fn().mockResolvedValue(mockUpdatedUser);
  });

  describe('successful role updates', () => {
    it('updates user role to ORGANIZER', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'ORGANIZER',
          reason: 'Promoting to organizer',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUpdatedUser);
      expect(result.message).toBe('User role updated to ORGANIZER');
      expect(mockUserManager.prototype.updateUserRole).toHaveBeenCalledWith(
        'user-123',
        'ORGANIZER',
        'admin-123'
      );
    });

    it('updates user role without reason', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'PARTICIPANT',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
      expect(mockUserManager.prototype.updateUserRole).toHaveBeenCalledWith(
        'user-123',
        'PARTICIPANT',
        'admin-123'
      );
    });

    it('publishes event to EventBridge', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'ORGANIZER',
        },
        identity: adminIdentity,
      } as any;

      await handler(event, mockContext);

      expect(mockEventBridgeClient.prototype.send).toHaveBeenCalled();
      const call = (mockEventBridgeClient.prototype.send as jest.Mock).mock.calls[0][0];
      expect(call).toBeInstanceOf(PutEventsCommand);
    });
  });

  describe('admin role permissions', () => {
    it('allows SUPER_ADMIN to assign ADMINISTRATOR role', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'ADMINISTRATOR',
        },
        identity: superAdminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
      expect(mockUserManager.prototype.updateUserRole).toHaveBeenCalledWith(
        'user-123',
        'ADMINISTRATOR',
        'superadmin-123'
      );
    });

    it('allows SUPER_ADMIN to assign SUPER_ADMIN role', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'SUPER_ADMIN',
        },
        identity: superAdminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(true);
    });

    it('denies ADMINISTRATOR from assigning ADMINISTRATOR role', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'ADMINISTRATOR',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized: Only SUPER_ADMIN can assign administrator roles');
      expect(mockUserManager.prototype.updateUserRole).not.toHaveBeenCalled();
    });

    it('denies ADMINISTRATOR from assigning SUPER_ADMIN role', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'SUPER_ADMIN',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized: Only SUPER_ADMIN can assign administrator roles');
    });
  });

  describe('authorization', () => {
    it('denies access without admin group', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'ORGANIZER',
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
      expect(mockUserManager.prototype.updateUserRole).not.toHaveBeenCalled();
    });

    it('denies access without cognito groups', async () => {
      const event = {
        arguments: {
          userId: 'user-123',
          role: 'ORGANIZER',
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
          role: 'ORGANIZER',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized: Admin access required');
    });
  });

  describe('error handling', () => {
    it('handles user manager errors', async () => {
      mockUserManager.prototype.updateUserRole = jest.fn().mockRejectedValue(
        new Error('User not found')
      );

      const event = {
        arguments: {
          userId: 'nonexistent-user',
          role: 'ORGANIZER',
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
          role: 'ORGANIZER',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('EventBridge error');
    });

    it('handles errors without message', async () => {
      mockUserManager.prototype.updateUserRole = jest.fn().mockRejectedValue(
        new Error()
      );

      const event = {
        arguments: {
          userId: 'user-123',
          role: 'ORGANIZER',
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to update user role');
    });
  });
});
