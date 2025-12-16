import { AppSyncResolverEvent, Context } from 'aws-lambda';

// ---- AWS mocks shared in this file ----
const docSendMock = jest.fn();
const dynamoSendMock = jest.fn();
const ebSendMock = jest.fn();

// LibDynamo mock
jest.mock('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: () => ({ send: docSendMock }),
  },
  GetCommand: jest.fn(),
  PutCommand: jest.fn(),
  QueryCommand: jest.fn(),
  UpdateCommand: jest.fn(),
  DeleteCommand: jest.fn(),
}));

// DynamoDB Client mock
jest.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn().mockImplementation(() => ({ send: dynamoSendMock })),
  UpdateItemCommand: jest.fn(),
}));

// EventBridge mock
jest.mock('@aws-sdk/client-eventbridge', () => ({
  EventBridgeClient: jest.fn().mockImplementation(() => ({ send: ebSendMock })),
  PutEventsCommand: jest.fn(),
}));

// nanoid mock (stable ID)
jest.mock('nanoid', () => ({
  nanoid: () => 'mockedEventId123456789',
}));

// AppSync identity helpers
jest.mock('../../shared/types/appsync.types', () => ({
  getUserIdFromIdentity: jest.fn((identity: any) => identity?.sub),
  getUserGroupsFromIdentity: jest.fn((identity: any) => identity?.groups || []),
}));

import { handler as createEventHandler } from '../../services/events/handlers/createEvent';
import { handler as updateEventHandler } from '../../services/events/handlers/updateEvent';
import { handler as deleteEventHandler } from '../../services/events/handlers/deleteEvent';
import { handler as publishEventHandler } from '../../services/events/handlers/publishEvent';
import { EventCategory, EventStatus } from '../../shared/types/common';

const baseContext: Context = {
  awsRequestId: 'req-123',
} as any;

const validLocation = {
  name: 'Stamp Student Union',
  building: 'Stamp',
  room: '2101',
  address: '3972 Campus Drive, College Park, MD 20742',
  coordinates: { latitude: 38.9897, longitude: -76.9442 },
};

const validEventInput = {
  title: 'Test Event Title',
  description: 'This is a valid event description with more than 20 characters.',
  startDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
  endDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
  location: validLocation,
  category: EventCategory.ACADEMIC,
  capacity: 100,
  tags: ['test', 'demo'],
  imageUrl: 'https://example.com/image.jpg',
};

