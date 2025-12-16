/**
 * Tests for updatePreferences handler
 */

import { handler } from '../../services/notifications/handlers/updatePreferences';
import preferencesManager from '../../services/notifications/lib/preferences/preferencesManager';
import { NotificationPreferences, NotificationType } from '../../services/notifications/types/notification.types';

jest.mock('../../services/notifications/lib/preferences/preferencesManager');

describe('updatePreferences handler', () => {
  const mockPreferences: NotificationPreferences = {
    PK: 'USER#user-123',
    SK: 'PREFERENCES#NOTIFICATION',
    userId: 'user-123',
    emailEnabled: true,
    inAppEnabled: true,
    frequency: {
      digestEnabled: true,
      digestFrequency: 'daily',
      batchNotifications: {
        enabled: true,
        intervalMinutes: 60,
      },
    },
    enabledTypes: {
      [NotificationType.REGISTRATION_CONFIRMED]: true,
      [NotificationType.WAITLIST_ADDED]: true,
      [NotificationType.WAITLIST_PROMOTED]: true,
      [NotificationType.REGISTRATION_CANCELLED]: true,
      [NotificationType.EVENT_REMINDER_24H]: true,
      [NotificationType.EVENT_REMINDER_1H]: true,
      [NotificationType.EVENT_UPDATED]: true,
      [NotificationType.EVENT_CANCELLED]: true,
    },
    doNotDisturb: {
      enabled: true,
      startHour: '22:00',
      endHour: '08:00',
      timezone: 'America/New_York',
    },
    unsubscribedAt: null,
    unsubscribeToken: 'test-token',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('updates preferences successfully', async () => {
    (preferencesManager.updatePreferences as jest.Mock).mockResolvedValue(mockPreferences);

    const event = {
      arguments: {
        userId: 'user-123',
        preferences: {
          emailEnabled: false,
        },
      },
    };

    const result = await handler(event, {} as any);

    expect(result.success).toBe(true);
    expect(result.preferences).toEqual(mockPreferences);
  });

  it('validates DND time format', async () => {
    const event = {
      arguments: {
        userId: 'user-123',
        preferences: {
          doNotDisturb: {
            startHour: 'invalid-time',
          },
        },
      },
    } as any;

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toContain('Invalid DND start time format');
  });

  it('accepts valid time formats', async () => {
    (preferencesManager.updatePreferences as jest.Mock).mockResolvedValue(mockPreferences);

    const event = {
      arguments: {
        userId: 'user-123',
        preferences: {
          doNotDisturb: {
            startHour: '23:00',
          },
        },
      },
    } as any;

    const result = await handler(event, {} as any);
    expect(result.success).toBe(true);
  });

  it('handles preferencesManager errors', async () => {
    (preferencesManager.updatePreferences as jest.Mock).mockRejectedValue(
      new Error('Database error')
    );

    const event = {
      arguments: {
        userId: 'user-123',
        preferences: {
          emailEnabled: false,
        },
      },
    };

    const result = await handler(event, {} as any);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Database error');
  });
});
