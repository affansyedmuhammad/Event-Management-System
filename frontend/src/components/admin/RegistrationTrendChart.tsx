/**
 * Registration Trend Chart Component
 * TEMS - Terrapin Events Management System
 * 
 * Visualizes registration trends over time using Recharts LineChart
 * with customizable date range filtering.
 */

'use client';

import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  TooltipProps,
} from 'recharts';
import { TrendDataPoint } from '@/types/admin.types';
import { Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface RegistrationTrendChartProps {
  data: TrendDataPoint[];
  loading?: boolean;
  height?: number;
}

export function RegistrationTrendChart({
  data,
  loading = false,
  height = 300,
}: RegistrationTrendChartProps) {
  // Format data for Recharts
  const formattedData = data.map((point) => ({
    date: point.date,
    count: point.value,
    // Format date for display
    displayDate: formatDateForChart(point.date),
  }));

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-center h-[300px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading registration trends...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Calendar className="w-5 h-5 mr-2" />
          Registration Trends
        </h2>
        <div className="flex items-center justify-center h-[300px] bg-gray-50 rounded-lg">
          <div className="text-center">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-600">No registration data available</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
        <Calendar className="w-5 h-5 mr-2" />
        Registration Trends
      </h2>

      <ResponsiveContainer width="100%" height={height}>
        <AreaChart
          data={formattedData}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorRegistrations" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#9333ea" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#9333ea" stopOpacity={0.1} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="displayDate"
            stroke="#6b7280"
            style={{
              fontSize: '12px',
              fontFamily: 'inherit',
            }}
          />
          <YAxis
            stroke="#6b7280"
            style={{
              fontSize: '12px',
              fontFamily: 'inherit',
            }}
            allowDecimals={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#9333ea"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorRegistrations)"
            dot={{
              fill: '#9333ea',
              strokeWidth: 2,
              r: 4,
            }}
            activeDot={{
              r: 6,
              fill: '#9333ea',
              strokeWidth: 2,
              stroke: '#fff',
            }}
          />
        </AreaChart>
      </ResponsiveContainer>

      {/* Stats Summary */}
      <div className="mt-4 grid grid-cols-3 gap-4">
        <StatCard
          label="Total Registrations"
          value={formattedData.reduce((sum, point) => sum + point.count, 0)}
          color="purple"
        />
        <StatCard
          label="Average per Day"
          value={Math.round(
            formattedData.reduce((sum, point) => sum + point.count, 0) /
              formattedData.length
          )}
          color="blue"
        />
        <StatCard
          label="Peak Day"
          value={Math.max(...formattedData.map((p) => p.count))}
          color="green"
        />
      </div>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

interface CustomTooltipProps extends TooltipProps<number, string> {}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const data = payload[0].payload;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
      <p className="text-sm font-medium text-gray-900 mb-1">{data.displayDate}</p>
      <p className="text-lg font-bold text-purple-600">
        {data.count} {data.count === 1 ? 'registration' : 'registrations'}
      </p>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  color: 'purple' | 'blue' | 'green';
}

function StatCard({ label, value, color }: StatCardProps) {
  const colorClasses: Record<string, string> = {
    purple: 'bg-purple-50 text-purple-700',
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
  };

  return (
    <div className="text-center">
      <p className="text-xs font-medium text-gray-600 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colorClasses[color]} px-3 py-1 rounded-lg`}>
        {value.toLocaleString()}
      </p>
    </div>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Format date for chart display
 * Shows abbreviated format for better readability
 */
function formatDateForChart(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return format(date, 'MMM dd');
  } catch {
    return dateString;
  }
}
