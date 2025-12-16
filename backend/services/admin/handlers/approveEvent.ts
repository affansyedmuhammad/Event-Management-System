/**
 * Approve Event Handler
 * Week 11 Day 4: Event Approval System
 * 
 * Handler for approveEvent GraphQL mutation
 * Approves a pending event for publication
 */

import { Context } from 'aws-lambda';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { ApprovalManager } from '../lib/approval/approvalManager';
import type { ApprovalQueueItem, AdminContext } from '../types/admin.types';

const eventBridgeClient = new EventBridgeClient({ region: process.env.AWS_REGION });
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'tems-event-bus-dev';

interface ApproveEventEvent {
  arguments: {
    eventId: string;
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

interface ApproveEventResponse {
  success: boolean;
  item?: ApprovalQueueItem;
  error?: string;
  message?: string;
}

/**
 * Handler for approveEvent mutation
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 */
export const handler = async (
  event: ApproveEventEvent,
  context: Context
): Promise<ApproveEventResponse> => {
  console.log('approveEvent handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const { eventId, notes } = event.arguments;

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

    console.log(`Approving event: ${eventId}`);

    const approvalManager = new ApprovalManager();
    const approvedItem = await approvalManager.approveEvent(eventId, notes, adminContext.userId);

    // Publish event to EventBridge
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'tems.admin',
            DetailType: 'EventApproved',
            Detail: JSON.stringify({
              eventId,
              approvedBy: adminContext.userId,
              approvedByEmail: adminContext.userEmail,
              notes,
              timestamp: new Date().toISOString(),
            }),
            EventBusName: EVENT_BUS_NAME,
          },
        ],
      })
    );

    console.log(`Event approved successfully: ${eventId}`);

    return {
      success: true,
      item: approvedItem,
      message: 'Event approved and published',
    };
  } catch (error: any) {
    console.error('Error in approveEvent handler:', error);

    return {
      success: false,
      error: error.message || 'Failed to approve event',
    };
  }
};
