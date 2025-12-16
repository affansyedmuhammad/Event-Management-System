/**
 * Tests for preferencesManager
 */

const docSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  GetCommand: jest.fn(),
  PutCommand: jest.fn(),
  UpdateCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

import {
  getPreferences,
  createDefaultPreferences,
  updatePreferences,
  isNotificationEnabled,
  isEmailEnabled,
  isInAppEnabled,
} from '../../services/notifications/lib/preferences/preferencesManager';
import { NotificationType } from '../../services/notifications/types/notification.types';

describe('preferencesManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
  });

  const mockPreferences = {
    PK: 'USER#user-123',
    SK: 'PREFERENCES#NOTIFICATION',
    userId: 'user-123',
    emailEnabled: true,
    inAppEnabled: true,
    frequency: {
      digestEnabled: true,
      digestFrequency: 'daily' as const,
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

  describe('getPreferences', () => {
    it('returns existing preferences', async () => {
      docSendMock.mockResolvedValue({
        Item: mockPreferences,
      });

      const result = await getPreferences('user-123');

      expect(result).toEqual(mockPreferences);
    });

    it('creates default preferences if none exist', async () => {
      docSendMock.mockResolvedValueOnce({});
      docSendMock.mockResolvedValueOnce({});

      const result = await getPreferences('user-123');

      expect(result.userId).toBe('user-123');
      expect(result.emailEnabled).toBe(true);
    });
  });

  describe('createDefaultPreferences', () => {
    it('creates preferences with default values', async () => {
      docSendMock.mockResolvedValue({});

      const result = await createDefaultPreferences('user-123');

      expect(result.userId).toBe('user-123');
      expect(result.emailEnabled).toBe(true);
      expect(result.inAppEnabled).toBe(true);
    });
  });

  describe('updatePreferences', () => {
    it('updates email enabled flag', async () => {
      docSendMock.mockResolvedValueOnce({});
      docSendMock.mockResolvedValueOnce({
        Item: { ...mockPreferences, emailEnabled: false },
      });

      const result = await updatePreferences('user-123', {
        emailEnabled: false,
      });

      expect(result.emailEnabled).toBe(false);
    });
  });

  describe('isNotificationEnabled', () => {
    it('returns true when notification type is enabled', async () => {
      docSendMock.mockResolvedValue({
        Item: mockPreferences,
      });

      const result = await isNotificationEnabled('user-123', NotificationType.REGISTRATION_CONFIRMED);

      expect(result).toBe(true);
    });

    it('returns false when user has unsubscribed', async () => {
      docSendMock.mockResolvedValue({
        Item: {
          ...mockPreferences,
          unsubscribedAt: '2024-01-01T00:00:00.000Z',
        },
      });

      const result = await isNotificationEnabled('user-123', NotificationType.REGISTRATION_CONFIRMED);

      expect(result).toBe(false);
    });
  });

  describe('isEmailEnabled', () => {
    it('returns true when email is enabled for type', async () => {
      docSendMock.mockResolvedValue({
        Item: mockPreferences,
      });

      const result = await isEmailEnabled('user-123', NotificationType.REGISTRATION_CONFIRMED);

      expect(result).toBe(true);
    });

    it('returns false when email is disabled globally', async () => {
      docSendMock.mockResolvedValue({
        Item: {
          ...mockPreferences,
          emailEnabled: false,
        },
      });

      const result = await isEmailEnabled('user-123', NotificationType.REGISTRATION_CONFIRMED);

      expect(result).toBe(false);
    });
  });

  describe('isInAppEnabled', () => {
    it('returns true when inApp is enabled for type', async () => {
      docSendMock.mockResolvedValue({
        Item: mockPreferences,
      });

      const result = await isInAppEnabled('user-123', NotificationType.REGISTRATION_CONFIRMED);

      expect(result).toBe(true);
    });

    it('returns false when inApp is disabled globally', async () => {
      docSendMock.mockResolvedValue({
        Item: {
          ...mockPreferences,
          inAppEnabled: false,
        },
      });

      const result = await isInAppEnabled('user-123', NotificationType.REGISTRATION_CONFIRMED);

      expect(result).toBe(false);
    });
  });

  describe('updatePreferences with various options', () => {
    it('handles empty updates', async () => {
      docSendMock.mockResolvedValue({
        Item: mockPreferences,
      });

      const result = await updatePreferences('user-123', {});

      expect(result).toEqual(mockPreferences);
    });

    it('updates doNotDisturb settings completely', async () => {
      docSendMock.mockResolvedValueOnce({});
      docSendMock.mockResolvedValueOnce({
        Item: mockPreferences,
      });

      await updatePreferences('user-123', {
        doNotDisturb: {
          enabled: false,
          startHour: '21:00',
          endHour: '09:00',
          timezone: 'America/Los_Angeles',
        },
      });

      expect(docSendMock).toHaveBeenCalled();
    });
  });

});
