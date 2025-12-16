/**
 * Unified Event Filters Component
 * Supports both simple (dropdown) and advanced (chip) filter modes
 * Consolidates EventFilters and FilterPanel functionality
 */

'use client';

import { useState, useCallback } from 'react';
import { Search, Filter, X, SlidersHorizontal } from 'lucide-react';
import { EventCategory, EventFilter } from '@/types/event.types';
import type { SearchFilters, FilterOption } from '@/types/search.types';

export interface EventFiltersProps {
  // Mode determines the filter style
  mode?: 'simple' | 'advanced';

  // Simple mode props (backward compatible)
  onFilterChange?: (filters: EventFilter) => void;
  onSearchChange?: (search: string) => void;

  // Advanced mode props
  filters?: SearchFilters;
  onFiltersChange?: (filters: SearchFilters) => void;
  categoryOptions?: FilterOption[];
  locationOptions?: FilterOption[];
  showSearch?: boolean;
  showDateRange?: boolean;
  showAvailability?: boolean;

  className?: string;
}

export function EventFilters({
  mode = 'simple',
  onFilterChange,
  onSearchChange,
  filters: advancedFilters,
  onFiltersChange,
  categoryOptions,
  locationOptions,
  showSearch = true,
  showDateRange = true,
  showAvailability = false,
  className = '',
}: EventFiltersProps) {
  // Simple mode state
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Advanced mode uses props directly
  const currentFilters = advancedFilters || {
    categories: [],
    locations: [],
    availability: 'ALL' as const,
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    onSearchChange?.(value);
  };

  // Simple mode handlers
  const handleCategoryChange = (category: EventCategory | '') => {
    setSelectedCategory(category);

    // Convert YYYY-MM-DD to ISO 8601 format (using UTC to avoid timezone issues)
    const startISO = startDate ? `${startDate}T00:00:00.000Z` : undefined;
    const endISO = endDate ? `${endDate}T23:59:59.999Z` : undefined;

    onFilterChange?.({
      category: category || undefined,
      startDateAfter: startISO,
      startDateBefore: endISO,
    });
  };

  const handleDateChange = (start: string, end: string) => {
    setStartDate(start);
    setEndDate(end);

    // Convert YYYY-MM-DD to ISO 8601 format (using UTC to avoid timezone issues)
    const startISO = start ? `${start}T00:00:00.000Z` : undefined;
    const endISO = end ? `${end}T23:59:59.999Z` : undefined;

    console.log('Date filter changed:', {
      originalStart: start,
      originalEnd: end,
      convertedStart: startISO,
      convertedEnd: endISO
    });

    onFilterChange?.({
      category: selectedCategory || undefined,
      startDateAfter: startISO,
      startDateBefore: endISO,
    });
  };

  // Advanced mode handlers
  const handleCategoryToggle = useCallback(
    (category: string) => {
      if (!onFiltersChange) return;

      const currentCategories = currentFilters.categories || [];
      const newCategories = currentCategories.includes(category)
        ? currentCategories.filter((c) => c !== category)
        : [...currentCategories, category];

      onFiltersChange({
        ...currentFilters,
        categories: newCategories,
      });
    },
    [currentFilters, onFiltersChange]
  );

  const handleLocationToggle = useCallback(
    (location: string) => {
      if (!onFiltersChange) return;

      const currentLocations = currentFilters.locations || [];
      const newLocations = currentLocations.includes(location)
        ? currentLocations.filter((l) => l !== location)
        : [...currentLocations, location];

      onFiltersChange({
        ...currentFilters,
        locations: newLocations,
      });
    },
    [currentFilters, onFiltersChange]
  );

  const handleAvailabilityChange = useCallback(
    (availability: 'ALL' | 'AVAILABLE' | 'WAITLIST') => {
      if (!onFiltersChange) return;

      onFiltersChange({
        ...currentFilters,
        availability,
      });
    },
    [currentFilters, onFiltersChange]
  );

  const clearFilters = () => {
    if (mode === 'simple') {
      setSearch('');
      setSelectedCategory('');
      setStartDate('');
      setEndDate('');
      setShowAdvanced(false);
      onSearchChange?.('');
      onFilterChange?.({});
    } else {
      onFiltersChange?.({
        categories: [],
        locations: [],
        availability: 'ALL',
      });
    }
  };

  // Calculate active filters
  const hasActiveFiltersSimple = selectedCategory || startDate || endDate || search;
  const hasActiveFiltersAdvanced =
    (currentFilters.categories?.length ?? 0) > 0 ||
    (currentFilters.locations?.length ?? 0) > 0 ||
    currentFilters.availability !== 'ALL';

  const hasActiveFilters = mode === 'simple' ? hasActiveFiltersSimple : hasActiveFiltersAdvanced;
  const activeFilterCount =
    (currentFilters.categories?.length || 0) +
    (currentFilters.locations?.length || 0) +
    (currentFilters.availability !== 'ALL' ? 1 : 0);

  // Default category options for advanced mode
  const defaultCategoryOptions: FilterOption[] = [
    { value: EventCategory.ACADEMIC, label: 'Academic' },
    { value: EventCategory.SOCIAL, label: 'Social' },
    { value: EventCategory.SPORTS, label: 'Sports' },
    { value: EventCategory.ARTS, label: 'Arts & Culture' },
    { value: EventCategory.TECH, label: 'Technology' },
    { value: EventCategory.CAREER, label: 'Career' },
    { value: EventCategory.OTHER, label: 'Other' },
  ];

  const effectiveCategoryOptions = categoryOptions || defaultCategoryOptions;
  const effectiveLocationOptions = locationOptions || [];

  if (mode === 'advanced') {
    return (
      <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
            {activeFilterCount > 0 && (
              <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-700 rounded-full">
                {activeFilterCount}
              </span>
            )}
          </div>

          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="text-sm text-red-600 hover:text-red-700 font-medium"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Categories */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Categories
          </label>
          <div className="flex flex-wrap gap-2">
            {effectiveCategoryOptions.map((option) => {
              const isSelected = currentFilters.categories?.includes(option.value);
              return (
                <button
                  key={option.value}
                  onClick={() => handleCategoryToggle(option.value)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                    isSelected
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {option.label}
                  {option.count !== undefined && (
                    <span
                      className={`text-xs ${
                        isSelected ? 'text-red-200' : 'text-gray-500'
                      }`}
                    >
                      ({option.count})
                    </span>
                  )}
                  {isSelected && <X className="h-3 w-3" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Locations */}
        {effectiveLocationOptions.length > 0 && (
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Locations
            </label>
            <div className="flex flex-wrap gap-2">
              {effectiveLocationOptions.map((option) => {
                const isSelected = currentFilters.locations?.includes(option.value);
                return (
                  <button
                    key={option.value}
                    onClick={() => handleLocationToggle(option.value)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                      isSelected
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {option.label}
                    {option.count !== undefined && (
                      <span
                        className={`text-xs ${
                          isSelected ? 'text-red-200' : 'text-gray-500'
                        }`}
                      >
                        ({option.count})
                      </span>
                    )}
                    {isSelected && <X className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Availability */}
        {showAvailability && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Availability
            </label>
            <div className="space-y-2">
              {[
                { value: 'ALL' as const, label: 'All Events' },
                { value: 'AVAILABLE' as const, label: 'Available Seats' },
                { value: 'WAITLIST' as const, label: 'Waitlist Only' },
              ].map((option) => (
                <label
                  key={option.value}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="radio"
                    checked={currentFilters.availability === option.value}
                    onChange={() => handleAvailabilityChange(option.value)}
                    className="h-4 w-4 text-red-600 focus:ring-red-500"
                  />
                  <span className="text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Simple mode (original EventFilters)
  return (
    <div className={`bg-white rounded-lg shadow-sm p-4 ${className}`}>
      {/* Search Bar */}
      {showSearch && (
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search events by title..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A20B23] focus:border-transparent outline-none transition-all"
          />
        </div>
      )}

      {/* Quick Filters */}
      <div className="flex flex-wrap gap-3 mb-3">
        {showDateRange && (
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="text-sm font-medium">
              {showAdvanced ? 'Hide Filters' : 'More Filters'}
            </span>
          </button>
        )}

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-2 px-4 py-2 text-[#A20B23] hover:bg-red-50 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
            <span className="text-sm font-medium">Clear All</span>
          </button>
        )}
      </div>

      {/* Advanced Filters */}
      {showAdvanced && showDateRange && (
        <div className="pt-4 border-t border-gray-200 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date From
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleDateChange(e.target.value, endDate)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A20B23] focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date To
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleDateChange(startDate, e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A20B23] focus:border-transparent outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Active Filters Summary */}
      {hasActiveFilters && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex flex-wrap gap-2">
            {search && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-sm">
                Search: {search}
              </span>
            )}
            {selectedCategory && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-sm">
                Category: {selectedCategory}
              </span>
            )}
            {startDate && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-sm">
                From: {new Date(startDate).toLocaleDateString()}
              </span>
            )}
            {endDate && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-sm">
                To: {new Date(endDate).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
