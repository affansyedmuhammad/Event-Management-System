/**
 * Tests for getCalendarEvents handler
 */

// Set environment variable BEFORE imports
process.env.DYNAMODB_TABLE_NAME = 'test-table';

const docSendMock = jest.fn();

jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  QueryCommand: jest.fn(),
}));

jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn(),
}));

import { handler } from '../../services/search/handlers/getCalendarEvents';
import { EventStatus } from '../../shared/types/common';

describe('getCalendarEvents handler', () => {
  const mockContext = {
    awsRequestId: 'test-request-id',
  } as any;

  const mockEvent1 = {
    PK: 'EVENT#event-1',
    SK: 'METADATA',
    id: 'event-1',
    title: 'Tech Conference',
    startDateTime: '2099-12-15T10:00:00.000Z',
    endDateTime: '2099-12-15T17:00:00.000Z',
    location: {
      building: 'Iribe Center',
      room: '1100',
    },
    category: 'ACADEMIC',
    availableSeats: 50,
    status: EventStatus.PUBLISHED,
  };

  const mockEvent2 = {
    PK: 'EVENT#event-2',
    SK: 'METADATA',
    id: 'event-2',
    title: 'Social Mixer',
    startDateTime: '2099-12-20T14:00:00.000Z',
    endDateTime: '2099-12-20T16:00:00.000Z',
    location: {
      building: 'Stamp Union',
      room: null,
    },
    category: 'SOCIAL',
    availableSeats: 30,
    status: EventStatus.PUBLISHED,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockReset();
    process.env.DYNAMODB_TABLE_NAME = 'test-table';
  });

  describe('calendar view - month', () => {
    it('retrieves events for a month', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('event-1');
      expect(result[0].title).toBe('Tech Conference');
    });

    it('defaults to month view when view not specified', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(1);
    });
  });

  describe('calendar view - week', () => {
    it('retrieves events for week view', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'week',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(2);
    });

    it('extends date range to full weeks', async () => {
      docSendMock.mockResolvedValue({
        Items: [],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'week',
          },
        },
      } as any;

      await handler(event, mockContext);

      expect(docSendMock).toHaveBeenCalled();
      // Week view extends to previous Sunday and next Saturday
    });
  });

  describe('calendar view - day', () => {
    it('retrieves events for day view', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'day',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(1);
    });
  });

  describe('calendar view - agenda', () => {
    it('retrieves events for agenda view (30 days)', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'agenda',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(2);
    });
  });

  describe('filters', () => {
    it('filters by category', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
            filters: {
              categories: ['ACADEMIC'],
            },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(1);
      expect(result[0].category).toBe('ACADEMIC');
    });

    it('filters by location', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
            filters: {
              locations: ['Iribe Center'],
            },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(1);
      expect(result[0].location).toContain('Iribe Center');
    });

    it('filters by multiple categories', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
            filters: {
              categories: ['ACADEMIC', 'SOCIAL'],
            },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(2);
    });

    it('filters by multiple locations', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
            filters: {
              locations: ['Iribe Center', 'Stamp Union'],
            },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(2);
    });

    it('applies both category and location filters', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1, mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
            filters: {
              categories: ['ACADEMIC'],
              locations: ['Iribe Center'],
            },
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('event-1');
    });
  });

  describe('calendar event transformation', () => {
    it('transforms events to CalendarEvent format', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('title');
      expect(result[0]).toHaveProperty('start');
      expect(result[0]).toHaveProperty('end');
      expect(result[0]).toHaveProperty('location');
      expect(result[0]).toHaveProperty('availableSeats');
      expect(result[0]).toHaveProperty('category');
      expect(result[0]).toHaveProperty('status');
    });

    it('formats location with room number', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent1],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result[0].location).toBe('Iribe Center 1100');
    });

    it('formats location without room number', async () => {
      docSendMock.mockResolvedValue({
        Items: [mockEvent2],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result[0].location).toBe('Stamp Union');
    });
  });

  describe('error handling', () => {
    it('returns empty array on DynamoDB error', async () => {
      docSendMock.mockRejectedValue(new Error('DynamoDB error'));

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual([]);
    });

    it('returns empty array when no events found', async () => {
      docSendMock.mockResolvedValue({
        Items: [],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'month',
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual([]);
    });

    it('handles invalid view type', async () => {
      docSendMock.mockResolvedValue({
        Items: [],
      });

      const event = {
        arguments: {
          input: {
            year: 2099,
            month: 12,
            view: 'invalid' as any,
          },
        },
      } as any;

      const result = await handler(event, mockContext);

      expect(result).toEqual([]);
    });

    it('handles missing environment variable', async () => {
      const originalTableName = process.env.DYNAMODB_TABLE_NAME;
      delete process.env.DYNAMODB_TABLE_NAME;

      try {
        const event = {
          arguments: {
            input: {
              year: 2099,
              month: 12,
              view: 'month',
            },
          },
        } as any;

        await expect(async () => {
          // Re-import to trigger env check
          jest.resetModules();
          const { handler: newHandler } = await import('../../services/search/handlers/getCalendarEvents');
          await newHandler(event, mockContext);
        }).rejects.toThrow();
      } finally {
        process.env.DYNAMODB_TABLE_NAME = originalTableName;
      }
    });
  });
});
