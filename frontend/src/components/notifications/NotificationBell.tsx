/**
 * NotificationBell Component
 * Bell icon with unread badge that opens notification list
 * Week 10 - Frontend Implementation
 */

'use client';

import { Bell } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/Popover';
import { NotificationList } from './NotificationList';
import { useNotifications } from '@/hooks/notifications';

export function NotificationBell() {
  const { unreadCount, isLoading } = useNotifications();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative flex items-center justify-center"
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && !isLoading && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
              aria-label={`${unreadCount} unread notifications`}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0 bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200" align="end">
        <NotificationList />
      </PopoverContent>
    </Popover>
  );
}
