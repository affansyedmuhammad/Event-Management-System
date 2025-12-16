/**
 * Activate User Handler
 * Week 11 Day 3: User Management Service
 * 
 * Handler for activateUser GraphQL mutation
 * Allows admins to reactivate suspended user accounts
 */

import { Context } from 'aws-lambda';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { UserManager } from '../lib/user-management/userManager';
import type { UserSearchResult, AdminContext } from '../types/admin.types';

const eventBridgeClient = new EventBridgeClient({ region: process.env.AWS_REGION });
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'tems-event-bus-dev';

interface ActivateUserEvent {
  arguments: {
    userId: string;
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

interface ActivateUserResponse {
  success: boolean;
  user?: UserSearchResult;
  error?: string;
  message?: string;
}

/**
 * Handler for activateUser mutation
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 */
export const handler = async (
  event: ActivateUserEvent,
  context: Context
): Promise<ActivateUserResponse> => {
  console.log('activateUser handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const { userId } = event.arguments;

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

    console.log(`Activating user: ${userId}`);

    const userManager = new UserManager();
    const activatedUser = await userManager.activateUser(userId, adminContext.userId);

    // Publish event to EventBridge
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'tems.admin',
            DetailType: 'UserActivated',
            Detail: JSON.stringify({
              userId,
              activatedBy: adminContext.userId,
              activatedByEmail: adminContext.userEmail,
              timestamp: new Date().toISOString(),
            }),
            EventBusName: EVENT_BUS_NAME,
          },
        ],
      })
    );

    console.log(`User activated successfully: ${userId}`);

    return {
      success: true,
      user: activatedUser,
      message: 'User account activated',
    };
  } catch (error: any) {
    console.error('Error in activateUser handler:', error);

    return {
      success: false,
      error: error.message || 'Failed to activate user',
    };
  }
};
