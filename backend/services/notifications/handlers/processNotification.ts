import { EventBridgeEvent, Context } from 'aws-lambda';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';
import { SignatureV4 } from '@smithy/signature-v4';
import { Sha256 } from '@aws-crypto/sha256-js';
import { HttpRequest } from '@smithy/protocol-http';
import { preferencesManager } from '../lib/preferences/preferencesManager';
import { doNotDisturbChecker } from '../lib/preferences/doNotDisturbChecker';
import {
  NotificationEvent,
  NotificationType,
  NotificationChannel,
  NotificationPriority,
  SendEmailRequest,
  CreateInAppNotificationRequest,
} from '../types/notification.types';

const lambdaClient = new LambdaClient({ region: process.env.AWS_REGION || 'us-east-1' });
const STAGE = process.env.STAGE || 'dev';
const APPSYNC_API_URL = process.env.APPSYNC_API_URL!;
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';

/**
 * Call AppSync GraphQL mutation to create in-app notification
 * This triggers the subscription for real-time updates
 */
async function callAppSyncMutation(
  userId: string,
  notificationType: NotificationType,
  priority: NotificationPriority,
  data: Record<string, any>,
  eventId: string
): Promise<void> {
  const mutation = `
    mutation CreateInAppNotification($input: CreateNotificationInput!) {
      createInAppNotification(input: $input) {
        notificationId
        userId
        type
        priority
        title
        message
        actionUrl
        read
        createdAt
      }
    }
  `;

  const variables = {
    input: {
      userId,
      type: notificationType,
      priority,
      title: getNotificationTitle(notificationType, data),
      message: getNotificationMessage(notificationType, data),
      actionUrl: data.eventUrl,
      data: JSON.stringify(data),
      metadata: JSON.stringify({ eventId }),
    },
  };

  try {
    // Get credentials from Lambda execution role
    const credentials = fromNodeProviderChain();

    // Prepare HTTP request
    const url = new URL(APPSYNC_API_URL);
    const request = new HttpRequest({
      method: 'POST',
      protocol: url.protocol,
      hostname: url.hostname,
      path: url.pathname,
      headers: {
        'Content-Type': 'application/json',
        host: url.hostname,
      },
      body: JSON.stringify({ query: mutation, variables }),
    });

    // Sign with IAM credentials
    const signer = new SignatureV4({
      credentials: await credentials(),
      region: AWS_REGION,
      service: 'appsync',
      sha256: Sha256,
    });

    const signedRequest = await signer.sign(request);

    // Make the request
    const response = await fetch(APPSYNC_API_URL, {
      method: 'POST',
      headers: signedRequest.headers,
      body: signedRequest.body,
    });

    const result: any = await response.json();

    if (result.errors) {
      console.error('AppSync mutation errors:', JSON.stringify(result.errors));
      throw new Error(`AppSync mutation failed: ${result.errors[0].message}`);
    }

    console.log('✅ In-app notification created via AppSync:', result.data?.createInAppNotification?.notificationId);
  } catch (error: any) {
    console.error('Error calling AppSync mutation:', error);
    throw error;
  }
}

/**
 * Helper functions for notification titles and messages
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

function getNotificationMessage(
  notificationType: NotificationType,
  data: Record<string, any>
): string {
  const messages: Record<NotificationType, (data: any) => string> = {
    [NotificationType.REGISTRATION_CONFIRMED]: (d: any) =>
      `You're registered for ${d.eventTitle} on ${d.eventDate}`,

    [NotificationType.WAITLIST_ADDED]: (d) =>
      `You're on the waitlist for ${d.eventTitle}`,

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

/**
 * Main notification processor - orchestrates notification sending
 * Triggered by EventBridge events from registration and event services
 *
 * Flow:
 * 1. Receive domain event from EventBridge
 * 2. Determine notification type and recipients
 * 3. Check user preferences
 * 4. Check Do Not Disturb hours
 * 5. Send via appropriate channels (email, in-app)
 * 6. Track delivery status
 */
