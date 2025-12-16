/**
 * Get User Detail Handler
 * Week 12: Admin User Management
 *
 * Lambda handler for getUserDetail GraphQL query
 * Returns detailed user information including activity log
 */

import { Context } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import type { AdminContext } from '../types/admin.types';

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;

interface GetUserDetailEvent {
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
  request?: {
    headers?: {
      'x-forwarded-for'?: string;
      'user-agent'?: string;
    };
  };
}

export const handler = async (
  event: GetUserDetailEvent,
  context: Context
): Promise<any> => {
  console.log('getUserDetail handler invoked');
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

    // Verify authorization
    const allowedGroups = ['Administrators', 'ADMINISTRATOR', 'SUPER_ADMIN'];
    const hasPermission = adminContext.groups.some((group) =>
      allowedGroups.includes(group)
    );

    if (!hasPermission) {
      throw new Error('Unauthorized: Admin access required');
    }

    const { userId } = event.arguments;

    // Get user metadata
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
      throw new Error('User not found');
    }

    // Get user registrations count
    const registrationsResult = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}#REGISTRATIONS`,
        },
        Select: 'COUNT',
      })
    );

    // Get events organized (if organizer)
    const eventsResult = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: {
          ':pk': `ORGANIZER#${userId}`,
        },
        Select: 'COUNT',
      })
    );

    const user = userResult.Item;

    return {
      userId: user.id || userId,
      email: user.email,
      givenName: user.givenName || user.firstName,
      familyName: user.familyName || user.lastName,
      role: user.role || 'PARTICIPANT',
      status: user.status || 'ACTIVE',
      phoneNumber: user.phoneNumber,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      registrationCount: registrationsResult.Count || 0,
      eventsOrganized: eventsResult.Count || 0,
      eventsAttended: 0, // TODO: Calculate from attended registrations
      waitlistCount: 0, // TODO: Calculate from waitlisted registrations
      activityLog: [], // TODO: Implement activity log retrieval
    };
  } catch (error: any) {
    console.error('Error in getUserDetail handler:', error);
    throw error;
  }
};
