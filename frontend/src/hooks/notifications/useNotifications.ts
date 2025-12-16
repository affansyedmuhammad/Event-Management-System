/**
 * useNotifications Hook
 * Manages notification state, fetching, and real-time updates
 * Week 10 - Frontend Implementation
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { generateClient } from 'aws-amplify/api';
import type { GraphQLResult } from 'aws-amplify/api';
import {
  LIST_NOTIFICATIONS,
  GET_UNREAD_COUNT,
  MARK_NOTIFICATION_AS_READ,
  MARK_ALL_NOTIFICATIONS_AS_READ,
} from '@/lib/graphql/notifications.graphql';
import type {
  Notification,
  ListNotificationsResponse,
  GetUnreadCountResponse,
  MarkNotificationAsReadResponse,
  MarkAllNotificationsAsReadResponse,
  UseNotificationsReturn,
} from '@/types/notifications';

const client = generateClient();

export function useNotifications(): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [nextToken, setNextToken] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState<boolean>(true);
  // Subscription functionality can be added in future iterations

  /**
   * Fetch notifications from GraphQL API
   */
  const fetchNotifications = useCallback(
    async (reset: boolean = false) => {
      try {
        setIsLoading(true);
        setError(null);

        const result = (await client.graphql({
          query: LIST_NOTIFICATIONS,
          variables: {
            limit: 20,
            nextToken: reset ? undefined : nextToken,
            unreadOnly: false,
          },
        })) as GraphQLResult<ListNotificationsResponse>;

        if (result.data?.listNotifications) {
          const { notifications: newNotifications, nextToken: newNextToken, unreadCount: count } =
            result.data.listNotifications;

          if (reset) {
            setNotifications(newNotifications);
          } else {
            setNotifications((prev) => [...prev, ...newNotifications]);
          }

          setNextToken(newNextToken);
          setHasMore(!!newNextToken);
          setUnreadCount(count);
        }
      } catch (err) {
        console.error('Error fetching notifications:', err);
        setError(err instanceof Error ? err : new Error('Failed to fetch notifications'));
      } finally {
        setIsLoading(false);
      }
    },
    [nextToken]
  );

  /**
   * Fetch unread count only
   * Note: Currently unused - may be used for future features
   */
  const _fetchUnreadCount = useCallback(async () => {
    try {
      const result = (await client.graphql({
        query: GET_UNREAD_COUNT,
      })) as GraphQLResult<GetUnreadCountResponse>;

      if (result.data?.getUnreadCount !== undefined) {
        setUnreadCount(result.data.getUnreadCount);
      }
    } catch (err) {
      console.error('Error fetching unread count:', err);
    }
  }, []);

  /**
   * Mark a single notification as read
   */
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const result = (await client.graphql({
        query: MARK_NOTIFICATION_AS_READ,
        variables: { notificationId },
      })) as GraphQLResult<MarkNotificationAsReadResponse>;

      if (result.data?.markNotificationAsRead) {
        const updatedNotification = result.data.markNotificationAsRead;

        // Update local state
        setNotifications((prev) =>
          prev.map((n) => (n.notificationId === notificationId ? updatedNotification : n))
        );

        // Decrement unread count
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Error marking notification as read:', err);
      throw err;
    }
  }, []);

  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(async () => {
    try {
      const result = (await client.graphql({
        query: MARK_ALL_NOTIFICATIONS_AS_READ,
      })) as GraphQLResult<MarkAllNotificationsAsReadResponse>;

      if (result.data?.markAllNotificationsAsRead !== undefined) {
        // Update all notifications to read in local state
        setNotifications((prev) =>
          prev.map((n) => ({
            ...n,
            read: true,
            readAt: new Date().toISOString(),
          }))
        );

        // Reset unread count
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      throw err;
    }
  }, []);

  /**
   * Fetch more notifications (pagination)
   */
  const fetchMore = useCallback(async () => {
    if (!hasMore || isLoading) return;
    await fetchNotifications(false);
  }, [hasMore, isLoading, fetchNotifications]);

  /**
   * Refetch notifications (reset)
   */
  const refetch = useCallback(async () => {
    await fetchNotifications(true);
  }, [fetchNotifications]);

  /**
   * Set up polling for new notifications
   */
useEffect(() => {
    const pollForNotifications = async () => {
      try {

        const result = (await client.graphql({
          query: LIST_NOTIFICATIONS,
          variables: {
            limit: 20,
            nextToken: undefined,
            unreadOnly: false,
          },
        })) as GraphQLResult<ListNotificationsResponse>;

        if (result.data?.listNotifications) {
          const { notifications, unreadCount: count } = result.data.listNotifications;
          setNotifications(notifications);
          setUnreadCount(count);
        }
      } catch (err) {
        console.error('❌ Poll error:', err);
      }
    };

    // Initial fetch
    pollForNotifications();

    // Poll every 5 minutes (300 seconds)
    const interval = setInterval(pollForNotifications, 300000);

    return () => clearInterval(interval);
  }, []);
  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    hasMore,
    fetchMore,
    markAsRead,
    markAllAsRead,
    refetch,
  };
}
