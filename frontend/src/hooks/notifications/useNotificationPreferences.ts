/**
 * useNotificationPreferences Hook
 * Manages user notification preferences
 * Week 10 - Frontend Implementation
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { generateClient } from 'aws-amplify/api';
import type { GraphQLResult } from 'aws-amplify/api';
import {
  GET_NOTIFICATION_PREFERENCES,
  UPDATE_NOTIFICATION_PREFERENCES,
} from '@/lib/graphql/notifications.graphql';
import type {
  NotificationPreferences,
  UpdatePreferencesInput,
  GetNotificationPreferencesResponse,
  UpdateNotificationPreferencesResponse,
  UseNotificationPreferencesReturn,
} from '@/types/notifications';

const client = generateClient();

export function useNotificationPreferences(): UseNotificationPreferencesReturn {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Fetch user's notification preferences
   */
  const fetchPreferences = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = (await client.graphql({
        query: GET_NOTIFICATION_PREFERENCES,
      })) as GraphQLResult<GetNotificationPreferencesResponse>;

      if (result.data?.getNotificationPreferences) {
        setPreferences(result.data.getNotificationPreferences);
      }
    } catch (err) {
      console.error('Error fetching notification preferences:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch preferences'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Update user's notification preferences
   */
  const updatePreferences = useCallback(async (input: UpdatePreferencesInput) => {
    try {
      setError(null);

      const result = (await client.graphql({
        query: UPDATE_NOTIFICATION_PREFERENCES,
        variables: { preferences: input },
      })) as GraphQLResult<UpdateNotificationPreferencesResponse>;

      if (result.data?.updateNotificationPreferences) {
        setPreferences(result.data.updateNotificationPreferences);
      }
    } catch (err) {
      console.error('Error updating notification preferences:', err);
      setError(err instanceof Error ? err : new Error('Failed to update preferences'));
      throw err;
    }
  }, []);

  /**
   * Refetch preferences
   */
  const refetch = useCallback(async () => {
    await fetchPreferences();
  }, [fetchPreferences]);

  /**
   * Initial fetch on mount
   */
  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  return {
    preferences,
    isLoading,
    error,
    updatePreferences,
    refetch,
  };
}
