import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RegistrationButton } from '@/components/registrations/RegistrationButton';
import { useEventRegistration, useRegistrationActions } from '@/hooks/registrations/useRegistrations';
import { useAuth } from '@/hooks/useAuth';
import { Event, EventStatus } from '@/types/event.types';
import { RegistrationStatus } from '@/types/registration.types';

jest.mock('@/hooks/registrations/useRegistrations');
jest.mock('@/hooks/useAuth');

const mockUseEventRegistration = useEventRegistration as jest.Mock;
const mockUseRegistrationActions = useRegistrationActions as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;

const mockEvent: Event = {
  id: 'event-1',
  title: 'Test Event',
  description: '',
  startDateTime: '2099-01-01T10:00:00.000Z',
  endDateTime: '2099-01-01T12:00:00.000Z',
  location: { name: 'Test Hall', building: 'Test Building', room: '101', address: '123 Street' },
  capacity: 50,
  registeredCount: 10,
  waitlistCount: 0,
  status: EventStatus.PUBLISHED,
  category: 'WORKSHOP',
  organizerId: 'org-1',
};

describe('RegistrationButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default mocks for all tests
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    mockUseEventRegistration.mockReturnValue({ registration: null, isRegistered: false, refresh: jest.fn() });
    mockUseRegistrationActions.mockReturnValue({ register: jest.fn(), cancel: jest.fn(), isLoading: false, error: null, success: null });
  });


  describe('User Is Registered', () => {
    beforeEach(() => {
      mockUseEventRegistration.mockReturnValue({
        registration: { id: 'reg-1', status: RegistrationStatus.REGISTERED },
        isRegistered: true,
        refresh: jest.fn(),
      });
    });

    it('shows "Registered" status and a "Cancel Registration" button', () => {
      render(<RegistrationButton event={mockEvent} />);
      expect(screen.getByText('Registered')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel Registration' })).toBeInTheDocument();
    });

    it('opens confirmation modal on cancel click and calls cancel on confirm', async () => {
      const mockCancel = jest.fn().mockResolvedValue(true);
      mockUseRegistrationActions.mockReturnValue({ register: jest.fn(), cancel: mockCancel, isLoading: false, error: null, success: null });
      render(<RegistrationButton event={mockEvent} />);

      fireEvent.click(screen.getByRole('button', { name: 'Cancel Registration' }));
      expect(screen.getByText('Cancel Registration?')).toBeInTheDocument();

      // There are two "Cancel Registration" buttons now, we need the one in the modal
      const confirmButton = screen.getAllByRole('button', { name: 'Cancel Registration' })[1];
      fireEvent.click(confirmButton);
      
      await waitFor(() => {
        expect(mockCancel).toHaveBeenCalledWith('reg-1');
      });
    });
  });

  describe('User is Waitlisted', () => {
    it('shows "On Waitlist" status and a "Cancel Registration" button', () => {
        mockUseEventRegistration.mockReturnValue({
            registration: { id: 'reg-1', status: RegistrationStatus.WAITLISTED },
            isRegistered: true,
            refresh: jest.fn(),
        });
        render(<RegistrationButton event={mockEvent} />);
        expect(screen.getByText('On Waitlist')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Cancel Registration' })).toBeInTheDocument();
    });
  });

  describe('Event and Loading States', () => {
    it('shows "Event has started" message if event is in the past', () => {
      const pastEvent = { ...mockEvent, startDateTime: '2020-01-01T10:00:00.000Z' };
      render(<RegistrationButton event={pastEvent} />);
      expect(screen.getByText('Event has started')).toBeInTheDocument();
    });

    it('renders nothing if event is not published', () => {
      const draftEvent = { ...mockEvent, status: EventStatus.DRAFT };
      const { container } = render(<RegistrationButton event={draftEvent} />);
      expect(container).toBeEmptyDOMElement();
    });

    it('shows loading state on button when processing', () => {
        mockUseRegistrationActions.mockReturnValue({ register: jest.fn(), cancel: jest.fn(), isLoading: true, error: null, success: null });
        render(<RegistrationButton event={mockEvent} />);
        expect(screen.getByRole('button', { name: 'Processing...' })).toBeDisabled();
    });

    it('displays error and success messages', () => {
        mockUseRegistrationActions.mockReturnValue({ register: jest.fn(), cancel: jest.fn(), isLoading: false, error: 'An error occurred.', success: 'Success!' });
        render(<RegistrationButton event={mockEvent} />);
        expect(screen.getByText('An error occurred.')).toBeInTheDocument();
        expect(screen.getByText('Success!')).toBeInTheDocument();
    });
  });
});
