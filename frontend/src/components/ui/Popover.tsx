/**
 * Popover Component
 * Based on shadcn/ui Popover component using native details/summary
 */

'use client';

import * as React from 'react';

interface PopoverProps {
  children: React.ReactNode;
}

interface PopoverTriggerProps {
  children: React.ReactNode;
  asChild?: boolean;
}

interface PopoverContentProps extends React.HTMLAttributes<HTMLDivElement> {
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
}

const PopoverContext = React.createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
}>({
  open: false,
  setOpen: () => {},
});

const Popover: React.FC<PopoverProps> = ({ children }) => {
  const [open, setOpen] = React.useState(false);

  return (
    <PopoverContext.Provider value={{ open, setOpen }}>
      <div className="relative">{children}</div>
    </PopoverContext.Provider>
  );
};

const PopoverTrigger = React.forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  ({ children, asChild, ...props }, ref) => {
    const { open, setOpen } = React.useContext(PopoverContext);

    if (asChild) {
      // Type guard: ensure children is a single React element
      if (!React.isValidElement(children)) {
        console.warn('PopoverTrigger: asChild requires a single React element as children');
        return null;
      }

      // Now TypeScript knows children is ReactElement
      // Extract and type the child element properly
      const childElement = children as React.ReactElement<
        React.HTMLAttributes<HTMLElement> & {
          onClick?: (e: React.MouseEvent) => void;
        }
      >;

      return React.cloneElement(childElement, {
        ...props,
        'aria-expanded': open,
        onClick: (e: React.MouseEvent) => {
          setOpen(!open);
          // Now TypeScript knows childElement.props.onClick exists
          childElement.props.onClick?.(e);
        },
      });
    }

    // Default: render as button
    return (
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        {...props}
      >
        {children}
      </button>
    );
  }
);

PopoverTrigger.displayName = 'PopoverTrigger';

const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(
  ({ className = '', align = 'center', sideOffset = 4, children, ...props }, _ref) => {
    const { open, setOpen } = React.useContext(PopoverContext);

    // Click outside to close
    const contentRef = React.useRef<HTMLDivElement>(null);
    
    React.useEffect(() => {
      if (!open) return;

      const handleClickOutside = (event: MouseEvent) => {
        if (contentRef.current && !contentRef.current.contains(event.target as Node)) {
          setOpen(false);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open, setOpen]);

    if (!open) return null;

    const alignClasses = {
      start: 'left-0',
      center: 'left-1/2 -translate-x-1/2',
      end: 'right-0',
    };

    return (
      <div
        ref={contentRef}
        className={`absolute z-50 ${alignClasses[align]} mt-${sideOffset} rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none animate-in fade-in-0 zoom-in-95 ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

PopoverContent.displayName = 'PopoverContent';

export { Popover, PopoverTrigger, PopoverContent };
