import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import MyRegistrationsPage from '@/app/dashboard/registrations/page';
import { useRegistrations, useRegistrationStats } from '@/hooks/registrations/useRegistrations';
import { RegistrationStatus } from '@/types/registration.types';

jest.mock('@/hooks/registrations/useRegistrations');
jest.mock('@/components/registrations/RegistrationCard', () => ({
  RegistrationCard: ({ registration }: any) => (
    <div data-testid={`reg-${registration.id}`}>
      {registration.event.title}
    </div>
  ),
}));

const mockUseRegistrations = useRegistrations as jest.Mock;
const mockUseRegistrationStats = useRegistrationStats as jest.Mock;

const mockReg = (id: string, status: RegistrationStatus, title: string) => ({
  id,
  eventId: `event-${id}`,
  status,
  registeredAt: '2098-12-31T10:00:00.000Z',
  event: {
    id: `event-${id}`,
    title,
    startDateTime: '2099-01-01T10:00:00.000Z',
    endDateTime: '2099-01-01T12:00:00.000Z',
    capacity: 100,
    registeredCount: 50,
    status: 'PUBLISHED',
    location: { name: 'Hall', building: 'Main', room: '101', address: '123 St' },
  },
});

describe('MyRegistrationsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockUseRegistrationStats.mockReturnValue({
      stats: {
        totalRegistrations: 0,
        upcomingEvents: 0,
        waitlistedEvents: 0,
        attendedEvents: 0,
        cancelledEvents: 0,
      },
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    mockUseRegistrations.mockReturnValue({
      registrations: [],
      isLoading: false,
      error: null,
      hasMore: false,
      loadMore: jest.fn(),
      refresh: jest.fn(),
    });
  });

  test('displays page title', () => {
    render(<MyRegistrationsPage />);
    expect(screen.getByText(/my registrations/i)).toBeInTheDocument();
  });

  test('shows tabs for upcoming, waitlist, and past', () => {
    render(<MyRegistrationsPage />);
    expect(screen.getByRole('tab', { name: /Upcoming/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Waitlist/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Past/i })).toBeInTheDocument();
  });

  test('displays registrations in upcoming tab', () => {
    mockUseRegistrations.mockImplementation((status) => {
      if (status === RegistrationStatus.REGISTERED) {
        return {
          registrations: [mockReg('1', RegistrationStatus.REGISTERED, 'Event 1')],
          isLoading: false,
          error: null,
          hasMore: false,
          loadMore: jest.fn(),
          refresh: jest.fn(),
        };
      }
      return {
        registrations: [],
        isLoading: false,
        error: null,
        hasMore: false,
        loadMore: jest.fn(),
        refresh: jest.fn(),
      };
    });

    render(<MyRegistrationsPage />);
    expect(screen.getByText('Event 1')).toBeInTheDocument();
  });

  test('switches to waitlist tab', () => {
    mockUseRegistrations.mockImplementation((status) => {
      if (status === RegistrationStatus.WAITLISTED) {
        return {
          registrations: [mockReg('2', RegistrationStatus.WAITLISTED, 'Waitlist Event')],
          isLoading: false,
          error: null,
          hasMore: false,
          loadMore: jest.fn(),
          refresh: jest.fn(),
        };
      }
      return {
        registrations: [],
        isLoading: false,
        error: null,
        hasMore: false,
        loadMore: jest.fn(),
        refresh: jest.fn(),
      };
    });

    render(<MyRegistrationsPage />);
    
    fireEvent.click(screen.getByText('Waitlist'));
    expect(screen.getByText('Waitlist Event')).toBeInTheDocument();
  });

  test('shows empty state when no registrations', () => {
    render(<MyRegistrationsPage />);
    expect(screen.getByText(/no.*events/i)).toBeInTheDocument();
  });

  test('shows loading state', () => {
    mockUseRegistrations.mockReturnValue({
      registrations: [],
      isLoading: true,
      error: null,
      hasMore: false,
      loadMore: jest.fn(),
      refresh: jest.fn(),
    });

    render(<MyRegistrationsPage />);
    // When loading, the skeleton loader is shown, and there is no specific "loading" text.
    // We can test that neither the empty state nor error state is shown.
    expect(screen.queryByText(/no.*events/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/failed to load/i)).not.toBeInTheDocument();
  });

  test('shows error state with retry button', () => {
    const mockRefresh = jest.fn();
    mockUseRegistrations.mockReturnValue({
      registrations: [],
      isLoading: false,
      error: 'An error occurred',
      hasMore: false,
      loadMore: jest.fn(),
      refresh: mockRefresh,
    });

    render(<MyRegistrationsPage />);
    expect(screen.getByRole('heading', { name: /failed to load registrations/i })).toBeInTheDocument();
    expect(screen.getByText(/an error occurred/i)).toBeInTheDocument();
    
    const retryButton = screen.getByRole('button', { name: /try again/i });
    fireEvent.click(retryButton);
    expect(mockRefresh).toHaveBeenCalled();
  });

  test('displays stats correctly', () => {
    mockUseRegistrationStats.mockReturnValue({
      stats: {
        totalRegistrations: 5,
        upcomingEvents: 2,
        waitlistedEvents: 1,
        attendedEvents: 2,
        cancelledEvents: 0,
      },
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    render(<MyRegistrationsPage />);
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  test('shows load more button when hasMore is true', () => {
    const mockLoadMore = jest.fn();
    mockUseRegistrations.mockReturnValue({
      registrations: [mockReg('1', RegistrationStatus.REGISTERED, 'Event 1')],
      isLoading: false,
      error: null,
      hasMore: true,
      loadMore: mockLoadMore,
      refresh: jest.fn(),
    });

    render(<MyRegistrationsPage />);
    
    const loadMoreButton = screen.getByRole('button', { name: /load more/i });
    fireEvent.click(loadMoreButton);
    expect(mockLoadMore).toHaveBeenCalled();
  });

  test('displays browse events link in empty state', () => {
    render(<MyRegistrationsPage />);
    const link = screen.getByRole('link', { name: /browse events/i });
    expect(link).toHaveAttribute('href', '/events');
  });

  test('filters past events correctly', () => {
    mockUseRegistrations.mockImplementation((status) => {
      if (status === undefined) {
        return {
          registrations: [
            mockReg('3', RegistrationStatus.ATTENDED, 'Attended Event'),
            mockReg('4', RegistrationStatus.CANCELLED, 'Cancelled Event'),
          ],
          isLoading: false,
          error: null,
          hasMore: false,
          loadMore: jest.fn(),
          refresh: jest.fn(),
        };
      }
      return {
        registrations: [],
        isLoading: false,
        error: null,
        hasMore: false,
        loadMore: jest.fn(),
        refresh: jest.fn(),
      };
    });

    render(<MyRegistrationsPage />);
    
    fireEvent.click(screen.getByRole('tab', { name: /Past/i }));

    expect(screen.getByTestId('reg-3')).toBeInTheDocument();
    expect(screen.getByTestId('reg-4')).toBeInTheDocument();
    expect(screen.getByText('Attended Event')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Event')).toBeInTheDocument();
  });

  test('shows tab badge counts', () => {
    mockUseRegistrationStats.mockReturnValue({
      stats: {
        totalRegistrations: 6,
        upcomingEvents: 3,
        waitlistedEvents: 2,
        attendedEvents: 1,
        cancelledEvents: 0,
      },
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    render(<MyRegistrationsPage />);
    
    const upcomingTab = screen.getByRole('tab', { name: /Upcoming/i });
    const waitlistTab = screen.getByRole('tab', { name: /Waitlist/i });
    
    expect(upcomingTab).toHaveTextContent('3');
    expect(waitlistTab).toHaveTextContent('2');
  });
});
