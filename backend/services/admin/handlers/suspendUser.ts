/**
 * Suspend User Handler
 * Week 11 Day 3: User Management Service
 * 
 * Handler for suspendUser GraphQL mutation
 * Allows admins to suspend user accounts
 */

import { Context } from 'aws-lambda';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { UserManager } from '../lib/user-management/userManager';
import type { UserSearchResult, AdminContext } from '../types/admin.types';

const eventBridgeClient = new EventBridgeClient({ region: process.env.AWS_REGION });
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'tems-event-bus-dev';

interface SuspendUserEvent {
  arguments: {
    userId: string;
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

interface SuspendUserResponse {
  success: boolean;
  user?: UserSearchResult;
  error?: string;
  message?: string;
}

/**
 * Handler for suspendUser mutation
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 */
export const handler = async (
  event: SuspendUserEvent,
  context: Context
): Promise<SuspendUserResponse> => {
  console.log('suspendUser handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const { userId, reason } = event.arguments;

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
        error: 'Suspension reason must be at least 10 characters',
      };
    }

    console.log(`Suspending user: ${userId}`);

    const userManager = new UserManager();
    const suspendedUser = await userManager.suspendUser(userId, reason, adminContext.userId);

    // Publish event to EventBridge
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'tems.admin',
            DetailType: 'UserSuspended',
            Detail: JSON.stringify({
              userId,
              suspendedBy: adminContext.userId,
              suspendedByEmail: adminContext.userEmail,
              reason,
              timestamp: new Date().toISOString(),
            }),
            EventBusName: EVENT_BUS_NAME,
          },
        ],
      })
    );

    console.log(`User suspended successfully: ${userId}`);

    return {
      success: true,
      user: suspendedUser,
      message: 'User account suspended',
    };
  } catch (error: any) {
    console.error('Error in suspendUser handler:', error);

    return {
      success: false,
      error: error.message || 'Failed to suspend user',
    };
  }
};
