/**
 * Switch Component Tests
 */

import { render, fireEvent } from '@testing-library/react';
import { Switch } from '@/components/ui/Switch';

describe('Switch', () => {
  it('renders unchecked switch by default', () => {
    const { container } = render(<Switch />);
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(input).toBeInTheDocument();
    expect(input.checked).toBe(false);
  });

  it('renders checked switch when checked prop is true', () => {
    const { container } = render(<Switch checked={true} />);
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(input.checked).toBe(true);
  });

  it('calls onCheckedChange when toggled', () => {
    const handleChange = jest.fn();
    const { container } = render(<Switch checked={false} onCheckedChange={handleChange} />);
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;

    fireEvent.click(input);

    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('calls native onChange handler when provided', () => {
    const handleChange = jest.fn();
    const { container } = render(<Switch checked={false} onChange={handleChange} />);
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;

    fireEvent.click(input);

    expect(handleChange).toHaveBeenCalled();
  });

  it('updates when checked prop changes', () => {
    const { container, rerender } = render(<Switch checked={false} />);
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;

    expect(input.checked).toBe(false);

    // Update checked prop
    rerender(<Switch checked={true} />);

    expect(input.checked).toBe(true);
  });

  it('toggles from checked to unchecked', () => {
    const handleChange = jest.fn();
    const { container } = render(<Switch checked={true} onCheckedChange={handleChange} />);
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;

    expect(input.checked).toBe(true);

    fireEvent.click(input);

    expect(handleChange).toHaveBeenCalledWith(false);
  });

  it('applies custom className', () => {
    const { container } = render(<Switch className="custom-class" />);
    const label = container.querySelector('label');
    expect(label?.className).toContain('custom-class');
  });

  it('forwards ref correctly', () => {
    const ref = jest.fn();
    render(<Switch ref={ref} />);
    expect(ref).toHaveBeenCalled();
  });

  it('renders with disabled attribute', () => {
    const { container } = render(<Switch disabled />);
    const input = container.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });
});
