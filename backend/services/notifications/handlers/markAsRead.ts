import { AppSyncResolverEvent, Context } from 'aws-lambda';
import { getUserIdFromIdentity } from '../../../shared/types/appsync.types';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

const dynamoClient = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const eventBridgeClient = new EventBridgeClient({ region: process.env.AWS_REGION || 'us-east-1' });

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME!;

interface MarkAsReadRequest {
  notificationId: string;
}

interface Notification {
  notificationId: string;
  userId: string;
  type: string;
  priority: string;
  title: string;
  message: string;
  actionUrl?: string | null;
  read: boolean;
  readAt?: string | null;
  createdAt: string;
  data?: Record<string, any> | null;
}

interface MarkAsReadResponse {
  success: boolean;
  notification?: Notification;
  error?: string;
}

/**
 * Mark notification as read
 * Called from GraphQL mutation when user clicks on notification
 * 
 * Updates:
 * - read: true
 * - readAt: current timestamp
 * - updatedAt: current timestamp
 */
export async function handler(
  event: AppSyncResolverEvent<MarkAsReadRequest>,
  context: Context
): Promise<MarkAsReadResponse> {
  // Get userId from identity (AppSync resolves this)
  const userId = getUserIdFromIdentity(event.identity);
  const { notificationId } = event.arguments;
  
  if (!userId) {
    return {
      success: false,
      error: 'User not authenticated',
    };
  }

  console.log('Marking notification as read:', { userId, notificationId });

  try {
    const timestamp = new Date().toISOString();

    // Update notification in DynamoDB
    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `USER#${userId}`,
          SK: `NOTIFICATION#${notificationId}`,
        },
        UpdateExpression: 'SET #read = :true, #readAt = :timestamp, #updatedAt = :timestamp',
        ConditionExpression: 'attribute_exists(PK) AND attribute_exists(SK)',
        ExpressionAttributeNames: {
          '#read': 'read',
          '#readAt': 'readAt',
          '#updatedAt': 'updatedAt',
        },
        ExpressionAttributeValues: {
          ':true': true,
          ':timestamp': timestamp,
        },
        ReturnValues: 'ALL_NEW',
      })
    );

    // Publish event for real-time update (AppSync subscription)
    await eventBridgeClient.send(
      new PutEventsCommand({
        Entries: [
          {
            Source: 'tems.notifications',
            DetailType: 'NotificationRead',
            Detail: JSON.stringify({
              userId,
              notificationId,
              readAt: timestamp,
            }),
            EventBusName: EVENT_BUS_NAME,
          },
        ],
      })
    );

    console.log('Notification marked as read:', { userId, notificationId });
    console.log('🔥 Updated notification result:', JSON.stringify(result.Attributes, null, 2));

    // Return the updated notification object for GraphQL
    const updatedNotification: Notification = {
      notificationId: result.Attributes?.notificationId || notificationId,
      userId: result.Attributes?.userId || userId,
      type: result.Attributes?.type || 'REGISTRATION_CONFIRMED',
      priority: result.Attributes?.priority || 'MEDIUM',
      title: result.Attributes?.title || 'Notification',
      message: result.Attributes?.message || '',
      actionUrl: result.Attributes?.actionUrl || null,
      read: result.Attributes?.read || true,
      readAt: result.Attributes?.readAt || null,
      createdAt: result.Attributes?.createdAt || new Date().toISOString(),
      data: result.Attributes?.data || null,
    };

    console.log('🔥 Returning notification:', JSON.stringify(updatedNotification, null, 2));
    return {
      success: true,
      notification: updatedNotification,
    };
  } catch (error: any) {
    console.error('Error marking notification as read:', error);

    if (error.name === 'ConditionalCheckFailedException') {
      return {
        success: false,
        error: 'Notification not found',
      };
    }

    return {
      success: false,
      error: error.message,
    };
  }
};
