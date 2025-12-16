import {
  CreateEventSchema,
  UpdateEventSchema,
  EventFilterSchema,
  PaginationSchema,
  EventIdSchema,
  validateInput,
  canReduceCapacity,
  canEditEvent,
  canCancelEvent,
} from '../../services/events/validators/event.validator';
import { EventCategory, EventStatus } from '../../shared/types/common';


describe('CreateEventSchema validation', () => {
  const validInput = {
    title: 'Test Event Title',
    description: 'This is a valid event description with more than 20 characters.',
    startDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    endDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    location: {
      name: 'Stamp Student Union',
      building: 'Stamp',
      room: '2101',
      address: '3972 Campus Drive, College Park, MD 20742',
      coordinates: { latitude: 38.9897, longitude: -76.9442 },
    },
    category: EventCategory.ACADEMIC,
    capacity: 100,
    tags: ['test', 'demo'],
    imageUrl: 'https://example.com/image.jpg',
  };

  test('validates valid event input', () => {
    const result = validateInput(CreateEventSchema, validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe(validInput.title);
    }
  });

  test('rejects title shorter than 5 characters', () => {
    const result = validateInput(CreateEventSchema, { ...validInput, title: 'Hi' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'title',
        message: 'Title must be at least 5 characters',
      });
    }
  });

  test('rejects title longer than 200 characters', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      title: 'A'.repeat(201),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors[0].field).toBe('title');
    }
  });

  test('rejects description shorter than 20 characters', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      description: 'Too short',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'description',
        message: 'Description must be at least 20 characters',
      });
    }
  });

  test('rejects description longer than 2000 characters', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      description: 'A'.repeat(2001),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors[0].field).toBe('description');
    }
  });

  test('rejects capacity less than 1', () => {
    const result = validateInput(CreateEventSchema, { ...validInput, capacity: 0 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'capacity',
        message: 'Capacity must be at least 1',
      });
    }
  });

  test('rejects capacity greater than 10,000', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      capacity: 10001,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'capacity',
        message: 'Capacity cannot exceed 10,000',
      });
    }
  });

  test('rejects non-integer capacity', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      capacity: 50.5,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors[0].field).toBe('capacity');
    }
  });

  test('rejects end date before start date', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      startDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      endDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'endDateTime',
        message: 'End date must be after start date',
      });
    }
  });

  test('rejects event starting less than 30 minutes in the future', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      startDateTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      endDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'startDateTime',
        message: 'Event must start at least 30 minutes in the future',
      });
    }
  });

  test('rejects event duration exceeding 7 days', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      startDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      endDateTime: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'endDateTime',
        message: 'Event duration cannot exceed 7 days',
      });
    }
  });

  test('rejects more than 10 tags', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      tags: Array(11).fill('tag'),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors[0].field).toBe('tags');
    }
  });

  test('rejects invalid image URL', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      imageUrl: 'not-a-url',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'imageUrl',
        message: 'Invalid image URL',
      });
    }
  });

  test('accepts valid event categories', () => {
    Object.values(EventCategory).forEach((category) => {
      const result = validateInput(CreateEventSchema, { ...validInput, category });
      expect(result.success).toBe(true);
    });
  });

  test('rejects invalid event category', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      category: 'INVALID_CATEGORY',
    });
    expect(result.success).toBe(false);
  });

  test('rejects invalid date-time format', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      startDateTime: 'not-a-date',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors[0].field).toBe('startDateTime');
    }
  });

  test('rejects latitude outside valid range', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      location: {
        ...validInput.location,
        coordinates: { latitude: 91, longitude: 0 },
      },
    });
    expect(result.success).toBe(false);
  });

  test('rejects longitude outside valid range', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      location: {
        ...validInput.location,
        coordinates: { latitude: 0, longitude: 181 },
      },
    });
    expect(result.success).toBe(false);
  });

  test('defaults tags to empty array if not provided', () => {
    const { tags, ...inputWithoutTags } = validInput;
    const result = validateInput(CreateEventSchema, inputWithoutTags);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual([]);
    }
  });

  test('trims whitespace from title and description', () => {
    const result = validateInput(CreateEventSchema, {
      ...validInput,
      title: '  Test Event Title  ',
      description: '  This is a valid event description with more than 20 characters.  ',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe('Test Event Title');
      expect(result.data.description).toBe(
        'This is a valid event description with more than 20 characters.'
      );
    }
  });
});

