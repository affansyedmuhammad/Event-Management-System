/**
 * Tests for searchEvents handler
 */

const docSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  QueryCommand: jest.fn(),
  ScanCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

jest.mock('../../shared/utils/slug.utils', () => ({
  normalizeSearchQuery: jest.fn((query: string) => query.toLowerCase()),
  calculateRelevanceScore: jest.fn(() => 50),
}));

import { handler } from '../../services/search/handlers/searchEvents';
import { EventStatus } from '../../shared/types/common';

describe('searchEvents handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as any;

  const mockEvent1 = {
    PK: 'EVENT#event-1',
    SK: 'METADATA',
    GSI1PK: 'EVENT#DATE',
    GSI1SK: '2099-12-25T10:00:00.000Z',
    id: 'event-1',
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
    searchTerms: 'tech conference 2099 annual technology',
    createdAt: '2099-01-01T00:00:00.000Z',
    updatedAt: '2099-01-01T00:00:00.000Z',
  };

  const mockEvent2 = {
    PK: 'EVENT#event-2',
    SK: 'METADATA',
    GSI1PK: 'EVENT#DATE',
    GSI1SK: '2099-12-26T14:00:00.000Z',
    id: 'event-2',
    title: 'Social Mixer',
    description: 'Networking event',
    startDateTime: '2099-12-26T14:00:00.000Z',
    endDateTime: '2099-12-26T16:00:00.000Z',
    location: {
      building: 'Stamp Union',
      room: '2200',
      address: 'UMD Campus',
    },
    category: 'SOCIAL',
    tags: ['networking', 'social'],
    availableSeats: 0,
    status: EventStatus.PUBLISHED,
    searchTerms: 'social mixer networking event',
    createdAt: '2099-01-02T00:00:00.000Z',
    updatedAt: '2099-01-02T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
  });

  describe('basic search', () => {
    it('returns events from date range query', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.items[0].id).toBe('event-1');
    });

    it('applies text search filter when query provided', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: 'tech',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].title).toBe('Tech Conference 2099');
    });

    it('returns empty result when no events match', async () => {
      docSendMock.mockResolvedValue({
        Items: [],
      });

      const event = {
        arguments: {
          input: {
            query: 'nonexistent',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('location-based search', () => {
    it('queries by location using GSI3', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            filters: {
              locations: ['Iribe Center'],
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].location.building).toBe('Iribe Center');
    });

    it('handles multiple locations', async () => {
      docSendMock
        .mockResolvedValueOnce({ Items: [mockEvent1] })
        .mockResolvedValueOnce({ Items: [mockEvent2] });

      const event = {
        arguments: {
          input: {
            query: '',
            filters: {
              locations: ['Iribe Center', 'Stamp Union'],
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(2);
      expect(docSendMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('category-based search', () => {
    it('queries by single category using GSI2', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            filters: {
              categories: ['ACADEMIC'],
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].category).toBe('ACADEMIC');
    });

    it('filters by multiple categories', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            filters: {
              categories: ['ACADEMIC', 'SOCIAL'],
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(2);
    });
  });

  describe('additional filters', () => {
    it('filters by available seats', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            filters: {
              hasAvailableSeats: true,
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].availableSeats).toBeGreaterThan(0);
    });

    it('filters by tags', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            filters: {
              tags: ['tech'],
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].tags).toContain('tech');
    });

    it('applies date range filters', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            filters: {
              startDateAfter: '2099-12-20T00:00:00.000Z',
              startDateBefore: '2099-12-26T00:00:00.000Z',
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(1);
    });
  });

  describe('pagination', () => {
    it('paginates results with limit', async () => {
      const manyEvents = Array.from({ length: 30 }, (_, i) => ({
        ...mockEvent1,
        id: `event-${i}`,
        title: `Event ${i}`,
      }));

      docSendMock.mockResolvedValue({
        Items: manyEvents,
      });

      const event = {
        arguments: {
          input: {
            query: '',
            pagination: { limit: 10 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(10);
      expect(result.total).toBe(30);
      expect(result.nextToken).toBeDefined();
    });

    it('handles nextToken for subsequent pages', async () => {
      const manyEvents = Array.from({ length: 30 }, (_, i) => ({
        ...mockEvent1,
        id: `event-${i}`,
        title: `Event ${i}`,
      }));

      docSendMock.mockResolvedValue({
        Items: manyEvents,
      });

      const nextToken = Buffer.from('10').toString('base64');

      const event = {
        arguments: {
          input: {
            query: '',
            pagination: { limit: 10, nextToken },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(10);
      expect(result.items[0].id).toBe('event-10');
    });
  });

  describe('sorting', () => {
    it('sorts by startDateTime ascending by default', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent2, mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items[0].id).toBe('event-1');
      expect(result.items[1].id).toBe('event-2');
    });

    it('sorts by relevance when query provided', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: 'tech',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items[0].title).toContain('Tech');
    });

    it('sorts by custom field and order', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            sort: {
              field: 'createdAt',
              order: 'desc',
            },
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items[0].id).toBe('event-2');
    });
  });

  describe('facets calculation', () => {
    it('calculates category facets', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.facets).toBeDefined();
      expect(result.facets!.categories).toHaveLength(2);
      expect(result.facets!.categories[0].value).toBeDefined();
      expect(result.facets!.categories[0].count).toBe(1);
    });

    it('calculates location facets', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.facets).toBeDefined();
      expect(result.facets!.locations).toHaveLength(2);
      expect(result.facets!.locations.find(f => f.value === 'Iribe Center')).toBeDefined();
    });

    it('calculates tag facets', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            query: '',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.facets).toBeDefined();
      expect(result.facets!.tags.length).toBeGreaterThan(0);
    });
  });

  describe('error handling', () => {
    it('returns empty result on DynamoDB error', async () => {
      docSendMock.mockRejectedValue(new Error('DynamoDB error'));

      const event = {
        arguments: {
          input: {
            query: 'test',
            pagination: { limit: 20 },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(result.facets).toBeDefined();
      expect(result.facets!.categories).toHaveLength(0);
    });
  });
});
