/**
 * Tests for getDashboardMetrics handler
 */

import { Context } from 'aws-lambda';
import { handler, clearCacheHandler } from '../../services/admin/handlers/getDashboardMetrics';
import * as metricsCalculator from '../../services/admin/lib/metrics/metricsCalculator';
import { EventCategory } from '../../services/admin/types/admin.types';

// Mock the metrics calculator
jest.mock('../../services/admin/lib/metrics/metricsCalculator');

describe('getDashboardMetrics handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as Context;

  const mockCalculateDashboardMetrics = metricsCalculator.calculateDashboardMetrics as jest.MockedFunction<
    typeof metricsCalculator.calculateDashboardMetrics
  >;

  const mockClearCache = metricsCalculator.clearCache as jest.MockedFunction<
    typeof metricsCalculator.clearCache
  >;

  const adminIdentity = {
    sub: 'admin-123',
    username: 'admin@example.com',
    claims: {
      email: 'admin@example.com',
      'cognito:groups': ['ADMINISTRATOR'],
    },
  };

  const mockMetrics = {
    systemHealth: {
      status: 'HEALTHY' as const,
      uptime: 3600,
      responseTime: 150,
      errorRate: 0.5,
      activeUsers: 42,
    },
    eventStats: {
      totalEvents: 100,
      publishedEvents: 75,
      draftEvents: 15,
      pendingApproval: 10,
      completedEvents: 50,
      cancelledEvents: 5,
      averageCapacity: 80,
      averageAttendance: 65,
    },
    userStats: {
      totalUsers: 500,
      activeUsers: 450,
      suspendedUsers: 5,
      organizersCount: 50,
      participantsCount: 445,
      adminsCount: 5,
      newUsersThisMonth: 25,
      newUsersThisWeek: 7,
    },
    registrationStats: {
      totalRegistrations: 1000,
      activeRegistrations: 800,
      waitlistedRegistrations: 50,
      attendedRegistrations: 700,
      cancelledRegistrations: 150,
      noShowRegistrations: 50,
      averageWaitlistTime: 24,
      conversionRate: 85,
    },
    topEvents: [
      {
        eventId: 'event-1',
        title: 'Popular Event',
        registrationCount: 100,
        attendanceRate: 95,
        category: EventCategory.ACADEMIC,
        organizerName: 'John Doe',
      },
    ],
    recentActivity: [
      {
        timestamp: '2024-01-01T00:00:00.000Z',
        type: 'EVENT_CREATED',
        description: 'New event created',
        userId: 'user-123',
        userName: 'Jane Doe',
      },
    ],
    trends: {
      events: [{ date: '2024-01-01', value: 10, change: 5 }],
      registrations: [{ date: '2024-01-01', value: 50, change: 10 }],
      users: [{ date: '2024-01-01', value: 500, change: 2 }],
    },
    lastUpdated: '2024-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCalculateDashboardMetrics.mockResolvedValue(mockMetrics);
    mockClearCache.mockImplementation(() => {});
  });

  describe('successful metrics retrieval', () => {
    it('returns dashboard metrics with admin permissions', async () => {
      const event = {
        arguments: {},
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockMetrics);
      expect(mockCalculateDashboardMetrics).toHaveBeenCalledWith(false);
    });

    it('returns metrics with force refresh', async () => {
      const event = {
        arguments: {
          forceRefresh: true,
        },
        identity: adminIdentity,
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockMetrics);
      expect(mockCalculateDashboardMetrics).toHaveBeenCalledWith(true);
    });

    it('works with SUPER_ADMIN group', async () => {
      const event = {
        arguments: {},
        identity: {
          ...adminIdentity,
          claims: {
            ...adminIdentity.claims,
            'cognito:groups': ['SUPER_ADMIN'],
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockMetrics);
    });

    it('works with Administrators group', async () => {
      const event = {
        arguments: {},
        identity: {
          ...adminIdentity,
          claims: {
            ...adminIdentity.claims,
            'cognito:groups': ['Administrators'],
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockMetrics);
    });

    it('includes request headers in admin context', async () => {
      const event = {
        arguments: {},
        identity: adminIdentity,
        request: {
          headers: {
            'x-forwarded-for': '192.168.1.1',
            'user-agent': 'Mozilla/5.0',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual(mockMetrics);
    });
  });

  describe('authorization', () => {
    it('throws error without admin group', async () => {
      const event = {
        arguments: {},
        identity: {
          sub: 'user-123',
          username: 'user@example.com',
          claims: {
            email: 'user@example.com',
            'cognito:groups': ['PARTICIPANT'],
          },
        },
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Unauthorized: Admin access required'
      );
      expect(mockCalculateDashboardMetrics).not.toHaveBeenCalled();
    });

    it('throws error without cognito groups', async () => {
      const event = {
        arguments: {},
        identity: {
          sub: 'user-123',
          username: 'user@example.com',
          claims: {
            email: 'user@example.com',
          },
        },
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Unauthorized: Admin access required'
      );
    });

    it('throws error without identity', async () => {
      const event = {
        arguments: {},
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Unauthorized: Admin access required'
      );
    });
  });

  describe('error handling', () => {
    it('throws error when metrics calculation fails', async () => {
      mockCalculateDashboardMetrics.mockRejectedValue(new Error('Database error'));

      const event = {
        arguments: {},
        identity: adminIdentity,
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow('Database error');
    });

    it('throws generic error when no error message provided', async () => {
      mockCalculateDashboardMetrics.mockRejectedValue(new Error());

      const event = {
        arguments: {},
        identity: adminIdentity,
      } as any;

      await expect(handler(event, mockContext)).rejects.toThrow(
        'Failed to retrieve dashboard metrics'
      );
    });
  });

  describe('clearCacheHandler', () => {
    it('clears cache successfully', async () => {
      const result = await clearCacheHandler();

      expect(result.success).toBe(true);
      expect(result.message).toBe('Dashboard metrics cache cleared successfully');
      expect(mockClearCache).toHaveBeenCalled();
    });

    it('handles cache clear errors', async () => {
      mockClearCache.mockImplementation(() => {
        throw new Error('Cache clear failed');
      });

      const result = await clearCacheHandler();

      expect(result.success).toBe(false);
      expect(result.message).toBe('Failed to clear cache: Cache clear failed');
    });
  });
});