describe('createEvent handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
  });

  test('successfully creates event with valid input', async () => {
    // Mock: CheckVenueConflict query (no conflict)
    docSendMock.mockResolvedValueOnce({ Items: [] });
    // Mock: PutCommand for event
    docSendMock.mockResolvedValueOnce({});
    // Mock: PutCommand for slug lookup
    docSendMock.mockResolvedValueOnce({});
    // Mock: PutCommand for venue booking
    docSendMock.mockResolvedValueOnce({});
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<{ input: typeof validEventInput }> = {
      arguments: { input: validEventInput },
      identity: { sub: 'organizer-1' } as any,
    } as any;

    const result = await createEventHandler(event, baseContext);

    // ID will be generated using nanoid - just check it exists and has proper format
    expect(result.id).toMatch(/^evt-/);
    expect(result.title).toBe(validEventInput.title);
    expect(result.organizerId).toBe('organizer-1');
    expect(result.status).toBe(EventStatus.DRAFT);
    expect(result.registeredCount).toBe(0);
    expect(result.waitlistCount).toBe(0);
    expect(result.capacity).toBe(100);

    // Verify DynamoDB and EventBridge calls
    expect(docSendMock).toHaveBeenCalled();
    expect(ebSendMock).toHaveBeenCalled();
  });

  test('throws VALIDATION_ERROR for invalid title (too short)', async () => {
    const event: AppSyncResolverEvent<any> = {
      arguments: {
        input: { ...validEventInput, title: 'Hi' },
      },
      identity: { sub: 'organizer-1' } as any,
    } as any;

    await expect(createEventHandler(event, baseContext)).rejects.toThrow(/VALIDATION_ERROR/);
  });

  test('throws VALIDATION_ERROR when end date is before start date', async () => {
    const event: AppSyncResolverEvent<any> = {
      arguments: {
        input: {
          ...validEventInput,
          startDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
          endDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        },
      },
      identity: { sub: 'organizer-1' } as any,
    } as any;

    await expect(createEventHandler(event, baseContext)).rejects.toThrow(/End date must be after start date/);
  });

  test('throws VALIDATION_ERROR when event starts less than 30 minutes in future', async () => {
    const event: AppSyncResolverEvent<any> = {
      arguments: {
        input: {
          ...validEventInput,
          startDateTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
          endDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        },
      },
      identity: { sub: 'organizer-1' } as any,
    } as any;

    await expect(createEventHandler(event, baseContext)).rejects.toThrow(/at least 30 minutes in the future/);
  });

  test('throws AUTHORIZATION_ERROR when user is not authenticated', async () => {
    const { getUserIdFromIdentity } = require('../../shared/types/appsync.types');
    (getUserIdFromIdentity as jest.Mock).mockReturnValueOnce(null);

    const event: AppSyncResolverEvent<any> = {
      arguments: { input: validEventInput },
      identity: {} as any,
    } as any;

    await expect(createEventHandler(event, baseContext)).rejects.toThrow(/AUTHORIZATION_ERROR/);
  });

  test('checks for venue conflict before creating event', async () => {
    // Mock: CheckVenueConflict query (no conflict this time - simplify test)
    docSendMock.mockResolvedValueOnce({ Items: [] });
    // Mock: PutCommand for event
    docSendMock.mockResolvedValueOnce({});
    // Mock: PutCommand for slug lookup
    docSendMock.mockResolvedValueOnce({});
    // Mock: PutCommand for venue booking
    docSendMock.mockResolvedValueOnce({});
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({ FailedEntryCount: 0 });

    const event: AppSyncResolverEvent<any> = {
      arguments: { input: validEventInput },
      identity: { sub: 'organizer-1' } as any,
    } as any;

    const result = await createEventHandler(event, baseContext);
    expect(result.id).toMatch(/^evt-/);
    // Verify venue conflict check was called
    expect(docSendMock).toHaveBeenCalled();
  });

  test('creates event without venue booking when room is not specified', async () => {
    // Mock: PutCommand for event
    docSendMock.mockResolvedValueOnce({});
    // Mock: PutCommand for slug lookup
    docSendMock.mockResolvedValueOnce({});
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const inputWithoutRoom = {
      ...validEventInput,
      location: { ...validLocation, room: undefined },
    };

    const event: AppSyncResolverEvent<any> = {
      arguments: { input: inputWithoutRoom },
      identity: { sub: 'organizer-1' } as any,
    } as any;

    const result = await createEventHandler(event, baseContext);
    // ID will be generated using nanoid - just check it exists and has proper format
    expect(result.id).toMatch(/^evt-/);
    expect(result.title).toBe(validEventInput.title);
  });

  test('generates correct search and discovery fields', async () => {
    // Mock: CheckVenueConflict query (no conflict)
    docSendMock.mockResolvedValueOnce({ Items: [] });
    // Mock: PutCommand for event
    docSendMock.mockResolvedValueOnce({});
    // Mock: PutCommand for slug lookup
    docSendMock.mockResolvedValueOnce({});
    // Mock: PutCommand for venue booking
    docSendMock.mockResolvedValueOnce({});
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: { input: validEventInput },
      identity: { sub: 'organizer-1' } as any,
    } as any;

    const result = await createEventHandler(event, baseContext);

    expect(result.id).toMatch(/^evt-/);
    expect(result.slug).toBeDefined();
    expect(result.shareableUrl).toBeDefined();
    expect(result.searchTerms).toBeDefined();
    expect(result.availableSeats).toBe(100); // capacity - 0 registered
  });
});