export const handler = async (
  event: EventBridgeEvent<string, NotificationEvent>,
  context: Context
): Promise<void> => {
  console.log('Processing notification event:', JSON.stringify(event, null, 2));

  const { detail, 'detail-type': detailType } = event;

  try {
    // Map EventBridge detail-type to NotificationType
    const notificationType = mapEventToNotificationType(detailType);

    if (!notificationType) {
      console.warn(`Unknown event type: ${detailType}`);
      return;
    }

    // Extract recipients from event detail
    const recipients = extractRecipients(detail, notificationType);

    if (!recipients || recipients.length === 0) {
      console.warn('No recipients found for notification');
      return;
    }

    // Process each recipient
    await Promise.allSettled(
      recipients.map(async (recipient) => {
        try {
          // Get user preferences
          const preferences = await preferencesManager.getPreferences(recipient.userId);

          // Check if user wants this notification type
          if (!preferences.enabledTypes[notificationType]) {
            console.log(`User ${recipient.userId} has disabled ${notificationType} notifications`);
            return;
          }

          // Determine priority
          const priority = getNotificationPriority(notificationType);

//           // Check Do Not Disturb hours (skip for high priority)
//           if (priority !== NotificationPriority.HIGH) {
//             const isInDND = doNotDisturbChecker.isInDoNotDisturbPeriod(
//               preferences
//             );
//
//             if (isInDND) {
//               const nextAvailable = doNotDisturbChecker.getNextAvailableTime(preferences);
//               console.log(`User ${recipient.userId} is in DND period, scheduling for ${nextAvailable.toISOString()}`);
//               // TODO: Schedule for later (implement with EventBridge scheduler)
//               return;
//             }
//           }

          // Prepare notification data
          const notificationData = prepareNotificationData(
            notificationType,
            detail,
            recipient
          );

          // Send via enabled channels
          const sendPromises: Promise<any>[] = [];

          // Email notification
          if (preferences.emailEnabled) {
            const emailRequest: SendEmailRequest = {
              userId: recipient.userId,
              email: recipient.email,
              notificationType,
              priority,
              data: notificationData,
              metadata: {
                eventId: detail.eventId,
                requestId: context.awsRequestId,
              },
              attempt : 1,
            };

            sendPromises.push(
              lambdaClient.send(
                new InvokeCommand({
                  FunctionName: `terrapin-events-notifications-sendEmail-${STAGE}`,
                  InvocationType: 'Event', // Async invocation
                  Payload: JSON.stringify(emailRequest),
                })
              )
            );
          }

          // In-app notification - Direct Lambda call
          if (preferences.inAppEnabled) {
            const inAppRequest = {
              userId: recipient.userId,
              type: notificationType,
              priority,
              data: notificationData,
              metadata: {
                eventId: detail.eventId,
                requestId: context.awsRequestId,
              },
            };

            sendPromises.push(
              lambdaClient.send(
                new InvokeCommand({
                  FunctionName: `terrapin-events-notifications-create-inapp-${STAGE}`,
                  InvocationType: 'Event', // Async invocation
                  Payload: JSON.stringify({ arguments: { input: inAppRequest } }),
                })
              ).then((result) => {
                console.log(`✅ In-app notification Lambda invoked successfully:`, result);
                return result;
              }).catch((error) => {
                console.error(`❌ Error invoking in-app notification Lambda:`, error);
                throw error;
              })
            );
          }

          await Promise.allSettled(sendPromises);
        } catch (error) {
          console.error(`Error processing notification for ${recipient.userId}:`, error);
          // Continue processing other recipients
        }
      })
    );

    console.log('Notification processing complete');
  } catch (error) {
    console.error('Error in notification processor:', error);
    throw error;
  }
};

/**
 * Map EventBridge detail-type to NotificationType
 */
function mapEventToNotificationType(detailType: string): NotificationType | null {
  const mapping: Record<string, NotificationType> = {
    // Registration events - match actual published DetailType values
    RegistrationCreated: NotificationType.REGISTRATION_CONFIRMED,
    WaitlistAdded: NotificationType.WAITLIST_ADDED,
    WaitlistPromoted: NotificationType.WAITLIST_PROMOTED,
    RegistrationCancelled: NotificationType.REGISTRATION_CANCELLED,
    
    // Event events - these may come from event service
    EventUpdated: NotificationType.EVENT_UPDATED,
    EventCancelled: NotificationType.EVENT_CANCELLED,
    EventReminder24h: NotificationType.EVENT_REMINDER_24H,
    EventReminder1h: NotificationType.EVENT_REMINDER_1H,
  };

  return mapping[detailType] || null;
}

/**
 * Extract recipients from event detail
 */
function extractRecipients(
  detail: NotificationEvent,
  notificationType: NotificationType
): Array<{ userId: string; email: string; timezone?: string }> {
  const recipients: Array<{ userId: string; email: string; timezone?: string }> = [];

  // For user-specific events
  if ('userId' in detail && 'userEmail' in detail) {
    recipients.push({
      userId: detail.userId,
      email: detail.userEmail,
      timezone: detail.userTimezone,
    });
  }

  // For event-wide notifications (updates, cancellations)
  if ('registeredUsers' in detail && Array.isArray(detail.registeredUsers)) {
    recipients.push(...detail.registeredUsers);
  }

  return recipients;
}



/**
 * Get notification priority
 */
