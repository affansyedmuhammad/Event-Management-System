/**
 * Notification Components Tests
 * Week 10 - Frontend Implementation
 * Unit tests for notification UI components
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { NotificationList } from '@/components/notifications/NotificationList';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useNotifications } from '@/hooks/notifications';
import type { Notification, NotificationType, NotificationPriority } from '@/types/notifications';

// Mock the hooks
jest.mock('@/hooks/notifications');

// Mock data
const mockNotification: Notification = {
  notificationId: 'notif-1',
  userId: 'user-1',
  type: 'REGISTRATION_CONFIRMED' as NotificationType,
  priority: 'MEDIUM' as NotificationPriority,
  title: 'Registration Confirmed',
  message: "You're registered for Tech Talk: AWS Serverless",
  actionUrl: '/events/evt-123',
  read: false,
  createdAt: new Date().toISOString(),
};

const mockUseNotifications = {
  notifications: [mockNotification],
  unreadCount: 1,
  isLoading: false,
  error: null,
  hasMore: false,
  fetchMore: jest.fn(),
  markAsRead: jest.fn(),
  markAllAsRead: jest.fn(),
  refetch: jest.fn(),
};

describe('NotificationBell', () => {
  beforeEach(() => {
    (useNotifications as jest.Mock).mockReturnValue(mockUseNotifications);
  });

  it('renders notification bell button', () => {
    render(<NotificationBell />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('displays unread count badge when there are unread notifications', () => {
    render(<NotificationBell />);
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('does not display badge when no unread notifications', () => {
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      unreadCount: 0,
    });
    render(<NotificationBell />);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('displays 9+ for 10 or more unread notifications', () => {
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      unreadCount: 15,
    });
    render(<NotificationBell />);
    expect(screen.getByText('9+')).toBeInTheDocument();
  });

  it('opens notification list on click', async () => {
    render(<NotificationBell />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    await waitFor(() => {
      expect(screen.getByText('Notifications')).toBeInTheDocument();
    });
  });
});

describe('NotificationList', () => {
  beforeEach(() => {
    (useNotifications as jest.Mock).mockReturnValue(mockUseNotifications);
  });

  it('renders notification list with notifications', () => {
    render(<NotificationList />);
    expect(screen.getByText('Notifications')).toBeInTheDocument();
    expect(screen.getByText('Registration Confirmed')).toBeInTheDocument();
  });

  it('displays unread count in header', () => {
    render(<NotificationList />);
    expect(screen.getByText('1 unread notification')).toBeInTheDocument();
  });

  it('displays "Mark all read" button when there are unread notifications', () => {
    render(<NotificationList />);
    expect(screen.getByText('Mark all read')).toBeInTheDocument();
  });

  it('does not display "Mark all read" button when no unread notifications', () => {
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      unreadCount: 0,
      notifications: [{ ...mockNotification, read: true }],
    });
    render(<NotificationList />);
    expect(screen.queryByText('Mark all read')).not.toBeInTheDocument();
  });

  it('calls markAllAsRead when "Mark all read" is clicked', async () => {
    const markAllAsRead = jest.fn();
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      markAllAsRead,
    });
    render(<NotificationList />);
    const button = screen.getByText('Mark all read');
    fireEvent.click(button);
    await waitFor(() => {
      expect(markAllAsRead).toHaveBeenCalled();
    });
  });

  it('displays empty state when no notifications', () => {
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      notifications: [],
      unreadCount: 0,
    });
    render(<NotificationList />);
    expect(screen.getByText('No notifications')).toBeInTheDocument();
    expect(
      screen.getByText("You're all caught up! Check back later for updates.")
    ).toBeInTheDocument();
  });

  it('displays error state when error occurs', () => {
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      error: new Error('Failed to load'),
    });
    render(<NotificationList />);
    expect(screen.getByText(/Failed to load notifications/)).toBeInTheDocument();
  });

  it('displays loading indicator when loading more', () => {
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      isLoading: true,
      hasMore: true,
    });
    render(<NotificationList />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('calls fetchMore when scrolling to bottom', async () => {
    const fetchMore = jest.fn();
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      hasMore: true,
      fetchMore,
    });
    render(<NotificationList />);
    
    const scrollArea = screen.getByTestId('notification-scroll-area');
    
    // Mock the scroll properties to simulate being at the bottom
    Object.defineProperty(scrollArea, 'scrollHeight', {
      writable: true,
      value: 1000,  // Total content height
    });
    Object.defineProperty(scrollArea, 'clientHeight', {
      writable: true,
      value: 400,   // Viewport height
    });
    Object.defineProperty(scrollArea, 'scrollTop', {
      writable: true,
      value: 600,   // Scroll position (1000 - 600 = 400, which equals clientHeight)
    });
    
    // Now fire the scroll event
    fireEvent.scroll(scrollArea);
    
    await waitFor(() => {
      expect(fetchMore).toHaveBeenCalled();
    }, { timeout: 1000 });
  });

  it('renders View all notifications button', () => {
    (useNotifications as jest.Mock).mockReturnValue({
      ...mockUseNotifications,
      notifications: [mockNotification],
    });

    render(<NotificationList />);

    const viewAllButton = screen.getByText('View all notifications');
    expect(viewAllButton).toBeInTheDocument();
  });
});

describe('NotificationItem', () => {
  const mockMarkAsRead = jest.fn();

  it('renders notification item with title and message', () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={mockMarkAsRead} />
    );
    expect(screen.getByText('Registration Confirmed')).toBeInTheDocument();
    expect(
      screen.getByText("You're registered for Tech Talk: AWS Serverless")
    ).toBeInTheDocument();
  });

  it('displays unread indicator for unread notifications', () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={mockMarkAsRead} />
    );
    expect(screen.getByLabelText('Unread')).toBeInTheDocument();
  });

  it('does not display unread indicator for read notifications', () => {
    render(
      <NotificationItem
        notification={{ ...mockNotification, read: true }}
        onMarkAsRead={mockMarkAsRead}
      />
    );
    expect(screen.queryByLabelText('Unread')).not.toBeInTheDocument();
  });

  it('calls markAsRead when clicked on unread notification', async () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={mockMarkAsRead} />
    );
    const item = screen.getByText('Registration Confirmed').closest('div');
    fireEvent.click(item!);
    await waitFor(() => {
      expect(mockMarkAsRead).toHaveBeenCalledWith('notif-1');
    });
  });

  it('does not call markAsRead when clicked on read notification', () => {
    const mockMarkAsRead = jest.fn();
    render(
      <NotificationItem
        notification={{ ...mockNotification, read: true }}
        onMarkAsRead={mockMarkAsRead}
      />
    );
    
    // Find the notification container, not just any div
    const notificationContainer = screen.getByText('Registration Confirmed')
      .closest('[class*="flex gap-3"]');  // More specific selector
    
    fireEvent.click(notificationContainer!);
    
    // Add a small delay to ensure any async operations complete
    expect(mockMarkAsRead).not.toHaveBeenCalled();
  });

  it('renders as a link when actionUrl is provided', () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={mockMarkAsRead} />
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/events/evt-123');
  });

  it('does not render as a link when actionUrl is not provided', () => {
    render(
      <NotificationItem
        notification={{ ...mockNotification, actionUrl: undefined }}
        onMarkAsRead={mockMarkAsRead}
      />
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('displays correct icon based on notification type', () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={mockMarkAsRead} />
    );
    // Check for icon presence (implementation specific)
    const icon = screen.getByText('Registration Confirmed')
      .closest('[class*="flex gap-3"]') 
      ?.querySelector('svg');
    expect(icon).toBeInTheDocument();
  });

  it('displays priority badge for high priority notifications', () => {
    render(
      <NotificationItem
        notification={{ ...mockNotification, priority: 'HIGH' as NotificationPriority }}
        onMarkAsRead={mockMarkAsRead}
      />
    );
    expect(screen.getByText('HIGH')).toBeInTheDocument();
  });

  it('does not display priority badge for medium priority', () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={mockMarkAsRead} />
    );
    expect(screen.queryByText('MEDIUM')).not.toBeInTheDocument();
  });

  it('displays relative time', () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={mockMarkAsRead} />
    );
    // Should display something like "just now", "2 minutes ago", etc.
    expect(screen.getByText(/ago/)).toBeInTheDocument();
  });
});

describe('Accessibility', () => {
  beforeEach(() => {
    (useNotifications as jest.Mock).mockReturnValue(mockUseNotifications);
  });

  it('notification bell has appropriate aria-label', () => {
    render(<NotificationBell />);
    expect(screen.getByLabelText(/Notifications \(1 unread\)/)).toBeInTheDocument();
  });

  it('notification list is keyboard navigable', () => {
    render(<NotificationList />);
    const items = screen.getAllByRole('button');
    items.forEach((item) => {
      item.focus();
      expect(item).toHaveFocus();
    });
  });

  it('unread indicator has aria-label', () => {
    render(
      <NotificationItem notification={mockNotification} onMarkAsRead={jest.fn()} />
    );
    expect(screen.getByLabelText('Unread')).toBeInTheDocument();
  });
});