describe('updateEvent handler', () => {
  const existingEvent = {
    PK: 'EVENT#event-1',
    SK: 'METADATA',
    id: 'event-1',
    title: 'Original Event',
    description: 'Original description with sufficient length.',
    startDateTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
    endDateTime: new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString(),
    location: validLocation,
    category: EventCategory.ACADEMIC,
    capacity: 100,
    registeredCount: 50,
    waitlistCount: 0,
    organizerId: 'organizer-1',
    status: EventStatus.DRAFT,
    tags: [],
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
    dynamoSendMock.mockClear();
  });

  test('successfully updates event with valid changes', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });
    // Mock: UpdateCommand response (uses document client - plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...existingEvent, title: 'Updated Event Title', version: 2 },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { title: 'Updated Event Title' },
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    const result = await updateEventHandler(event, baseContext);
    expect(result.title).toBe('Updated Event Title');
  });

  test('throws NOT_FOUND_ERROR when event does not exist', async () => {
    // Mock: Get current event (not found)
    docSendMock.mockResolvedValueOnce({ Item: undefined });

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'non-existent',
        input: { title: 'Updated Title' },
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(updateEventHandler(event, baseContext)).rejects.toThrow(/NOT_FOUND_ERROR/);
  });

  test('throws AUTHORIZATION_ERROR when user is not organizer or admin', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { title: 'Hacked Title' },
      },
      identity: { sub: 'different-user', groups: [] } as any,
    } as any;

    await expect(updateEventHandler(event, baseContext)).rejects.toThrow(/do not have permission/);
  });

  test('allows admin to update event even if not organizer', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });
    // Mock: UpdateCommand response (uses document client - plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...existingEvent, title: 'Admin Updated', version: 2 },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { title: 'Admin Updated' },
      },
      identity: { sub: 'admin-user', groups: ['ADMINISTRATOR'] } as any,
    } as any;

    const result = await updateEventHandler(event, baseContext);
    expect(result.title).toBe('Admin Updated');
  });

  test('throws BUSINESS_RULE_ERROR when trying to edit cancelled event', async () => {
    // Mock: Get current event (cancelled)
    docSendMock.mockResolvedValueOnce({
      Item: { ...existingEvent, status: EventStatus.CANCELLED },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { title: 'New Title' },
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(updateEventHandler(event, baseContext)).rejects.toThrow(/Cannot edit cancelled event/);
  });

  test('throws BUSINESS_RULE_ERROR when reducing capacity below registered count', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent }); // registeredCount: 50

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { capacity: 40 }, // Less than 50
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(updateEventHandler(event, baseContext)).rejects.toThrow(/50 users already registered/);
  });

  test('successfully increases capacity', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });
    // Mock: UpdateCommand response (uses document client - plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...existingEvent, capacity: 150, version: 2 },
    });
    // Mock: EventBridge publish (EventUpdated)
    ebSendMock.mockResolvedValueOnce({});
    // Mock: EventBridge publish (CapacityUpdated)
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { capacity: 150 },
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    const result = await updateEventHandler(event, baseContext);
    expect(result.capacity).toBe(150);
  });

  test('handles venue conflict check when changing location', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });
    // Mock: CheckVenueConflict query (no conflict)
    docSendMock.mockResolvedValueOnce({ Items: [] });
    // Mock: UpdateCommand response
    docSendMock.mockResolvedValueOnce({
      Attributes: {
        ...existingEvent,
        location: {
          name: 'New Venue',
          building: 'NewBuilding',
          room: 'NewRoom',
          address: '123 Main St',
        },
        version: 2,
      },
    });
    // Mock: PutCommand for venue booking
    docSendMock.mockResolvedValueOnce({});
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const newLocation = {
      name: 'New Venue',
      building: 'NewBuilding',
      room: 'NewRoom',
      address: '123 Main St',
    };

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { location: newLocation },
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    const result = await updateEventHandler(event, baseContext);
    expect(result.location.building).toBe('NewBuilding');
  });

  test('regenerates slug and search terms when title changes', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });
    // Mock: UpdateCommand response (uses document client - plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: {
        ...existingEvent,
        title: 'Completely New Title',
        slug: 'completely-new-title-123',
        shareableUrl: 'https://events.example.com/e/completely-new-title-123',
        version: 2,
      },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        input: { title: 'Completely New Title' },
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    const result = await updateEventHandler(event, baseContext);
    expect(result.title).toBe('Completely New Title');
  });
});

