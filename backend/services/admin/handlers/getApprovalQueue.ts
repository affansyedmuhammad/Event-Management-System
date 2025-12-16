/**
 * Get Approval Queue Handler  
 * Week 11 Day 4: Event Approval System
 * 
 * Handler for getApprovalQueue GraphQL query
 * Returns list of events pending approval
 */

import { Context } from 'aws-lambda';
import { ApprovalManager } from '../lib/approval/approvalManager';
import type { ApprovalQueueInput, ApprovalQueue, AdminContext } from '../types/admin.types';

interface GetApprovalQueueEvent {
  arguments: {
    input?: ApprovalQueueInput;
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

interface GetApprovalQueueResponse {
  success: boolean;
  data?: ApprovalQueue;
  error?: string;
}

/**
 * Handler for getApprovalQueue query
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 * Returns ApprovalQueue directly to match GraphQL schema
 */
export const handler = async (
  event: GetApprovalQueueEvent,
  context: Context
): Promise<ApprovalQueue> => {
  console.log('getApprovalQueue handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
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
      throw new Error('Unauthorized: Admin access required');
    }

    const approvalManager = new ApprovalManager();
    const queue = await approvalManager.getApprovalQueue(event.arguments.input || {});

    console.log(`Retrieved ${queue.items.length} items from approval queue`);

    // Return ApprovalQueue directly to match GraphQL schema
    return queue;
  } catch (error: any) {
    console.error('Error in getApprovalQueue handler:', error);
    throw new Error(error.message || 'Failed to retrieve approval queue');
  }
};
