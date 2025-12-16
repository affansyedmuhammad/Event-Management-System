/**
 * Full Notifications Page
 * Week 10 - Frontend Implementation
 * Displays all notifications with filtering and sorting
 */

'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Settings, CheckCheck, Filter, Inbox, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useNotifications } from '@/hooks/notifications';
import type { NotificationType, NotificationPriority } from '@/types/notifications';

type FilterType = 'ALL' | 'UNREAD' | NotificationType;
type SortType = 'NEWEST' | 'OLDEST' | 'PRIORITY';

export default function NotificationsPage() {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    hasMore,
    fetchMore,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [filter, setFilter] = useState<FilterType>('ALL');
  const [sort, setSort] = useState<SortType>('NEWEST');
  const [showFilters, setShowFilters] = useState(false);

  // Filter and sort notifications
  const filteredNotifications = useMemo(() => {
    let result = [...notifications];

    // Apply filter
    if (filter === 'UNREAD') {
      result = result.filter((n) => !n.read);
    } else if (filter !== 'ALL') {
      result = result.filter((n) => n.type === filter);
    }

    // Apply sort
    if (sort === 'NEWEST') {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sort === 'OLDEST') {
      result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (sort === 'PRIORITY') {
      const priorityOrder: Record<NotificationPriority, number> = {
        HIGH: 0,
        MEDIUM: 1,
        LOW: 2,
      };
      result.sort((a, b) => {
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        // If same priority, sort by date
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    return result;
  }, [notifications, filter, sort]);

  // Empty state
  if (!isLoading && notifications.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b">
          <div className="max-w-6xl mx-auto px-4 py-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
              <div className="flex items-center gap-3">
                <Link href="/dashboard">
                  <Button variant="outline">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Dashboard
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={() => router.push('/notifications/preferences')}
                  style={{ display: 'none' }}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Preferences
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Empty State */}
        <div className="max-w-6xl mx-auto px-4 py-16">
          <div className="flex flex-col items-center justify-center text-center">
            <Inbox className="h-24 w-24 text-gray-300 mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No notifications yet</h2>
            <p className="text-gray-600 max-w-md">
              You're all caught up! When you have new notifications, they'll appear here.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-sm text-gray-600 mt-1">
                  {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Link href="/dashboard">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Back to Dashboard</span>
                  <span className="sm:hidden">Dashboard</span>
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={markAllAsRead}>
                  <CheckCheck className="h-4 w-4 mr-2" />
                  Mark all read
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/notifications/preferences')}
                style={{ display: 'none' }}
              >
                <Settings className="h-4 w-4 mr-2" />
                Preferences
              </Button>
            </div>
          </div>

          {/* Filters Bar */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex flex-wrap gap-3">
                {/* Filter Type */}
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-2 block">
                    Filter by Status
                  </label>
                  <div className="flex gap-2">
                    <FilterButton
                      active={filter === 'ALL'}
                      onClick={() => setFilter('ALL')}
                    >
                      All
                    </FilterButton>
                    <FilterButton
                      active={filter === 'UNREAD'}
                      onClick={() => setFilter('UNREAD')}
                    >
                      Unread
                      {unreadCount > 0 && (
                        <Badge variant="secondary" className="ml-1">
                          {unreadCount}
                        </Badge>
                      )}
                    </FilterButton>
                  </div>
                </div>

                {/* Sort */}
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-2 block">
                    Sort by
                  </label>
                  <div className="flex gap-2">
                    <FilterButton
                      active={sort === 'NEWEST'}
                      onClick={() => setSort('NEWEST')}
                    >
                      Newest
                    </FilterButton>
                    <FilterButton
                      active={sort === 'OLDEST'}
                      onClick={() => setSort('OLDEST')}
                    >
                      Oldest
                    </FilterButton>
                    <FilterButton
                      active={sort === 'PRIORITY'}
                      onClick={() => setSort('PRIORITY')}
                    >
                      Priority
                    </FilterButton>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-red-800">
              Failed to load notifications. Please refresh the page.
            </p>
          </div>
        )}

        {/* Notification List */}
        <div className="bg-white rounded-lg shadow-sm border divide-y">
          {filteredNotifications.map((notification) => (
            <NotificationItem
              key={notification.notificationId}
              notification={notification}
              onMarkAsRead={markAsRead}
            />
          ))}
        </div>

        {/* Load More */}
        {hasMore && (
          <div className="flex justify-center mt-6">
            <Button
              variant="outline"
              onClick={fetchMore}
              disabled={isLoading}
            >
              {isLoading ? 'Loading...' : 'Load More'}
            </Button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && notifications.length === 0 && (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Empty Filtered State */}
        {!isLoading &&
          filteredNotifications.length === 0 &&
          notifications.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
              <p className="text-gray-600">No notifications match the current filters.</p>
              <Button
                variant="link"
                onClick={() => {
                  setFilter('ALL');
                  setSort('NEWEST');
                }}
                className="mt-2"
              >
                Clear filters
              </Button>
            </div>
          )}
      </div>
    </div>
  );
}

/**
 * Filter Button Component
 */
interface FilterButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function FilterButton({ active, onClick, children }: FilterButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
        active
          ? 'bg-blue-100 text-blue-700'
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }`}
    >
      {children}
    </button>
  );
}
