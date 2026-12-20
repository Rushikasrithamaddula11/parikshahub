import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, hint, error, options, placeholder, id, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const errorId = error ? `${selectId}-error` : undefined;
    const hintId = hint ? `${selectId}-hint` : undefined;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-[13px] font-medium text-navy-700"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            aria-describedby={errorId ?? hintId}
            style={{ appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none' }}
            className={cn(
              'w-full h-10 appearance-none rounded-lg border bg-white pl-3 pr-9 text-sm text-navy',
              'transition-colors duration-150',
              'focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand',
              'disabled:bg-surface-muted disabled:text-slate-400 disabled:cursor-not-allowed',
              error
                ? 'border-danger focus:border-danger focus:ring-danger/20'
                : 'border-surface-border hover:border-slate-300',
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-500"
            aria-hidden="true"
          />
        </div>
        {error ? (
          <p id={errorId} className="text-xs font-medium text-danger" role="alert">
            {error}
          </p>
        ) : (
          hint && (
            <p id={hintId} className="text-xs text-navy-500">
              {hint}
            </p>
          )
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
