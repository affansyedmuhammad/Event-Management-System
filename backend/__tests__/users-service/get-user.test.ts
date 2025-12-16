/**
 * Tests for get-user handler
 */

import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { handler } from '../../services/users/handlers/get-user';
import { db } from '../../shared/utils/dynamodb';
import { UserRole } from '../../shared/types/common';

jest.mock('../../shared/utils/dynamodb');
jest.mock('../../shared/utils/logger');

const mockDb = db as jest.Mocked<typeof db>;

describe('get-user handler', () => {
  const mockContext = {} as Context;

  const mockUser = {
    PK: 'USER#user-123',
    SK: 'METADATA',
    GSI1PK: 'EMAIL#user@example.com',
    GSI1SK: 'METADATA',
    userId: 'user-123',
    email: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: UserRole.PARTICIPANT,
    emailVerified: true,
    cognitoId: 'cognito-123',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns user when found', async () => {
    mockDb.get.mockResolvedValue(mockUser as any);

    const event = {
      pathParameters: {
        userId: 'user-123',
      },
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(200);
    expect(mockDb.get).toHaveBeenCalledWith('USER#user-123', 'METADATA');

    const body = JSON.parse(result.body);
    expect(body.success).toBe(true);
    expect(body.data.userId).toBe('user-123');
    expect(body.data.email).toBe('user@example.com');
  });

  it('returns 400 when userId is missing', async () => {
    const event = {
      pathParameters: null,
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(400);

    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toBe('User ID is required');
    expect(mockDb.get).not.toHaveBeenCalled();
  });

  it('returns 400 when pathParameters is undefined', async () => {
    const event = {
      pathParameters: undefined,
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(400);

    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toBe('User ID is required');
  });

  it('returns 404 when user is not found', async () => {
    mockDb.get.mockResolvedValue(null as any);

    const event = {
      pathParameters: {
        userId: 'nonexistent-user',
      },
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(404);
    expect(mockDb.get).toHaveBeenCalledWith('USER#nonexistent-user', 'METADATA');

    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toBe('User not found');
  });

  it('returns 404 when user is undefined', async () => {
    mockDb.get.mockResolvedValue(undefined as any);

    const event = {
      pathParameters: {
        userId: 'user-123',
      },
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(404);

    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toBe('User not found');
  });

  it('returns 500 on database error', async () => {
    mockDb.get.mockRejectedValue(new Error('Database error'));

    const event = {
      pathParameters: {
        userId: 'user-123',
      },
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(500);

    const body = JSON.parse(result.body);
    expect(body.success).toBe(false);
    expect(body.error).toBe('Internal server error');
  });

  it('handles user with preferences', async () => {
    const userWithPreferences = {
      ...mockUser,
      preferences: {
        notifications: {
          email: true,
          inApp: false,
        },
        categories: ['ACADEMIC', 'SOCIAL'],
      },
    };

    mockDb.get.mockResolvedValue(userWithPreferences as any);

    const event = {
      pathParameters: {
        userId: 'user-123',
      },
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(200);

    const body = JSON.parse(result.body);
    expect(body.data.preferences).toBeDefined();
    expect(body.data.preferences.notifications.email).toBe(true);
    expect(body.data.preferences.categories).toHaveLength(2);
  });

  it('handles user with different roles', async () => {
    const roles = [
      UserRole.PARTICIPANT,
      UserRole.ORGANIZER,
      UserRole.ADMINISTRATOR,
      UserRole.SUPER_ADMIN,
    ];

    for (const role of roles) {
      const userWithRole = { ...mockUser, role };
      mockDb.get.mockResolvedValue(userWithRole as any);

      const event = {
        pathParameters: {
          userId: 'user-123',
        },
      } as unknown as APIGatewayProxyEvent;

      const result = await handler(event, mockContext, () => {}) as any;

      expect(result.statusCode).toBe(200);

      const body = JSON.parse(result.body);
      expect(body.data.role).toBe(role);
    }
  });

  it('handles user with emailVerified false', async () => {
    const unverifiedUser = {
      ...mockUser,
      emailVerified: false,
    };

    mockDb.get.mockResolvedValue(unverifiedUser as any);

    const event = {
      pathParameters: {
        userId: 'user-123',
      },
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.statusCode).toBe(200);

    const body = JSON.parse(result.body);
    expect(body.data.emailVerified).toBe(false);
  });

  it('includes correct CORS headers in response', async () => {
    mockDb.get.mockResolvedValue(mockUser as any);

    const event = {
      pathParameters: {
        userId: 'user-123',
      },
    } as unknown as APIGatewayProxyEvent;

    const result = await handler(event, mockContext, () => {}) as any;

    expect(result.headers).toBeDefined();
    expect(result.headers?.['Access-Control-Allow-Origin']).toBe('*');
    expect(result.headers?.['Content-Type']).toBe('application/json');
  });
});