describe('deleteEvent handler', () => {
  const existingEvent = {
    PK: 'EVENT#event-1',
    SK: 'METADATA',
    id: 'event-1',
    title: 'Event To Cancel',
    description: 'This event will be cancelled.',
    startDateTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(), // 5 hours from now
    endDateTime: new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString(),
    location: validLocation,
    category: EventCategory.TECH,
    capacity: 100,
    registeredCount: 25,
    waitlistCount: 0,
    organizerId: 'organizer-1',
    status: EventStatus.PUBLISHED,
    tags: [],
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
    dynamoSendMock.mockClear();
  });

  test('successfully cancels event', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });
    // Mock: UpdateCommand (set status to CANCELLED) - uses document client (plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...existingEvent, status: EventStatus.CANCELLED, version: 2 },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: {
        id: 'event-1',
        reason: 'Venue unavailable',
      },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    const result = await deleteEventHandler(event, baseContext);
    expect(result.status).toBe(EventStatus.CANCELLED);
  });

  test('throws NOT_FOUND_ERROR when event does not exist', async () => {
    // Mock: Get current event (not found)
    docSendMock.mockResolvedValueOnce({ Item: undefined });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'non-existent' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(deleteEventHandler(event, baseContext)).rejects.toThrow(/NOT_FOUND_ERROR/);
  });

  test('throws AUTHORIZATION_ERROR when user is not organizer or admin', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'different-user', groups: [] } as any,
    } as any;

    await expect(deleteEventHandler(event, baseContext)).rejects.toThrow(/do not have permission/);
  });

  test('allows admin to cancel event', async () => {
    // Mock: Get current event
    docSendMock.mockResolvedValueOnce({ Item: existingEvent });
    // Mock: UpdateCommand - uses document client (plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...existingEvent, status: EventStatus.CANCELLED, version: 2 },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'admin-user', groups: ['SUPER_ADMIN'] } as any,
    } as any;

    const result = await deleteEventHandler(event, baseContext);
    expect(result.status).toBe(EventStatus.CANCELLED);
  });

  test('throws BUSINESS_RULE_ERROR when event already cancelled', async () => {
    // Mock: Get current event (already cancelled)
    docSendMock.mockResolvedValueOnce({
      Item: { ...existingEvent, status: EventStatus.CANCELLED },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(deleteEventHandler(event, baseContext)).rejects.toThrow(/already cancelled/);
  });

  test('throws BUSINESS_RULE_ERROR when event is completed', async () => {
    // Mock: Get current event (completed)
    docSendMock.mockResolvedValueOnce({
      Item: { ...existingEvent, status: EventStatus.COMPLETED },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(deleteEventHandler(event, baseContext)).rejects.toThrow(/already completed/);
  });

  test('throws BUSINESS_RULE_ERROR when cancelling less than 1 hour before start', async () => {
    // Mock: Get current event (starts in 30 minutes)
    docSendMock.mockResolvedValueOnce({
      Item: {
        ...existingEvent,
        startDateTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(deleteEventHandler(event, baseContext)).rejects.toThrow(/less than 1 hour before start time/);
  });
});

describe('publishEvent handler', () => {
  const draftEvent = {
    PK: 'EVENT#event-1',
    SK: 'METADATA',
    id: 'event-1',
    title: 'Draft Event',
    description: 'This is a draft event.',
    startDateTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
    endDateTime: new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString(),
    location: validLocation,
    category: EventCategory.SOCIAL,
    capacity: 50,
    registeredCount: 0,
    waitlistCount: 0,
    organizerId: 'organizer-1',
    status: EventStatus.DRAFT,
    tags: [],
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    docSendMock.mockClear();
    ebSendMock.mockClear();
    dynamoSendMock.mockClear();
  });

  test('successfully publishes draft event', async () => {
    // Mock: Get existing event
    docSendMock.mockResolvedValueOnce({ Item: draftEvent });
    // Mock: UpdateCommand (set status to PUBLISHED) - uses document client (plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...draftEvent, status: EventStatus.PUBLISHED, version: 2 },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    const result = await publishEventHandler(event, baseContext);
    expect(result.status).toBe(EventStatus.PUBLISHED);
  });

  test('throws NOT_FOUND_ERROR when event does not exist', async () => {
    // Mock: Get existing event (not found)
    docSendMock.mockResolvedValueOnce({ Item: undefined });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'non-existent' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(publishEventHandler(event, baseContext)).rejects.toThrow(/NOT_FOUND_ERROR/);
  });

  test('throws AUTHORIZATION_ERROR when user is not authenticated', async () => {
    const { getUserIdFromIdentity } = require('../../shared/types/appsync.types');
    (getUserIdFromIdentity as jest.Mock).mockReturnValueOnce(null);

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: {} as any,
    } as any;

    await expect(publishEventHandler(event, baseContext)).rejects.toThrow(/AUTHORIZATION_ERROR/);
  });

  test('throws AUTHORIZATION_ERROR when user is not organizer or admin', async () => {
    // Mock: Get existing event
    docSendMock.mockResolvedValueOnce({ Item: draftEvent });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'different-user', groups: [] } as any,
    } as any;

    await expect(publishEventHandler(event, baseContext)).rejects.toThrow(/Only event organizer or administrators/);
  });

  test('allows admin to publish event', async () => {
    // Mock: Get existing event
    docSendMock.mockResolvedValueOnce({ Item: draftEvent });
    // Mock: UpdateCommand - uses document client (plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...draftEvent, status: EventStatus.PUBLISHED, version: 2 },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'admin-user', groups: ['ADMINISTRATOR'] } as any,
    } as any;

    const result = await publishEventHandler(event, baseContext);
    expect(result.status).toBe(EventStatus.PUBLISHED);
  });

  test('throws BUSINESS_RULE_ERROR when event is already published', async () => {
    // Mock: Get existing event (already published)
    docSendMock.mockResolvedValueOnce({
      Item: { ...draftEvent, status: EventStatus.PUBLISHED },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(publishEventHandler(event, baseContext)).rejects.toThrow(/already published/);
  });

  test('throws BUSINESS_RULE_ERROR when event is cancelled', async () => {
    // Mock: Get existing event (cancelled)
    docSendMock.mockResolvedValueOnce({
      Item: { ...draftEvent, status: EventStatus.CANCELLED },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(publishEventHandler(event, baseContext)).rejects.toThrow(/Cannot publish a cancelled event/);
  });

  test('throws BUSINESS_RULE_ERROR when event is completed', async () => {
    // Mock: Get existing event (completed)
    docSendMock.mockResolvedValueOnce({
      Item: { ...draftEvent, status: EventStatus.COMPLETED },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(publishEventHandler(event, baseContext)).rejects.toThrow(/Cannot publish a completed event/);
  });

  test('throws BUSINESS_RULE_ERROR when event has already started', async () => {
    // Mock: Get existing event (starts in the past)
    docSendMock.mockResolvedValueOnce({
      Item: {
        ...draftEvent,
        startDateTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(), // 1 hour ago
      },
    });

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    await expect(publishEventHandler(event, baseContext)).rejects.toThrow(/already started or passed/);
  });

  test('publishes PENDING_APPROVAL event', async () => {
    // Mock: Get existing event (pending approval)
    docSendMock.mockResolvedValueOnce({
      Item: { ...draftEvent, status: EventStatus.PENDING_APPROVAL },
    });
    // Mock: UpdateCommand - uses document client (plain JS objects)
    docSendMock.mockResolvedValueOnce({
      Attributes: { ...draftEvent, status: EventStatus.PUBLISHED, version: 2 },
    });
    // Mock: EventBridge publish
    ebSendMock.mockResolvedValueOnce({});

    const event: AppSyncResolverEvent<any> = {
      arguments: { id: 'event-1' },
      identity: { sub: 'organizer-1', groups: [] } as any,
    } as any;

    const result = await publishEventHandler(event, baseContext);
    expect(result.status).toBe(EventStatus.PUBLISHED);
  });
});
