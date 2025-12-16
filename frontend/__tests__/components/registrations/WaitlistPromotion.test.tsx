import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { RegistrationCard } from '@/components/registrations/RegistrationCard';
import { RegistrationStatus } from '@/types/registration.types';
import { useRegistrationActions } from '@/hooks/registrations/useRegistrations';

jest.mock('@/hooks/registrations/useRegistrations');

const mockUseRegistrationActions = useRegistrationActions as jest.Mock;

const mockEvent = {
  id: 'event-1',
  title: 'Test Event',
  startDateTime: '2099-01-01T10:00:00.000Z',
  endDateTime: '2099-01-01T12:00:00.000Z',
  location: {
    name: 'Test Hall',
    building: 'Test Building',
    room: '101',
    address: '123 Street',
  },
  capacity: 100,
  registeredCount: 50,
  status: 'PUBLISHED',
} as any;

const mockRegistration = {
  id: 'reg-1',
  userId: 'user-1',
  eventId: 'event-1',
  status: RegistrationStatus.REGISTERED,
  qrCode: 'qr-123',
  registeredAt: '2098-12-31T10:00:00.000Z',
  event: mockEvent,
} as any;

describe('RegistrationCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseRegistrationActions.mockReturnValue({
      cancel: jest.fn(),
      acceptPromotion: jest.fn(),
      declinePromotion: jest.fn(),
      isLoading: false,
      error: null,
    });
  });

  test('displays event title and date', () => {
    render(<RegistrationCard registration={mockRegistration} />);
    expect(screen.getByText('Test Event')).toBeInTheDocument();
  });

  test('displays event location', () => {
    render(<RegistrationCard registration={mockRegistration} />);
    expect(screen.getByText(/Test Hall/)).toBeInTheDocument();
  });

  test('shows QR code button for registered upcoming events', () => {
    render(<RegistrationCard registration={mockRegistration} />);
    expect(screen.getByRole('button', { name: /qr code/i })).toBeInTheDocument();
  });

  test('shows cancel button for active registrations', () => {
    render(<RegistrationCard registration={mockRegistration} />);
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  test('shows waitlist position for waitlisted registrations', () => {
    const waitlistReg = {
      ...mockRegistration,
      status: RegistrationStatus.WAITLISTED,
      waitlistPosition: 5,
    };
    
    render(<RegistrationCard registration={waitlistReg} />);
    expect(screen.getByText(/#5/)).toBeInTheDocument();
  });

  test('shows promotion banner for pending promotions', () => {
    const promoReg = {
      ...mockRegistration,
      status: RegistrationStatus.PROMOTION_PENDING,
      promotionDeadline: '2099-01-02T10:00:00.000Z',
    };
    
    render(<RegistrationCard registration={promoReg} />);
    expect(screen.getByText(/promoted from the waitlist/i)).toBeInTheDocument();
  });

  test('calls cancel when cancel confirmed', async () => {
    const mockCancel = jest.fn().mockResolvedValue(true);
    const mockOnUpdate = jest.fn();
    
    mockUseRegistrationActions.mockReturnValue({
      cancel: mockCancel,
      acceptPromotion: jest.fn(),
      declinePromotion: jest.fn(),
      isLoading: false,
      error: null,
    });

    render(<RegistrationCard registration={mockRegistration} onUpdate={mockOnUpdate} />);
    
    // Open the confirmation modal
    fireEvent.click(screen.getByRole('button', { name: /cancel registration/i }));

    // Find the confirmation button within the modal and click it
    const keepButton = await screen.findByRole('button', { name: /keep registration/i });
    const modal = keepButton.parentElement;
    const confirmButton = within(modal).getByRole('button', { name: /cancel registration/i });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(mockCancel).toHaveBeenCalledWith('reg-1');
    });
  });

  test('calls acceptPromotion when accept clicked', async () => {
    const mockAccept = jest.fn().mockResolvedValue(true);
    
    mockUseRegistrationActions.mockReturnValue({
      cancel: jest.fn(),
      acceptPromotion: mockAccept,
      declinePromotion: jest.fn(),
      isLoading: false,
      error: null,
    });

    const promoReg = {
      ...mockRegistration,
      status: RegistrationStatus.PROMOTION_PENDING,
      promotionDeadline: '2099-01-02T10:00:00.000Z',
    };
    
    render(<RegistrationCard registration={promoReg} />);
    
    fireEvent.click(screen.getByRole('button', { name: /accept/i }));
    
    await waitFor(() => {
      expect(mockAccept).toHaveBeenCalledWith('reg-1');
    });
  });

  test('displays error message when present', () => {
    mockUseRegistrationActions.mockReturnValue({
      cancel: jest.fn(),
      acceptPromotion: jest.fn(),
      declinePromotion: jest.fn(),
      isLoading: false,
      error: 'Action failed',
    });

    render(<RegistrationCard registration={mockRegistration} />);
    expect(screen.getByText(/action failed/i)).toBeInTheDocument();
  });

  test('disables buttons when loading', () => {
    mockUseRegistrationActions.mockReturnValue({
      cancel: jest.fn(),
      acceptPromotion: jest.fn(),
      declinePromotion: jest.fn(),
      isLoading: true,
      error: null,
    });

    render(<RegistrationCard registration={mockRegistration} />);
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
  });

  test('renders null if event data is missing', () => {
    const regWithoutEvent = { ...mockRegistration, event: undefined };
    const { container } = render(<RegistrationCard registration={regWithoutEvent} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('displays "Today" for an event on the same day', () => {
    const todayEvent = { ...mockEvent, startDateTime: new Date().toISOString() };
    const todayReg = { ...mockRegistration, event: todayEvent };
    render(<RegistrationCard registration={todayReg} />);
    expect(screen.getByText(/today/i)).toBeInTheDocument();
  });

  test('calls declinePromotion when decline clicked', async () => {
    const mockDecline = jest.fn().mockResolvedValue(true);
    mockUseRegistrationActions.mockReturnValue({
      cancel: jest.fn(),
      acceptPromotion: jest.fn(),
      declinePromotion: mockDecline,
      isLoading: false,
      error: null,
    });
    const promoReg = {
      ...mockRegistration,
      status: RegistrationStatus.PROMOTION_PENDING,
      promotionDeadline: '2099-01-02T10:00:00.000Z',
    };
    render(<RegistrationCard registration={promoReg} />);
    fireEvent.click(screen.getByRole('button', { name: /decline/i }));
    await waitFor(() => {
      expect(mockDecline).toHaveBeenCalledWith('reg-1');
    });
  });

  
  test('renders event image when imageUrl is present', () => {
    const eventWithImage = { ...mockEvent, imageUrl: 'http://example.com/image.png' };
    const regWithImage = { ...mockRegistration, event: eventWithImage };
    render(<RegistrationCard registration={regWithImage} />);
    const image = screen.getByAltText(eventWithImage.title);
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'http://example.com/image.png');
  });
});
