/**
 * Event Calendar Component
 * Week 8 - React Big Calendar Integration
 */

'use client';

import React, { useCallback, useState } from 'react';
import { Calendar, momentLocalizer, View, NavigateAction } from 'react-big-calendar';
import moment from 'moment';
import type { CalendarEvent } from '@/types/search.types';
import './calendar.css';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = momentLocalizer(moment);

interface EventCalendarProps {
  events: CalendarEvent[];
  onSelectEvent?: (event: CalendarEvent) => void;
  onNavigate?: (date: Date, view: View) => void;
  loading?: boolean;
  height?: number | string;
}

export function EventCalendar({
  events,
  onSelectEvent,
  onNavigate,
  loading = false,
  height = 800,
}: EventCalendarProps) {
  const [view, setView] = useState<View>('month');
  const [date, setDate] = useState<Date>(new Date());
  const [showPopup, setShowPopup] = useState(false);
  const [popupEvents, setPopupEvents] = useState<CalendarEvent[]>([]);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });

  // Close popup when clicking outside
  React.useEffect(() => {
    if (showPopup) {
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (!target.closest('.event-popup-overlay') && !target.closest('.more-events-link')) {
          setShowPopup(false);
        }
      };

      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showPopup]);

  // Add event listeners for +more links after calendar renders
  React.useEffect(() => {
    if (view !== 'month' && view !== 'agenda') {
      const timer = setTimeout(() => {
        // Find all event containers
        const containers = document.querySelectorAll('.rbc-day-slot .rbc-events-container');

        containers.forEach((container) => {
          const eventElements = container.querySelectorAll('.rbc-event');
          const totalEvents = eventElements.length;

          // Determine the visible count based on screen size
          const isMobile = window.innerWidth < 768;
          const visibleCount = isMobile ? 1 : 2;

          if (totalEvents > visibleCount) {
            // Remove existing +more link if any
            const existingLink = container.querySelector('.more-events-link');
            if (existingLink) {
              existingLink.remove();
            }

            // Get the position of the first event to position the +more link next to it
            const firstEvent = eventElements[0] as HTMLElement;
            const firstEventRect = firstEvent.getBoundingClientRect();
            const containerRect = (container as HTMLElement).getBoundingClientRect();

            // Create +X more link
            const moreLink = document.createElement('div');
            moreLink.className = 'more-events-link';
            moreLink.textContent = `+${totalEvents - visibleCount} more`;

            // Position at the right border of the first event
            const topPosition = firstEventRect.top - containerRect.top;
            const leftPosition = (firstEventRect.left + firstEventRect.width * (isMobile ? 1 : 2)) - containerRect.left;

            moreLink.style.cssText = `
              position: absolute;
              top: ${topPosition}px;
              left: ${leftPosition + 2}px;
              writing-mode: vertical-rl;
              text-orientation: mixed;
              color: #3b82f6;
              font-size: 0.9rem;
              font-weight: 800;
              z-index: 100;
              cursor: pointer;
              pointer-events: auto;
              background: transparent;
              padding: 4px 2px;
            `;

            // Store event data on the container for retrieval
            const eventData: CalendarEvent[] = [];
            eventElements.forEach((eventEl) => {
              // Try multiple methods to identify the event
              const eventTitle = (eventEl as HTMLElement).getAttribute('title') || '';
              const eventText = eventEl.textContent?.trim() || '';

              console.log('Looking for event with title:', eventTitle, 'or text:', eventText); // Debug

              // Find matching event by comparing titles
              const matchingEvent = events.find(evt => {
                const normalizedEventTitle = evt.title.trim().toLowerCase();
                const normalizedElementTitle = eventTitle.trim().toLowerCase();
                const normalizedText = eventText.toLowerCase();

                // Check if titles match or if the element title/text contains the event title
                return normalizedEventTitle === normalizedElementTitle ||
                  normalizedEventTitle === normalizedText ||
                  eventTitle.toLowerCase().includes(normalizedEventTitle) ||
                  normalizedText.includes(normalizedEventTitle);
              });

              if (matchingEvent) {
                console.log('Found matching event:', matchingEvent.title); // Debug
                eventData.push(matchingEvent);
              } else {
                console.log('No match found for:', eventTitle, eventText); // Debug
              }
            });

            console.log('Total events stored:', eventData.length); // Debug

            // Store the event data on the link element
            (moreLink as any).__eventData = eventData;

            // Add hover effect
            moreLink.addEventListener('mouseenter', () => {
              moreLink.style.color = '#1d4ed8';
            });
            moreLink.addEventListener('mouseleave', () => {
              moreLink.style.color = '#3b82f6';
            });

            // Add click handler to show popup
            moreLink.addEventListener('click', (e) => {
              e.stopPropagation();

              const storedEvents = (moreLink as any).__eventData || [];

              console.log('Events in popup:', storedEvents); // Debug log

              // Calculate popup position
              const rect = moreLink.getBoundingClientRect();
              setPopupPosition({
                x: rect.left - 50,
                y: rect.top + rect.height / 2
              });
              setPopupEvents(storedEvents);
              setShowPopup(true);
            });

            container.appendChild(moreLink);
          }
        });
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [view, events, date]);

  /**
   * Custom event styling based on availability
   */
  const eventStyleGetter = useCallback((event: CalendarEvent) => {
    const seats = event.resource?.availableSeats || 0;

    // Color coding:
    // Red: No seats available
    // Amber: Low availability (<10 seats)
    // Blue: Available
    let backgroundColor, borderColor;

    if (seats === 0) {
      backgroundColor = '#ef4444'; // red-500
      borderColor = '#b91c1c'; // red-700 (darker shade)
    } else if (seats < 10) {
      backgroundColor = '#f59e0b'; // amber-500
      borderColor = '#d97706'; // amber-600 (darker shade)
    } else {
      backgroundColor = '#3b82f6'; // blue-500
      borderColor = '#1d4ed8'; // blue-700 (darker shade)
    }

    return {
      style: {
        backgroundColor,
        borderRadius: '8px',
        opacity: 0.9,
        color: 'white',
        border: `2px solid ${borderColor}`,
        display: 'block',
        fontSize: '0.875rem',
        fontWeight: '500',
        padding: '4px 8px',
      },
    };
  }, []);

  /**
   * Handle navigation (Previous, Next, Today)
   */
  const handleNavigate = useCallback(
    (newDate: Date, newView: View, action?: NavigateAction) => {
      setDate(newDate);
      onNavigate?.(newDate, newView);
    },
    [onNavigate]
  );

  /**
   * Handle view change
   */
  const handleViewChange = useCallback((newView: View) => {
    setView(newView);
  }, []);

  /**
   * Handle event selection
   */
  const handleSelectEvent = useCallback(
    (event: CalendarEvent) => {
      onSelectEvent?.(event);
    },
    [onSelectEvent]
  );

  /**
   * Custom toolbar component
   */
  const CustomToolbar = (toolbar: {
    date: Date;
    view: View;
    onNavigate: (action: NavigateAction) => void;
    onView: (view: View) => void;
  }) => {
    const goToBack = () => {
      toolbar.onNavigate('PREV');
    };

    const goToNext = () => {
      toolbar.onNavigate('NEXT');
    };

    const goToToday = () => {
      toolbar.onNavigate('TODAY');
    };

    const label = () => {
      const date = moment(toolbar.date);

      // Format label based on view
      if (toolbar.view === 'month') {
        return date.format('MMMM YYYY');
      } else if (toolbar.view === 'week') {
        const start = moment(date).startOf('week');
        const end = moment(date).endOf('week');
        if (start.month() === end.month()) {
          return `${start.format('MMMM D')} - ${end.format('D, YYYY')}`;
        } else {
          return `${start.format('MMM D')} - ${end.format('MMM D, YYYY')}`;
        }
      } else if (toolbar.view === 'day') {
        return date.format('MMMM D, YYYY');
      } else if (toolbar.view === 'agenda') {
        return date.format('MMMM YYYY');
      }
      return date.format('MMMM YYYY');
    };

    return (
      <div className="mb-4 pb-4 border-b border-gray-200">
        {/* Mobile Layout */}
        <div className="flex flex-col gap-3 sm:hidden">
          {/* Date - First on mobile */}
          <div className="text-base font-semibold text-gray-900">
            {label()}
          </div>
          
          {/* View Buttons - Second on mobile */}
          <div className="flex items-center justify-start gap-2 flex-wrap">
            {(['month', 'week', 'day', 'agenda'] as View[]).map((viewName) => (
              <button
                key={viewName}
                onClick={() => toolbar.onView(viewName)}
                className={`px-3 py-2 text-xs font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
                  toolbar.view === viewName
                    ? 'bg-red-600 text-white'
                    : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {viewName.charAt(0).toUpperCase() + viewName.slice(1)}
              </button>
            ))}
          </div>
          
          {/* Navigation Buttons - Third on mobile */}
          <div className="flex items-center gap-2">
            <button
              onClick={goToBack}
              className="px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Prev
            </button>
            <button
              onClick={goToToday}
              className="px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Today
            </button>
            <button
              onClick={goToNext}
              className="px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Next
            </button>
          </div>
        </div>

        {/* Desktop Layout */}
        <div className="hidden sm:flex items-center justify-between gap-3">
          {/* View Buttons - First on desktop */}
          <div className="flex items-center gap-2 flex-wrap">
            {(['month', 'week', 'day', 'agenda'] as View[]).map((viewName) => (
              <button
                key={viewName}
                onClick={() => toolbar.onView(viewName)}
                className={`px-3 py-2 text-sm font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
                  toolbar.view === viewName
                    ? 'bg-red-600 text-white'
                    : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {viewName.charAt(0).toUpperCase() + viewName.slice(1)}
              </button>
            ))}
          </div>
          
          {/* Date - Center on desktop */}
          <div className="text-lg font-semibold text-gray-900">
            {label()}
          </div>
          
          {/* Navigation Buttons - Last on desktop */}
          <div className="flex items-center gap-2">
            <button
              onClick={goToBack}
              className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Previous
            </button>
            <button
              onClick={goToToday}
              className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Today
            </button>
            <button
              onClick={goToNext}
              className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div
        className="flex items-center justify-center bg-white rounded-lg shadow-md"
        style={{ height }}
      >
        <div className="text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-red-600 border-r-transparent"></div>
          <p className="mt-4 text-gray-600">Loading calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-white rounded-lg shadow-md p-3 sm:p-6" style={{ height }}>
      <Calendar
        localizer={localizer}
        events={events}
        date={date}
        view={view}
        onView={handleViewChange}
        onNavigate={handleNavigate}
        onSelectEvent={handleSelectEvent}
        eventPropGetter={eventStyleGetter}
        components={{
          toolbar: CustomToolbar,
        }}
        style={{ height: '100%', minHeight: 0 }}
        popup
        selectable
        step={30}
        timeslots={2}
        defaultDate={new Date()}
        showMultiDayTimes
        tooltipAccessor={(event: CalendarEvent) => {
          const seats = event.resource?.availableSeats || 0;
          return `${event.title}\n${event.resource?.location}\n${seats} seats available`;
        }}
      />

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 mt-4 sm:mt-6 pt-4 sm:pt-6 pb-2 border-t border-gray-200">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 sm:w-4 sm:h-4 rounded bg-blue-500"></div>
          <span className="text-xs sm:text-sm text-gray-600">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 sm:w-4 sm:h-4 rounded bg-amber-500"></div>
          <span className="text-xs sm:text-sm text-gray-600">Low Availability</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 sm:w-4 sm:h-4 rounded bg-red-500"></div>
          <span className="text-xs sm:text-sm text-gray-600">Full</span>
        </div>
      </div>

      {/* Event Popup Overlay - Similar to Month View */}
      {showPopup && (
        <div
          className="event-popup-overlay"
          style={{
            position: 'fixed',
            left: `${popupPosition.x}px`,
            top: `${popupPosition.y}px`,
            transform: 'translate(-50%, 10px)',
            zIndex: 10000,
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            maxWidth: '300px',
            maxHeight: '400px',
            overflowY: 'auto',
            padding: '0',
          }}
        >
          {/* Date Header */}
          {popupEvents.length > 0 && (
            <div
              style={{
                padding: '12px',
                borderBottom: '2px solid #e5e7eb',
                fontWeight: '700',
                fontSize: '0.875rem',
                color: '#111827',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {moment(popupEvents[0].start).format('dddd, MMMM D, YYYY')}
            </div>
          )}

          {/* Events List */}
          <div style={{ padding: '8px' }}>
            {popupEvents.map((event, index) => {
              const seats = event.resource?.availableSeats || 0;
              let bgColor, borderColor;

              if (seats === 0) {
                bgColor = '#ef4444';
                borderColor = '#b91c1c';
              } else if (seats < 10) {
                bgColor = '#f59e0b';
                borderColor = '#d97706';
              } else {
                bgColor = '#3b82f6';
                borderColor = '#1d4ed8';
              }

              return (
                <div
                  key={event.id}
                  onClick={() => {
                    setShowPopup(false);
                    onSelectEvent?.(event);
                  }}
                  style={{
                    backgroundColor: bgColor,
                    border: `2px solid ${borderColor}`,
                    borderRadius: '6px',
                    padding: '8px',
                    marginBottom: index < popupEvents.length - 1 ? '6px' : '0',
                    cursor: 'pointer',
                    color: 'white',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.opacity = '0.8';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.opacity = '1';
                  }}
                >
                  {event.title}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
