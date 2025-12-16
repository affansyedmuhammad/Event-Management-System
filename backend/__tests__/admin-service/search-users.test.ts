/**
 * Tests for searchUsers handler
 */

import { Context } from 'aws-lambda';
import { handler } from '../../services/admin/handlers/searchUsers';
import { UserManager } from '../../services/admin/lib/user-management/userManager';

// Mock UserManager
jest.mock('../../services/admin/lib/user-management/userManager');

describe('searchUsers handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as Context;

  const mockUserManager = UserManager as jest.MockedClass<typeof UserManager>;

  const adminIdentity = {
    sub: 'admin-123',
    username: 'admin@example.com',
    claims: {
      email: 'admin@example.com',
      'cognito:groups': ['ADMINISTRATOR'],
    },
  };

  const mockUserList = {
    users: [
      {
        userId: 'user-1',
        email: 'user1@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'PARTICIPANT',
        status: 'ACTIVE',
        registrationCount: 5,
        eventsCreated: 0,
        lastLoginAt: '2024-01-01T00:00:00.000Z',
        createdAt: '2023-01-01T00:00:00.000Z',
      },
      {
        userId: 'user-2',
        email: 'user2@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'ORGANIZER',
        status: 'ACTIVE',
        registrationCount: 10,
        eventsCreated: 5,
        lastLoginAt: '2024-01-02T00:00:00.000Z',
        createdAt: '2023-01-02T00:00:00.000Z',
      },
    ],
    total: 2,
    nextToken: undefined,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock UserManager methods
    mockUserManager.prototype.searchUsers = jest.fn().mockResolvedValue(mockUserList);
  });

  describe('successful search', () => {
    it('searches all users', async () => {
      const event = {
        arguments: {
          input: {},
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockUserList);
      expect(mockUserManager.prototype.searchUsers).toHaveBeenCalledWith({});
    });

    it('searches users by role', async () => {
      const event = {
        arguments: {
          input: {
            role: 'ORGANIZER',
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockUserList);
      expect(mockUserManager.prototype.searchUsers).toHaveBeenCalledWith({
        role: 'ORGANIZER',
      });
    });

    it('searches users by status', async () => {
      const event = {
        arguments: {
          input: {
            status: 'ACTIVE',
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockUserList);
      expect(mockUserManager.prototype.searchUsers).toHaveBeenCalledWith({
        status: 'ACTIVE',
      });
    });

    it('searches users with limit', async () => {
      const event = {
        arguments: {
          input: {
            limit: 10,
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockUserList);
      expect(mockUserManager.prototype.searchUsers).toHaveBeenCalledWith({
        limit: 10,
      });
    });

    it('searches users with multiple filters', async () => {
      const event = {
        arguments: {
          input: {
            role: 'PARTICIPANT',
            status: 'ACTIVE',
            limit: 50,
          },
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockUserList);
      expect(mockUserManager.prototype.searchUsers).toHaveBeenCalledWith({
        role: 'PARTICIPANT',
        status: 'ACTIVE',
        limit: 50,
      });
    });

    it('works with SUPER_ADMIN group', async () => {
      const event = {
        arguments: {
          input: {},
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

      expect(result).toEqual(mockUserList);
    });

    it('works with Administrators group', async () => {
      const event = {
        arguments: {
          input: {},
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

      expect(result).toEqual(mockUserList);
    });
  });

  describe('authorization', () => {
    it('throws error without admin group', async () => {
      const event = {
        arguments: {
          input: {},
        },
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
      expect(mockUserManager.prototype.searchUsers).not.toHaveBeenCalled();
    });

    it('throws error without cognito groups', async () => {
      const event = {
        arguments: {
          input: {},
        },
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
        arguments: {
          input: {},
        },
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Unauthorized: Admin access required'
      );
    });
  });

  describe('error handling', () => {
    it('throws error when search fails', async () => {
      mockUserManager.prototype.searchUsers = jest.fn().mockRejectedValue(
        new Error('Database error')
      );

      const event = {
        arguments: {
          input: {},
        },
        identity: adminIdentity,
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow('Database error');
    });

    it('throws generic error when no error message provided', async () => {
      mockUserManager.prototype.searchUsers = jest.fn().mockRejectedValue(
        new Error()
      );

      const event = {
        arguments: {
          input: {},
        },
        identity: adminIdentity,
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow('Failed to search users');
    });
  });
});
