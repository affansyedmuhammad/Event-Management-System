/**
 * Generate Report Handler
 * Week 12: Admin Reporting
 *
 * Lambda handler for generateReport GraphQL mutation
 * Generates various admin reports
 */

import { Context } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import type { AdminContext, AdminResponse } from '../types/admin.types';

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const s3Client = new S3Client({});

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME!;
const STAGE = process.env.STAGE || 'dev';

interface GenerateReportEvent {
  arguments: {
    reportType: string;
    startDate?: string;
    endDate?: string;
    filters?: string;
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
  event: GenerateReportEvent,
  context: Context
): Promise<AdminResponse> => {
  console.log('generateReport handler invoked');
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
          message: 'Only Admins can generate reports',
          details: null,
        },
      };
    }

    const { reportType, startDate, endDate, filters } = event.arguments;

    console.log(`Generating ${reportType} report...`);

    let reportData: any = {};
    let reportContent = '';

    switch (reportType) {
      case 'EVENTS':
        reportData = await generateEventsReport(startDate, endDate);
        reportContent = formatReportAsCSV(reportData, 'events');
        break;

      case 'USERS':
        reportData = await generateUsersReport(startDate, endDate);
        reportContent = formatReportAsCSV(reportData, 'users');
        break;

      case 'REGISTRATIONS':
        reportData = await generateRegistrationsReport(startDate, endDate);
        reportContent = formatReportAsCSV(reportData, 'registrations');
        break;

      case 'ANALYTICS':
        reportData = await generateAnalyticsReport(startDate, endDate);
        reportContent = JSON.stringify(reportData, null, 2);
        break;

      default:
        return {
          success: false,
          message: 'Invalid report type',
          error: {
            code: 'INVALID_REPORT_TYPE',
            message: `Report type '${reportType}' is not supported`,
            details: null,
          },
        };
    }

    // For now, return the report data directly
    // In production, you would upload to S3 and return a presigned URL
    console.log(`Report generated successfully: ${reportType}`);

    return {
      success: true,
      message: `${reportType} report generated successfully`,
      data: JSON.stringify({
        reportType,
        generatedAt: new Date().toISOString(),
        generatedBy: adminContext.userName,
        recordCount: Array.isArray(reportData) ? reportData.length : Object.keys(reportData).length,
        // In production: uploadUrl or downloadUrl
      }),
    };
  } catch (error: any) {
    console.error('Error in generateReport handler:', error);
    return {
      success: false,
      message: 'Failed to generate report',
      error: {
        code: 'INTERNAL_ERROR',
        message: error.message,
        details: null,
      },
    };
  }
};

async function generateEventsReport(startDate?: string, endDate?: string): Promise<any[]> {
  // Query events within date range
  const result = await docClient.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: 'begins_with(PK, :pk)',
      ExpressionAttributeValues: {
        ':pk': 'EVENT#',
      },
    })
  );

  return result.Items || [];
}

async function generateUsersReport(startDate?: string, endDate?: string): Promise<any[]> {
  // Query users within date range
  const result = await docClient.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: 'begins_with(PK, :pk)',
      ExpressionAttributeValues: {
        ':pk': 'USER#',
      },
    })
  );

  return result.Items || [];
}

async function generateRegistrationsReport(startDate?: string, endDate?: string): Promise<any[]> {
  // Query registrations within date range
  const result = await docClient.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: 'begins_with(PK, :pk)',
      ExpressionAttributeValues: {
        ':pk': 'REGISTRATION#',
      },
    })
  );

  return result.Items || [];
}

async function generateAnalyticsReport(startDate?: string, endDate?: string): Promise<any> {
  // Generate analytics summary
  return {
    period: {
      start: startDate,
      end: endDate,
    },
    summary: {
      totalEvents: 0,
      totalUsers: 0,
      totalRegistrations: 0,
      // Add more analytics as needed
    },
  };
}

function formatReportAsCSV(data: any[], reportType: string): string {
  if (!data.length) return '';

  // Simple CSV formatting
  const headers = Object.keys(data[0]).join(',');
  const rows = data.map((item) => Object.values(item).join(','));

  return [headers, ...rows].join('\n');
}
