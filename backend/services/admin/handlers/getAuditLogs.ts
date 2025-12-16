/**
 * Get Audit Logs Handler
 * Week 11 Day 5: Audit Logging & Deployment
 * 
 * Handler for getAuditLogs GraphQL query
 * Returns filtered audit log entries for admin review
 */

import { Context } from 'aws-lambda';
import { AuditLogger } from '../lib/audit/auditLogger';
import type { AuditLogInput, AuditLogList, AdminContext } from '../types/admin.types';

interface GetAuditLogsEvent {
  arguments: {
    input: AuditLogInput;
  };
  identity?: {
    sub: string;
    username: string;
    claims: {
      email: string;
      'cognito:groups'?: string[];
    };
  };
}

interface GetAuditLogsResponse {
  success: boolean;
  data?: AuditLogList;
  error?: string;
}

/**
 * Handler for getAuditLogs query
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 * Returns AuditLogList directly to match GraphQL schema
 */
export const handler = async (
  event: GetAuditLogsEvent,
  context: Context
): Promise<AuditLogList> => {
  console.log('getAuditLogs handler invoked');
  console.log('Event:', JSON.stringify(event, null, 2));

  try {
    const adminContext: AdminContext = {
      userId: event.identity?.sub || 'unknown',
      userName: event.identity?.username || 'unknown',
      userEmail: event.identity?.claims?.email || 'unknown',
      groups: event.identity?.claims?.['cognito:groups'] || [],
    };

    // Verify authorization
    const allowedGroups = ['Administrators', 'ADMINISTRATOR', 'SUPER_ADMIN'];
    const hasPermission = adminContext.groups.some((group) =>
      allowedGroups.includes(group)
    );

    if (!hasPermission) {
      throw new Error('Unauthorized: Admin access required');
    }

    // Validate date range
    if (event.arguments.input.startDate && event.arguments.input.endDate) {
      const startDate = new Date(event.arguments.input.startDate);
      const endDate = new Date(event.arguments.input.endDate);

      if (startDate > endDate) {
        throw new Error('Start date must be before end date');
      }

      // Limit to 90 days
      const diffDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays > 90) {
        throw new Error('Date range cannot exceed 90 days');
      }
    }

    const auditLogger = new AuditLogger();
    const logs = await auditLogger.queryAuditLogs(event.arguments.input);

    console.log(`Retrieved ${logs.logs.length} audit logs`);

    // Return AuditLogList directly to match GraphQL schema
    return logs;
  } catch (error: any) {
    console.error('Error in getAuditLogs handler:', error);
    throw new Error(error.message || 'Failed to retrieve audit logs');
  }
};
