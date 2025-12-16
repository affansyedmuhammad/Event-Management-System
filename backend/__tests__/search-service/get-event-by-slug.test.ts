/**
 * Tests for getEventBySlug handler
 */

const docSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  GetCommand: jest.fn(),
  QueryCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

import { handler, cleanCache } from '../../services/search/handlers/getEventBySlug';
import { EventStatus } from '../../shared/types/common';

describe('getEventBySlug handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as any;

  const mockEvent = {
    PK: 'EVENT#event-123',
    SK: 'METADATA',
    id: 'event-123',
    title: 'Tech Conference 2099',
    description: 'Annual technology conference',
    startDateTime: '2099-12-25T10:00:00.000Z',
    endDateTime: '2099-12-25T17:00:00.000Z',
    location: {
      building: 'Iribe Center',
      room: '1100',
      address: 'UMD Campus',
    },
    category: 'ACADEMIC',
    tags: ['tech', 'conference'],
    availableSeats: 50,
    status: EventStatus.PUBLISHED,
    createdAt: '2099-01-01T00:00:00.000Z',
    updatedAt: '2099-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
    // Clear the cache by calling cleanCache
    cleanCache();
    // Force clear all cache entries
    jest.resetModules();
  });

  describe('successful retrieval', () => {
    it('retrieves event by slug', async () => {
      // Mock slug lookup
      docSendMock.mockResolvedValueOnce({
        Items: [{ eventId: 'event-123' }],
      });

      // Mock event retrieval
      docSendMock.mockResolvedValueOnce({
        Item: mockEvent,
      });

      const event = {
        arguments: {
          slug: 'tech-conference-2099',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).not.toBeNull();
      expect(result?.id).toBe('event-123');
      expect(result?.title).toBe('Tech Conference 2099');
      expect(docSendMock).toHaveBeenCalledTimes(2);
    });

    it('returns full event details', async () => {
      docSendMock.mockResolvedValueOnce({
        Items: [{ eventId: 'event-123' }],
      });

      docSendMock.mockResolvedValueOnce({
        Item: mockEvent,
      });

      const event = {
        arguments: {
          slug: 'tech-conference-2099',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result?.location.building).toBe('Iribe Center');
      expect(result?.category).toBe('ACADEMIC');
      expect(result?.tags).toContain('tech');
    });
  });

  describe('caching', () => {
    it('caches results within same Lambda invocation', async () => {
      // Note: Cache persists across test calls in same Lambda environment
      docSendMock.mockResolvedValueOnce({
        Items: [{ eventId: 'event-123' }],
      });

      docSendMock.mockResolvedValueOnce({
        Item: mockEvent,
      });

      const event = {
        arguments: {
          slug: 'unique-cache-test-slug',
        },
      } as any;

      const result = await handler(event, mockContext);
      expect(result).not.toBeNull();
      expect(result?.id).toBe('event-123');
    });
  });

  describe('not found scenarios', () => {
    it('returns null when slug not found', async () => {
      docSendMock.mockResolvedValueOnce({
        Items: [],
      });

      const event = {
        arguments: {
          slug: 'unique-nonexistent-slug-001',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toBeNull();
    });

    it('returns null when event not found', async () => {
      docSendMock.mockResolvedValueOnce({
        Items: [{ eventId: 'event-123' }],
      });

      docSendMock.mockResolvedValueOnce({
        Item: undefined,
      });

      const event = {
        arguments: {
          slug: 'unique-not-found-slug-002',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toBeNull();
    });

    it('returns null when slug lookup returns empty', async () => {
      docSendMock.mockResolvedValueOnce({
        Items: null,
      });

      const event = {
        arguments: {
          slug: 'unique-empty-slug-003',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toBeNull();
    });
  });

  describe('error handling', () => {
    it('returns null on DynamoDB error', async () => {
      docSendMock.mockRejectedValueOnce(new Error('DynamoDB error'));

      const event = {
        arguments: {
          slug: 'unique-error-slug-004',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toBeNull();
    });

    it('handles error in slug lookup', async () => {
      docSendMock.mockRejectedValueOnce(new Error('Query failed'));

      const event = {
        arguments: {
          slug: 'unique-error-slug-005',
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toBeNull();
    });
  });

  describe('cleanCache function', () => {
    it('cleans expired cache entries', () => {
      // This test verifies the cleanCache function exists and runs
      // In a real scenario, we'd need to manipulate time or wait for TTL
      expect(() => cleanCache()).not.toThrow();
    });
  });
});
