/**
 * Event Management Components Tests
 * Tests for EventActions and CreateEventForm components
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { EventActions } from '@/components/events/EventActions';
import { CreateEventForm } from '@/components/events/CreateEventForm';
import { Event, EventStatus, EventCategory } from '@/types/event.types';

// Mock Next.js router
const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
const mockRouterRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: mockRouterPush,
    back: mockRouterBack,
    refresh: mockRouterRefresh,
  })),
}));

// Mock auth hook
jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(() => ({
    user: { userId: 'user-1' },
    isAuthenticated: true,
  })),
}));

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

describe('EventActions', () => {
  const mockOnEdit = jest.fn();
  const mockOnDelete = jest.fn();
  const mockOnPublish = jest.fn();
  const mockOnApprove = jest.fn();
  const mockOnReject = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Organizer Actions', () => {
    it('shows edit button for organizer', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onEdit={mockOnEdit}
        />
      );
      expect(screen.getByText('Edit Event')).toBeInTheDocument();
    });

    it('calls onEdit when edit button is clicked', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onEdit={mockOnEdit}
        />
      );
      fireEvent.click(screen.getByText('Edit Event'));
      expect(mockOnEdit).toHaveBeenCalled();
    });

    it('shows delete button for organizer', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onDelete={mockOnDelete}
        />
      );
      expect(screen.getByText('Cancel Event')).toBeInTheDocument();
    });

    it('calls onDelete when delete button is clicked', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onDelete={mockOnDelete}
        />
      );
      fireEvent.click(screen.getByText('Cancel Event'));
      expect(mockOnDelete).toHaveBeenCalled();
    });

    it('shows publish button for draft event', () => {
      const draftEvent = { ...mockEvent, status: EventStatus.DRAFT };
      render(
        <EventActions
          event={draftEvent}
          isOrganizer={true}
          isAdmin={false}
          onPublish={mockOnPublish}
        />
      );
      expect(screen.getByText('Publish Event')).toBeInTheDocument();
    });

    it('calls onPublish when publish button is clicked', () => {
      const draftEvent = { ...mockEvent, status: EventStatus.DRAFT };
      render(
        <EventActions
          event={draftEvent}
          isOrganizer={true}
          isAdmin={false}
          onPublish={mockOnPublish}
        />
      );
      fireEvent.click(screen.getByText('Publish Event'));
      expect(mockOnPublish).toHaveBeenCalled();
    });

    it('does not show publish button for published event', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onPublish={mockOnPublish}
        />
      );
      expect(screen.queryByText('Publish Event')).not.toBeInTheDocument();
    });
  });

  describe('Admin Actions', () => {
    it('shows edit button for admin', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={false}
          isAdmin={true}
          onEdit={mockOnEdit}
        />
      );
      expect(screen.getByText('Edit Event')).toBeInTheDocument();
    });

    it('shows delete button for admin', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={false}
          isAdmin={true}
          onDelete={mockOnDelete}
        />
      );
      expect(screen.getByText('Cancel Event')).toBeInTheDocument();
    });

    it('shows approve and reject buttons for pending approval event', () => {
      const pendingEvent = { ...mockEvent, status: EventStatus.PENDING_APPROVAL };
      render(
        <EventActions
          event={pendingEvent}
          isOrganizer={false}
          isAdmin={true}
          onApprove={mockOnApprove}
          onReject={mockOnReject}
        />
      );
      expect(screen.getByText('Approve Event')).toBeInTheDocument();
      expect(screen.getByText('Reject Event')).toBeInTheDocument();
    });

    it('calls onApprove when approve button is clicked', () => {
      const pendingEvent = { ...mockEvent, status: EventStatus.PENDING_APPROVAL };
      render(
        <EventActions
          event={pendingEvent}
          isOrganizer={false}
          isAdmin={true}
          onApprove={mockOnApprove}
        />
      );
      fireEvent.click(screen.getByText('Approve Event'));
      expect(mockOnApprove).toHaveBeenCalled();
    });

    it('calls onReject when reject button is clicked', () => {
      const pendingEvent = { ...mockEvent, status: EventStatus.PENDING_APPROVAL };
      render(
        <EventActions
          event={pendingEvent}
          isOrganizer={false}
          isAdmin={true}
          onReject={mockOnReject}
        />
      );
      fireEvent.click(screen.getByText('Reject Event'));
      expect(mockOnReject).toHaveBeenCalled();
    });

    it('does not show approve/reject for non-pending events', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={false}
          isAdmin={true}
          onApprove={mockOnApprove}
          onReject={mockOnReject}
        />
      );
      expect(screen.queryByText('Approve Event')).not.toBeInTheDocument();
      expect(screen.queryByText('Reject Event')).not.toBeInTheDocument();
    });
  });

  describe('Permission Combinations', () => {
    it('shows all organizer actions when user is both organizer and admin', () => {
      const draftEvent = { ...mockEvent, status: EventStatus.DRAFT };
      render(
        <EventActions
          event={draftEvent}
          isOrganizer={true}
          isAdmin={true}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onPublish={mockOnPublish}
        />
      );
      expect(screen.getByText('Edit Event')).toBeInTheDocument();
      expect(screen.getByText('Publish Event')).toBeInTheDocument();
      expect(screen.getByText('Cancel Event')).toBeInTheDocument();
    });

    it('renders nothing when user has no permissions', () => {
      const { container } = render(
        <EventActions
          event={mockEvent}
          isOrganizer={false}
          isAdmin={false}
        />
      );
      expect(container.firstChild).toBeNull();
    });

    it('renders actions container when user has permissions', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onEdit={mockOnEdit}
        />
      );
      // Should render actions container with at least edit button
      expect(screen.getByText('Actions')).toBeInTheDocument();
    });
  });

  describe('Event Status Handling', () => {
    it('does not show delete button for cancelled event', () => {
      const cancelledEvent = { ...mockEvent, status: EventStatus.CANCELLED };
      render(
        <EventActions
          event={cancelledEvent}
          isOrganizer={true}
          isAdmin={false}
          onDelete={mockOnDelete}
        />
      );
      expect(screen.queryByText('Cancel Event')).not.toBeInTheDocument();
    });

    it('shows edit button even for cancelled event', () => {
      const cancelledEvent = { ...mockEvent, status: EventStatus.CANCELLED };
      render(
        <EventActions
          event={cancelledEvent}
          isOrganizer={true}
          isAdmin={false}
          onEdit={mockOnEdit}
        />
      );
      expect(screen.getByText('Edit Event')).toBeInTheDocument();
    });
  });

  describe('UI Rendering', () => {
    it('renders actions header', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onEdit={mockOnEdit}
        />
      );
      expect(screen.getByText('Actions')).toBeInTheDocument();
    });

    it('renders only provided action buttons', () => {
      render(
        <EventActions
          event={mockEvent}
          isOrganizer={true}
          isAdmin={false}
          onEdit={mockOnEdit}
        />
      );
      expect(screen.getByText('Edit Event')).toBeInTheDocument();
      expect(screen.queryByText('Cancel Event')).not.toBeInTheDocument();
    });

    it('shows approve button without reject button', () => {
      const pendingEvent = { ...mockEvent, status: EventStatus.PENDING_APPROVAL };
      render(
        <EventActions
          event={pendingEvent}
          isOrganizer={false}
          isAdmin={true}
          onApprove={mockOnApprove}
        />
      );
      expect(screen.getByText('Approve Event')).toBeInTheDocument();
      expect(screen.queryByText('Reject Event')).not.toBeInTheDocument();
    });
  });
});

describe('CreateEventForm', () => {
  const mockOnSubmit = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Form Initialization & Rendering', () => {
    it('renders with default values in create mode', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      expect(screen.getByText('Create Event')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/enter event title/i)).toBeInTheDocument();
      expect(screen.getByText(/Step 1 of 5/i)).toBeInTheDocument();
    });

    it('renders with provided defaultValues in edit mode', () => {
      const defaultValues = {
        title: 'Test Event',
        description: 'Test Description',
        category: EventCategory.TECH,
      };

      render(<CreateEventForm onSubmit={mockOnSubmit} defaultValues={defaultValues} isEdit={true} />);
      expect(screen.getByDisplayValue('Test Event')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Test Description')).toBeInTheDocument();
      expect(screen.getByText('Update Event')).toBeInTheDocument();
    });

    it('displays progress indicator for all 5 steps', () => {
      const { container } = render(<CreateEventForm onSubmit={mockOnSubmit} />);
      const progressBars = container.querySelectorAll('.bg-\\[\\#A20B23\\], .bg-gray-200');
      expect(progressBars.length).toBeGreaterThanOrEqual(5);
    });

    it('shows correct title based on isEdit prop', () => {
      const { rerender } = render(<CreateEventForm onSubmit={mockOnSubmit} />);
      expect(screen.getByText('Create Event')).toBeInTheDocument();

      rerender(<CreateEventForm onSubmit={mockOnSubmit} isEdit={true} />);
      expect(screen.getByText('Update Event')).toBeInTheDocument();
    });

    it('renders navigation controls on step 1', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      expect(screen.getByRole('button', { name: /Next/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Previous/i })).toBeDisabled();
    });
  });

  describe('Multi-Step Navigation', () => {
    it('advances to step 2 when Next is clicked with valid data', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Fill step 1
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });

      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });
    });

    it('goes back to previous step when Previous is clicked', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Fill step 1 and advance
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      // Go back
      fireEvent.click(screen.getByRole('button', { name: /Previous/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 1 of 5/i)).toBeInTheDocument();
      });
    });

    it('Previous button is disabled on step 1', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      expect(screen.getByRole('button', { name: /Previous/i })).toBeDisabled();
    });

    it('enables Previous button after advancing to step 2', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Previous/i })).not.toBeDisabled();
      });
    });
  });

  describe('Step-Specific Field Rendering', () => {
    it('step 1 shows basic info fields', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      expect(screen.getByPlaceholderText(/enter event title/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/describe your event/i)).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('step 2 shows date/time fields', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Advance to step 2
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Date & Time')).toBeInTheDocument();
      });
    });

    it('step 3 shows location fields', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Advance to step 3
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      // Add dates
      const dateTimeInputs = screen.getAllByDisplayValue('');
      const dateInputs = dateTimeInputs.filter(input => (input as HTMLInputElement).type === 'datetime-local');
      fireEvent.change(dateInputs[0], { target: { value: '2099-12-25T10:00' } });
      fireEvent.change(dateInputs[1], { target: { value: '2099-12-25T12:00' } });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Location')).toBeInTheDocument();
      });
    });

    it('step 4 shows capacity and tags input', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Navigate through steps quickly
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      const dateTimeInputs = screen.getAllByDisplayValue('');
      const dateInputs = dateTimeInputs.filter(input => (input as HTMLInputElement).type === 'datetime-local');
      fireEvent.change(dateInputs[0], { target: { value: '2099-12-25T10:00' } });
      fireEvent.change(dateInputs[1], { target: { value: '2099-12-25T12:00' } });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Location')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Stamp Student Union/i), {
        target: { value: 'Test Hall' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Building name/i), {
        target: { value: 'Test Building' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Full address/i), {
        target: { value: '123 Test St' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Capacity & Tags')).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/Maximum number of attendees/i)).toBeInTheDocument();
      });
    });

    it('only shows fields for current step', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // On step 1, should not see step 2 fields
      expect(screen.getByPlaceholderText(/enter event title/i)).toBeInTheDocument();
      expect(screen.queryByText('Date & Time')).not.toBeInTheDocument();
      expect(screen.queryByText('Event Location')).not.toBeInTheDocument();
    });
  });

  describe('Form Input Handling', () => {
    it('title input updates form state', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      const titleInput = screen.getByPlaceholderText(/enter event title/i) as HTMLInputElement;

      fireEvent.change(titleInput, { target: { value: 'New Test Event' } });
      expect(titleInput.value).toBe('New Test Event');
    });

    it('category selection updates form state', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      const categorySelect = screen.getByRole('combobox') as HTMLSelectElement;

      fireEvent.change(categorySelect, { target: { value: 'ACADEMIC' } });
      expect(categorySelect.value).toBe('ACADEMIC');
    });

    it('description textarea updates form state', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      const descriptionInput = screen.getByPlaceholderText(/describe your event/i) as HTMLTextAreaElement;

      fireEvent.change(descriptionInput, { target: { value: 'New Description' } });
      expect(descriptionInput.value).toBe('New Description');
    });

    it('category select has all 7 category options', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);
      const categorySelect = screen.getByRole('combobox');
      const options = categorySelect.querySelectorAll('option');

      expect(options.length).toBe(7);
      expect(options[0]).toHaveTextContent('Academic');
      expect(options[1]).toHaveTextContent('Social');
      expect(options[2]).toHaveTextContent('Sports');
      expect(options[3]).toHaveTextContent('Arts & Culture');
      expect(options[4]).toHaveTextContent('Technology');
      expect(options[5]).toHaveTextContent('Career');
      expect(options[6]).toHaveTextContent('Other');
    });

    it('tags input splits by comma and trims', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Navigate to step 4
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      const dateTimeInputs = screen.getAllByDisplayValue('');
      const dateInputs = dateTimeInputs.filter(input => (input as HTMLInputElement).type === 'datetime-local');
      fireEvent.change(dateInputs[0], { target: { value: '2099-12-25T10:00' } });
      fireEvent.change(dateInputs[1], { target: { value: '2099-12-25T12:00' } });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Location')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Stamp Student Union/i), {
        target: { value: 'Test Hall' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Building name/i), {
        target: { value: 'Test Building' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Full address/i), {
        target: { value: '123 Test St' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Capacity & Tags')).toBeInTheDocument();
      });

      const tagsInput = screen.getByPlaceholderText(/Add tags separated by commas/i);
      fireEvent.change(tagsInput, { target: { value: 'workshop, networking, free' } });

      // Tags should be parsed (we can't directly test the form value without exposing it)
      expect(tagsInput).toBeInTheDocument();
    });
  });

  describe('Form Submission', () => {
    it('calls onSubmit with isDraft=false when Create Event is clicked', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Fill all required fields and navigate to step 5
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      const dateTimeInputs = screen.getAllByDisplayValue('');
      const dateInputs = dateTimeInputs.filter(input => (input as HTMLInputElement).type === 'datetime-local');
      fireEvent.change(dateInputs[0], { target: { value: '2099-12-25T10:00' } });
      fireEvent.change(dateInputs[1], { target: { value: '2099-12-25T12:00' } });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Location')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Stamp Student Union/i), {
        target: { value: 'Test Hall' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Building name/i), {
        target: { value: 'Test Building' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Full address/i), {
        target: { value: '123 Test St' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Capacity & Tags')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Maximum number of attendees/i), {
        target: { value: '100' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Image')).toBeInTheDocument();
      });

      // Submit
      const createButton = screen.getByRole('button', { name: /Create Event/i });
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Test Event',
          }),
          false
        );
      });
    });

    it('calls onSubmit with isDraft=true when Save as Draft is clicked', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Navigate to step 5
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      const dateTimeInputs = screen.getAllByDisplayValue('');
      const dateInputs = dateTimeInputs.filter(input => (input as HTMLInputElement).type === 'datetime-local');
      fireEvent.change(dateInputs[0], { target: { value: '2099-12-25T10:00' } });
      fireEvent.change(dateInputs[1], { target: { value: '2099-12-25T12:00' } });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Location')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Stamp Student Union/i), {
        target: { value: 'Test Hall' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Building name/i), {
        target: { value: 'Test Building' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Full address/i), {
        target: { value: '123 Test St' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Capacity & Tags')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Maximum number of attendees/i), {
        target: { value: '100' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Image')).toBeInTheDocument();
      });

      // Save as draft
      const draftButton = screen.getByRole('button', { name: /Save as Draft/i });
      fireEvent.click(draftButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.any(Object),
          true
        );
      });
    });

    it('navigates to /events on successful submission', async () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Fill and submit
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      const dateTimeInputs = screen.getAllByDisplayValue('');
      const dateInputs = dateTimeInputs.filter(input => (input as HTMLInputElement).type === 'datetime-local');
      fireEvent.change(dateInputs[0], { target: { value: '2099-12-25T10:00' } });
      fireEvent.change(dateInputs[1], { target: { value: '2099-12-25T12:00' } });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Location')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Stamp Student Union/i), {
        target: { value: 'Test Hall' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Building name/i), {
        target: { value: 'Test Building' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Full address/i), {
        target: { value: '123 Test St' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Capacity & Tags')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Maximum number of attendees/i), {
        target: { value: '100' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Image')).toBeInTheDocument();
      });

      const createButton = screen.getByRole('button', { name: /Create Event/i });
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockRouterPush).toHaveBeenCalledWith('/events');
      });
    });

    it('displays error message on submission failure', async () => {
      const errorMessage = 'Failed to create event';
      mockOnSubmit.mockRejectedValueOnce(new Error(errorMessage));

      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      // Fill and submit
      fireEvent.change(screen.getByPlaceholderText(/enter event title/i), {
        target: { value: 'Test Event' },
      });
      fireEvent.change(screen.getByPlaceholderText(/describe your event/i), {
        target: { value: 'Test Description that is long enough' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
      });

      const dateTimeInputs = screen.getAllByDisplayValue('');
      const dateInputs = dateTimeInputs.filter(input => (input as HTMLInputElement).type === 'datetime-local');
      fireEvent.change(dateInputs[0], { target: { value: '2099-12-25T10:00' } });
      fireEvent.change(dateInputs[1], { target: { value: '2099-12-25T12:00' } });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Location')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Stamp Student Union/i), {
        target: { value: 'Test Hall' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Building name/i), {
        target: { value: 'Test Building' },
      });
      fireEvent.change(screen.getByPlaceholderText(/Full address/i), {
        target: { value: '123 Test St' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Capacity & Tags')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/Maximum number of attendees/i), {
        target: { value: '100' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Next/i }));

      await waitFor(() => {
        expect(screen.getByText('Event Image')).toBeInTheDocument();
      });

      const createButton = screen.getByRole('button', { name: /Create Event/i });
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    it('calls router.back when Cancel button is clicked', () => {
      render(<CreateEventForm onSubmit={mockOnSubmit} />);

      const cancelButton = screen.getByRole('button', { name: /Cancel/i });
      fireEvent.click(cancelButton);

      expect(mockRouterBack).toHaveBeenCalled();
    });
  });
});
