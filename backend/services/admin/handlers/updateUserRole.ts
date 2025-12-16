/**
 * Update User Role Handler
 * Week 11 Day 3: User Management Service
 * 
 * Handler for updateUserRole GraphQL mutation
 * Allows admins to change user roles
 */

import { Context } from 'aws-lambda';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { UserManager } from '../lib/user-management/userManager';
import type { UserRole, UserSearchResult, AdminContext } from '../types/admin.types';

const eventBridgeClient = new EventBridgeClient({ region: process.env.AWS_REGION });
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || 'tems-event-bus-dev';

interface UpdateUserRoleEvent {
  arguments: {
    userId: string;
    role: UserRole;
    reason?: string;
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

interface UpdateUserRoleResponse {
  success: boolean;
  user?: UserSearchResult;
  error?: string;
  message?: string;
}

/**
 * Handler for updateUserRole mutation
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 */
export const handler = async (
  event: UpdateUserRoleEvent,
  context: Context
): Promise<UpdateUserRoleResponse> => {
  console.log('updateUserRole handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const { userId, role, reason } = event.arguments;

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

    // Only SUPER_ADMIN can create other admins
    if ((role === 'ADMINISTRATOR' || role === 'SUPER_ADMIN') && !adminContext.groups.includes('SUPER_ADMIN')) {
      return {
        success: false,
        error: 'Unauthorized: Only SUPER_ADMIN can assign administrator roles',
      };
    }

    console.log(`Updating user ${userId} role to ${role}`);

    const userManager = new UserManager();
    const updatedUser = await userManager.updateUserRole(userId, role, adminContext.userId);

    // Publish event to EventBridge
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'tems.admin',
            DetailType: 'UserRoleUpdated',
            Detail: JSON.stringify({
              userId,
              newRole: role,
              oldRole: updatedUser.role,
              updatedBy: adminContext.userId,
              updatedByEmail: adminContext.userEmail,
              reason,
              timestamp: new Date().toISOString(),
            }),
            EventBusName: EVENT_BUS_NAME,
          },
        ],
      })
    );

    console.log(`User role updated successfully: ${userId} -> ${role}`);

    return {
      success: true,
      user: updatedUser,
      message: `User role updated to ${role}`,
    };
  } catch (error: any) {
    console.error('Error in updateUserRole handler:', error);

    return {
      success: false,
      error: error.message || 'Failed to update user role',
    };
  }
};
