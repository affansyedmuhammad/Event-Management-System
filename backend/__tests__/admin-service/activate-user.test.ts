/**
 * Tests for activateUser handler
 */

import { Context } from 'aws-lambda';
import { handler } from '../../services/admin/handlers/activateUser';
import { UserManager } from '../../services/admin/lib/user-management/userManager';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

jest.mock('@aws-sdk/client-eventbridge');
jest.mock('../../services/admin/lib/user-management/userManager');

describe('activateUser handler', () => {
  const mockContext = { awsRequestId: 'test-request-id' } as Context;
  const mockUserManager = UserManager as jest.MockedClass<typeof UserManager>;
  const mockEventBridgeClient = EventBridgeClient as jest.MockedClass<typeof EventBridgeClient>;

  const adminIdentity = {
    sub: 'admin-123',
    username: 'admin@example.com',
    claims: { email: 'admin@example.com', 'cognito:groups': ['ADMINISTRATOR'] },
  };

  const mockActivatedUser = {
    userId: 'user-123',
    email: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'PARTICIPANT',
    status: 'ACTIVE',
    registrationCount: 5,
    eventsCreated: 0,
    lastLoginAt: '2024-01-01T00:00:00.000Z',
    createdAt: '2023-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockEventBridgeClient.prototype.send = jest.fn().mockResolvedValue({});
    mockUserManager.prototype.activateUser = jest.fn().mockResolvedValue(mockActivatedUser);
  });

  it('activates user successfully', async () => {
    const event = { arguments: { userId: 'user-123' }, identity: adminIdentity } as any;
    const result = await handler(event, mockContext);

    expect(result.success).toBe(true);
    expect(result.user).toEqual(mockActivatedUser);
    expect(result.message).toBe('User account activated');
    expect(mockUserManager.prototype.activateUser).toHaveBeenCalledWith('user-123', 'admin-123');
  });

  it('publishes event to EventBridge', async () => {
    const event = { arguments: { userId: 'user-123' }, identity: adminIdentity } as any;
    await handler(event, mockContext);

    expect(mockEventBridgeClient.prototype.send).toHaveBeenCalled();
  });

  it('denies access without admin group', async () => {
    const event = {
      arguments: { userId: 'user-123' },
      identity: { sub: 'user-456', username: 'user@example.com', claims: { email: 'user@example.com', 'cognito:groups': ['PARTICIPANT'] } },
    } as any;

    const result = await handler(event, mockContext);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Unauthorized: Admin access required');
    expect(mockUserManager.prototype.activateUser).not.toHaveBeenCalled();
  });

  it('handles user manager errors', async () => {
    mockUserManager.prototype.activateUser = jest.fn().mockRejectedValue(new Error('User not found'));
    const event = { arguments: { userId: 'nonexistent-user' }, identity: adminIdentity } as any;
    const result = await handler(event, mockContext);

    expect(result.success).toBe(false);
    expect(result.error).toBe('User not found');
  });

  it('handles EventBridge errors', async () => {
    mockEventBridgeClient.prototype.send = jest.fn().mockRejectedValue(new Error('EventBridge error'));
    const event = { arguments: { userId: 'user-123' }, identity: adminIdentity } as any;
    const result = await handler(event, mockContext);

    expect(result.success).toBe(false);
    expect(result.error).toBe('EventBridge error');
  });
});
