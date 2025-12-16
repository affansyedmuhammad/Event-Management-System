/**
 * NotificationItem Component
 * Individual notification display with actions
 * Week 10 - Frontend Implementation
 */

'use client';

import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { Bell, Check, AlertCircle, Calendar, X } from 'lucide-react';
import type { Notification, NotificationType } from '@/types/notifications';
import { Badge } from '@/components/ui/Badge';

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (notificationId: string) => void;
}

/**
 * Get icon and color based on notification type
 */
function getNotificationStyle(type: NotificationType) {
  const styles = {
    REGISTRATION_CONFIRMED: {
      icon: Check,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    WAITLIST_ADDED: {
      icon: Calendar,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    WAITLIST_PROMOTED: {
      icon: AlertCircle,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    REGISTRATION_CANCELLED: {
      icon: X,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    EVENT_UPDATED: {
      icon: Calendar,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    EVENT_CANCELLED: {
      icon: AlertCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    EVENT_REMINDER_24H: {
      icon: Bell,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    EVENT_REMINDER_1H: {
      icon: Bell,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
  };

  return styles[type] || { icon: Bell, color: 'text-gray-600', bgColor: 'bg-gray-50' };
}

export function NotificationItem({ notification, onMarkAsRead }: NotificationItemProps) {
  const { icon: Icon, color, bgColor } = getNotificationStyle(notification.type);
  const timeAgo = formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true });

  const handleClick = () => {
    if (!notification.read) {
      onMarkAsRead(notification.notificationId);
    }
  };

  const content = (
    <div
      className={`flex gap-3 p-4 hover:bg-gray-50 transition-colors cursor-pointer border-l-4 ${
        notification.read ? 'border-transparent' : 'border-blue-500 bg-blue-50/50'
      }`}
      onClick={handleClick}
    >
      {/* Icon */}
      <div className={`flex-shrink-0 ${bgColor} rounded-full p-2`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-gray-900 leading-tight">{notification.title}</p>
          {!notification.read && (
            <div className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-1" aria-label="Unread" />
          )}
        </div>
        
        <p className="text-sm text-gray-600 mt-1 line-clamp-2">{notification.message}</p>
        
        <div className="flex items-center gap-2 mt-2">
          <span className="text-xs text-gray-500">{timeAgo}</span>
          {notification.priority !== 'MEDIUM' && (
            <Badge
              variant={notification.priority === 'HIGH' ? 'destructive' : 'secondary'}
              className="text-xs"
            >
              {notification.priority}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );

  // Wrap in Link if there's an action URL
  if (notification.actionUrl) {
    return (
      <Link href={notification.actionUrl} className="block no-underline">
        {content}
      </Link>
    );
  }

  return content;
}
