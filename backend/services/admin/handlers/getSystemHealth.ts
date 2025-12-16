/**
 * Get System Health Handler
 * Week 12: Admin System Monitoring
 *
 * Lambda handler for getSystemHealth GraphQL query
 * Returns current system health metrics
 */

import { Context } from 'aws-lambda';
import { DynamoDBClient, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
import type { AdminContext } from '../types/admin.types';

const dynamoClient = new DynamoDBClient({});
const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;

interface GetSystemHealthEvent {
  arguments?: {};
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
  event: GetSystemHealthEvent,
  context: Context
): Promise<any> => {
  console.log('getSystemHealth handler invoked');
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

    // Check DynamoDB table status
    let dbStatus = 'HEALTHY';
    try {
      const tableDescription = await dynamoClient.send(
        new DescribeTableCommand({
          TableName: TABLE_NAME,
        })
      );

      if (tableDescription.Table?.TableStatus !== 'ACTIVE') {
        dbStatus = 'DEGRADED';
      }
    } catch (error) {
      dbStatus = 'DOWN';
      console.error('Error checking DynamoDB status:', error);
    }

    // Calculate system uptime (simplified - assumes Lambda is always running)
    const uptime = Math.floor(process.uptime());

    // Simulate response time check (in production, this would be actual monitoring data)
    const responseTime = Math.floor(Math.random() * 100) + 50; // 50-150ms

    // Simulate error rate (in production, this would come from CloudWatch metrics)
    const errorRate = Math.random() * 0.05; // 0-5% error rate

    // Active users count (simplified - would need actual session tracking)
    const activeUsers = Math.floor(Math.random() * 100); // Placeholder

    return {
      status: dbStatus,
      uptime,
      responseTime,
      errorRate,
      activeUsers,
    };
  } catch (error: any) {
    console.error('Error in getSystemHealth handler:', error);

    // Return degraded status on error
    return {
      status: 'DEGRADED',
      uptime: 0,
      responseTime: 0,
      errorRate: 1.0,
      activeUsers: 0,
    };
  }
};
