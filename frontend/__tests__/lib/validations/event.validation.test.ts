/**
 * Event Validation Tests
 * Tests for event validation functions
 */

import { parseDateTimeInput, formatDateTimeForInput, createEventSchema } from '@/lib/validations/event.validation';

describe('parseDateTimeInput', () => {
  it('parses datetime-local format correctly', () => {
    const result = parseDateTimeInput('2099-12-25T10:00');
    // Should return an ISO string
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(result).toContain('2099-12-25');
  });

  it('handles already formatted ISO strings', () => {
    const isoString = '2099-12-25T10:00:00.000Z';
    const result = parseDateTimeInput(isoString);
    expect(result).toBe(isoString);
  });

  it('handles different time values', () => {
    const result = parseDateTimeInput('2099-01-01T00:00');
    // Should return an ISO string with the correct date
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(result).toContain('2099-01-01');
  });
});

describe('formatDateTimeForInput', () => {
  it('formats ISO string for datetime-local input', () => {
    const result = formatDateTimeForInput('2099-12-25T10:00:00.000Z');
    expect(result).toBe('2099-12-25T10:00');
  });

  it('handles different times', () => {
    const result = formatDateTimeForInput('2099-01-01T23:59:00.000Z');
    expect(result).toBe('2099-01-01T23:59');
  });

  it('formats to correct length', () => {
    const result = formatDateTimeForInput('2099-12-25T10:30:45.123Z');
    expect(result).toHaveLength(16); // YYYY-MM-DDTHH:mm
  });
});

describe('createEventSchema', () => {
  const validData = {
    title: 'Test Event',
    description: 'Test description that is long enough',
    category: 'ACADEMIC',
    startDateTime: '2099-12-25T10:00:00.000Z',
    endDateTime: '2099-12-25T12:00:00.000Z',
    location: {
      name: 'Test Hall',
      building: 'Test Building',
      room: '101',
      address: '123 Test St'
    },
    capacity: 100,
    tags: [],
    imageUrl: ''
  };

  it('validates correct event data', () => {
    const result = createEventSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('rejects event with end date before start date', () => {
    const invalidData = {
      ...validData,
      startDateTime: '2099-12-25T12:00:00.000Z',
      endDateTime: '2099-12-25T10:00:00.000Z', // Before start
    };

    const result = createEventSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('End date and time must be after start date and time');
    }
  });

  it('validates title length requirements', () => {
    const shortTitle = { ...validData, title: 'Ab' }; // Too short
    expect(createEventSchema.safeParse(shortTitle).success).toBe(false);

    const validTitle = { ...validData, title: 'Valid Event Title' };
    expect(createEventSchema.safeParse(validTitle).success).toBe(true);
  });

  it('validates capacity constraints', () => {
    const tooSmall = { ...validData, capacity: 0 };
    expect(createEventSchema.safeParse(tooSmall).success).toBe(false);

    const tooLarge = { ...validData, capacity: 11000 };
    expect(createEventSchema.safeParse(tooLarge).success).toBe(false);

    const validCapacity = { ...validData, capacity: 50 };
    expect(createEventSchema.safeParse(validCapacity).success).toBe(true);
  });
});
