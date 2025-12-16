/**
 * Toast Utilities Tests
 */

import { toast as sonnerToast } from 'sonner';
import { showToast, toast, notificationToast } from '@/lib/toast';
import type { NotificationType } from '@/types/notifications';

// Mock sonner
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
    promise: jest.fn(),
    loading: jest.fn(),
    dismiss: jest.fn(),
  },
}));

describe('showToast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('displays success toast for REGISTRATION_CONFIRMED', () => {
    showToast('REGISTRATION_CONFIRMED', 'Success', 'You are registered');

    expect(sonnerToast.success).toHaveBeenCalledWith('Success', {
      description: 'You are registered',
      duration: 5000,
      action: undefined,
    });
  });

  it('displays error toast for EVENT_CANCELLED', () => {
    showToast('EVENT_CANCELLED', 'Cancelled', 'Event has been cancelled');

    expect(sonnerToast.error).toHaveBeenCalledWith('Cancelled', {
      description: 'Event has been cancelled',
      duration: 5000,
      action: undefined,
    });
  });

  it('displays warning toast for REGISTRATION_CANCELLED', () => {
    showToast('REGISTRATION_CANCELLED', 'Warning', 'Registration cancelled');

    expect(sonnerToast.warning).toHaveBeenCalledWith('Warning', {
      description: 'Registration cancelled',
      duration: 5000,
      action: undefined,
    });
  });

  it('displays info toast for EVENT_UPDATED', () => {
    showToast('EVENT_UPDATED', 'Info', 'Event updated');

    expect(sonnerToast.info).toHaveBeenCalledWith('Info', {
      description: 'Event updated',
      duration: 5000,
      action: undefined,
    });
  });

  it('displays toast with custom duration', () => {
    showToast('EVENT_UPDATED', 'Title', 'Message', { duration: 10000 });

    expect(sonnerToast.info).toHaveBeenCalledWith('Title', {
      description: 'Message',
      duration: 10000,
      action: undefined,
    });
  });

  it('displays toast with action', () => {
    const mockAction = jest.fn();
    showToast('EVENT_UPDATED', 'Title', 'Message', {
      action: { label: 'Click me', onClick: mockAction },
    });

    expect(sonnerToast.info).toHaveBeenCalledWith('Title', {
      description: 'Message',
      duration: 5000,
      action: { label: 'Click me', onClick: mockAction },
    });
  });

  it('handles all notification types correctly', () => {
    const types: NotificationType[] = [
      'REGISTRATION_CONFIRMED',
      'WAITLIST_ADDED',
      'WAITLIST_PROMOTED',
      'REGISTRATION_CANCELLED',
      'EVENT_UPDATED',
      'EVENT_CANCELLED',
      'EVENT_REMINDER_24H',
      'EVENT_REMINDER_1H',
    ];

    types.forEach((type) => {
      jest.clearAllMocks();
      showToast(type, 'Title', 'Message');

      // Verify one of the toast methods was called
      const totalCalls =
        (sonnerToast.success as jest.Mock).mock.calls.length +
        (sonnerToast.error as jest.Mock).mock.calls.length +
        (sonnerToast.warning as jest.Mock).mock.calls.length +
        (sonnerToast.info as jest.Mock).mock.calls.length;

      expect(totalCalls).toBe(1);
    });
  });
});

describe('toast helper functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('success calls sonner success', () => {
    toast.success('Success', 'Description');
    expect(sonnerToast.success).toHaveBeenCalledWith('Success', { description: 'Description' });
  });

  it('error calls sonner error', () => {
    toast.error('Error', 'Description');
    expect(sonnerToast.error).toHaveBeenCalledWith('Error', { description: 'Description' });
  });

  it('info calls sonner info', () => {
    toast.info('Info', 'Description');
    expect(sonnerToast.info).toHaveBeenCalledWith('Info', { description: 'Description' });
  });

  it('warning calls sonner warning', () => {
    toast.warning('Warning', 'Description');
    expect(sonnerToast.warning).toHaveBeenCalledWith('Warning', { description: 'Description' });
  });

  it('promise calls sonner promise', () => {
    const mockPromise = Promise.resolve('success');
    const messages = { loading: 'Loading...', success: 'Done!', error: 'Failed!' };

    toast.promise(mockPromise, messages);
    expect(sonnerToast.promise).toHaveBeenCalledWith(mockPromise, messages);
  });

  it('loading calls sonner loading', () => {
    toast.loading('Loading...');
    expect(sonnerToast.loading).toHaveBeenCalledWith('Loading...');
  });

  it('dismiss calls sonner dismiss', () => {
    toast.dismiss('toast-1');
    expect(sonnerToast.dismiss).toHaveBeenCalledWith('toast-1');
  });

  it('dismiss without id calls sonner dismiss', () => {
    toast.dismiss();
    expect(sonnerToast.dismiss).toHaveBeenCalledWith(undefined);
  });
});

describe('notificationToast', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('displays toast without action when actionUrl is not provided', () => {
    notificationToast({
      type: 'EVENT_UPDATED',
      title: 'Event Updated',
      message: 'The event has been updated',
    });

    expect(sonnerToast.info).toHaveBeenCalledWith('Event Updated', {
      description: 'The event has been updated',
      duration: 5000,
      action: undefined,
    });
  });

  it('displays toast with action when actionUrl is provided', () => {
    notificationToast({
      type: 'EVENT_UPDATED',
      title: 'Event Updated',
      message: 'The event has been updated',
      actionUrl: '/events/123',
    });

    const callArgs = (sonnerToast.info as jest.Mock).mock.calls[0];
    expect(callArgs[0]).toBe('Event Updated');
    expect(callArgs[1].description).toBe('The event has been updated');
    expect(callArgs[1].action).toBeDefined();
    expect(callArgs[1].action.label).toBe('View');
  });
});
