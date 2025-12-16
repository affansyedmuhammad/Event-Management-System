/**
 * User Manager
 * Week 11 Day 3: User Management Service
 * 
 * Manages user-related admin operations:
 * - Search users with filters
 * - Update user roles
 * - Suspend/activate user accounts
 * - Get user activity summaries
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, UpdateCommand, GetCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import {
  UserRole,
  UserStatus,
  type UserSearchResult,
  type UserList,
  type UserActivitySummary,
  type UserSearchInput,
} from '../../types/admin.types';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;

export class UserManager {
  /**
   * Search users with optional filters
   * Uses GSI5 for efficient querying by role/status
   */
  async searchUsers(input: UserSearchInput): Promise<UserList> {
    console.log('Searching users:', input);

    try {
      let users: UserSearchResult[] = [];

      // If filtering by role, use GSI5 for efficiency
      if (input.role) {
        users = await this.searchByRole(input.role, input.limit || 50);
      }
      // If filtering by status, query by status
      else if (input.status) {
        users = await this.searchByStatus(input.status, input.limit || 50);
      }
      // Otherwise, scan all users
      else {
        users = await this.getAllUsers(input.limit || 50);
      }

      // Apply text search filter if query provided
      if (input.query) {
        users = this.filterBySearchTerm(users, input.query);
      }

      console.log(`Found ${users.length} users matching criteria`);

      return {
        users,
        total: users.length,
        nextToken: input.nextToken,
      };
    } catch (error) {
      console.error('Error searching users:', error);
      throw error;
    }
  }

  /**
   * Search users by role using GSI5
   */
  private async searchByRole(role: UserRole, limit: number): Promise<UserSearchResult[]> {
    console.log(`Querying users by role: ${role}`);

    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI5',
        KeyConditionExpression: 'GSI5PK = :pk AND begins_with(GSI5SK, :sk)',
        ExpressionAttributeValues: {
          ':pk': 'ADMIN#USER#ROLE',
          ':sk': `${role}#`,
        },
        Limit: limit,
      })
    );

    const users = (result.Items || []).map((item) => this.mapToUserSearchResult(item));
    console.log(`Found ${users.length} users with role ${role}`);

    return users;
  }

  /**
   * Search users by status
   */
  private async searchByStatus(status: UserStatus, limit: number): Promise<UserSearchResult[]> {
    console.log(`Querying users by status: ${status}`);

    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'begins_with(PK, :userPrefix) AND SK = :profileSK AND #status = :status',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':userPrefix': 'USER#',
          ':profileSK': 'PROFILE',
          ':status': status,
        },
        Limit: limit,
      })
    );

    const users = (result.Items || []).map((item) => this.mapToUserSearchResult(item));
    console.log(`Found ${users.length} users with status ${status}`);

    return users;
  }

  /**
   * Get all users (no filters)
   */
  private async getAllUsers(limit: number): Promise<UserSearchResult[]> {
    console.log('Getting all users...');

    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'begins_with(PK, :userPrefix) AND SK = :profileSK',
        ExpressionAttributeValues: {
          ':userPrefix': 'USER#',
          ':profileSK': 'PROFILE',
        },
        Limit: limit,
      })
    );

    const users = (result.Items || []).map((item) => this.mapToUserSearchResult(item));
    console.log(`Found ${users.length} total users`);

    return users;
  }

  /**
   * Map DynamoDB item to UserSearchResult
   */
  private mapToUserSearchResult(item: Record<string, any>): UserSearchResult {
    return {
      userId: item.userId || item.id || item.PK?.replace('USER#', ''),
      email: item.email,
      givenName: item.givenName,
      familyName: item.familyName,
      role: item.role,
      status: item.status || UserStatus.ACTIVE,
      createdAt: item.createdAt,
      lastLoginAt: item.lastLoginAt,
      registrationCount: item.registrationCount || 0,
      eventsOrganized: item.eventsOrganized,
      eventsAttended: item.eventsAttended,
      waitlistCount: item.waitlistCount,
    };
  }

  /**
   * Filter users by search term (name or email)
   */
  private filterBySearchTerm(users: UserSearchResult[], searchTerm: string): UserSearchResult[] {
    const term = searchTerm.toLowerCase();
    return users.filter(
      (user) =>
        user.email.toLowerCase().includes(term) ||
        user.givenName.toLowerCase().includes(term) ||
        user.familyName.toLowerCase().includes(term)
    );
  }

  /**
   * Update user role
   */
  async updateUserRole(userId: string, newRole: UserRole, adminId: string): Promise<UserSearchResult> {
    console.log(`Updating user role: ${userId} -> ${newRole}`);

    try {
      // Get current user data
      const currentUser = await this.getUserById(userId);
      if (!currentUser) {
        throw new Error(`User not found: ${userId}`);
      }

      const oldRole = currentUser.role;

      // Update user profile
      await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: {
            PK: `USER#${userId}`,
            SK: 'PROFILE',
          },
          UpdateExpression: 'SET #role = :newRole, updatedAt = :now, updatedBy = :adminId',
          ExpressionAttributeNames: {
            '#role': 'role',
          },
          ExpressionAttributeValues: {
            ':newRole': newRole,
            ':now': new Date().toISOString(),
            ':adminId': adminId,
          },
        })
      );

      // Update GSI5 keys for new role
      await this.updateGSI5Keys(userId, oldRole, newRole, currentUser.createdAt);

      console.log(`User role updated successfully: ${userId}`);

      // Return updated user
      return {
        ...currentUser,
        role: newRole,
      };
    } catch (error) {
      console.error('Error updating user role:', error);
      throw error;
    }
  }

  /**
   * Suspend user account
   */
  async suspendUser(userId: string, reason: string, adminId: string): Promise<UserSearchResult> {
    console.log(`Suspending user: ${userId}`);

    try {
      const currentUser = await this.getUserById(userId);
      if (!currentUser) {
        throw new Error(`User not found: ${userId}`);
      }

      await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: {
            PK: `USER#${userId}`,
            SK: 'PROFILE',
          },
          UpdateExpression:
            'SET #status = :status, suspendedAt = :now, suspendedBy = :adminId, suspensionReason = :reason, updatedAt = :now',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':status': UserStatus.SUSPENDED,
            ':now': new Date().toISOString(),
            ':adminId': adminId,
            ':reason': reason,
          },
        })
      );

      console.log(`User suspended successfully: ${userId}`);

      return {
        ...currentUser,
        status: UserStatus.SUSPENDED,
      };
    } catch (error) {
      console.error('Error suspending user:', error);
      throw error;
    }
  }

  /**
   * Activate user account
   */
  async activateUser(userId: string, adminId: string): Promise<UserSearchResult> {
    console.log(`Activating user: ${userId}`);

    try {
      const currentUser = await this.getUserById(userId);
      if (!currentUser) {
        throw new Error(`User not found: ${userId}`);
      }

      await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: {
            PK: `USER#${userId}`,
            SK: 'PROFILE',
          },
          UpdateExpression:
            'SET #status = :status, activatedAt = :now, activatedBy = :adminId, updatedAt = :now REMOVE suspendedAt, suspendedBy, suspensionReason',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':status': UserStatus.ACTIVE,
            ':now': new Date().toISOString(),
            ':adminId': adminId,
          },
        })
      );

      console.log(`User activated successfully: ${userId}`);

      return {
        ...currentUser,
        status: UserStatus.ACTIVE,
      };
    } catch (error) {
      console.error('Error activating user:', error);
      throw error;
    }
  }

  /**
   * Get user activity summary
   */
  async getUserActivity(userId: string): Promise<UserActivitySummary> {
    console.log(`Getting activity summary for user: ${userId}`);

    try {
      const [eventsOrganized, eventsAttended, activeRegistrations, waitlistCount, noShowCount] =
        await Promise.all([
          this.countEventsOrganized(userId),
          this.countEventsAttended(userId),
          this.countActiveRegistrations(userId),
          this.countWaitlistItems(userId),
          this.countNoShows(userId),
        ]);

      const summary: UserActivitySummary = {
        userId,
        eventsOrganized,
        eventsAttended,
        activeRegistrations,
        waitlistCount,
        noShowCount,
        lastActivity: new Date().toISOString(),
      };

      console.log('User activity summary:', summary);
      return summary;
    } catch (error) {
      console.error('Error getting user activity:', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  private async getUserById(userId: string): Promise<UserSearchResult | null> {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `USER#${userId}`,
          SK: 'PROFILE',
        },
      })
    );

    if (!result.Item) {
      return null;
    }

    return this.mapToUserSearchResult(result.Item);
  }

  /**
   * Update GSI5 keys when role changes
   */
  private async updateGSI5Keys(
    userId: string,
    oldRole: UserRole,
    newRole: UserRole,
    createdAt: string
  ): Promise<void> {
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `USER#${userId}`,
          SK: 'PROFILE',
        },
        UpdateExpression: 'SET GSI5PK = :pk, GSI5SK = :sk',
        ExpressionAttributeValues: {
          ':pk': 'ADMIN#USER#ROLE',
          ':sk': `${newRole}#${createdAt}#${userId}`,
        },
      })
    );
  }

  /**
   * Count events organized by user
   */
  private async countEventsOrganized(userId: string): Promise<number> {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        ExpressionAttributeValues: {
          ':pk': `ORG#${userId}`,
          ':sk': 'EVENT#',
        },
        Select: 'COUNT',
      })
    );
    return result.Count || 0;
  }

  /**
   * Count events attended by user
   */
  private async countEventsAttended(userId: string): Promise<number> {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        FilterExpression: '#status = :status',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}`,
          ':sk': 'REGISTRATION#',
          ':status': 'ATTENDED',
        },
        Select: 'COUNT',
      })
    );
    return result.Count || 0;
  }

  /**
   * Count active registrations
   */
  private async countActiveRegistrations(userId: string): Promise<number> {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        FilterExpression: '#status = :status',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}`,
          ':sk': 'REGISTRATION#',
          ':status': 'REGISTERED',
        },
        Select: 'COUNT',
      })
    );
    return result.Count || 0;
  }

  /**
   * Count waitlist items
   */
  private async countWaitlistItems(userId: string): Promise<number> {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        FilterExpression: '#status = :status',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}`,
          ':sk': 'REGISTRATION#',
          ':status': 'WAITLISTED',
        },
        Select: 'COUNT',
      })
    );
    return result.Count || 0;
  }

  /**
   * Count no-shows
   */
  private async countNoShows(userId: string): Promise<number> {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        FilterExpression: '#status = :status',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}`,
          ':sk': 'REGISTRATION#',
          ':status': 'NO_SHOW',
        },
        Select: 'COUNT',
      })
    );
    return result.Count || 0;
  }
}
