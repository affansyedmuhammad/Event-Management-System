/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { QRCodeModal } from '@/components/registrations/QRCodeModal';
import { Registration } from '@/types/registration.types';
import { Event } from '@/types/event.types';

const mockRegistration: Registration = {
  id: 'reg-12345',
  userId: 'user-abc',
  eventId: 'event-xyz',
  status: 'REGISTERED',
  qrCode: 'some-qr-code-hash',
  registeredAt: new Date().toISOString(),
};

const mockEvent: Event = {
  id: 'event-xyz',
  title: 'Test Event Title',
  description: 'A great event',
  startDateTime: '2099-12-31T23:59:59.000Z',
  endDateTime: '2100-01-01T02:00:00.000Z',
  location: {
    name: 'Test Location Name',
    address: '123 Test Street',
    building: 'Test Building',
    room: '101',
  },
  capacity: 100,
  registeredCount: 50,
  status: 'PUBLISHED',
  category: 'WORKSHOP',
  organizerId: 'org-1',
};

describe('QRCodeModal', () => {
  let onClose: jest.Mock;

  beforeEach(() => {
    onClose = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders event and registration details correctly', () => {
    render(<QRCodeModal registration={mockRegistration} event={mockEvent} onClose={onClose} />);

    expect(screen.getByText('Event Check-in')).toBeInTheDocument();
    expect(screen.getByText(mockEvent.title)).toBeInTheDocument();
    expect(screen.getByText(mockEvent.location.name)).toBeInTheDocument();
    expect(screen.getByText(mockRegistration.id)).toBeInTheDocument();
    expect(screen.getByAltText('QR Code')).toBeInTheDocument();
  });

  test('calls onClose when the close button is clicked', () => {
    render(<QRCodeModal registration={mockRegistration} event={mockEvent} onClose={onClose} />);
    
    // There are two "Close" buttons, one icon and one text. We'll click the main text button.
    const closeButtons = screen.getAllByRole('button', { name: 'Close' });
    fireEvent.click(closeButtons[closeButtons.length - 1]);
    
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('calls onClose when the escape key is pressed', () => {
    render(<QRCodeModal registration={mockRegistration} event={mockEvent} onClose={onClose} />);
    
    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('calls onClose when the backdrop is clicked', () => {
    const { container } = render(
      <QRCodeModal registration={mockRegistration} event={mockEvent} onClose={onClose} />,
    );
    
    // The modal is rendered in a portal, and its root is the container's first child.
    // This div is the backdrop.
    fireEvent.click(container.firstChild);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
  
  test('does not call onClose when the modal content is clicked', () => {
    render(<QRCodeModal registration={mockRegistration} event={mockEvent} onClose={onClose} />);

    // Click on the title which is inside the modal
    fireEvent.click(screen.getByText(mockEvent.title));

    expect(onClose).not.toHaveBeenCalled();
  });

  test('attempts to download QR code when "Save QR Code" is clicked', () => {
    const mockLink = { href: '', click: jest.fn(), download: '', target: '' };
    const originalCreateElement = document.createElement;
    jest.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'a') {
        return mockLink as any;
      }
      return originalCreateElement.call(document, tagName);
    });

    render(<QRCodeModal registration={mockRegistration} event={mockEvent} onClose={onClose} />);
    
    const downloadButton = screen.getByRole('button', { name: /save qr code/i });
    fireEvent.click(downloadButton);
    
    expect(document.createElement).toHaveBeenCalledWith('a');
    expect(mockLink.download).toBe('qr-code-test-event-title.png');
    expect(mockLink.click).toHaveBeenCalledTimes(1);
  });

  test('displays an error message if the QR code image fails to load', () => {
    render(<QRCodeModal registration={mockRegistration} event={mockEvent} onClose={onClose} />);

    const qrImage = screen.getByAltText('QR Code');
    fireEvent.error(qrImage);

    expect(screen.getByText(/failed to generate qr code/i)).toBeInTheDocument();
  });

});
