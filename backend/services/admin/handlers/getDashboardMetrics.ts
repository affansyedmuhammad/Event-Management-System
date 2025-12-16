/**
 * Get Dashboard Metrics Handler
 * Week 11 Day 2: Dashboard Metrics Service
 * 
 * Lambda handler for getDashboardMetrics GraphQL query
 * Returns comprehensive admin dashboard metrics with caching
 */

import { Context } from 'aws-lambda';
import { calculateDashboardMetrics, clearCache } from '../lib/metrics/metricsCalculator';
import type { DashboardMetrics, AdminContext } from '../types/admin.types';

interface GetDashboardMetricsEvent {
  arguments: {
    forceRefresh?: boolean;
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

/**
 * Handler for getDashboardMetrics query
 * Protected by Cognito groups: ADMINISTRATOR, SUPER_ADMIN
 * 
 * Returns DashboardMetrics directly to match GraphQL schema expectation
 * 
 * Query Example:
 * query GetDashboardMetrics {
 *   getDashboardMetrics {
 *     systemHealth { status uptime responseTime errorRate activeUsers }
 *     eventStats { totalEvents publishedEvents pendingApproval }
 *     userStats { totalUsers activeUsers newUsersThisMonth }
 *     registrationStats { totalRegistrations conversionRate }
 *     topEvents { eventId title registrationCount attendanceRate }
 *     trends { events { date value } }
 *     lastUpdated
 *   }
 * }
 */
export const handler = async (
  event: GetDashboardMetricsEvent,
  context: Context
): Promise<DashboardMetrics> => {
  console.log('getDashboardMetrics handler invoked');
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

    console.log('Admin context:', adminContext);

    // Verify authorization (double-check even though AppSync should enforce this)
    const allowedGroups = ['Administrators', 'ADMINISTRATOR', 'SUPER_ADMIN'];
    const hasPermission = adminContext.groups.some((group) =>
      allowedGroups.includes(group)
    );

    if (!hasPermission) {
      console.error('Unauthorized access attempt:', adminContext);
      throw new Error('Unauthorized: Admin access required');
    }

    // Get force refresh flag
    const forceRefresh = event.arguments?.forceRefresh || false;

    // Calculate metrics
    console.log('Calculating dashboard metrics...', { forceRefresh });
    const metrics = await calculateDashboardMetrics(forceRefresh);

    console.log('Dashboard metrics retrieved successfully');
    console.log('Metrics summary:', {
      totalEvents: metrics.eventStats.totalEvents,
      totalUsers: metrics.userStats.totalUsers,
      systemStatus: metrics.systemHealth.status,
      lastUpdated: metrics.lastUpdated,
    });

    // Return metrics directly (not wrapped) to match GraphQL schema
    return metrics;
  } catch (error: any) {
    console.error('Error in getDashboardMetrics handler:', error);
    
    // Throw error for AppSync to handle and format properly
    throw new Error(error.message || 'Failed to retrieve dashboard metrics');
  }
};

/**
 * Handler for manual cache clearing (can be invoked directly or via EventBridge)
 */
export const clearCacheHandler = async (): Promise<{ success: boolean; message: string }> => {
  console.log('Clearing dashboard metrics cache...');
  
  try {
    clearCache();
    
    return {
      success: true,
      message: 'Dashboard metrics cache cleared successfully',
    };
  } catch (error: any) {
    console.error('Error clearing cache:', error);
    
    return {
      success: false,
      message: `Failed to clear cache: ${error.message}`,
    };
  }
};