describe('UpdateEventSchema validation', () => {
  test('validates partial update with title only', () => {
    const result = validateInput(UpdateEventSchema, {
      title: 'Updated Event Title',
    });
    expect(result.success).toBe(true);
  });

  test('validates partial update with capacity only', () => {
    const result = validateInput(UpdateEventSchema, { capacity: 200 });
    expect(result.success).toBe(true);
  });

  test('rejects title shorter than 5 characters', () => {
    const result = validateInput(UpdateEventSchema, { title: 'Hi' });
    expect(result.success).toBe(false);
  });

  test('rejects description shorter than 20 characters', () => {
    const result = validateInput(UpdateEventSchema, { description: 'Short' });
    expect(result.success).toBe(false);
  });

  test('validates end date must be after start date when both provided', () => {
    const result = validateInput(UpdateEventSchema, {
      startDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      endDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toContainEqual({
        field: 'endDateTime',
        message: 'End date must be after start date',
      });
    }
  });

  test('allows updating only start date without end date', () => {
    const result = validateInput(UpdateEventSchema, {
      startDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    });
    expect(result.success).toBe(true);
  });

  test('validates event status values', () => {
    Object.values(EventStatus).forEach((status) => {
      const result = validateInput(UpdateEventSchema, { status });
      expect(result.success).toBe(true);
    });
  });

  test('rejects invalid status', () => {
    const result = validateInput(UpdateEventSchema, { status: 'INVALID_STATUS' });
    expect(result.success).toBe(false);
  });

  test('allows empty update object', () => {
    const result = validateInput(UpdateEventSchema, {});
    expect(result.success).toBe(true);
  });
});

describe('EventFilterSchema validation', () => {
  test('validates filter with category', () => {
    const result = validateInput(EventFilterSchema, {
      category: EventCategory.TECH,
    });
    expect(result.success).toBe(true);
  });

  test('validates filter with status', () => {
    const result = validateInput(EventFilterSchema, {
      status: EventStatus.PUBLISHED,
    });
    expect(result.success).toBe(true);
  });

  test('validates filter with date range', () => {
    const result = validateInput(EventFilterSchema, {
      startDateAfter: new Date(Date.now()).toISOString(),
      startDateBefore: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    });
    expect(result.success).toBe(true);
  });

  test('validates filter with hasAvailableSeats', () => {
    const result = validateInput(EventFilterSchema, {
      hasAvailableSeats: true,
    });
    expect(result.success).toBe(true);
  });

  test('validates filter with organizerId', () => {
    const result = validateInput(EventFilterSchema, {
      organizerId: 'user-123',
    });
    expect(result.success).toBe(true);
  });

  test('validates empty filter', () => {
    const result = validateInput(EventFilterSchema, {});
    expect(result.success).toBe(true);
  });
});

describe('PaginationSchema validation', () => {
  test('validates default limit', () => {
    const result = validateInput(PaginationSchema, {});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.limit).toBe(20);
    }
  });

  test('validates custom limit', () => {
    const result = validateInput(PaginationSchema, { limit: 50 });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.limit).toBe(50);
    }
  });

  test('rejects limit less than 1', () => {
    const result = validateInput(PaginationSchema, { limit: 0 });
    expect(result.success).toBe(false);
  });

  test('rejects limit greater than 100', () => {
    const result = validateInput(PaginationSchema, { limit: 101 });
    expect(result.success).toBe(false);
  });

  test('validates nextToken', () => {
    const result = validateInput(PaginationSchema, {
      limit: 20,
      nextToken: 'some-token-123',
    });
    expect(result.success).toBe(true);
  });
});

describe('EventIdSchema validation', () => {
  test('validates valid event ID format', () => {
    const result = validateInput(EventIdSchema, 'evt-NbKH0U1lpykuXCxh5UWCi');
    expect(result.success).toBe(true);
  });

  test('rejects event ID without evt- prefix', () => {
    const result = validateInput(EventIdSchema, 'NbKH0U1lpykuXCxh5UWCi');
    expect(result.success).toBe(false);
  });

  test('rejects event ID with wrong length', () => {
    const result = validateInput(EventIdSchema, 'evt-short');
    expect(result.success).toBe(false);
  });

  test('rejects event ID with invalid characters', () => {
    const result = validateInput(EventIdSchema, 'evt-abc@#$%^&*()123456');
    expect(result.success).toBe(false);
  });
});

