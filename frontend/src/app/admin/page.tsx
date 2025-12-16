/**
 * Admin Dashboard Page
 * TEMS - Terrapin Events Management System
 * Main admin dashboard with metrics overview
 */

'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useAdmin } from '@/hooks/useAdmin';
import type { DashboardMetrics } from '@/types/admin.types';
import {
  Users,
  Calendar,
  UserCheck,
  Clock,
  TrendingUp,
  TrendingDown,
  Activity,
  AlertCircle,
} from 'lucide-react';
import {
  formatNumber,
  calculatePercentage,
  getHealthStatusColor,
} from '@/types/admin.types';
import { RegistrationTrendChart } from '@/components/admin/RegistrationTrendChart';
import { DateRangePicker, getDateRangeFromPreset, type DateRange } from '@/components/admin/DateRangePicker';
import { parseISO, isWithinInterval } from 'date-fns';

export default function AdminDashboardPage() {
  const { getDashboardMetrics, loading, error } = useAdmin();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>(() => getDateRangeFromPreset('30d'));

  const loadMetrics = useCallback(async () => {
    try {
      setRefreshing(true);
      const data = await getDashboardMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setRefreshing(false);
    }
  }, [getDashboardMetrics]);

  useEffect(() => {
    loadMetrics();
    // Auto-refresh every 5 minutes
    const interval = setInterval(loadMetrics, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadMetrics]);

  // Filter registration trend data based on selected date range
  // Must be before conditional returns to satisfy Rules of Hooks
  const filteredTrendData = useMemo(() => {
    if (!metrics?.trends?.registrations || metrics.trends.registrations.length === 0) {
      return [];
    }

    return metrics.trends.registrations.filter((point) => {
      try {
        const pointDate = parseISO(point.date);
        return isWithinInterval(pointDate, {
          start: dateRange.start,
          end: dateRange.end,
        });
      } catch {
        return true; // Include if date parsing fails
      }
    });
  }, [metrics?.trends?.registrations, dateRange]);

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Activity className="w-12 h-12 text-purple-600 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600">Loading dashboard metrics...</p>
        </div>
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-start">
          <AlertCircle className="w-6 h-6 text-red-600 mt-0.5 mr-3" />
          <div>
            <h3 className="text-lg font-semibold text-red-900 mb-1">
              Failed to load dashboard
            </h3>
            <p className="text-red-700 text-sm">{error.message}</p>
            <button
              onClick={loadMetrics}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  const healthColor = getHealthStatusColor(metrics.systemHealth.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">
            System overview and key metrics
          </p>
        </div>
        <button
          onClick={loadMetrics}
          disabled={refreshing}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50"
        >
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Events"
          value={formatNumber(metrics.eventStats.totalEvents)}
          icon={Calendar}
          color="blue"
          subtitle={`${metrics.eventStats.publishedEvents} published`}
        />
        <MetricCard
          title="Total Users"
          value={formatNumber(metrics.userStats.totalUsers)}
          icon={Users}
          color="green"
          subtitle={`${metrics.userStats.organizersCount} organizers`}
        />
        <MetricCard
          title="Registrations"
          value={formatNumber(metrics.registrationStats.totalRegistrations)}
          icon={UserCheck}
          color="purple"
          subtitle="All time"
        />
        <MetricCard
          title="Pending Approvals"
          value={formatNumber(metrics.eventStats.pendingApproval)}
          icon={Clock}
          color={metrics.eventStats.pendingApproval > 0 ? 'orange' : 'gray'}
          subtitle="Awaiting review"
        />
      </div>

      {/* Registration Trend Chart */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Registration Analytics</h2>
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>
        <RegistrationTrendChart data={filteredTrendData} loading={refreshing} />
      </div>

      {/* Charts and Detailed Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Status Breakdown */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Events by Status
          </h2>
          <div className="space-y-3">
            <StatusBar
              label="Published"
              value={metrics.eventStats.publishedEvents}
              total={metrics.eventStats.totalEvents}
              color="green"
            />
            <StatusBar
              label="Draft"
              value={metrics.eventStats.draftEvents}
              total={metrics.eventStats.totalEvents}
              color="gray"
            />
            <StatusBar
              label="Pending Approval"
              value={metrics.eventStats.pendingApproval}
              total={metrics.eventStats.totalEvents}
              color="yellow"
            />
            <StatusBar
              label="Completed"
              value={metrics.eventStats.completedEvents}
              total={metrics.eventStats.totalEvents}
              color="blue"
            />
            <StatusBar
              label="Cancelled"
              value={metrics.eventStats.cancelledEvents}
              total={metrics.eventStats.totalEvents}
              color="red"
            />
          </div>
        </div>

        {/* User Role Breakdown */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Users by Role
          </h2>
          <div className="space-y-3">
            <StatusBar
              label="Participants"
              value={metrics.userStats.participantsCount}
              total={metrics.userStats.totalUsers}
              color="blue"
            />
            <StatusBar
              label="Organizers"
              value={metrics.userStats.organizersCount}
              total={metrics.userStats.totalUsers}
              color="purple"
            />
            <StatusBar
              label="Administrators"
              value={metrics.userStats.adminsCount}
              total={metrics.userStats.totalUsers}
              color="orange"
            />
            <StatusBar
              label="Super Admins"
              value={0}
              total={metrics.userStats.totalUsers}
              color="red"
            />
          </div>
        </div>
      </div>

      {/* Top Events */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Top Events by Registration
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Event
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Registrations
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Capacity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Utilization
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {metrics.topEvents.slice(0, 5).map((event) => (
                <tr key={event.eventId}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {event.title}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {formatNumber(event.registrationCount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {formatNumber(event.registrationCount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-sm text-gray-900 mr-2">
                        {event.attendanceRate.toFixed(1)}%
                      </span>
                      {event.attendanceRate >= 100 ? (
                        <TrendingUp className="w-4 h-4 text-green-600" />
                      ) : event.attendanceRate >= 75 ? (
                        <TrendingUp className="w-4 h-4 text-yellow-600" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Health */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          System Health
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <HealthMetric
            label="Status"
            value={metrics.systemHealth.status}
            color={healthColor}
          />
          <HealthMetric
            label="Response Time"
            value={`${metrics.systemHealth.responseTime.toFixed(0)}ms`}
            color={
              metrics.systemHealth.responseTime < 200
                ? 'green'
                : metrics.systemHealth.responseTime < 500
                ? 'yellow'
                : 'red'
            }
          />
          <HealthMetric
            label="Error Rate"
            value={`${(metrics.systemHealth.errorRate * 100).toFixed(2)}%`}
            color={
              metrics.systemHealth.errorRate < 0.01
                ? 'green'
                : metrics.systemHealth.errorRate < 0.05
                ? 'yellow'
                : 'red'
            }
          />
        </div>
      </div>

      {/* Last Updated */}
      <div className="text-center text-sm text-gray-500">
        Last updated: {new Date(metrics.lastUpdated).toLocaleString()}
      </div>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

interface MetricCardProps {
  title: string;
  value: string;
  icon: typeof Users;
  color: string;
  subtitle?: string;
}

function MetricCard({ title, value, icon: Icon, color, subtitle }: MetricCardProps) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
    gray: 'bg-gray-100 text-gray-600',
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <h3 className="text-gray-600 text-sm font-medium mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      {subtitle && <p className="text-gray-500 text-sm mt-2">{subtitle}</p>}
    </div>
  );
}

interface StatusBarProps {
  label: string;
  value: number;
  total: number;
  color: string;
}

function StatusBar({ label, value, total, color }: StatusBarProps) {
  const percentage = calculatePercentage(value, total);

  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    purple: 'bg-purple-500',
    yellow: 'bg-yellow-500',
    orange: 'bg-orange-500',
    red: 'bg-red-500',
    gray: 'bg-gray-400',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-sm text-gray-600">
          {formatNumber(value)} ({percentage}%)
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${colorClasses[color]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

interface HealthMetricProps {
  label: string;
  value: string;
  color: string;
}

function HealthMetric({ label, value, color }: HealthMetricProps) {
  const colorClasses: Record<string, string> = {
    green: 'text-green-600 bg-green-50',
    yellow: 'text-yellow-600 bg-yellow-50',
    red: 'text-red-600 bg-red-50',
  };

  return (
    <div className="text-center">
      <p className="text-sm font-medium text-gray-600 mb-2">{label}</p>
      <p className={`text-2xl font-bold px-4 py-2 rounded-lg ${colorClasses[color]}`}>
        {value}
      </p>
    </div>
  );
}
