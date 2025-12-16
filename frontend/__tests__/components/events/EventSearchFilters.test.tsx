/**
 * Event Search and Filter Components Tests
 * Tests for SearchBar, DateRangePicker, EventFilters components
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SearchBar } from '@/components/events/SearchBar';
import { DateRangePicker } from '@/components/events/DateRangePicker';
import { EventFilters } from '@/components/events/EventFilters';

describe('SearchBar', () => {
  const mockOnChange = jest.fn();
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with default placeholder', () => {
    render(<SearchBar value="" onChange={mockOnChange} />);
    expect(screen.getByPlaceholderText('Search events...')).toBeInTheDocument();
  });

  it('renders with custom placeholder', () => {
    render(<SearchBar value="" onChange={mockOnChange} placeholder="Find events" />);
    expect(screen.getByPlaceholderText('Find events')).toBeInTheDocument();
  });

  it('displays the current value', () => {
    render(<SearchBar value="test query" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('Search events...') as HTMLInputElement;
    expect(input.value).toBe('test query');
  });

  it('calls onChange when input changes', () => {
    render(<SearchBar value="" onChange={mockOnChange} />);
    const input = screen.getByPlaceholderText('Search events...');

    fireEvent.change(input, { target: { value: 'new search' } });

    expect(mockOnChange).toHaveBeenCalledWith('new search');
  });

  it('shows clear button when value is present', () => {
    render(<SearchBar value="test" onChange={mockOnChange} />);
    expect(screen.getByLabelText('Clear search')).toBeInTheDocument();
  });

  it('does not show clear button when value is empty', () => {
    render(<SearchBar value="" onChange={mockOnChange} />);
    expect(screen.queryByLabelText('Clear search')).not.toBeInTheDocument();
  });

  it('clears input when clear button is clicked', () => {
    render(<SearchBar value="test" onChange={mockOnChange} />);
    const clearButton = screen.getByLabelText('Clear search');

    fireEvent.click(clearButton);

    expect(mockOnChange).toHaveBeenCalledWith('');
  });

  it('shows loading spinner when loading is true', () => {
    const { container } = render(<SearchBar value="test" onChange={mockOnChange} loading={true} />);
    const spinner = container.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('does not show clear button when loading', () => {
    render(<SearchBar value="test" onChange={mockOnChange} loading={true} />);
    expect(screen.queryByLabelText('Clear search')).not.toBeInTheDocument();
  });

  it('calls onSubmit when form is submitted', () => {
    render(<SearchBar value="test" onChange={mockOnChange} onSubmit={mockOnSubmit} />);
    const form = screen.getByPlaceholderText('Search events...').closest('form');

    fireEvent.submit(form!);

    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('shows suggestions when value is not empty', () => {
    const suggestions = ['Event 1', 'Event 2', 'Event 3'];
    render(<SearchBar value="test" onChange={mockOnChange} suggestions={suggestions} />);

    const input = screen.getByPlaceholderText('Search events...');
    fireEvent.focus(input);

    expect(screen.getByText('Event 1')).toBeInTheDocument();
    expect(screen.getByText('Event 2')).toBeInTheDocument();
    expect(screen.getByText('Event 3')).toBeInTheDocument();
  });

  it('does not show suggestions when value is empty', () => {
    const suggestions = ['Event 1', 'Event 2'];
    render(<SearchBar value="" onChange={mockOnChange} suggestions={suggestions} />);

    expect(screen.queryByText('Event 1')).not.toBeInTheDocument();
  });

  it('hides suggestions when input loses focus', async () => {
    const suggestions = ['Event 1', 'Event 2'];
    render(<SearchBar value="test" onChange={mockOnChange} suggestions={suggestions} />);

    const input = screen.getByPlaceholderText('Search events...');
    fireEvent.focus(input);

    expect(screen.getByText('Event 1')).toBeInTheDocument();

    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.queryByText('Event 1')).not.toBeInTheDocument();
    }, { timeout: 300 });
  });

  it('calls onChange and onSubmit when suggestion is clicked', () => {
    const suggestions = ['Event 1', 'Event 2'];
    render(<SearchBar value="test" onChange={mockOnChange} onSubmit={mockOnSubmit} suggestions={suggestions} />);

    const input = screen.getByPlaceholderText('Search events...');
    fireEvent.focus(input);

    const suggestion = screen.getByText('Event 1');
    fireEvent.click(suggestion);

    expect(mockOnChange).toHaveBeenCalledWith('Event 1');
    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('hides suggestions on form submit', () => {
    const suggestions = ['Event 1'];
    render(<SearchBar value="test" onChange={mockOnChange} onSubmit={mockOnSubmit} suggestions={suggestions} />);

    const input = screen.getByPlaceholderText('Search events...');
    fireEvent.focus(input);

    expect(screen.getByText('Event 1')).toBeInTheDocument();

    const form = input.closest('form');
    fireEvent.submit(form!);

    expect(screen.queryByText('Event 1')).not.toBeInTheDocument();
  });
});

describe('DateRangePicker', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders date range picker with labels', () => {
    render(<DateRangePicker onChange={mockOnChange} />);
    expect(screen.getByText('Date Range')).toBeInTheDocument();
    expect(screen.getByText('Start Date')).toBeInTheDocument();
    expect(screen.getByText('End Date')).toBeInTheDocument();
  });

  it('renders quick select buttons', () => {
    render(<DateRangePicker onChange={mockOnChange} />);
    expect(screen.getByText('Next 7 days')).toBeInTheDocument();
    expect(screen.getByText('Next 30 days')).toBeInTheDocument();
    expect(screen.getByText('Next 3 months')).toBeInTheDocument();
  });

  it('calls onChange when start date changes', () => {
    const { container } = render(<DateRangePicker onChange={mockOnChange} />);
    const inputs = container.querySelectorAll('input[type="date"]');
    const startInput = inputs[0] as HTMLInputElement;

    fireEvent.change(startInput, { target: { value: '2099-01-15' } });

    expect(mockOnChange).toHaveBeenCalledWith(expect.any(Date), undefined);
  });

  it('calls onChange when end date changes', () => {
    const startDate = new Date('2099-01-01');
    const { container } = render(<DateRangePicker startDate={startDate} onChange={mockOnChange} />);
    const inputs = container.querySelectorAll('input[type="date"]');
    const endInput = inputs[1] as HTMLInputElement;

    fireEvent.change(endInput, { target: { value: '2099-01-31' } });

    expect(mockOnChange).toHaveBeenCalledWith(startDate, expect.any(Date));
  });

  it('disables end date input when start date is not selected', () => {
    const { container } = render(<DateRangePicker onChange={mockOnChange} />);
    const inputs = container.querySelectorAll('input[type="date"]');
    const endInput = inputs[1] as HTMLInputElement;

    expect(endInput).toBeDisabled();
  });

  it('enables end date input when start date is selected', () => {
    const startDate = new Date('2099-01-01');
    const { container } = render(<DateRangePicker startDate={startDate} onChange={mockOnChange} />);
    const inputs = container.querySelectorAll('input[type="date"]');
    const endInput = inputs[1] as HTMLInputElement;

    expect(endInput).not.toBeDisabled();
  });

  it('shows clear button when dates are selected', () => {
    const startDate = new Date('2099-01-01');
    const endDate = new Date('2099-01-31');
    render(<DateRangePicker startDate={startDate} endDate={endDate} onChange={mockOnChange} />);

    expect(screen.getByText('Clear')).toBeInTheDocument();
  });

  it('clears dates when clear button is clicked', () => {
    const startDate = new Date('2099-01-01');
    render(<DateRangePicker startDate={startDate} onChange={mockOnChange} />);

    const clearButton = screen.getByText('Clear');
    fireEvent.click(clearButton);

    expect(mockOnChange).toHaveBeenCalledWith(undefined, undefined);
  });

  it('handles quick select for 7 days', () => {
    render(<DateRangePicker onChange={mockOnChange} />);
    const quickButton = screen.getByText('Next 7 days');

    fireEvent.click(quickButton);

    expect(mockOnChange).toHaveBeenCalledWith(expect.any(Date), expect.any(Date));

    const [start, end] = mockOnChange.mock.calls[0];
    const daysDiff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    expect(daysDiff).toBe(7);
  });

  it('handles quick select for 30 days', () => {
    render(<DateRangePicker onChange={mockOnChange} />);
    const quickButton = screen.getByText('Next 30 days');

    fireEvent.click(quickButton);

    const [start, end] = mockOnChange.mock.calls[0];
    const daysDiff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    expect(daysDiff).toBe(30);
  });

  it('handles quick select for 90 days', () => {
    render(<DateRangePicker onChange={mockOnChange} />);
    const quickButton = screen.getByText('Next 3 months');

    fireEvent.click(quickButton);

    const [start, end] = mockOnChange.mock.calls[0];
    const daysDiff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    expect(daysDiff).toBe(90);
  });

  it('displays selected date range', () => {
    const startDate = new Date('2099-01-01');
    const endDate = new Date('2099-01-31');
    const { container } = render(<DateRangePicker startDate={startDate} endDate={endDate} onChange={mockOnChange} />);

    // Check that the selected range display element is present
    const rangeDisplay = container.querySelector('.bg-gray-50');
    expect(rangeDisplay).toBeInTheDocument();
    expect(rangeDisplay).toHaveTextContent('Selected:');
  });
});

describe('EventFilters', () => {
  const mockOnFilterChange = jest.fn();
  const mockOnSearchChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders search input when showSearch is true', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} showSearch={true} />);
    expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument();
  });

  it('does not render search when showSearch is false', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} showSearch={false} />);
    expect(screen.queryByPlaceholderText(/search/i)).not.toBeInTheDocument();
  });

  it('calls onSearchChange when search input changes', () => {
    render(<EventFilters onSearchChange={mockOnSearchChange} />);
    const searchInput = screen.getByPlaceholderText(/search/i);

    fireEvent.change(searchInput, { target: { value: 'test search' } });

    expect(mockOnSearchChange).toHaveBeenCalledWith('test search');
  });

  it('renders in advanced mode when specified', () => {
    const filters = { categories: [], locations: [], availability: 'ALL' as const };
    render(
      <EventFilters
        mode="advanced"
        filters={filters}
        onFiltersChange={jest.fn()}
      />
    );
    expect(screen.getByText('Filters')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <EventFilters className="custom-class" onFilterChange={jest.fn()} />
    );
    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('renders more filters button when showDateRange is true', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} showDateRange={true} />);
    expect(screen.getByText('More Filters')).toBeInTheDocument();
  });

  it('does not render more filters button when showDateRange is false', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} showDateRange={false} />);
    expect(screen.queryByText('More Filters')).not.toBeInTheDocument();
  });

  it('shows date inputs when more filters button is clicked', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} showDateRange={true} />);

    const moreFiltersButton = screen.getByText('More Filters');
    fireEvent.click(moreFiltersButton);

    expect(screen.getByText('Start Date From')).toBeInTheDocument();
    expect(screen.getByText('Start Date To')).toBeInTheDocument();
  });

  it('hides date inputs when hide filters button is clicked', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} showDateRange={true} />);

    // Open filters
    const moreFiltersButton = screen.getByText('More Filters');
    fireEvent.click(moreFiltersButton);

    // Verify they're shown
    expect(screen.getByText('Start Date From')).toBeInTheDocument();

    // Click again to hide
    const hideFiltersButton = screen.getByText('Hide Filters');
    fireEvent.click(hideFiltersButton);

    // Verify they're hidden
    expect(screen.queryByText('Start Date From')).not.toBeInTheDocument();
  });

  it('shows clear all button when filters are active', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} onSearchChange={mockOnSearchChange} showDateRange={true} />);

    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: 'test' } });

    expect(screen.getByText('Clear All')).toBeInTheDocument();
  });

  it('clears all filters when clear all is clicked', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} onSearchChange={mockOnSearchChange} showDateRange={true} />);

    const searchInput = screen.getByPlaceholderText(/search/i);
    fireEvent.change(searchInput, { target: { value: 'test' } });

    const clearAllButton = screen.getByText('Clear All');
    fireEvent.click(clearAllButton);

    expect(mockOnSearchChange).toHaveBeenCalledWith('');
    expect(mockOnFilterChange).toHaveBeenCalledWith({});
  });

  it('handles date changes in simple mode', () => {
    render(<EventFilters onFilterChange={mockOnFilterChange} showDateRange={true} />);

    // Open advanced filters
    const moreFiltersButton = screen.getByText('More Filters');
    fireEvent.click(moreFiltersButton);

    // Change dates
    const dateInputs = document.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2099-01-01' } });
    fireEvent.change(dateInputs[1], { target: { value: '2099-01-31' } });

    expect(mockOnFilterChange).toHaveBeenCalled();
  });

  it('handles advanced mode category toggle', () => {
    const mockOnFiltersChange = jest.fn();
    const filters = { categories: [], locations: [], availability: 'ALL' as const };

    render(
      <EventFilters
        mode="advanced"
        filters={filters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    // Click a category button
    const academicButton = screen.getByText('Academic');
    fireEvent.click(academicButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      categories: ['ACADEMIC'],
      locations: [],
      availability: 'ALL',
    });
  });

  it('handles advanced mode category deselection', () => {
    const mockOnFiltersChange = jest.fn();
    const filters = { categories: ['ACADEMIC'], locations: [], availability: 'ALL' as const };

    render(
      <EventFilters
        mode="advanced"
        filters={filters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    // Click to deselect
    const academicButton = screen.getByText('Academic');
    fireEvent.click(academicButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      categories: [],
      locations: [],
      availability: 'ALL',
    });
  });

  it('handles advanced mode location toggle', () => {
    const mockOnFiltersChange = jest.fn();
    const filters = { categories: [], locations: [], availability: 'ALL' as const };
    const locationOptions = [{ value: 'Building A', label: 'Building A', count: 5 }];

    render(
      <EventFilters
        mode="advanced"
        filters={filters}
        onFiltersChange={mockOnFiltersChange}
        locationOptions={locationOptions}
      />
    );

    // Click location
    const locationButton = screen.getByText('Building A');
    fireEvent.click(locationButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      categories: [],
      locations: ['Building A'],
      availability: 'ALL',
    });
  });

  it('handles advanced mode availability change', () => {
    const mockOnFiltersChange = jest.fn();
    const filters = { categories: [], locations: [], availability: 'ALL' as const };

    render(
      <EventFilters
        mode="advanced"
        filters={filters}
        onFiltersChange={mockOnFiltersChange}
        showAvailability={true}
      />
    );

    // Click available seats radio
    const availableRadio = screen.getByLabelText('Available Seats');
    fireEvent.click(availableRadio);

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      categories: [],
      locations: [],
      availability: 'AVAILABLE',
    });
  });

  it('clears advanced mode filters', () => {
    const mockOnFiltersChange = jest.fn();
    const filters = { categories: ['ACADEMIC'], locations: ['Building A'], availability: 'AVAILABLE' as const };

    render(
      <EventFilters
        mode="advanced"
        filters={filters}
        onFiltersChange={mockOnFiltersChange}
      />
    );

    const clearButton = screen.getByText('Clear all');
    fireEvent.click(clearButton);

    expect(mockOnFiltersChange).toHaveBeenCalledWith({
      categories: [],
      locations: [],
      availability: 'ALL',
    });
  });

  it('shows active filter count in advanced mode', () => {
    const filters = { categories: ['ACADEMIC', 'TECH'], locations: ['Building A'], availability: 'AVAILABLE' as const };

    render(
      <EventFilters
        mode="advanced"
        filters={filters}
        onFiltersChange={jest.fn()}
      />
    );

    // Should show 4 active filters (2 categories + 1 location + 1 availability)
    expect(screen.getByText('4')).toBeInTheDocument();
  });
});
