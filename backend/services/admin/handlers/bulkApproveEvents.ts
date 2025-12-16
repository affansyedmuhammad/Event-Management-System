/**
 * Bulk Approve Events Handler
 * Week 11 Day 4: Event Approval System
 * 
 * Handler for bulkApproveEvents GraphQL mutation
 * Approves multiple events in a single operation
 */

import { Context } from 'aws-lambda';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { ApprovalManager } from '../lib/approval/approvalManager';
import type { BulkApprovalResult, AdminContext } from '../types/admin.types';

const eventBridgeClient = new EventBridgeClient({ region: process.env.AWS_REGION });
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'tems-event-bus-dev';

interface BulkApproveEventsEvent {
  arguments: {
    eventIds: string[];
    notes?: string;
  };
  identity?: {
    sub: string;
    username: string;
    claims: {
      email: string;
      'cognito:groups'?: string[];
    };
  };
}

interface BulkApproveEventsResponse {
  success: boolean;
  result?: BulkApprovalResult;
  error?: string;
  message?: string;
}

/**
 * Handler for bulkApproveEvents mutation
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 */
export const handler = async (
  event: BulkApproveEventsEvent,
  context: Context
): Promise<BulkApproveEventsResponse> => {
  console.log('bulkApproveEvents handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const { eventIds, notes } = event.arguments;

    const adminContext: AdminContext = {
      userId: event.identity?.sub || 'unknown',
      userName: event.identity?.username || 'unknown',
      userEmail: event.identity?.claims?.email || 'unknown',
      groups: event.identity?.claims?.['cognito:groups'] || [],
    };

    // Verify authorization
    const allowedGroups = ['Administrators', 'ADMINISTRATOR', 'SUPER_ADMIN'];
    const hasPermission = adminContext.groups.some((group) =>
      allowedGroups.includes(group)
    );

    if (!hasPermission) {
      return {
        success: false,
        error: 'Unauthorized: Admin access required',
      };
    }

    // Validate input
    if (!eventIds || eventIds.length === 0) {
      return {
        success: false,
        error: 'No event IDs provided',
      };
    }

    if (eventIds.length > 100) {
      return {
        success: false,
        error: 'Cannot approve more than 100 events at once',
      };
    }

    console.log(`Bulk approving ${eventIds.length} events`);

    const approvalManager = new ApprovalManager();
    const result = await approvalManager.bulkApproveEvents(eventIds, notes, adminContext.userId);

    // Publish event to EventBridge
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'tems.admin',
            DetailType: 'BulkEventApproval',
            Detail: JSON.stringify({
              eventIds,
              approvedBy: adminContext.userId,
              approvedByEmail: adminContext.userEmail,
              successCount: result.successCount,
              failureCount: result.failureCount,
              notes,
              timestamp: new Date().toISOString(),
            }),
            EventBusName: EVENT_BUS_NAME,
          },
        ],
      })
    );

    console.log(
      `Bulk approval complete: ${result.successCount} success, ${result.failureCount} failures`
    );

    return {
      success: true,
      result,
      message: `Approved ${result.successCount} of ${eventIds.length} events`,
    };
  } catch (error: any) {
    console.error('Error in bulkApproveEvents handler:', error);

    return {
      success: false,
      error: error.message || 'Failed to bulk approve events',
    };
  }
};
