/**
 * Advanced Search Page
 * Week 8 - Event Discovery with Advanced Filters
 * Path: /events/search
 */

'use client';

import React, { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, Calendar as CalendarIcon, X, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { SearchBar } from '@/components/events/SearchBar';
import { EventFilters } from '@/components/events/EventFilters';
import { EventCard } from '@/components/events/EventCard';
import { DateRangePicker } from '@/components/events/DateRangePicker';
import { Button } from '@/components/ui/Button';
import { useEventSearch } from '@/hooks/events/useEventSearch';
import type { FilterOption } from '@/types/search.types';
import { EventCategory, EventStatus } from '@/types/event.types';

export default function SearchPage() {
  const router = useRouter();
  const {
    query,
    setQuery,
    filters,
    setFilters,
    dateRange,
    setDateRange,
    results,
    loading,
    error,
    clearFilters,
  } = useEventSearch();

  const [showFilters, setShowFilters] = React.useState(true);
  const [showMobileFilters, setShowMobileFilters] = React.useState(false);

  const handleEventClick = useCallback(
    (eventId: string) => {
      router.push(`/events/${eventId}`);
    },
    [router]
  );

  // Extract filter options from aggregations
  const categoryOptions: FilterOption[] = React.useMemo(() => {
    if (!results?.aggregations?.categories) {
      return [
        { value: 'ACADEMIC', label: 'Academic' },
        { value: 'SOCIAL', label: 'Social' },
        { value: 'SPORTS', label: 'Sports' },
        { value: 'CAREER', label: 'Career' },
        { value: 'CULTURAL', label: 'Cultural' },
      ];
    }
    return results.aggregations.categories.map((cat) => ({
      value: cat.key,
      label: cat.key,
      count: cat.count,
    }));
  }, [results]);

  const locationOptions: FilterOption[] = React.useMemo(() => {
    if (!results?.aggregations?.locations) {
      return [
        { value: 'Stamp Student Union', label: 'Stamp Student Union' },
        { value: 'McKeldin Library', label: 'McKeldin Library' },
        { value: 'Eppley Recreation Center', label: 'Eppley Recreation Center' },
      ];
    }
    return results.aggregations.locations.map((loc) => ({
      value: loc.key,
      label: loc.key,
      count: loc.count,
    }));
  }, [results]);

  const hasActiveFilters =
    (filters.categories?.length ?? 0) > 0 ||
    (filters.locations?.length ?? 0) > 0 ||
    filters.availability !== 'ALL' ||
    !!dateRange;

  const activeFilterCount =
    (filters.categories?.length || 0) +
    (filters.locations?.length || 0) +
    (filters.availability !== 'ALL' ? 1 : 0) +
    (dateRange ? 1 : 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-20 lg:pb-0">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
            <Search className="w-6 h-6 sm:w-8 sm:h-8 text-red-600 flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 truncate">Search Events</h1>
              <p className="mt-1 text-xs sm:text-sm text-gray-500">
                Find events with advanced search and filters
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="max-w-3xl">
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search by title, description, organizer..."
              loading={loading}
            />
          </div>

          {/* Quick Actions - Desktop Only */}
          <div className="hidden lg:flex items-center gap-3 mt-4">
            <Link href="/events">
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Events
              </Button>
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {showFilters ? 'Hide' : 'Show'} Filters
            </Button>

            <Link href="/events/calendar">
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4" />
                Calendar View
              </Button>
            </Link>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="flex items-center gap-2 text-red-600"
              >
                <X className="w-4 h-4" />
                Clear All Filters
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex gap-6">
          {/* Sidebar Filters - Desktop Only */}
          {showFilters && (
            <aside className="hidden lg:block w-80 flex-shrink-0 space-y-6">
              {/* Date Range Filter */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Date Range</h3>
                <DateRangePicker
                  startDate={dateRange?.start ? new Date(dateRange.start) : undefined}
                  endDate={dateRange?.end ? new Date(dateRange.end) : undefined}
                  onChange={(start, end) => {
                    if (start && end) {
                      setDateRange({
                        start: start.toISOString(),
                        end: end.toISOString(),
                      });
                    } else {
                      setDateRange(undefined);
                    }
                  }}
                />
              </div>

              {/* Category and Location Filters */}
              <EventFilters
                mode="advanced"
                filters={filters}
                onFiltersChange={setFilters}
                categoryOptions={categoryOptions}
                locationOptions={locationOptions}
                showAvailability={true}
              />
            </aside>
          )}

          {/* Search Results */}
          <main className="flex-1 min-w-0">
            {/* Results Header */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div>
                <p className="text-xs sm:text-sm text-gray-600">
                  {loading ? (
                    'Searching...'
                  ) : results ? (
                    <>
                      <span className="font-semibold text-gray-900">{results.total}</span>{' '}
                      {results.total === 1 ? 'event' : 'events'} found
                      {results.took > 0 && (
                        <span className="ml-2 text-gray-500 hidden sm:inline">
                          ({results.took}ms)
                        </span>
                      )}
                    </>
                  ) : (
                    'Enter a search query or adjust filters'
                  )}
                </p>
              </div>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="flex lg:hidden items-center gap-2 text-red-600 text-xs"
                >
                  <X className="w-3 h-3" />
                  Clear
                </Button>
              )}
            </div>

            {/* Error State */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 sm:p-6 text-center mb-4 sm:mb-6">
                <p className="text-red-800 font-medium text-sm sm:text-base">Search failed</p>
                <p className="text-red-600 text-xs sm:text-sm mt-2">{error}</p>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="flex justify-center items-center py-12 sm:py-20">
                <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-red-600"></div>
              </div>
            )}

            {/* Empty State */}
            {!loading && !error && results && results.items.length === 0 && (
              <div className="bg-white rounded-lg p-8 sm:p-12 text-center">
                <div className="max-w-md mx-auto">
                  <Search className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                    No events found
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                    Try adjusting your search query or filters to find more events
                  </p>
                  <Button variant="outline" onClick={clearFilters} className="text-sm">
                    Clear Filters
                  </Button>
                </div>
              </div>
            )}

            {/* Results Grid */}
            {!loading && !error && results && results.items.length > 0 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                  {results.items.map((event) => (
                    <div key={event.id} onClick={() => handleEventClick(event.id)}>
                      <EventCard
                        event={{
                          id: event.id,
                          title: event.title,
                          description: event.description,
                          startDateTime: event.startDateTime,
                          endDateTime: event.endDateTime,
                          location: {
                            name: event.location.name,
                            building: event.location.building,
                            room: event.location.room,
                            address: event.location.address,
                          },
                          category: event.category as EventCategory,
                          capacity: event.capacity,
                          registeredCount: event.registeredCount,
                          status: event.status as EventStatus,
                          imageUrl: event.imageUrl,
                          waitlistCount:0,
                          organizerId:"",
                          tags:[],
                          createdAt:"",
                          updatedAt:""
                        }}
                      />
                    </div>
                  ))}
                </div>

                {/* Load More */}
                {results.nextToken && (
                  <div className="text-center pt-6">
                    <Button variant="outline" size="lg" className="text-sm">
                      Load More Events
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Search Tips */}
            {!loading && !results && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-6">
                <h3 className="text-sm font-medium text-blue-900 mb-3">Search Tips</h3>
                <ul className="text-xs sm:text-sm text-blue-800 space-y-2">
                  <li>• Use specific keywords like "robotics workshop" or "career fair"</li>
                  <li>• Filter by category to narrow down results</li>
                  <li>• Use date range to find events in specific time periods</li>
                  <li>• Check availability filter to see only events with open seats</li>
                </ul>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filter Modal */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowMobileFilters(false)}
          />
          
          {/* Modal */}
          <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto animate-slide-up">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-gray-600" />
                <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
                {activeFilterCount > 0 && (
                  <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-700 rounded-full">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                onClick={() => setShowMobileFilters(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-6">
              {/* Date Range Filter */}
              <div className="bg-white rounded-lg border border-gray-200 p-4">
                <h3 className="text-base font-semibold text-gray-900 mb-4">Date Range</h3>
                <DateRangePicker
                  startDate={dateRange?.start ? new Date(dateRange.start) : undefined}
                  endDate={dateRange?.end ? new Date(dateRange.end) : undefined}
                  onChange={(start, end) => {
                    if (start && end) {
                      setDateRange({
                        start: start.toISOString(),
                        end: end.toISOString(),
                      });
                    } else {
                      setDateRange(undefined);
                    }
                  }}
                />
              </div>

              {/* Category and Location Filters */}
              <EventFilters
                mode="advanced"
                filters={filters}
                onFiltersChange={setFilters}
                categoryOptions={categoryOptions}
                locationOptions={locationOptions}
                showAvailability={true}
              />
            </div>

            {/* Footer Actions */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-3 flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  clearFilters();
                  setShowMobileFilters(false);
                }}
                className="flex-1"
              >
                Clear All
              </Button>
              <Button
                variant="primary"
                onClick={() => setShowMobileFilters(false)}
                className="flex-1"
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Menu - Mobile Only */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3 flex gap-3 lg:hidden z-40 shadow-lg">
        <Link href="/events" className="flex-1">
          <Button variant="outline" className="w-full flex items-center justify-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Events
          </Button>
        </Link>
        <Button
          variant="outline"
          onClick={() => setShowMobileFilters(true)}
          className="flex-1 flex items-center justify-center gap-2"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 text-xs font-medium bg-red-100 text-red-700 rounded-full">
              {activeFilterCount}
            </span>
          )}
        </Button>
        <Link href="/events/calendar" className="flex-1">
          <Button variant="outline" className="w-full flex items-center justify-center gap-2">
            <CalendarIcon className="w-4 h-4" />
            Calendar
          </Button>
        </Link>
      </div>

      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
