/**
 * NotificationList Component
 * Displays list of notifications with mark all as read
 * Week 10 - Frontend Implementation
 */

'use client';

import { useRef } from 'react';
import { CheckCheck, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { NotificationItem } from './NotificationItem';
import { useNotifications } from '@/hooks/notifications';

export function NotificationList() {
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

  const scrollRef = useRef<HTMLDivElement>(null);

  /**
   * Handle scroll to bottom for infinite loading
   */
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    const isBottom = element.scrollHeight - element.scrollTop === element.clientHeight;

    if (isBottom && hasMore && !isLoading) {
      fetchMore();
    }
  };

  // Empty state
  if (!isLoading && notifications.length === 0) {
    return (
      <div className="w-full h-96 flex flex-col items-center justify-center p-6 text-center">
        <Inbox className="h-12 w-12 text-gray-400 mb-3" />
        <p className="text-sm font-medium text-gray-900">No notifications</p>
        <p className="text-xs text-gray-500 mt-1">
          You're all caught up! Check back later for updates.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div>
          <h3 className="text-lg font-semibold">Notifications</h3>
          {unreadCount > 0 && (
            <p className="text-xs text-gray-500 mt-0.5">
              {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={markAllAsRead}
            className="text-blue-600 hover:text-blue-700"
          >
            <CheckCheck className="h-4 w-4 mr-1" />
            Mark all read
          </Button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-red-50 border-l-4 border-red-500">
          <p className="text-sm text-red-800">Failed to load notifications. Please try again.</p>
        </div>
      )}

      {/* Notification list */}
      <ScrollArea
        ref={scrollRef}
        className="max-h-96"
        onScroll={handleScroll}
        data-testid="notification-scroll-area"
      >
        <div className="divide-y">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.notificationId}
              notification={notification}
              onMarkAsRead={markAsRead}
            />
          ))}
        </div>

        {/* Loading more indicator */}
        {isLoading && (
          <div className="p-4 text-center">
            <div 
              role="progressbar"
              aria-label="Loading more notifications"
              aria-busy="true"
              className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"
            />
          </div>
        )}

        {/* End of list */}
        {!hasMore && notifications.length > 0 && (
          <div className="p-4 text-center text-xs text-gray-500">
            You've reached the end of your notifications
          </div>
        )}
      </ScrollArea>

      {/* Footer with view all link */}
      <div className="p-3 border-t bg-gray-50">
        <Button
          variant="ghost"
          className="w-full text-sm text-blue-600 hover:text-blue-700"
          onClick={() => {
            // Navigate to full notifications page
            window.location.href = '/notifications';
          }}
        >
          View all notifications
        </Button>
      </div>
    </div>
  );
}