describe('canReduceCapacity business rule', () => {
  test('allows capacity reduction above registered count', () => {
    const result = canReduceCapacity(100, 60, 50);
    expect(result.valid).toBe(true);
  });

  test('allows capacity equal to registered count', () => {
    const result = canReduceCapacity(100, 50, 50);
    expect(result.valid).toBe(true);
  });

  test('rejects capacity reduction below registered count', () => {
    const result = canReduceCapacity(100, 40, 50);
    expect(result.valid).toBe(false);
    expect(result.message).toContain('Cannot reduce capacity to 40');
    expect(result.message).toContain('50 users already registered');
  });

  test('rejects capacity reduction to zero when users are registered', () => {
    const result = canReduceCapacity(100, 0, 10);
    expect(result.valid).toBe(false);
  });

  test('allows capacity reduction when no users registered', () => {
    const result = canReduceCapacity(100, 10, 0);
    expect(result.valid).toBe(true);
  });
});

describe('canEditEvent business rule', () => {
  test('allows editing DRAFT event in the future', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canEditEvent(EventStatus.DRAFT, futureDate);
    expect(result.valid).toBe(true);
  });

  test('allows editing PUBLISHED event in the future', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canEditEvent(EventStatus.PUBLISHED, futureDate);
    expect(result.valid).toBe(true);
  });

  test('allows editing PENDING_APPROVAL event in the future', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canEditEvent(EventStatus.PENDING_APPROVAL, futureDate);
    expect(result.valid).toBe(true);
  });

  test('rejects editing CANCELLED event', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canEditEvent(EventStatus.CANCELLED, futureDate);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('Cannot edit cancelled event');
  });

  test('rejects editing COMPLETED event', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canEditEvent(EventStatus.COMPLETED, futureDate);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('Cannot edit completed event');
  });

  test('rejects editing event that has already started', () => {
    const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const result = canEditEvent(EventStatus.PUBLISHED, pastDate);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('Cannot edit event that has already started');
  });

  test('rejects editing event starting exactly now', () => {
    const nowDate = new Date().toISOString();
    const result = canEditEvent(EventStatus.DRAFT, nowDate);
    expect(result.valid).toBe(false);
  });
});

describe('canCancelEvent business rule', () => {
  test('allows cancelling DRAFT event more than 1 hour before start', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canCancelEvent(EventStatus.DRAFT, futureDate);
    expect(result.valid).toBe(true);
  });

  test('allows cancelling PUBLISHED event more than 1 hour before start', () => {
    const futureDate = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const result = canCancelEvent(EventStatus.PUBLISHED, futureDate);
    expect(result.valid).toBe(true);
  });

  test('rejects cancelling CANCELLED event', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canCancelEvent(EventStatus.CANCELLED, futureDate);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('Event is already cancelled');
  });

  test('rejects cancelling COMPLETED event', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const result = canCancelEvent(EventStatus.COMPLETED, futureDate);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('Event is already completed');
  });

  test('rejects cancelling event less than 1 hour before start', () => {
    const soonDate = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes
    const result = canCancelEvent(EventStatus.PUBLISHED, soonDate);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('Cannot cancel event less than 1 hour before start time');
  });

  test('allows cancelling event exactly 1 hour before start (edge case)', () => {
    const oneHourDate = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const result = canCancelEvent(EventStatus.PUBLISHED, oneHourDate);
    // This is an edge case - the implementation uses < oneHour, so exactly 1 hour returns true
    expect(result.valid).toBe(true);
  });

  test('allows cancelling event slightly more than 1 hour before start', () => {
    const justOverOneHour = new Date(Date.now() + 61 * 60 * 1000).toISOString(); // 61 minutes
    const result = canCancelEvent(EventStatus.PUBLISHED, justOverOneHour);
    expect(result.valid).toBe(true);
  });

  test('rejects cancelling event that already started', () => {
    const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const result = canCancelEvent(EventStatus.PUBLISHED, pastDate);
    expect(result.valid).toBe(false);
  });
});
