/**
 * Admin Analytics Page
 * TEMS - Terrapin Events Management System
 * Analytics dashboard with charts and report generation
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  Users,
  Calendar,
  Download,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { DateRangePicker, type DateRange } from '@/components/admin';
import * as adminApi from '@/lib/api/admin.api';

// Sample data types
interface AnalyticsData {
  eventTrends: Array<{ date: string; events: number; registrations: number }>;
  userGrowth: Array<{ date: string; users: number; newUsers: number }>;
  categoryDistribution: Array<{ category: string; count: number; percentage: number }>;
  registrationStats: {
    total: number;
    active: number;
    checkedIn: number;
    cancelled: number;
  };
}

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

export default function AdminAnalyticsPage() {
  const [_loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    end: new Date(),
    preset: '30d',
  });

  // Analytics data state
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>({
    eventTrends: [],
    userGrowth: [],
    categoryDistribution: [],
    registrationStats: {
      total: 0,
      active: 0,
      checkedIn: 0,
      cancelled: 0,
    },
  });

  // Report generation state
  const [reportType, setReportType] = useState<string>('events');
  const [reportFormat, setReportFormat] = useState<'csv' | 'excel' | 'pdf'>('csv');
  const [generatingReport, setGeneratingReport] = useState(false);

  useEffect(() => {
    loadAnalytics();
  }, [dateRange]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      // In a real app, this would fetch from the backend
      // For now, we'll generate sample data
      const data = generateSampleData(dateRange);
      setAnalyticsData(data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load analytics'));
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateSampleData = (range: DateRange): AnalyticsData => {
    const days = Math.ceil((range.end.getTime() - range.start.getTime()) / (1000 * 60 * 60 * 24));
    const eventTrends = [];
    const userGrowth = [];

    for (let i = 0; i < days; i++) {
      const date = new Date(range.start.getTime() + i * 24 * 60 * 60 * 1000);
      eventTrends.push({
        date: date.toISOString().split('T')[0],
        events: Math.floor(Math.random() * 10) + 5,
        registrations: Math.floor(Math.random() * 50) + 20,
      });
      userGrowth.push({
        date: date.toISOString().split('T')[0],
        users: 1000 + i * 5,
        newUsers: Math.floor(Math.random() * 20) + 5,
      });
    }

    return {
      eventTrends,
      userGrowth,
      categoryDistribution: [
        { category: 'Technology', count: 45, percentage: 30 },
        { category: 'Sports', count: 38, percentage: 25 },
        { category: 'Arts', count: 30, percentage: 20 },
        { category: 'Academic', count: 22, percentage: 15 },
        { category: 'Social', count: 15, percentage: 10 },
      ],
      registrationStats: {
        total: 1250,
        active: 980,
        checkedIn: 850,
        cancelled: 120,
      },
    };
  };

  const handleGenerateReport = async () => {
    setGeneratingReport(true);
    try {
      await adminApi.generateReport(
        reportType,
        dateRange.start.toISOString(),
        dateRange.end.toISOString(),
        { format: reportFormat }
      );
      alert(`${reportFormat.toUpperCase()} report generated successfully!`);
    } catch (err) {
      console.error('Failed to generate report:', err);
      alert('Failed to generate report. Please try again.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleExportChart = (chartName: string) => {
    // In a real app, this would export the chart as an image
    alert(`Exporting ${chartName} chart...`);
  };

  // Calculate totals
  const totalEvents = useMemo(
    () => analyticsData.eventTrends.reduce((sum, item) => sum + item.events, 0),
    [analyticsData.eventTrends]
  );

  const totalRegistrations = useMemo(
    () => analyticsData.eventTrends.reduce((sum, item) => sum + item.registrations, 0),
    [analyticsData.eventTrends]
  );

  const currentUsers = useMemo(
    () =>
      analyticsData.userGrowth.length > 0
        ? analyticsData.userGrowth[analyticsData.userGrowth.length - 1].users
        : 0,
    [analyticsData.userGrowth]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics & Reports</h1>
          <p className="text-gray-600 mt-1">Comprehensive system analytics and reporting</p>
        </div>
        <DateRangePicker value={dateRange} onChange={setDateRange} />
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Total Events</p>
              <p className="text-3xl font-bold">{totalEvents}</p>
            </div>
            <Calendar className="w-10 h-10 text-purple-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Total Users</p>
              <p className="text-3xl font-bold">{currentUsers}</p>
            </div>
            <Users className="w-10 h-10 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm">Registrations</p>
              <p className="text-3xl font-bold">{totalRegistrations}</p>
            </div>
            <TrendingUp className="w-10 h-10 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm">Check-in Rate</p>
              <p className="text-3xl font-bold">
                {((analyticsData.registrationStats.checkedIn /
                  analyticsData.registrationStats.total) *
                  100).toFixed(1)}
                %
              </p>
            </div>
            <FileText className="w-10 h-10 text-orange-200" />
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 mr-3" />
          <div>
            <h3 className="text-sm font-semibold text-red-900">Error</h3>
            <p className="text-sm text-red-700">{error.message}</p>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Trends Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Event Trends</h2>
            <button
              onClick={() => handleExportChart('event-trends')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium"
            >
              <Download className="w-4 h-4 inline mr-1" />
              Export
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analyticsData.eventTrends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="events"
                stroke="#8b5cf6"
                strokeWidth={2}
                name="Events Created"
              />
              <Line
                type="monotone"
                dataKey="registrations"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Registrations"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* User Growth Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">User Growth</h2>
            <button
              onClick={() => handleExportChart('user-growth')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium"
            >
              <Download className="w-4 h-4 inline mr-1" />
              Export
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={analyticsData.userGrowth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="users"
                stackId="1"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.6}
                name="Total Users"
              />
              <Area
                type="monotone"
                dataKey="newUsers"
                stackId="2"
                stroke="#3b82f6"
                fill="#3b82f6"
                fillOpacity={0.6}
                name="New Users"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Category Distribution Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Event Categories</h2>
            <button
              onClick={() => handleExportChart('categories')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium"
            >
              <Download className="w-4 h-4 inline mr-1" />
              Export
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={analyticsData.categoryDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ category, percentage }) => `${category} (${percentage}%)`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="count"
              >
                {analyticsData.categoryDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Registration Stats Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Registration Status</h2>
            <button
              onClick={() => handleExportChart('registrations')}
              className="text-purple-600 hover:text-purple-700 text-sm font-medium"
            >
              <Download className="w-4 h-4 inline mr-1" />
              Export
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={[
                { name: 'Total', value: analyticsData.registrationStats.total },
                { name: 'Active', value: analyticsData.registrationStats.active },
                { name: 'Checked In', value: analyticsData.registrationStats.checkedIn },
                { name: 'Cancelled', value: analyticsData.registrationStats.cancelled },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#8b5cf6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Report Builder */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Report Builder</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Type
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="events">Events Report</option>
              <option value="users">Users Report</option>
              <option value="registrations">Registrations Report</option>
              <option value="analytics">Analytics Summary</option>
              <option value="audit">Audit Log Report</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Export Format
            </label>
            <select
              value={reportFormat}
              onChange={(e) => setReportFormat(e.target.value as 'csv' | 'excel' | 'pdf')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="csv">CSV</option>
              <option value="excel">Excel (XLSX)</option>
              <option value="pdf">PDF</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleGenerateReport}
              disabled={generatingReport}
              className="w-full px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generatingReport ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white inline-block mr-2"></div>
                  Generating...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 inline mr-2" />
                  Generate Report
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900">
            <strong>Report Period:</strong> {dateRange.start.toLocaleDateString()} -{' '}
            {dateRange.end.toLocaleDateString()}
          </p>
          <p className="text-sm text-blue-700 mt-1">
            The report will include all data within the selected date range.
          </p>
        </div>
      </div>
    </div>
  );
}
