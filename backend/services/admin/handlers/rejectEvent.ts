/**
 * Reject Event Handler
 * Week 11 Day 4: Event Approval System
 * 
 * Handler for rejectEvent GraphQL mutation
 * Rejects a pending event and sends it back to draft
 */

import { Context } from 'aws-lambda';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { ApprovalManager } from '../lib/approval/approvalManager';
import type { ApprovalQueueItem, AdminContext } from '../types/admin.types';

const eventBridgeClient = new EventBridgeClient({ region: process.env.AWS_REGION });
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'tems-event-bus-dev';

interface RejectEventEvent {
  arguments: {
    eventId: string;
    reason: string;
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

interface RejectEventResponse {
  success: boolean;
  item?: ApprovalQueueItem;
  error?: string;
  message?: string;
}

/**
 * Handler for rejectEvent mutation
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 */
export const handler = async (
  event: RejectEventEvent,
  context: Context
): Promise<RejectEventResponse> => {
  console.log('rejectEvent handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const { eventId, reason } = event.arguments;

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

    // Validate reason
    if (!reason || reason.trim().length < 10) {
      return {
        success: false,
        error: 'Rejection reason must be at least 10 characters',
      };
    }

    console.log(`Rejecting event: ${eventId}`);

    const approvalManager = new ApprovalManager();
    const rejectedItem = await approvalManager.rejectEvent(eventId, reason, adminContext.userId);

    // Publish event to EventBridge
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'tems.admin',
            DetailType: 'EventRejected',
            Detail: JSON.stringify({
              eventId,
              rejectedBy: adminContext.userId,
              rejectedByEmail: adminContext.userEmail,
              reason,
              timestamp: new Date().toISOString(),
            }),
            EventBusName: EVENT_BUS_NAME,
          },
        ],
      })
    );

    console.log(`Event rejected successfully: ${eventId}`);

    return {
      success: true,
      item: rejectedItem,
      message: 'Event rejected and returned to draft',
    };
  } catch (error: any) {
    console.error('Error in rejectEvent handler:', error);

    return {
      success: false,
      error: error.message || 'Failed to reject event',
    };
  }
};
