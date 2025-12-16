/**
 * Tests for bulkApproveEvents handler
 */

import { Context } from 'aws-lambda';
import { handler } from '../../services/admin/handlers/bulkApproveEvents';
import { ApprovalManager } from '../../services/admin/lib/approval/approvalManager';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

jest.mock('@aws-sdk/client-eventbridge');
jest.mock('../../services/admin/lib/approval/approvalManager');

describe('bulkApproveEvents handler', () => {
  const mockContext = { awsRequestId: 'test-request-id' } as Context;
  const mockApprovalManager = ApprovalManager as jest.MockedClass<typeof ApprovalManager>;
  const mockEventBridgeClient = EventBridgeClient as jest.MockedClass<typeof EventBridgeClient>;

  const adminIdentity = {
    sub: 'admin-123',
    username: 'admin@example.com',
    claims: { email: 'admin@example.com', 'cognito:groups': ['ADMINISTRATOR'] },
  };

  const mockBulkResult = {
    successful: ['event-1', 'event-2'],
    failed: [],
    total: 2,
    successCount: 2,
    failureCount: 0,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockEventBridgeClient.prototype.send = jest.fn().mockResolvedValue({});
    mockApprovalManager.prototype.bulkApproveEvents = jest.fn().mockResolvedValue(mockBulkResult);
  });

  it('bulk approves events successfully', async () => {
    const event = {
      arguments: { eventIds: ['event-1', 'event-2'], notes: 'Batch approval' },
      identity: adminIdentity,
    } as any;

    const result = await handler(event, mockContext);

    expect(result.success).toBe(true);
    expect(result.result).toEqual(mockBulkResult);
    expect(mockApprovalManager.prototype.bulkApproveEvents).toHaveBeenCalledWith(
      ['event-1', 'event-2'],
      'Batch approval',
      'admin-123'
    );
  });

  it('validates eventIds array', async () => {
    const event = {
      arguments: { eventIds: [], notes: 'Batch approval' },
      identity: adminIdentity,
    } as any;

    const result = await handler(event, mockContext);

    expect(result.success).toBe(false);
    expect(result.error).toBe('No event IDs provided');
    expect(mockApprovalManager.prototype.bulkApproveEvents).not.toHaveBeenCalled();
  });

  it('denies access without admin group', async () => {
    const event = {
      arguments: { eventIds: ['event-1'] },
      identity: { sub: 'user-456', username: 'user@example.com', claims: { email: 'user@example.com', 'cognito:groups': ['PARTICIPANT'] } },
    } as any;

    const result = await handler(event, mockContext);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Unauthorized: Admin access required');
  });

  it('handles approval manager errors', async () => {
    mockApprovalManager.prototype.bulkApproveEvents = jest.fn().mockRejectedValue(new Error('Bulk approval failed'));
    const event = { arguments: { eventIds: ['event-1'] }, identity: adminIdentity } as any;
    const result = await handler(event, mockContext);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Bulk approval failed');
  });
});
