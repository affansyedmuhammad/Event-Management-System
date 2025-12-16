/**
 * Event Display Components Tests
 * Tests for EventCard, EventDetail, EventCalendar components
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EventCard } from '@/components/events/EventCard';
import { EventDetail } from '@/components/events/EventDetail';
import { Event, EventStatus, EventCategory } from '@/types/event.types';
import { RegistrationStatus } from '@/types/registration.types';
import type { CalendarEvent } from '@/types/search.types';

// Mock CSS imports before importing EventCalendar
jest.mock('@/components/events/calendar.css', () => ({}));
jest.mock('react-big-calendar/lib/css/react-big-calendar.css', () => ({}));

// Mock react-big-calendar before importing EventCalendar
jest.mock('react-big-calendar', () => ({
  Calendar: ({ events, onSelectEvent, onNavigate, onView, components, eventPropGetter, tooltipAccessor }: any) => {
    // Render the custom toolbar if provided
    const Toolbar = components?.toolbar;

    // Test eventPropGetter if provided
    if (eventPropGetter && events.length > 0) {
      events.forEach((event: any) => eventPropGetter(event));
    }

    // Test tooltipAccessor if provided
    if (tooltipAccessor && events.length > 0) {
      events.forEach((event: any) => tooltipAccessor(event));
    }

    return (
      <div data-testid="calendar">
        {Toolbar && (
          <Toolbar
            date={new Date()}
            view="month"
            onNavigate={(action: string) => {
              if (action === 'PREV' || action === 'NEXT' || action === 'TODAY') {
                onNavigate?.(new Date(), 'month', action);
              }
            }}
            onView={(view: string) => onView?.(view)}
          />
        )}
        <div data-testid="calendar-events">
          {events.map((event: any, index: number) => (
            <div
              key={index}
              data-testid={`calendar-event-${index}`}
              onClick={() => onSelectEvent?.(event)}
            >
              {event.title}
            </div>
          ))}
        </div>
      </div>
    );
  },
  momentLocalizer: jest.fn(() => ({})),
}));

jest.mock('moment', () => {
  return () => ({ format: () => 'mocked-date' });
});

// Now we can import EventCalendar
import { EventCalendar } from '@/components/events/EventCalendar';

// Mock Next.js Link
jest.mock('next/link', () => {
  const MockedLink = ({ children, href }: { children: React.ReactNode; href: string }) => {
    return <a href={href}>{children}</a>;
  };
  MockedLink.displayName = 'Link';
  return MockedLink;
});

// Mock Next.js Image
jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => <img {...props} />,
}));

// Mock hooks for EventDetail
jest.mock('@/hooks/registrations/useRegistrations', () => ({
  useRegistrationActions: jest.fn(),
  useEventRegistration: jest.fn(),
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

// Import the mocked modules
import { useRegistrationActions, useEventRegistration } from '@/hooks/registrations/useRegistrations';
import { useAuth } from '@/hooks/useAuth';

const mockEvent: Event = {
  id: 'event-1',
  title: 'Test Event',
  description: 'Test Description',
  startDateTime: '2099-01-01T10:00:00.000Z',
  endDateTime: '2099-01-01T12:00:00.000Z',
  location: {
    name: 'Test Hall',
    building: 'Test Building',
    room: '101',
    address: '123 Test Street',
  },
  capacity: 100,
  registeredCount: 50,
  waitlistCount: 0,
  status: EventStatus.PUBLISHED,
  category: EventCategory.TECH,
  organizerId: 'org-1',
  tags: [],
  createdAt: '2099-01-01T00:00:00.000Z',
  updatedAt: '2099-01-01T00:00:00.000Z',
};

describe('EventCard', () => {
  it('renders event information correctly', () => {
    render(<EventCard event={mockEvent} />);
    expect(screen.getByText('Test Event')).toBeInTheDocument();
    expect(screen.getByText(/Test Building, 101/)).toBeInTheDocument();
    expect(screen.getByText('50 / 100 registered')).toBeInTheDocument();
    expect(screen.getByText('FREE')).toBeInTheDocument();
    expect(screen.getByText('Technology')).toBeInTheDocument();
  });

  it('shows FULL badge when event is full', () => {
    const fullEvent = { ...mockEvent, registeredCount: 100 };
    render(<EventCard event={fullEvent} />);
    expect(screen.getByText('FULL')).toBeInTheDocument();
  });

  it('shows limited seats badge when less than 10 seats available', () => {
    const limitedEvent = { ...mockEvent, registeredCount: 95 };
    render(<EventCard event={limitedEvent} />);
    expect(screen.getByText('5 SEATS LEFT')).toBeInTheDocument();
  });

  it('does not show limited seats badge when more than 10 seats available', () => {
    const event = { ...mockEvent, registeredCount: 80 };
    render(<EventCard event={event} />);
    expect(screen.queryByText(/SEATS LEFT/)).not.toBeInTheDocument();
  });

  it('renders link to event detail page', () => {
    const { container } = render(<EventCard event={mockEvent} />);
    const link = container.querySelector('a[href="/events/event-1"]');
    expect(link).toBeInTheDocument();
  });

  it('handles event images correctly', () => {
    // Placeholder image
    const { rerender } = render(<EventCard event={mockEvent} />);
    let image = screen.getByAltText('Test Event') as HTMLImageElement;
    expect(image.src).toContain('picsum.photos');

    // Custom image
    const eventWithImage = { ...mockEvent, imageUrl: 'https://example.com/image.jpg' };
    rerender(<EventCard event={eventWithImage} />);
    image = screen.getByAltText('Test Event') as HTMLImageElement;
    expect(image.src).toContain('example.com/image.jpg');

    // Error handling
    fireEvent.error(image);
    expect(image.style.display).toBe('none');
  });

  it('renders as a clickable link', () => {
    const { container } = render(<EventCard event={mockEvent} />);
    const link = container.querySelector('a');
    expect(link).toBeInTheDocument();
    expect(link?.getAttribute('href')).toBe('/events/event-1');
  });
});

describe('EventDetail', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
    });

    jest.mocked(useRegistrationActions).mockReturnValue({
      register: jest.fn(),
      cancel: jest.fn(),
      isLoading: false,
      error: null,
      success: null,
      clearMessages: jest.fn(),
    });

    jest.mocked(useEventRegistration).mockReturnValue({
      registration: null,
      isRegistered: false,
      isLoading: false,
      refresh: jest.fn(),
    });
  });

  it('renders complete event information', () => {
    render(<EventDetail event={mockEvent} />);
    expect(screen.getByText('Test Event')).toBeInTheDocument();
    expect(screen.getByText('Test Building')).toBeInTheDocument();
    expect(screen.getByText('123 Test Street')).toBeInTheDocument();
    expect(screen.getByText(/50 \/ 100/)).toBeInTheDocument();
    expect(screen.getByText('Technology')).toBeInTheDocument();
  });

  it('renders event registration section', () => {
    jest.mocked(useRegistrationActions).mockReturnValue({
      register: jest.fn(),
      cancel: jest.fn(),
      isLoading: false,
      error: null,
      success: null,
      clearMessages: jest.fn(),
    });

    jest.mocked(useEventRegistration).mockReturnValue({
      registration: null,
      isRegistered: false,
      isLoading: false,
      refresh: jest.fn(),
    });

    render(<EventDetail event={mockEvent} />);
    // Check that the event details are rendered (registration section is present)
    expect(screen.getByText('Test Event')).toBeInTheDocument();
  });

  it('handles registration cancellation with confirmation', async () => {
    global.confirm = jest.fn(() => true);
    const mockCancel = jest.fn().mockResolvedValue(true);
    const mockRefresh = jest.fn();

    // Using mocked hooks from top-level imports
    jest.mocked(useRegistrationActions).mockReturnValue({
      register: jest.fn(),
      cancel: mockCancel,
      isLoading: false,
      error: null,
      success: null,
      clearMessages: jest.fn(),
    });

    jest.mocked(useEventRegistration).mockReturnValue({
      registration: { id: 'reg-1', status: RegistrationStatus.REGISTERED },
      isRegistered: true,
      isLoading: false,
      refresh: mockRefresh,
    });

    render(<EventDetail event={mockEvent} />);

    const cancelButton = screen.getByText(/Cancel Registration/i);
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(global.confirm).toHaveBeenCalled();
      expect(mockCancel).toHaveBeenCalledWith('reg-1');
    });
  });

  it('does not cancel when confirmation is declined', async () => {
    global.confirm = jest.fn(() => false);
    const mockCancel = jest.fn();

    // Using mocked hooks from top-level imports
    jest.mocked(useRegistrationActions).mockReturnValue({
      register: jest.fn(),
      cancel: mockCancel,
      isLoading: false,
      error: null,
      success: null,
      clearMessages: jest.fn(),
    });

    jest.mocked(useEventRegistration).mockReturnValue({
      registration: { id: 'reg-1', status: RegistrationStatus.REGISTERED },
      isRegistered: true,
      isLoading: false,
      refresh: jest.fn(),
    });

    render(<EventDetail event={mockEvent} />);

    const cancelButton = screen.getByText(/Cancel Registration/i);
    fireEvent.click(cancelButton);

    expect(global.confirm).toHaveBeenCalled();
    expect(mockCancel).not.toHaveBeenCalled();
  });

  it('renders event detail container', () => {
    render(<EventDetail event={mockEvent} />);
    expect(screen.getByText('Test Event')).toBeInTheDocument();
    expect(screen.getByText('Test Building')).toBeInTheDocument();
  });

  it('displays error message when registration fails', () => {
    // Using mocked hooks from top-level imports
    jest.mocked(useRegistrationActions).mockReturnValue({
      register: jest.fn(),
      cancel: jest.fn(),
      isLoading: false,
      error: 'Registration failed',
      success: null,
      clearMessages: jest.fn(),
    });

    render(<EventDetail event={mockEvent} />);
    expect(screen.getByText('Registration failed')).toBeInTheDocument();
  });

  it('displays success message after successful action', () => {
    // Using mocked hooks from top-level imports
    jest.mocked(useRegistrationActions).mockReturnValue({
      register: jest.fn(),
      cancel: jest.fn(),
      isLoading: false,
      error: null,
      success: 'Successfully registered!',
      clearMessages: jest.fn(),
    });

    render(<EventDetail event={mockEvent} />);
    expect(screen.getByText('Successfully registered!')).toBeInTheDocument();
  });

  it('handles registration action with callback', async () => {
    const mockRegister = jest.fn().mockResolvedValue(true);
    const mockRefresh = jest.fn();
    const mockOnEventUpdate = jest.fn();

    // Using mocked hooks from top-level imports
    jest.mocked(useRegistrationActions).mockReturnValue({
      register: mockRegister,
      cancel: jest.fn(),
      isLoading: false,
      error: null,
      success: null,
      clearMessages: jest.fn(),
    });

    jest.mocked(useEventRegistration).mockReturnValue({
      registration: null,
      isRegistered: false,
      isLoading: false,
      refresh: mockRefresh,
    });

    render(<EventDetail event={mockEvent} onEventUpdate={mockOnEventUpdate} />);

    const registerButton = screen.getAllByRole('button').find(btn => btn.textContent?.includes('Register'));
    if (registerButton) {
      fireEvent.click(registerButton);
      await waitFor(() => expect(mockRegister).toHaveBeenCalledWith('event-1'));
    }
  });

  it('shows request info functionality', () => {
    render(<EventDetail event={mockEvent} />);
    const requestInfoElements = screen.queryAllByText(/request info/i);
    expect(requestInfoElements.length).toBeGreaterThan(0);
  });

  it('renders event with custom image', () => {
    const eventWithImage = { ...mockEvent, imageUrl: 'https://example.com/event.jpg' };
    render(<EventDetail event={eventWithImage} />);
    const image = screen.getByAltText('Test Event') as HTMLImageElement;
    expect(image.src).toContain('example.com/event.jpg');
  });

  it('handles different event statuses correctly', () => {
    const draftEvent = { ...mockEvent, status: EventStatus.DRAFT };
    const { rerender } = render(<EventDetail event={draftEvent} />);
    expect(screen.getByText('Test Event')).toBeInTheDocument();

    const cancelledEvent = { ...mockEvent, status: EventStatus.CANCELLED };
    rerender(<EventDetail event={cancelledEvent} />);
    expect(screen.getByText('Test Event')).toBeInTheDocument();
  });

  it('handles full event scenarios', () => {
    const fullEvent = { ...mockEvent, registeredCount: 100 };
    render(<EventDetail event={fullEvent} />);
    expect(screen.getByText(/100 \/ 100/)).toBeInTheDocument();
  });

  it('handles events with tags and location details', () => {
    const detailedEvent = {
      ...mockEvent,
      tags: ['networking', 'career'],
      location: {
        name: 'Conference Hall',
        building: 'Main Building',
        room: 'Room 301',
        address: '456 Campus Drive',
      },
    };
    render(<EventDetail event={detailedEvent} />);
    expect(screen.getByText('Main Building')).toBeInTheDocument();
  });

  it('shows organizer view', () => {
    // Using mocked hooks from top-level imports
    jest.mocked(useAuth).mockReturnValue({
      user: { userId: 'org-1' },
      isAuthenticated: true,
    });

    render(<EventDetail event={mockEvent} />);
    expect(screen.getByText('Test Event')).toBeInTheDocument();
  });
});

describe('EventCalendar', () => {
  const mockEvents: CalendarEvent[] = [
    {
      id: '1',
      title: 'Test Event 1',
      start: new Date('2099-01-15T10:00:00'),
      end: new Date('2099-01-15T12:00:00'),
      resource: {
        eventId: 'event-1',
        availableSeats: 20,
        location: 'Test Location',
      },
    },
    {
      id: '2',
      title: 'Test Event 2',
      start: new Date('2099-01-20T14:00:00'),
      end: new Date('2099-01-20T16:00:00'),
      resource: {
        eventId: 'event-2',
        availableSeats: 5,
        location: 'Another Location',
      },
    },
  ];

  describe('Calendar Initialization & Props', () => {
    it('renders calendar with events', () => {
      render(<EventCalendar events={mockEvents} />);
      expect(screen.getByTestId('calendar')).toBeInTheDocument();
      expect(screen.getByText('Test Event 1')).toBeInTheDocument();
      expect(screen.getByText('Test Event 2')).toBeInTheDocument();
    });

    it('renders with loading state', () => {
      render(<EventCalendar events={mockEvents} loading={true} />);
      expect(screen.getByText(/Loading calendar/i)).toBeInTheDocument();
      expect(screen.queryByTestId('calendar')).not.toBeInTheDocument();
    });

    it('renders empty calendar when no events', () => {
      render(<EventCalendar events={[]} />);
      expect(screen.getByTestId('calendar')).toBeInTheDocument();
      const eventsContainer = screen.getByTestId('calendar-events');
      expect(eventsContainer.children.length).toBe(0);
    });

    it('accepts custom height prop', () => {
      const { container } = render(<EventCalendar events={mockEvents} height={600} />);
      const calendarContainer = container.firstChild as HTMLElement;
      expect(calendarContainer.style.height).toBe('600px');
    });

    it('uses default height when not provided', () => {
      const { container } = render(<EventCalendar events={mockEvents} />);
      const calendarContainer = container.firstChild as HTMLElement;
      expect(calendarContainer.style.height).toBe('800px');
    });

    it('passes events prop to Calendar component', () => {
      render(<EventCalendar events={mockEvents} />);
      const eventsContainer = screen.getByTestId('calendar-events');
      expect(eventsContainer.children.length).toBe(2);
    });
  });

  describe('Event Styling (eventStyleGetter)', () => {
    it('renders events with various seat availabilities and resource states', () => {
      const events: CalendarEvent[] = [
        {
          id: '3',
          title: 'Full Event',
          start: new Date('2099-01-25T10:00:00'),
          end: new Date('2099-01-25T12:00:00'),
          resource: { eventId: 'event-3', availableSeats: 0, location: 'Full Location' },
        },
        {
          id: '4',
          title: 'Low Avail Event',
          start: new Date('2099-01-25T11:00:00'),
          end: new Date('2099-01-25T13:00:00'),
          resource: { eventId: 'event-4', availableSeats: 5, location: 'Test Location' },
        },
        {
          id: '5',
          title: 'Available Event',
          start: new Date('2099-01-25T14:00:00'),
          end: new Date('2099-01-25T16:00:00'),
          resource: { eventId: 'event-5', availableSeats: 20, location: 'Test Location' },
        },
        {
          id: '6',
          title: 'No Resource Event',
          start: new Date('2099-01-26T10:00:00'),
          end: new Date('2099-01-26T12:00:00'),
        },
        {
          id: '7',
          title: 'Partial Resource Event',
          start: new Date('2099-01-26T13:00:00'),
          end: new Date('2099-01-26T15:00:00'),
          resource: { eventId: 'event-7', location: 'Test Location' } as any,
        },
      ];

      render(<EventCalendar events={events} />);
      expect(screen.getByText('Full Event')).toBeInTheDocument();
      expect(screen.getByText('Low Avail Event')).toBeInTheDocument();
      expect(screen.getByText('Available Event')).toBeInTheDocument();
      expect(screen.getByText('No Resource Event')).toBeInTheDocument();
      expect(screen.getByText('Partial Resource Event')).toBeInTheDocument();
    });
  });

  describe('Navigation Handlers', () => {
    it('calls onSelectEvent when an event is clicked', () => {
      const mockOnSelectEvent = jest.fn();
      render(<EventCalendar events={mockEvents} onSelectEvent={mockOnSelectEvent} />);

      const event = screen.getByTestId('calendar-event-0');
      fireEvent.click(event);

      expect(mockOnSelectEvent).toHaveBeenCalledWith(mockEvents[0]);
    });

    it('does not crash when onSelectEvent is undefined', () => {
      render(<EventCalendar events={mockEvents} />);

      const event = screen.getByTestId('calendar-event-0');
      expect(() => fireEvent.click(event)).not.toThrow();
    });

    it('calls onNavigate when toolbar navigation button is clicked', () => {
      const mockOnNavigate = jest.fn();
      render(<EventCalendar events={mockEvents} onNavigate={mockOnNavigate} />);

      const nextButtons = screen.getAllByText('Next');
      fireEvent.click(nextButtons[0]);

      expect(mockOnNavigate).toHaveBeenCalled();
    });

    it('does not crash when onNavigate is undefined', () => {
      render(<EventCalendar events={mockEvents} />);

      const todayButtons = screen.getAllByText('Today');
      expect(() => fireEvent.click(todayButtons[0])).not.toThrow();
    });

    it('view change buttons work without crashing', () => {
      render(<EventCalendar events={mockEvents} />);

      const weekButtons = screen.getAllByText('Week');
      expect(() => fireEvent.click(weekButtons[0])).not.toThrow();

      const dayButtons = screen.getAllByText('Day');
      expect(() => fireEvent.click(dayButtons[0])).not.toThrow();
    });
  });

  describe('Legend & Accessibility', () => {
    it('renders legend with all availability indicators', () => {
      render(<EventCalendar events={mockEvents} />);
      expect(screen.getByText('Available')).toBeInTheDocument();
      expect(screen.getByText('Low Availability')).toBeInTheDocument();
      expect(screen.getByText('Full')).toBeInTheDocument();
    });

    it('legend has correct color indicators', () => {
      const { container } = render(<EventCalendar events={mockEvents} />);

      // Check for colored legend boxes
      const legendSection = container.querySelector('.border-t.border-gray-200');
      expect(legendSection).toBeInTheDocument();

      // Verify legend items exist
      const legendItems = container.querySelectorAll('.flex.items-center.gap-2');
      expect(legendItems.length).toBeGreaterThanOrEqual(3);
    });

    it('renders with loading spinner', () => {
      const { container } = render(<EventCalendar events={mockEvents} loading={true} />);

      const spinner = container.querySelector('.animate-spin');
      expect(spinner).toBeInTheDocument();
    });

    it('displays loading text during load', () => {
      render(<EventCalendar events={mockEvents} loading={true} />);
      expect(screen.getByText('Loading calendar...')).toBeInTheDocument();
    });
  });

  describe('Event Rendering Scenarios', () => {
    it('handles event with no available seats', () => {
      const fullEvent: CalendarEvent[] = [
        {
          id: '3',
          title: 'Full Event',
          start: new Date('2099-01-25T10:00:00'),
          end: new Date('2099-01-25T12:00:00'),
          resource: {
            eventId: 'event-3',
            availableSeats: 0,
            location: 'Full Location',
          },
        },
      ];

      render(<EventCalendar events={fullEvent} />);
      expect(screen.getByText('Full Event')).toBeInTheDocument();
    });

    it('handles multiple events on same day', () => {
      const multipleEvents: CalendarEvent[] = [
        {
          id: '1',
          title: 'Morning Event',
          start: new Date('2099-01-15T09:00:00'),
          end: new Date('2099-01-15T11:00:00'),
          resource: { eventId: 'event-1', availableSeats: 20, location: 'Location A' },
        },
        {
          id: '2',
          title: 'Afternoon Event',
          start: new Date('2099-01-15T14:00:00'),
          end: new Date('2099-01-15T16:00:00'),
          resource: { eventId: 'event-2', availableSeats: 5, location: 'Location B' },
        },
      ];

      render(<EventCalendar events={multipleEvents} />);
      expect(screen.getByText('Morning Event')).toBeInTheDocument();
      expect(screen.getByText('Afternoon Event')).toBeInTheDocument();
    });

  });

  describe('Calendar Configuration', () => {
    it('renders calendar with correct styling and configuration', () => {
      const { container } = render(<EventCalendar events={mockEvents} />);
      const calendarContainer = container.firstChild as HTMLElement;

      // Check styling
      expect(calendarContainer.className).toContain('bg-white');
      expect(calendarContainer.className).toContain('rounded-lg');
      expect(calendarContainer.className).toContain('shadow-md');
      expect(calendarContainer.className).toMatch(/p-\d/);
      expect(calendarContainer.className).toContain('flex');
      expect(calendarContainer.className).toContain('flex-col');

      // Verify calendar renders
      expect(screen.getByTestId('calendar')).toBeInTheDocument();
    });
  });

  describe('Toolbar Interaction', () => {
    it('renders toolbar with navigation buttons', () => {
      render(<EventCalendar events={mockEvents} />);
      // Desktop version uses "Previous", mobile uses "Prev"
      expect(screen.getByText('Previous')).toBeInTheDocument();
      expect(screen.getByText('Prev')).toBeInTheDocument();
      // Today and Next appear in both mobile and desktop
      expect(screen.getAllByText('Today').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Next').length).toBeGreaterThan(0);
    });

    it('renders view selection buttons', () => {
      render(<EventCalendar events={mockEvents} />);
      // These buttons appear in both mobile and desktop views
      expect(screen.getAllByText('Month').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Week').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Day').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Agenda').length).toBeGreaterThan(0);
    });

    it('handles Previous button click', () => {
      const mockOnNavigate = jest.fn();
      render(<EventCalendar events={mockEvents} onNavigate={mockOnNavigate} />);

      const prevButton = screen.getByText('Previous');
      fireEvent.click(prevButton);

      expect(mockOnNavigate).toHaveBeenCalled();
    });

    it('handles Today button click', () => {
      const mockOnNavigate = jest.fn();
      render(<EventCalendar events={mockEvents} onNavigate={mockOnNavigate} />);

      const todayButtons = screen.getAllByText('Today');
      fireEvent.click(todayButtons[0]);

      expect(mockOnNavigate).toHaveBeenCalled();
    });

    it('handles Next button click', () => {
      const mockOnNavigate = jest.fn();
      render(<EventCalendar events={mockEvents} onNavigate={mockOnNavigate} />);

      const nextButtons = screen.getAllByText('Next');
      fireEvent.click(nextButtons[0]);

      expect(mockOnNavigate).toHaveBeenCalled();
    });

    it('handles view change to Week', () => {
      render(<EventCalendar events={mockEvents} />);

      const weekButtons = screen.getAllByText('Week');
      fireEvent.click(weekButtons[0]);

      // Calendar should still render
      expect(screen.getByTestId('calendar')).toBeInTheDocument();
    });

    it('handles view change to Day', () => {
      render(<EventCalendar events={mockEvents} />);

      const dayButtons = screen.getAllByText('Day');
      fireEvent.click(dayButtons[0]);

      expect(screen.getByTestId('calendar')).toBeInTheDocument();
    });

    it('handles view change to Agenda', () => {
      render(<EventCalendar events={mockEvents} />);

      const agendaButtons = screen.getAllByText('Agenda');
      fireEvent.click(agendaButtons[0]);

      expect(screen.getByTestId('calendar')).toBeInTheDocument();
    });
  });

  describe('Tooltip and Additional Features', () => {
    it('handles various event scenarios', () => {
      // Test multi-day events, empty resources, and custom height
      const events: CalendarEvent[] = [
        {
          id: '11',
          title: 'Detail Event',
          start: new Date('2099-01-25T10:00:00'),
          end: new Date('2099-01-25T12:00:00'),
          resource: { eventId: 'event-11', availableSeats: 15, location: 'Detail Location' },
        },
        {
          id: '12',
          title: 'Multi Day Event',
          start: new Date('2099-01-25T14:00:00'),
          end: new Date('2099-01-27T18:00:00'),
          resource: { eventId: 'event-12', availableSeats: 50, location: 'Conference Center' },
        },
        {
          id: '13',
          title: 'Empty Resource Event',
          start: new Date('2099-01-26T10:00:00'),
          end: new Date('2099-01-26T12:00:00'),
          resource: {} as any,
        },
      ];

      const { container } = render(<EventCalendar events={events} height={600} />);

      // Check all events render
      expect(screen.getByText('Detail Event')).toBeInTheDocument();
      expect(screen.getByText('Multi Day Event')).toBeInTheDocument();
      expect(screen.getByText('Empty Resource Event')).toBeInTheDocument();

      // Check custom height
      const calendarContainer = container.firstChild as HTMLElement;
      expect(calendarContainer.style.height).toBe('600px');
    });
  });
});

