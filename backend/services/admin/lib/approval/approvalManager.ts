/**
 * Approval Manager
 * Week 11 Day 4: Event Approval System
 * 
 * Manages event approval queue and operations:
 * - Get approval queue with filters
 * - Approve/reject events
 * - Bulk approval operations
 * - Priority calculation
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  QueryCommand,
  UpdateCommand,
  GetCommand,
  BatchWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import type {
  ApprovalQueueItem,
  ApprovalQueue,
  ApprovalQueueInput,
  BulkApprovalResult,
  ApprovalResult,
  EventDetails,
} from '../../types/admin.types';
import {
  ApprovalStatus,
  ApprovalPriority,
  UserRole,
  UserStatus,
} from '../../types/admin.types';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;

export class ApprovalManager {
  /**
   * Get approval queue with optional filters
   * Uses GSI5 for efficient querying
   */
  async getApprovalQueue(input: ApprovalQueueInput = {}): Promise<ApprovalQueue> {
    console.log('Getting approval queue:', input);

    try {
      const status = input.status || ApprovalStatus.PENDING;
      const limit = input.limit || 50;

      // Query GSI5 for events pending approval
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          IndexName: 'GSI5',
          KeyConditionExpression: 'GSI5PK = :pk AND begins_with(GSI5SK, :sk)',
          ExpressionAttributeValues: {
            ':pk': 'ADMIN#APPROVAL',
            ':sk': `${status}#`,
          },
          Limit: limit,
        })
      );

      const items = result.Items || [];
      console.log(`Found ${items.length} items in approval queue`);

      // Map to approval queue items
      const queueItems: ApprovalQueueItem[] = await Promise.all(
        items.map((item) => this.mapToApprovalQueueItem(item))
      );

      // Filter by priority if specified
      let filteredItems = queueItems;
      if (input.priority) {
        filteredItems = queueItems.filter((item) => item.priority === input.priority);
      }

      // Sort by priority (URGENT > HIGH > MEDIUM > LOW) then by submitted date
      filteredItems.sort((a, b) => {
        const priorityOrder = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
        const priorityDiff =
          priorityOrder[b.priority as keyof typeof priorityOrder] -
          priorityOrder[a.priority as keyof typeof priorityOrder];

        if (priorityDiff !== 0) return priorityDiff;

        // If same priority, sort by submission date (oldest first)
        return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
      });

      return {
        items: filteredItems,
        total: filteredItems.length,
        nextToken: input.nextToken,
      };
    } catch (error) {
      console.error('Error getting approval queue:', error);
      throw error;
    }
  }

  /**
   * Approve an event
   */
  async approveEvent(
    eventId: string,
    notes: string | undefined,
    adminId: string
  ): Promise<ApprovalQueueItem> {
    console.log(`Approving event: ${eventId}`);

    try {
      // Update event status
      await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: {
            PK: `EVENT#${eventId}`,
            SK: 'METADATA',
          },
          UpdateExpression:
            'SET #status = :approved, approvedAt = :now, approvedBy = :adminId, approvalNotes = :notes, updatedAt = :now',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':approved': 'PUBLISHED', // Change from PENDING_APPROVAL to PUBLISHED
            ':now': new Date().toISOString(),
            ':adminId': adminId,
            ':notes': notes || '',
          },
        })
      );

      // Update GSI5 keys to reflect approval
      await this.updateApprovalGSI5Keys(eventId, ApprovalStatus.APPROVED);

      console.log(`Event approved successfully: ${eventId}`);

      // Return updated approval queue item
      return this.getApprovalQueueItemById(eventId);
    } catch (error) {
      console.error('Error approving event:', error);
      throw error;
    }
  }

  /**
   * Reject an event
   */
  async rejectEvent(
    eventId: string,
    reason: string,
    adminId: string
  ): Promise<ApprovalQueueItem> {
    console.log(`Rejecting event: ${eventId}`);

    try {
      // Validate reason
      if (!reason || reason.trim().length < 10) {
        throw new Error('Rejection reason must be at least 10 characters');
      }

      // Update event status
      await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: {
            PK: `EVENT#${eventId}`,
            SK: 'METADATA',
          },
          UpdateExpression:
            'SET #status = :rejected, rejectedAt = :now, rejectedBy = :adminId, rejectionReason = :reason, updatedAt = :now',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':rejected': 'DRAFT', // Send back to draft for revision
            ':now': new Date().toISOString(),
            ':adminId': adminId,
            ':reason': reason,
          },
        })
      );

      // Update GSI5 keys
      await this.updateApprovalGSI5Keys(eventId, ApprovalStatus.REJECTED);

      console.log(`Event rejected successfully: ${eventId}`);

      return this.getApprovalQueueItemById(eventId);
    } catch (error) {
      console.error('Error rejecting event:', error);
      throw error;
    }
  }

  /**
   * Bulk approve events
   */
  async bulkApproveEvents(
    eventIds: string[],
    notes: string | undefined,
    adminId: string
  ): Promise<BulkApprovalResult> {
    console.log(`Bulk approving ${eventIds.length} events`);

    const results: ApprovalResult[] = [];
    let successCount = 0;
    let failureCount = 0;

    // Process in batches of 25 (DynamoDB BatchWrite limit)
    for (let i = 0; i < eventIds.length; i += 25) {
      const batch = eventIds.slice(i, i + 25);

      for (const eventId of batch) {
        try {
          await this.approveEvent(eventId, notes, adminId);
          results.push({
            eventId,
            success: true,
            message: 'Event approved successfully',
          });
          successCount++;
        } catch (error: any) {
          results.push({
            eventId,
            success: false,
            message: error.message || 'Failed to approve event',
          });
          failureCount++;
        }
      }
    }

    console.log(`Bulk approval complete: ${successCount} success, ${failureCount} failures`);

    return {
      successCount,
      failureCount,
      results,
    };
  }

  /**
   * Bulk reject events
   */
  async bulkRejectEvents(
    eventIds: string[],
    reason: string,
    adminId: string
  ): Promise<BulkApprovalResult> {
    console.log(`Bulk rejecting ${eventIds.length} events`);

    const results: ApprovalResult[] = [];
    let successCount = 0;
    let failureCount = 0;

    for (const eventId of eventIds) {
      try {
        await this.rejectEvent(eventId, reason, adminId);
        results.push({
          eventId,
          success: true,
          message: 'Event rejected successfully',
        });
        successCount++;
      } catch (error: any) {
        results.push({
          eventId,
          success: false,
          message: error.message || 'Failed to reject event',
        });
        failureCount++;
      }
    }

    console.log(`Bulk rejection complete: ${successCount} success, ${failureCount} failures`);

    return {
      successCount,
      failureCount,
      results,
    };
  }

  /**
   * Map DynamoDB item to ApprovalQueueItem
   */
  private async mapToApprovalQueueItem(item: Record<string, any>): Promise<ApprovalQueueItem> {
    const eventId = item.eventId || item.PK?.replace('EVENT#', '');

    // Get full event details
    const event = await this.getEventDetails(eventId);

    // Calculate days pending
    const submittedAt = new Date(item.submittedAt || item.createdAt);
    const now = new Date();
    const daysPending = Math.floor((now.getTime() - submittedAt.getTime()) / (1000 * 60 * 60 * 24));

    return {
      eventId,
      event,
      organizerId: event.id,
      organizer: {
        userId: item.organizerId,
        email: item.organizerEmail || '',
        givenName: item.organizerGivenName || '',
        familyName: item.organizerFamilyName || '',
        role: UserRole.ORGANIZER,
        status: UserStatus.ACTIVE,
        createdAt: '',
        registrationCount: 0,
      },
      submittedAt: item.submittedAt || item.createdAt,
      reviewedAt: item.reviewedAt,
      reviewedBy: item.reviewedBy,
      reviewer: item.reviewer,
      status: item.status || ApprovalStatus.PENDING,
      notes: item.notes,
      priority: this.calculatePriority(event, daysPending),
    };
  }

  /**
   * Get event details
   */
  private async getEventDetails(eventId: string): Promise<EventDetails> {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `EVENT#${eventId}`,
          SK: 'METADATA',
        },
      })
    );

    if (!result.Item) {
      throw new Error(`Event not found: ${eventId}`);
    }

    const item = result.Item;

    return {
      id: eventId,
      title: item.title,
      description: item.description,
      startDateTime: item.startDateTime,
      endDateTime: item.endDateTime,
      location: item.location,
      category: item.category,
      capacity: item.capacity,
      tags: item.tags,
      imageUrl: item.imageUrl,
    };
  }

  /**
   * Calculate priority based on event details and pending time
   */
  private calculatePriority(event: EventDetails, daysPending: number): ApprovalPriority {
    const now = new Date();
    const eventStart = new Date(event.startDateTime);
    const daysUntilEvent = Math.floor((eventStart.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    // URGENT: Within 3 days, large capacity, or pending >7 days
    if (daysUntilEvent <= 3 || event.capacity > 200 || daysPending > 7) {
      return ApprovalPriority.URGENT;
    }

    // HIGH: Within 7 days or capacity >100
    if (daysUntilEvent <= 7 || event.capacity > 100) {
      return ApprovalPriority.HIGH;
    }

    // LOW: More than 14 days out
    if (daysUntilEvent > 14) {
      return ApprovalPriority.LOW;
    }

    // MEDIUM: Everything else
    return ApprovalPriority.MEDIUM;
  }

  /**
   * Update GSI5 keys for approval status
   */
  private async updateApprovalGSI5Keys(
    eventId: string,
    status: ApprovalStatus
  ): Promise<void> {
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `EVENT#${eventId}`,
          SK: 'METADATA',
        },
        UpdateExpression: 'SET GSI5PK = :pk, GSI5SK = :sk',
        ExpressionAttributeValues: {
          ':pk': 'ADMIN#APPROVAL',
          ':sk': `${status}#${new Date().toISOString()}#${eventId}`,
        },
      })
    );
  }

  /**
   * Get approval queue item by event ID
   */
  private async getApprovalQueueItemById(eventId: string): Promise<ApprovalQueueItem> {
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `EVENT#${eventId}`,
          SK: 'METADATA',
        },
      })
    );

    if (!result.Item) {
      throw new Error(`Event not found: ${eventId}`);
    }

    return this.mapToApprovalQueueItem(result.Item);
  }
}
