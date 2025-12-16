/**
 * Date Range Picker Component
 * TEMS - Terrapin Events Management System
 * 
 * Allows users to select predefined date ranges or custom ranges
 * for filtering dashboard metrics and charts.
 */

'use client';

import React, { useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { subDays, format, startOfDay, endOfDay } from 'date-fns';

export type DateRangePreset = '7d' | '30d' | '90d' | 'all' | 'custom';

export interface DateRange {
  start: Date;
  end: Date;
  preset: DateRangePreset;
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}

const PRESET_OPTIONS = [
  { value: '7d' as const, label: 'Last 7 Days' },
  { value: '30d' as const, label: 'Last 30 Days' },
  { value: '90d' as const, label: 'Last 90 Days' },
  { value: 'all' as const, label: 'All Time' },
  { value: 'custom' as const, label: 'Custom Range' },
];

export function DateRangePicker({
  value,
  onChange,
  className = '',
}: DateRangePickerProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const handlePresetSelect = (preset: DateRangePreset) => {
    if (preset === 'custom') {
      setShowCustomPicker(true);
      setShowDropdown(false);
      return;
    }

    setShowCustomPicker(false);
    const end = endOfDay(new Date());
    let start: Date;

    switch (preset) {
      case '7d':
        start = startOfDay(subDays(end, 7));
        break;
      case '30d':
        start = startOfDay(subDays(end, 30));
        break;
      case '90d':
        start = startOfDay(subDays(end, 90));
        break;
      case 'all':
        // Set to a date far in the past (e.g., 2 years ago)
        start = startOfDay(subDays(end, 730));
        break;
      default:
        start = startOfDay(subDays(end, 30));
    }

    onChange({ start, end, preset });
    setShowDropdown(false);
  };

  const handleCustomApply = () => {
    if (!customStart || !customEnd) {
      return;
    }

    const start = startOfDay(new Date(customStart));
    const end = endOfDay(new Date(customEnd));

    if (start > end) {
      alert('Start date must be before end date');
      return;
    }

    onChange({ start, end, preset: 'custom' });
    setShowCustomPicker(false);
  };

  const getSelectedLabel = () => {
    const option = PRESET_OPTIONS.find((opt) => opt.value === value.preset);
    if (option && option.value !== 'custom') {
      return option.label;
    }
    if (value.preset === 'custom') {
      return `${format(value.start, 'MMM dd')} - ${format(value.end, 'MMM dd')}`;
    }
    return 'Select Range';
  };

  return (
    <div className={`relative ${className}`}>
      {/* Main Trigger Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
      >
        <Calendar className="w-4 h-4" />
        <span>{getSelectedLabel()}</span>
        <ChevronDown className="w-4 h-4" />
      </button>

      {/* Dropdown Menu */}
      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
            <div className="py-1">
              {PRESET_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handlePresetSelect(option.value)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                    value.preset === option.value
                      ? 'bg-purple-50 text-purple-700 font-medium'
                      : 'text-gray-700'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Custom Date Picker Modal */}
      {showCustomPicker && (
        <>
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-30 flex items-center justify-center"
            onClick={() => setShowCustomPicker(false)}
          >
            <div
              className="bg-white rounded-lg shadow-xl p-6 w-96 max-w-full mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Calendar className="w-5 h-5 mr-2" />
                Custom Date Range
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    max={customEnd || format(new Date(), 'yyyy-MM-dd')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    min={customStart}
                    max={format(new Date(), 'yyyy-MM-dd')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setShowCustomPicker(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCustomApply}
                  disabled={!customStart || !customEnd}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Helper function to get date range from preset
 * Can be used by other components
 */
export function getDateRangeFromPreset(preset: DateRangePreset): DateRange {
  const end = endOfDay(new Date());
  let start: Date;

  switch (preset) {
    case '7d':
      start = startOfDay(subDays(end, 7));
      break;
    case '30d':
      start = startOfDay(subDays(end, 30));
      break;
    case '90d':
      start = startOfDay(subDays(end, 90));
      break;
    case 'all':
      start = startOfDay(subDays(end, 730));
      break;
    default:
      start = startOfDay(subDays(end, 30));
  }

  return { start, end, preset };
}
