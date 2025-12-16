/**
 * Calendar View Page
 * Week 8 - Event Discovery via Calendar
 * Path: /events/calendar
 */

'use client';

import React, { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { View } from 'react-big-calendar';
import { Calendar, Filter, ArrowLeft } from 'lucide-react';
import { EventCalendar } from '@/components/events/EventCalendar';
import { EventFilters } from '@/components/events/EventFilters';
import { Button } from '@/components/ui/Button';
import { useCalendarEvents } from '@/hooks/events/useCalendarEvents';
import { searchEvents } from '@/lib/api/search.api';
import type { CalendarEvent, SearchFilters, FilterOption } from '@/types/search.types';
import Link from 'next/link';

export default function CalendarPage() {
  const router = useRouter();
  const { events, loading, error, fetchEvents, currentMonth, setCurrentMonth } =
    useCalendarEvents();

  const [filters, setFilters] = React.useState<SearchFilters>({
    categories: [],
    locations: [],
    availability: 'ALL',
  });
  const [showFilters, setShowFilters] = React.useState(false);
  const [categoryOptions, setCategoryOptions] = React.useState<FilterOption[]>([]);
  const [locationOptions, setLocationOptions] = React.useState<FilterOption[]>([]);

  // Fetch aggregations for filter options on mount
  useEffect(() => {
    const fetchAggregations = async () => {
      try {
        // Fetch a search to get aggregations/facets
        const result = await searchEvents({
          query: '',
          filters: {},
          pagination: { limit: 1 }, // We only need aggregations, not items
        });

        if (result.aggregations) {
          setCategoryOptions(
            result.aggregations.categories.map(cat => ({
              value: cat.key,
              label: cat.key,
              count: cat.count,
            }))
          );
          setLocationOptions(
            result.aggregations.locations.map(loc => ({
              value: loc.key,
              label: loc.key,
              count: loc.count,
            }))
          );
        }
      } catch (err) {
        console.error('Failed to fetch aggregations:', err);
      }
    };

    fetchAggregations();
  }, []);

  // Fetch events when month or filters change
  useEffect(() => {
    const query = {
      year: currentMonth.getFullYear(),
      month: currentMonth.getMonth() + 1, // JS months are 0-indexed
      view: 'month' as const,
      filters: {
        categories: filters.categories?.length ? filters.categories : undefined,
        locations: filters.locations?.length ? filters.locations : undefined,
      },
    };

    fetchEvents(query);
  }, [currentMonth, filters, fetchEvents]);

  const handleNavigate = useCallback(
    (date: Date, _view: View) => {
      setCurrentMonth(date);
    },
    [setCurrentMonth]
  );

  const handleSelectEvent = useCallback(
    (event: CalendarEvent) => {
      router.push(`/events/${event.id}`);
    },
    [router]
  );

  const handleClearFilters = useCallback(() => {
    setFilters({
      categories: [],
      locations: [],
      availability: 'ALL',
    });
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-red-600 flex-shrink-0" />
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Event Calendar</h1>
                <p className="mt-1 text-xs sm:text-sm text-gray-500">
                  View events in calendar format
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/events">
                <Button
                  variant="outline"
                  className="flex items-center gap-2 text-sm"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Back to Events</span>
                  <span className="sm:hidden">Events</span>
                </Button>
              </Link>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 text-sm"
              >
                <Filter className="w-4 h-4" />
                {showFilters ? 'Hide' : 'Show'} Filters
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
          {/* Sidebar Filters - Hidden on mobile by default */}
          {showFilters && (
            <aside className="w-full lg:w-80 lg:flex-shrink-0">
              <EventFilters
                mode="advanced"
                filters={filters}
                onFiltersChange={setFilters}
                categoryOptions={categoryOptions}
                locationOptions={locationOptions}
                showAvailability={false}
              />
            </aside>
          )}

          {/* Calendar */}
          <main className="flex-1 min-w-0">
            {error && (
              <div className="mb-4 sm:mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800 font-medium text-sm sm:text-base">Failed to load calendar</p>
                <p className="text-red-600 text-xs sm:text-sm mt-1">{error}</p>
              </div>
            )}

            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <div className="min-w-full inline-block align-middle px-4 sm:px-0">
                <EventCalendar
                  events={events}
                  onSelectEvent={handleSelectEvent}
                  onNavigate={handleNavigate}
                  loading={loading}
                  height="calc(100vh - 250px)"
                />
              </div>
            </div>

            {/* Instructions */}
            <div className="mt-8 sm:mt-10 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-blue-900 mb-2">
                How to use the calendar
              </h3>
              <ul className="text-xs sm:text-sm text-blue-800 space-y-1">
                <li>• Click on any event to view details</li>
                <li>• Use the navigation buttons to change months</li>
                <li>• Switch between month, week, day, and agenda views</li>
                <li className="hidden sm:list-item">
                  • Color coding: <span className="text-blue-600 font-medium">Blue</span> =
                  Available, <span className="text-amber-600 font-medium">Amber</span> =
                  Low seats, <span className="text-red-600 font-medium">Red</span> = Full
                </li>
              </ul>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