function getNotificationPriority(notificationType: NotificationType): NotificationPriority {
  const highPriorityTypes = [
    NotificationType.WAITLIST_PROMOTED,
    NotificationType.EVENT_CANCELLED,
    NotificationType.EVENT_REMINDER_1H,
  ];

  const mediumPriorityTypes = [
    NotificationType.REGISTRATION_CONFIRMED,
    NotificationType.EVENT_UPDATED,
    NotificationType.EVENT_REMINDER_24H,
  ];

  if (highPriorityTypes.includes(notificationType)) {
    return NotificationPriority.HIGH;
  }

  if (mediumPriorityTypes.includes(notificationType)) {
    return NotificationPriority.MEDIUM;
  }

  return NotificationPriority.LOW;
}

/**
 * Prepare notification data for templates
 */
function prepareNotificationData(
  notificationType: NotificationType,
  detail: NotificationEvent,
  recipient: { userId: string; email: string; timezone?: string }
): Record<string, any> {
  const baseData = {
    userName: detail.userName || 'there',
    eventTitle: detail.eventTitle,
    eventDate: detail.eventDate,
    eventTime: detail.eventTime,
    eventLocation: detail.eventLocation,
    eventUrl: `${process.env.FRONTEND_URL}/events/${detail.eventId}`,
    preferencesUrl: `${process.env.FRONTEND_URL}/settings/notifications`,
    unsubscribeUrl: `${process.env.FRONTEND_URL}/unsubscribe?userId=${recipient.userId}`,
    supportUrl: `${process.env.FRONTEND_URL}/support`,
    browseEventsUrl: `${process.env.FRONTEND_URL}/events`,
    currentYear: new Date().getFullYear(),
  };

  // Add type-specific data
  switch (notificationType) {
    case NotificationType.REGISTRATION_CONFIRMED:
      return {
        ...baseData,
        ticketNumber: detail.ticketNumber,
        registrationId: detail.registrationId,
        qrCodeUrl: detail.qrCodeUrl,
      };

    case NotificationType.WAITLIST_ADDED:
      return {
        ...baseData,
        waitlistPosition: detail.waitlistPosition,
        waitlistId: detail.registrationId,
        createdAt: detail.timestamp,
      };

    case NotificationType.WAITLIST_PROMOTED:
      return {
        ...baseData,
        ticketNumber: detail.ticketNumber,
        registrationId: detail.registrationId,
        qrCodeUrl: detail.qrCodeUrl,
        expiresAt: detail.expiresAt,
        confirmUrl: `${process.env.FRONTEND_URL}/registrations/${detail.registrationId}/confirm`,
        declineUrl: `${process.env.FRONTEND_URL}/registrations/${detail.registrationId}/decline`,
      };

    case NotificationType.REGISTRATION_CANCELLED:
      return {
        ...baseData,
        registrationId: detail.registrationId,
        cancelledAt: detail.timestamp,
        cancelledByUser: detail.cancelledByUser,
        cancellationReason: detail.cancellationReason,
        waitlistPromoted: detail.waitlistPromoted,
        canReregister: detail.canReregister,
        feedbackUrl: `${process.env.FRONTEND_URL}/feedback?eventId=${detail.eventId}`,
      };

    case NotificationType.EVENT_UPDATED:
      return {
        ...baseData,
        changes: detail.changes,
        updateMessage: detail.updateMessage,
        titleChanged: detail.changes?.some((c: any) => c.field === 'title'),
        dateChanged: detail.changes?.some((c: any) => c.field === 'date'),
        timeChanged: detail.changes?.some((c: any) => c.field === 'time'),
        locationChanged: detail.changes?.some((c: any) => c.field === 'location'),
        qrCodeUrl: detail.qrCodeUrl,
        cancelUrl: `${process.env.FRONTEND_URL}/registrations/${detail.registrationId}/cancel`,
      };

    case NotificationType.EVENT_CANCELLED:
      return {
        ...baseData,
        cancelledAt: detail.timestamp,
        cancellationReason: detail.cancellationReason,
        organizerMessage: detail.organizerMessage,
        rescheduled: detail.rescheduled,
        autoReregister: detail.autoReregister,
        newEventDate: detail.newEventDate,
        newEventTime: detail.newEventTime,
        newEventUrl: detail.newEventUrl,
      };

    case NotificationType.EVENT_REMINDER_24H:
    case NotificationType.EVENT_REMINDER_1H:
      return {
        ...baseData,
        ticketNumber: detail.ticketNumber,
        qrCodeUrl: detail.qrCodeUrl,
        eventRoom: detail.eventRoom,
        requirements: detail.requirements,
        parkingInfo: detail.parkingInfo,
        locationMapUrl: detail.locationMapUrl,
        addToCalendarUrl: `${process.env.FRONTEND_URL}/events/${detail.eventId}/calendar`,
        cancelUrl: `${process.env.FRONTEND_URL}/registrations/${detail.registrationId}/cancel`,
        organizerPhone: detail.organizerPhone,
        organizerEmail: detail.organizerEmail,
        eventDescription: detail.eventDescription,
      };

    default:
      return baseData;
  }
}