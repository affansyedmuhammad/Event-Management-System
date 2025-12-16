/**
 * Events List Page - Enhanced with Search & Calendar Navigation
 * Main page for browsing and discovering events
 * Path: /events
 */

'use client';

import { useState } from 'react';
import { LayoutGrid, List, Plus, Search as SearchIcon, Calendar as CalendarIcon, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { EventCard } from '@/components/events/EventCard';
import { EventFilters } from '@/components/events/EventFilters';
import { Button } from '@/components/ui/Button';
import { useEvents } from '@/hooks/events/useEvents';
import { EventFilter } from '@/types/event.types';

type ViewMode = 'grid' | 'list';

export default function EventsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filters, setFilters] = useState<EventFilter>({});
  const [search, setSearch] = useState('');

  const {
    events: allEvents,
    loading: isLoading,
    error,
    hasMore: hasNextPage,
    fetchMore,
  } = useEvents({ filter: filters });

  const isError = !!error;
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  const fetchNextPage = async () => {
    setIsFetchingNextPage(true);
    await fetchMore();
    setIsFetchingNextPage(false);
  };

  // Filter events by search term
  const filteredEvents = search
    ? allEvents.filter((event) =>
        event.title.toLowerCase().includes(search.toLowerCase()) ||
        event.description.toLowerCase().includes(search.toLowerCase())
      )
    : allEvents;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Discover Events
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-gray-500">
                Find and register for upcoming campus events
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 sm:ml-auto">
              <Link href="/dashboard" className="flex-1 sm:flex-initial">
                <Button variant="outline" className="w-full sm:w-auto flex items-center justify-center gap-2 text-sm">
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Back to Dashboard</span>
                  <span className="sm:hidden">Dashboard</span>
                </Button>
              </Link>
              <Link href="/events/search" className="flex-1 sm:flex-initial">
                <Button variant="outline" className="w-full sm:w-auto flex items-center justify-center gap-2 text-sm">
                  <SearchIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Advanced Search</span>
                  <span className="sm:hidden">Search</span>
                </Button>
              </Link>
              <Link href="/events/calendar" className="flex-1 sm:flex-initial">
                <Button variant="outline" className="w-full sm:w-auto flex items-center justify-center gap-2 text-sm">
                  <CalendarIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Calendar View</span>
                  <span className="sm:hidden">Calendar</span>
                </Button>
              </Link>
              <Link href="/events/new" className="flex-1 sm:flex-initial">
                <Button variant="primary" className="w-full sm:w-auto flex items-center justify-center gap-2 text-sm">
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">Create Event</span>
                  <span className="sm:hidden">Create</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Filters */}
        <EventFilters
          mode="simple"
          onFilterChange={setFilters}
          onSearchChange={setSearch}
          className="mb-4 sm:mb-6"
          showDateRange = {false}
        />

        {/* View Toggle & Results Count */}
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <p className="text-xs sm:text-sm text-gray-600">
            {filteredEvents.length}{' '}
            {filteredEvents.length === 1 ? 'event' : 'events'} found
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#A20B23] text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#A20B23] text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
              aria-label="List view"
            >
              <List className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center items-center py-12 sm:py-20">
            <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-[#A20B23]"></div>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 sm:p-6 text-center">
            <p className="text-red-800 font-medium text-sm sm:text-base">Failed to load events</p>
            <p className="text-red-600 text-xs sm:text-sm mt-2">
              {error instanceof Error ? error.message : 'Unknown error'}
            </p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && filteredEvents.length === 0 && (
          <div className="bg-white rounded-lg p-8 sm:p-12 text-center">
            <div className="max-w-md mx-auto">
              <div className="text-4xl sm:text-6xl mb-4">🔍</div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">
                No events found
              </h3>
              <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                Try adjusting your filters or search criteria
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link href="/events/search" className="w-full sm:w-auto">
                  <Button variant="outline" className="w-full sm:w-auto text-sm">Try Advanced Search</Button>
                </Link>
                <Link href="/events/new" className="w-full sm:w-auto">
                  <Button variant="primary" className="w-full sm:w-auto text-sm">Create an Event</Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Events Grid/List */}
        {!isLoading && !isError && filteredEvents.length > 0 && (
          <>
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6'
                  : 'space-y-4'
              }
            >
              {filteredEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  className={viewMode === 'list' ? 'flex' : ''}
                />
              ))}
            </div>

            {/* Load More Button */}
            {hasNextPage && (
              <div className="mt-6 sm:mt-8 text-center">
                <Button
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto text-sm"
                >
                  {isFetchingNextPage ? 'Loading...' : 'Load More Events'}
                </Button>
              </div>
            )}
          </>
        )}

        {/* Feature Highlights */}
        {!isLoading && filteredEvents.length > 0 && (
          <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 sm:p-6 border border-red-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-red-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <SearchIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  Advanced Search
                </h3>
              </div>
              <p className="text-sm sm:text-base text-gray-700 mb-3 sm:mb-4">
                Use powerful filters and search to find exactly what you're looking for
              </p>
              <Link href="/events/search">
                <Button variant="outline" size="sm" className="text-sm">
                  Try Advanced Search
                </Button>
              </Link>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 sm:p-6 border border-blue-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CalendarIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                  Calendar View
                </h3>
              </div>
              <p className="text-sm sm:text-base text-gray-700 mb-3 sm:mb-4">
                Visualize events in a calendar to plan your schedule better
              </p>
              <Link href="/events/calendar">
                <Button variant="outline" size="sm" className="text-sm">
                  View Calendar
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
