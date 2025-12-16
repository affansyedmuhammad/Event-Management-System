import { Context } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { nanoid } from 'nanoid';
import {
  NotificationType,
  NotificationPriority,
  CreateInAppNotificationRequest,
} from '../types/notification.types';

const dynamoClient = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(dynamoClient);

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;

/**
 * Create in-app notification in DynamoDB
 * Returns the created Notification object for AppSync GraphQL subscription
 *
 * CRITICAL: This Lambda is called directly by AppSync as a datasource.
 * It MUST return a Notification object that matches the GraphQL schema
 * to avoid "Cannot return null for non-nullable type" errors.
 *
 * DynamoDB Schema:
 * PK: USER#{userId}
 * SK: NOTIFICATION#{notificationId}
 * GSI1PK: USER#{userId}
 * GSI1SK: NOTIFICATION#{timestamp}#{notificationId}
 */
export async function handler(
  event: any, // AppSync passes context object
  context: Context
): Promise<any> {
  console.log('Creating in-app notification:', JSON.stringify(event, null, 2));

  try {
    // Extract input from AppSync context
    // AppSync passes: event.arguments.input
    const input = event.arguments?.input || event;
    const { userId, type, priority, title, message, actionUrl, data, metadata } = input;

    const notificationId = nanoid();
    const timestamp = new Date().toISOString();
    const ttl = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60; // 30 days

    // Prepare notification item for DynamoDB
    const notificationItem = {
      PK: `USER#${userId}`,
      SK: `NOTIFICATION#${notificationId}`,
      GSI1PK: `USER#${userId}`,
      GSI1SK: `NOTIFICATION#${timestamp}#${notificationId}`,

      notificationId,
      userId,
      type,
      priority,

      title: title || getNotificationTitle(type, data || {}),
      message: message || getNotificationMessage(type, data || {}),
      actionUrl: actionUrl || null,

      read: false,
      readAt: null,

      data: data || null,
      metadata: metadata || null,

      createdAt: timestamp,
      updatedAt: timestamp,
      ttl,
    };

    // Save to DynamoDB
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: notificationItem,
        ConditionExpression: 'attribute_not_exists(PK) AND attribute_not_exists(SK)',
      })
    );

    console.log('✅ Notification saved to DynamoDB:', notificationId);

    // Return Notification object matching GraphQL schema
    // This is what AppSync will publish to subscriptions
    const notificationResponse = {
      notificationId,
      userId,
      type,
      priority,
      title: notificationItem.title,
      message: notificationItem.message,
      actionUrl: notificationItem.actionUrl,
      read: false,
      readAt: null,
      createdAt: timestamp,
      data: notificationItem.data,
    };

    console.log('✅ Returning Notification object for subscription:', notificationResponse);
    return notificationResponse;

  } catch (error: any) {
    console.error('❌ Error creating in-app notification:', error);

    // For AppSync, we should throw an error instead of returning an error object
    // This will be properly handled by AppSync and logged
    throw new Error(`Failed to create notification: ${error.message}`);
  }
}

/**
 * Generate notification title based on type
 */
function getNotificationTitle(
  notificationType: NotificationType,
  data: Record<string, any>
): string {
  const titles: Record<NotificationType, string> = {
    [NotificationType.REGISTRATION_CONFIRMED]: '✅ Registration Confirmed',
    [NotificationType.WAITLIST_ADDED]: '⏳ Added to Waitlist',
    [NotificationType.WAITLIST_PROMOTED]: '🎉 You Got a Spot!',
    [NotificationType.REGISTRATION_CANCELLED]: 'Registration Cancelled',
    [NotificationType.EVENT_UPDATED]: '⚠️ Event Updated',
    [NotificationType.EVENT_CANCELLED]: '❌ Event Cancelled',
    [NotificationType.EVENT_REMINDER_24H]: '⏰ Event Tomorrow',
    [NotificationType.EVENT_REMINDER_1H]: '🚀 Event Starting Soon',
  };

  return titles[notificationType];
}

/**
 * Generate notification message based on type
 */
function getNotificationMessage(
  notificationType: NotificationType,
  data: Record<string, any>
): string {
  const messages: Record<NotificationType, (data: any) => string> = {
    [NotificationType.REGISTRATION_CONFIRMED]: (d: any) =>
      `You're registered for ${d.eventTitle} on ${d.eventDate}`,

    [NotificationType.WAITLIST_ADDED]: (d) => {
      const position = d.waitlistPosition;
      if (position) {
        return `You're #${position} on the waitlist for ${d.eventTitle}`;
      }
      return `You're on the waitlist for ${d.eventTitle}`;
    },

    [NotificationType.WAITLIST_PROMOTED]: (d) =>
      `A spot opened up for ${d.eventTitle}! Confirm within 24 hours.`,

    [NotificationType.REGISTRATION_CANCELLED]: (d) =>
      `Your registration for ${d.eventTitle} has been cancelled`,

    [NotificationType.EVENT_UPDATED]: (d) =>
      `${d.eventTitle} has been updated. Please review the changes.`,

    [NotificationType.EVENT_CANCELLED]: (d) =>
      `${d.eventTitle} has been cancelled. Your registration was automatically cancelled.`,

    [NotificationType.EVENT_REMINDER_24H]: (d) =>
      `${d.eventTitle} is tomorrow at ${d.eventTime}`,

    [NotificationType.EVENT_REMINDER_1H]: (d) =>
      `${d.eventTitle} starts in 1 hour at ${d.eventLocation}`,
  };

  return messages[notificationType](data);
}
