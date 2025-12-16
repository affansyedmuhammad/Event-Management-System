/**
 * Tests for UserModel
 */

import { UserModel, User, UserPreferences } from '../../services/users/models/user.model';
import { UserRole } from '../../shared/types/common';

describe('UserModel', () => {
  describe('toDynamoDBItem', () => {
    it('converts user object to DynamoDB item with all fields', () => {
      const user: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.ORGANIZER,
        emailVerified: true,
        cognitoId: 'cognito-123',
        preferences: {
          notifications: {
            email: true,
            inApp: false,
          },
          categories: ['ACADEMIC', 'SOCIAL'],
        },
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.PK).toBe('USER#user-123');
      expect(result.SK).toBe('METADATA');
      expect(result.GSI1PK).toBe('EMAIL#test@example.com');
      expect(result.GSI1SK).toBe('METADATA');
      expect(result.userId).toBe('user-123');
      expect(result.email).toBe('test@example.com');
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.role).toBe(UserRole.ORGANIZER);
      expect(result.emailVerified).toBe(true);
      expect(result.cognitoId).toBe('cognito-123');
      expect(result.preferences).toEqual(user.preferences);
      expect(result.createdAt).toBe('2024-01-01T00:00:00.000Z');
      expect(result.updatedAt).toBeDefined();
      expect(new Date(result.updatedAt).getTime()).toBeGreaterThan(0);
    });

    it('applies default role when role is not provided', () => {
      const user: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        cognitoId: 'cognito-123',
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.role).toBe(UserRole.PARTICIPANT);
    });

    it('applies default emailVerified when not provided', () => {
      const user: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        cognitoId: 'cognito-123',
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.emailVerified).toBe(false);
    });

    it('generates createdAt timestamp when not provided', () => {
      const user: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: false,
        cognitoId: 'cognito-123',
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.createdAt).toBeDefined();
      expect(new Date(result.createdAt).getTime()).toBeGreaterThan(0);
    });

    it('always generates new updatedAt timestamp', () => {
      const oldTimestamp = '2024-01-01T00:00:00.000Z';
      const user: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: false,
        cognitoId: 'cognito-123',
        createdAt: oldTimestamp,
        updatedAt: oldTimestamp,
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.updatedAt).toBeDefined();
      expect(result.updatedAt).not.toBe(oldTimestamp);
      expect(new Date(result.updatedAt).getTime()).toBeGreaterThan(new Date(oldTimestamp).getTime());
    });

    it('handles user with preferences', () => {
      const preferences: UserPreferences = {
        notifications: {
          email: true,
          inApp: true,
        },
        categories: ['SPORTS', 'CULTURAL'],
      };

      const user: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: true,
        cognitoId: 'cognito-123',
        preferences,
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.preferences).toEqual(preferences);
      expect(result.preferences.notifications.email).toBe(true);
      expect(result.preferences.notifications.inApp).toBe(true);
      expect(result.preferences.categories).toHaveLength(2);
    });

    it('handles user without preferences', () => {
      const user: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: false,
        cognitoId: 'cognito-123',
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.preferences).toBeUndefined();
    });

    it('handles all UserRole types', () => {
      const roles = [
        UserRole.PARTICIPANT,
        UserRole.ORGANIZER,
        UserRole.ADMINISTRATOR,
        UserRole.SUPER_ADMIN,
      ];

      for (const role of roles) {
        const user: Partial<User> = {
          userId: 'user-123',
          email: 'test@example.com',
          firstName: 'John',
          lastName: 'Doe',
          role,
          emailVerified: true,
          cognitoId: 'cognito-123',
        };

        const result = UserModel.toDynamoDBItem(user);

        expect(result.role).toBe(role);
      }
    });

    it('correctly formats PK with userId', () => {
      const user: Partial<User> = {
        userId: 'custom-user-id-456',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        cognitoId: 'cognito-123',
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.PK).toBe('USER#custom-user-id-456');
    });

    it('correctly formats GSI1PK with email', () => {
      const user: Partial<User> = {
        userId: 'user-123',
        email: 'custom@test.com',
        firstName: 'John',
        lastName: 'Doe',
        cognitoId: 'cognito-123',
      };

      const result = UserModel.toDynamoDBItem(user);

      expect(result.GSI1PK).toBe('EMAIL#custom@test.com');
    });
  });

  describe('fromDynamoDBItem', () => {
    it('converts DynamoDB item to User object', () => {
      const item = {
        PK: 'USER#user-123',
        SK: 'METADATA',
        GSI1PK: 'EMAIL#test@example.com',
        GSI1SK: 'METADATA',
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.ORGANIZER,
        emailVerified: true,
        cognitoId: 'cognito-123',
        preferences: {
          notifications: {
            email: true,
            inApp: false,
          },
          categories: ['ACADEMIC', 'SOCIAL'],
        },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-02T00:00:00.000Z',
      };

      const result = UserModel.fromDynamoDBItem(item);

      expect(result.PK).toBe('USER#user-123');
      expect(result.SK).toBe('METADATA');
      expect(result.GSI1PK).toBe('EMAIL#test@example.com');
      expect(result.GSI1SK).toBe('METADATA');
      expect(result.userId).toBe('user-123');
      expect(result.email).toBe('test@example.com');
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.role).toBe(UserRole.ORGANIZER);
      expect(result.emailVerified).toBe(true);
      expect(result.cognitoId).toBe('cognito-123');
      expect(result.preferences).toEqual(item.preferences);
      expect(result.createdAt).toBe('2024-01-01T00:00:00.000Z');
      expect(result.updatedAt).toBe('2024-01-02T00:00:00.000Z');
    });

    it('handles item with preferences', () => {
      const item = {
        PK: 'USER#user-123',
        SK: 'METADATA',
        GSI1PK: 'EMAIL#test@example.com',
        GSI1SK: 'METADATA',
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: false,
        cognitoId: 'cognito-123',
        preferences: {
          notifications: {
            email: false,
            inApp: true,
          },
          categories: ['SPORTS'],
        },
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      const result = UserModel.fromDynamoDBItem(item);

      expect(result.preferences).toBeDefined();
      expect(result.preferences?.notifications.email).toBe(false);
      expect(result.preferences?.notifications.inApp).toBe(true);
      expect(result.preferences?.categories).toEqual(['SPORTS']);
    });

    it('handles item without preferences', () => {
      const item = {
        PK: 'USER#user-123',
        SK: 'METADATA',
        GSI1PK: 'EMAIL#test@example.com',
        GSI1SK: 'METADATA',
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: false,
        cognitoId: 'cognito-123',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      const result = UserModel.fromDynamoDBItem(item);

      expect(result.preferences).toBeUndefined();
    });

    it('preserves all UserRole types', () => {
      const roles = [
        UserRole.PARTICIPANT,
        UserRole.ORGANIZER,
        UserRole.ADMINISTRATOR,
        UserRole.SUPER_ADMIN,
      ];

      for (const role of roles) {
        const item = {
          PK: 'USER#user-123',
          SK: 'METADATA',
          GSI1PK: 'EMAIL#test@example.com',
          GSI1SK: 'METADATA',
          userId: 'user-123',
          email: 'test@example.com',
          firstName: 'John',
          lastName: 'Doe',
          role,
          emailVerified: true,
          cognitoId: 'cognito-123',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        };

        const result = UserModel.fromDynamoDBItem(item);

        expect(result.role).toBe(role);
      }
    });

    it('preserves emailVerified false value', () => {
      const item = {
        PK: 'USER#user-123',
        SK: 'METADATA',
        GSI1PK: 'EMAIL#test@example.com',
        GSI1SK: 'METADATA',
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: false,
        cognitoId: 'cognito-123',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      const result = UserModel.fromDynamoDBItem(item);

      expect(result.emailVerified).toBe(false);
    });

    it('preserves emailVerified true value', () => {
      const item = {
        PK: 'USER#user-123',
        SK: 'METADATA',
        GSI1PK: 'EMAIL#test@example.com',
        GSI1SK: 'METADATA',
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.PARTICIPANT,
        emailVerified: true,
        cognitoId: 'cognito-123',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      };

      const result = UserModel.fromDynamoDBItem(item);

      expect(result.emailVerified).toBe(true);
    });
  });

  describe('round-trip conversion', () => {
    it('maintains data integrity through toDynamoDBItem and fromDynamoDBItem', () => {
      const originalUser: Partial<User> = {
        userId: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: UserRole.ORGANIZER,
        emailVerified: true,
        cognitoId: 'cognito-123',
        preferences: {
          notifications: {
            email: true,
            inApp: false,
          },
          categories: ['ACADEMIC', 'SOCIAL'],
        },
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      const dynamoItem = UserModel.toDynamoDBItem(originalUser);
      const convertedUser = UserModel.fromDynamoDBItem(dynamoItem);

      expect(convertedUser.userId).toBe(originalUser.userId);
      expect(convertedUser.email).toBe(originalUser.email);
      expect(convertedUser.firstName).toBe(originalUser.firstName);
      expect(convertedUser.lastName).toBe(originalUser.lastName);
      expect(convertedUser.role).toBe(originalUser.role);
      expect(convertedUser.emailVerified).toBe(originalUser.emailVerified);
      expect(convertedUser.cognitoId).toBe(originalUser.cognitoId);
      expect(convertedUser.preferences).toEqual(originalUser.preferences);
      expect(convertedUser.createdAt).toBe(originalUser.createdAt);
    });
  });
});
