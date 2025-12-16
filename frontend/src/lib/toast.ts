/**
 * Toast Notification Utilities
 * Week 10 - Frontend Implementation
 * Provides toast notification functions using sonner
 */

import { toast as sonnerToast } from 'sonner';
import type { NotificationType } from '@/types/notifications';

/**
 * Toast variant mapping based on notification type
 */
const TOAST_VARIANTS: Record<NotificationType, 'success' | 'info' | 'warning' | 'error'> = {
  REGISTRATION_CONFIRMED: 'success',
  WAITLIST_ADDED: 'info',
  WAITLIST_PROMOTED: 'success',
  REGISTRATION_CANCELLED: 'warning',
  EVENT_UPDATED: 'info',
  EVENT_CANCELLED: 'error',
  EVENT_REMINDER_24H: 'info',
  EVENT_REMINDER_1H: 'warning',
};

/**
 * Display a toast notification
 */
export function showToast(
  type: NotificationType,
  title: string,
  message: string,
  options?: {
    action?: {
      label: string;
      onClick: () => void;
    };
    duration?: number;
  }
) {
  const variant = TOAST_VARIANTS[type];

  const toastOptions = {
    description: message,
    duration: options?.duration || 5000,
    action: options?.action
      ? {
          label: options.action.label,
          onClick: options.action.onClick,
        }
      : undefined,
  };

  switch (variant) {
    case 'success':
      sonnerToast.success(title, toastOptions);
      break;
    case 'error':
      sonnerToast.error(title, toastOptions);
      break;
    case 'warning':
      sonnerToast.warning(title, toastOptions);
      break;
    case 'info':
    default:
      sonnerToast.info(title, toastOptions);
      break;
  }
}

/**
 * Helper functions for common toast scenarios
 */
export const toast = {
  success: (title: string, description?: string) => {
    sonnerToast.success(title, { description });
  },

  error: (title: string, description?: string) => {
    sonnerToast.error(title, { description });
  },

  info: (title: string, description?: string) => {
    sonnerToast.info(title, { description });
  },

  warning: (title: string, description?: string) => {
    sonnerToast.warning(title, { description });
  },

  promise: <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string;
      error: string;
    }
  ) => {
    return sonnerToast.promise(promise, messages);
  },

  loading: (message: string) => {
    return sonnerToast.loading(message);
  },

  dismiss: (toastId?: string | number) => {
    sonnerToast.dismiss(toastId);
  },
};

/**
 * Display notification toast from notification object
 */
export function notificationToast(notification: {
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
}) {
  showToast(notification.type, notification.title, notification.message, {
    action: notification.actionUrl
      ? {
          label: 'View',
          onClick: () => {
            window.location.href = notification.actionUrl!;
          },
        }
      : undefined,
  });
}
