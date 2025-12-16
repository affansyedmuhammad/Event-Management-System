/**
 * Force Cancel Event Handler
 * Week 12: Admin Event Management
 *
 * Lambda handler for forceCancelEvent GraphQL mutation
 * Allows admins to forcefully cancel events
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

interface ForceCancelEventEvent {
  arguments: {
    eventId: string;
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
  event: ForceCancelEventEvent,
  context: Context
): Promise<AdminResponse> => {
  console.log('forceCancelEvent handler invoked');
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
      return {
        success: false,
        message: 'Unauthorized: Admin access required',
        error: {
          code: 'UNAUTHORIZED',
          message: 'Only Admins can force cancel events',
          details: null,
        },
      };
    }

    const { eventId, reason } = event.arguments;

    // Check if event exists
    const eventResult = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `EVENT#${eventId}`,
          SK: 'METADATA',
        },
      })
    );

    if (!eventResult.Item) {
      return {
        success: false,
        message: 'Event not found',
        error: {
          code: 'NOT_FOUND',
          message: `Event with ID ${eventId} does not exist`,
          details: null,
        },
      };
    }

    const eventItem = eventResult.Item;

    // Check if event is already cancelled
    if (eventItem.status === 'CANCELLED') {
      return {
        success: false,
        message: 'Event is already cancelled',
        error: {
          code: 'ALREADY_CANCELLED',
          message: 'This event has already been cancelled',
          details: null,
        },
      };
    }

    // Update event status to CANCELLED
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `EVENT#${eventId}`,
          SK: 'METADATA',
        },
        UpdateExpression: 'SET #status = :status, cancelledAt = :cancelledAt, cancelledBy = :cancelledBy, cancellationReason = :reason, adminCancelled = :adminCancelled',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':status': 'CANCELLED',
          ':cancelledAt': new Date().toISOString(),
          ':cancelledBy': adminContext.userId,
          ':reason': reason,
          ':adminCancelled': true,
        },
      })
    );

    // Publish event to EventBridge for notifications
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: EVENT_BUS_NAME,
            Source: 'admin.event',
            DetailType: 'EventForceCancelled',
            Detail: JSON.stringify({
              eventId,
              eventTitle: eventItem.title,
              cancelledBy: adminContext.userId,
              reason,
              timestamp: new Date().toISOString(),
            }),
          },
        ],
      })
    );

    console.log(`Event ${eventId} force cancelled by admin ${adminContext.userName}`);

    return {
      success: true,
      message: 'Event cancelled successfully',
      data: JSON.stringify({
        eventId,
        cancelledAt: new Date().toISOString(),
        reason,
      }),
    };
  } catch (error: any) {
    console.error('Error in forceCancelEvent handler:', error);
    return {
      success: false,
      message: 'Failed to cancel event',
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message,
        details: null,
      },
    };
  }
};
