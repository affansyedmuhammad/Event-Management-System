/**
 * Search Users Handler
 * Week 11 Day 3: User Management Service
 * 
 * Handler for searchUsers GraphQL query
 * Allows admins to search and filter users
 */

import { Context } from 'aws-lambda';
import { UserManager } from '../lib/user-management/userManager';
import type { UserSearchInput, UserList, AdminContext } from '../types/admin.types';

interface SearchUsersEvent {
  arguments: {
    input: UserSearchInput;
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

/**
 * Handler for searchUsers query
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 * 
 * Returns UserList directly to match GraphQL schema expectation
 */
export const handler = async (
  event: SearchUsersEvent,
  context: Context
): Promise<UserList> => {
  console.log('searchUsers handler invoked');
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

    const userManager = new UserManager();
    const result = await userManager.searchUsers(event.arguments.input);

    console.log(`Found ${result.users.length} users`);

    // Return UserList directly to match GraphQL schema
    return result;
  } catch (error: any) {
    console.error('Error in searchUsers handler:', error);

    // Throw error for AppSync to handle
    throw new Error(error.message || 'Failed to search users');
  }
};
