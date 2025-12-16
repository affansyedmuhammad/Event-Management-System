/**
 * Get User Activity Handler
 * Week 12: Admin User Management
 *
 * Lambda handler for getUserActivity GraphQL query
 * Returns user activity summary
 */

import { Context } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { AdminContext } from '../types/admin.types';

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;

interface GetUserActivityEvent {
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
  event: GetUserActivityEvent,
  context: Context
): Promise<any> => {
  console.log('getUserActivity handler invoked');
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

    // Get all user registrations
    const registrationsResult = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}#REGISTRATIONS`,
        },
      })
    );

    const registrations = registrationsResult.Items || [];

    // Calculate statistics
    const activeRegistrations = registrations.filter(
      (r) => r.status === 'REGISTERED' || r.status === 'ATTENDED'
    ).length;

    const waitlistCount = registrations.filter(
      (r) => r.status === 'WAITLISTED' || r.status === 'PROMOTION_PENDING'
    ).length;

    const noShowCount = registrations.filter(
      (r) => r.status === 'NO_SHOW'
    ).length;

    const eventsAttended = registrations.filter(
      (r) => r.status === 'ATTENDED'
    ).length;

    // Get events organized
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

    // Find most recent activity
    const sortedRegistrations = registrations.sort((a, b) => {
      const dateA = new Date(a.registeredAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.registeredAt || b.createdAt || 0).getTime();
      return dateB - dateA;
    });

    const lastActivity = sortedRegistrations[0]?.registeredAt || sortedRegistrations[0]?.createdAt;

    return {
      userId,
      eventsOrganized: eventsResult.Count || 0,
      eventsAttended,
      activeRegistrations,
      waitlistCount,
      noShowCount,
      lastActivity,
    };
  } catch (error: any) {
    console.error('Error in getUserActivity handler:', error);
    throw error;
  }
};
