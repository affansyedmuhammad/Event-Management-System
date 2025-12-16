/**
 * Audit Logger
 * Week 11 Day 5: Audit Logging & Deployment
 * 
 * Comprehensive audit logging for all admin actions:
 * - Log admin operations
 * - Query audit logs with filters
 * - Track changes and user actions
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';
import {
  AuditAction,
  AuditStatus,
  type AuditLogEntry,
  type AuditLogList,
  type AuditLogInput,
  type AdminContext,
} from '../../types/admin.types';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;

export class AuditLogger {
  /**
   * Log an admin action
   */
  async logAction(
    action: AuditAction,
    resource: string,
    resourceId: string,
    adminContext: AdminContext,
    details?: {
      beforeState?: any;
      afterState?: any;
      reason?: string;
      metadata?: Record<string, any>;
    },
    status: AuditStatus = AuditStatus.SUCCESS
  ): Promise<void> {
    console.log('Logging audit action:', { action, resource, resourceId });

    try {
      const auditId = uuidv4();
      const timestamp = new Date().toISOString();
      const date = timestamp.split('T')[0]; // YYYY-MM-DD

      const auditEntry: Record<string, any> = {
        // Primary keys
        PK: `AUDIT#${auditId}`,
        SK: 'LOG',

        // GSI5 keys for admin queries
        GSI5PK: `ADMIN#AUDIT#${date}`,
        GSI5SK: `LOG#${timestamp}`,

        // Audit data
        auditId,
        timestamp,
        userId: adminContext.userId,
        userName: adminContext.userName,
        userEmail: adminContext.userEmail,
        action,
        resource,
        resourceId,
        status,
        ipAddress: adminContext.ipAddress,
        userAgent: adminContext.userAgent,

        // Optional details
        ...(details?.beforeState && { beforeState: details.beforeState }),
        ...(details?.afterState && { afterState: details.afterState }),
        ...(details?.reason && { reason: details.reason }),
        ...(details?.metadata && { metadata: details.metadata }),

        // Metadata
        createdAt: timestamp,
      };

      await docClient.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: auditEntry,
        })
      );

      console.log('Audit log created:', auditId);
    } catch (error) {
      console.error('Error creating audit log:', error);
      // Don't throw - audit logging failures shouldn't break the main operation
    }
  }

  /**
   * Query audit logs with filters
   */
  async queryAuditLogs(input: AuditLogInput): Promise<AuditLogList> {
    console.log('Querying audit logs:', input);

    try {
      const logs: AuditLogEntry[] = [];

      // If querying by specific user, use efficient query
      if (input.userId) {
        const userLogs = await this.getLogsByUser(input.userId, input.limit || 50);
        logs.push(...userLogs);
      }
      // If querying by date range, use GSI5
      else if (input.startDate && input.endDate) {
        const dateLogs = await this.getLogsByDateRange(
          input.startDate,
          input.endDate,
          input.limit || 50
        );
        logs.push(...dateLogs);
      }
      // Otherwise, scan recent logs
      else {
        const recentLogs = await this.getRecentLogs(input.limit || 50);
        logs.push(...recentLogs);
      }

      // Apply additional filters
      let filteredLogs = logs;

      if (input.action) {
        filteredLogs = filteredLogs.filter((log) => log.action === input.action);
      }

      if (input.resource) {
        filteredLogs = filteredLogs.filter((log) => log.resource === input.resource);
      }

      // Sort by timestamp descending (most recent first)
      filteredLogs.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      console.log(`Found ${filteredLogs.length} audit logs`);

      return {
        logs: filteredLogs,
        total: filteredLogs.length,
        nextToken: input.nextToken,
      };
    } catch (error) {
      console.error('Error querying audit logs:', error);
      throw error;
    }
  }

  /**
   * Get logs by user ID
   */
  private async getLogsByUser(userId: string, limit: number): Promise<AuditLogEntry[]> {
    console.log(`Querying logs for user: ${userId}`);

    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'begins_with(PK, :auditPrefix) AND userId = :userId',
        ExpressionAttributeValues: {
          ':auditPrefix': 'AUDIT#',
          ':userId': userId,
        },
        Limit: limit,
      })
    );

    return (result.Items || []).map((item) => this.mapToAuditLogEntry(item));
  }

  /**
   * Get logs by date range using GSI5
   */
  private async getLogsByDateRange(
    startDate: string,
    endDate: string,
    limit: number
  ): Promise<AuditLogEntry[]> {
    console.log(`Querying logs from ${startDate} to ${endDate}`);

    const logs: AuditLogEntry[] = [];

    // Generate list of dates in range
    const dates = this.generateDateRange(startDate, endDate);

    // Query each date
    for (const date of dates) {
      if (logs.length >= limit) break;

      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          IndexName: 'GSI5',
          KeyConditionExpression: 'GSI5PK = :pk',
          ExpressionAttributeValues: {
            ':pk': `ADMIN#AUDIT#${date}`,
          },
          Limit: limit - logs.length,
        })
      );

      const dateLogs = (result.Items || []).map((item) => this.mapToAuditLogEntry(item));
      logs.push(...dateLogs);
    }

    return logs;
  }

  /**
   * Get recent logs (no specific filters)
   */
  private async getRecentLogs(limit: number): Promise<AuditLogEntry[]> {
    console.log('Getting recent audit logs');

    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'begins_with(PK, :auditPrefix)',
        ExpressionAttributeValues: {
          ':auditPrefix': 'AUDIT#',
        },
        Limit: limit,
      })
    );

    return (result.Items || []).map((item) => this.mapToAuditLogEntry(item));
  }

  /**
   * Map DynamoDB item to AuditLogEntry
   */
  private mapToAuditLogEntry(item: Record<string, any>): AuditLogEntry {
    return {
      auditId: item.auditId,
      timestamp: item.timestamp,
      userId: item.userId,
      userName: item.userName,
      action: item.action,
      resource: item.resource,
      resourceId: item.resourceId,
      details: {
        beforeState: item.beforeState,
        afterState: item.afterState,
        reason: item.reason,
        metadata: item.metadata,
      },
      ipAddress: item.ipAddress,
      userAgent: item.userAgent,
      status: item.status,
    };
  }

  /**
   * Generate array of date strings between start and end
   */
  private generateDateRange(startDate: string, endDate: string): string[] {
    const dates: string[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);

    let current = new Date(start);
    while (current <= end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }

    return dates;
  }

  /**
   * Helper method to log user role updates
   */
  async logUserRoleUpdate(
    userId: string,
    oldRole: string,
    newRole: string,
    adminContext: AdminContext,
    reason?: string
  ): Promise<void> {
    await this.logAction(
      AuditAction.USER_ROLE_UPDATED,
      'USER',
      userId,
      adminContext,
      {
        beforeState: { role: oldRole },
        afterState: { role: newRole },
        reason,
      }
    );
  }

  /**
   * Helper method to log user suspension
   */
  async logUserSuspension(
    userId: string,
    adminContext: AdminContext,
    reason: string
  ): Promise<void> {
    await this.logAction(
      AuditAction.USER_SUSPENDED,
      'USER',
      userId,
      adminContext,
      {
        reason,
        afterState: { status: 'SUSPENDED' },
      }
    );
  }

  /**
   * Helper method to log user activation
   */
  async logUserActivation(userId: string, adminContext: AdminContext): Promise<void> {
    await this.logAction(
      AuditAction.USER_ACTIVATED,
      'USER',
      userId,
      adminContext,
      {
        afterState: { status: 'ACTIVE' },
      }
    );
  }

  /**
   * Helper method to log event approval
   */
  async logEventApproval(
    eventId: string,
    adminContext: AdminContext,
    notes?: string
  ): Promise<void> {
    await this.logAction(
      AuditAction.EVENT_APPROVED,
      'EVENT',
      eventId,
      adminContext,
      {
        afterState: { status: 'PUBLISHED' },
        reason: notes,
      }
    );
  }

  /**
   * Helper method to log event rejection
   */
  async logEventRejection(
    eventId: string,
    adminContext: AdminContext,
    reason: string
  ): Promise<void> {
    await this.logAction(
      AuditAction.EVENT_REJECTED,
      'EVENT',
      eventId,
      adminContext,
      {
        afterState: { status: 'DRAFT' },
        reason,
      }
    );
  }

  /**
   * Helper method to log bulk operations
   */
  async logBulkOperation(
    operation: string,
    resourceIds: string[],
    adminContext: AdminContext,
    result: { successCount: number; failureCount: number }
  ): Promise<void> {
    await this.logAction(
      AuditAction.BULK_OPERATION,
      'MULTIPLE',
      resourceIds.join(','),
      adminContext,
      {
        metadata: {
          operation,
          totalCount: resourceIds.length,
          successCount: result.successCount,
          failureCount: result.failureCount,
        },
      }
    );
  }
}
