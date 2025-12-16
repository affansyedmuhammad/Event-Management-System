/**
 * Delete User Handler
 * Week 12: Admin User Management
 *
 * Lambda handler for deleteUser GraphQL mutation
 * Performs soft delete of user account
 */

import { Context } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import type { AdminContext, AdminResponse } from '../types/admin.types';

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const eventBridgeClient = new EventBridgeClient({});

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME!;

interface DeleteUserEvent {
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
  request?: {
    headers?: {
      'x-forwarded-for'?: string;
      'user-agent'?: string;
    };
  };
}

export const handler = async (
  event: DeleteUserEvent,
  context: Context
): Promise<AdminResponse> => {
  console.log('deleteUser handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    // Extract admin context
    const adminContext: AdminContext = {
      userId: event.identity?.sub || 'unknown',
      userName: event.identity?.username || 'unknown',
      userEmail: event.identity?.claims?.email || 'unknown',
      groups: event.identity?.claims?.['cognito:groups'] || [],
      ipAddress: event.request?.headers?.['x-forwarded-for'],
      userAgent: event.request?.headers?.['user-agent'],
    };

    // Verify authorization - only SUPER_ADMIN can delete users
    const allowedGroups = ['SUPER_ADMIN'];
    const hasPermission = adminContext.groups.some((group) =>
      allowedGroups.includes(group)
    );

    if (!hasPermission) {
      return {
        success: false,
        message: 'Unauthorized: Super Admin access required',
        error: {
          code: 'UNAUTHORIZED',
          message: 'Only Super Admins can delete users',
          details: null,
        },
      };
    }

    const { userId, reason } = event.arguments;

    // Check if user exists
    const userResult = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `USER#${userId}`,
          SK: 'METADATA',
        },
      })
    );

    if (!userResult.Item) {
      return {
        success: false,
        message: 'User not found',
        error: {
          code: 'NOT_FOUND',
          message: `User with ID ${userId} does not exist`,
          details: null,
        },
      };
    }

    // Soft delete user (set status to DELETED)
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `USER#${userId}`,
          SK: 'METADATA',
        },
        UpdateExpression: 'SET #status = :status, deletedAt = :deletedAt, deletedBy = :deletedBy, deletionReason = :reason',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':status': 'DELETED',
          ':deletedAt': new Date().toISOString(),
          ':deletedBy': adminContext.userId,
          ':reason': reason,
        },
      })
    );

    // Publish event to EventBridge
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME,
            Source: 'admin.user',
            DetailType: 'UserDeleted',
            Detail: JSON.stringify({
              userId,
              deletedBy: adminContext.userId,
              reason,
              timestamp: new Date().toISOString(),
            }),
          },
        ],
      })
    );

    console.log(`User ${userId} deleted successfully by ${adminContext.userName}`);

    return {
      success: true,
      message: `User account deleted successfully`,
      data: JSON.stringify({ userId, deletedAt: new Date().toISOString() }),
    };
  } catch (error: any) {
    console.error('Error in deleteUser handler:', error);
    return {
      success: false,
      message: 'Failed to delete user',
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message,
        details: null,
      },
    };
  }
};
