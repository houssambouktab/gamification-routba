import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="section-label">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--app-text-muted)]">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full bg-[var(--app-surface-elevated)] text-[var(--app-text)]',
              'placeholder-[var(--app-text-muted)] rounded-xl',
              'py-2.5 text-[13px] transition-all duration-200 outline-none',
              'border',
              error
                ? 'border-[#f87171]/50 focus:border-[#f87171]/70 focus:shadow-[0_0_0_3px_rgba(248,113,113,0.1)]'
                : 'border-[var(--app-border)] focus:border-[rgba(76,215,246,0.45)] focus:shadow-[0_0_0_3px_rgba(76,215,246,0.08)]',
              leftIcon ? 'pl-9 pr-3' : 'px-3.5',
              rightIcon ? 'pr-9' : '',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--app-text-muted)]">
              {rightIcon}
            </span>
          )}
        </div>
        {error && <p className="text-[11px] text-[#f87171]">{error}</p>}
        {hint && !error && <p className="text-[11px] text-[var(--app-text-muted)]">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="section-label">{label}</label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={cn(
            'w-full bg-[var(--app-surface-elevated)] text-[var(--app-text)]',
            'placeholder-[var(--app-text-muted)] rounded-xl',
            'px-3.5 py-2.5 text-[13px] transition-all duration-200 outline-none resize-none',
            'border',
            error
              ? 'border-[#f87171]/50 focus:border-[#f87171]/70'
              : 'border-[var(--app-border)] focus:border-[rgba(76,215,246,0.45)] focus:shadow-[0_0_0_3px_rgba(76,215,246,0.08)]',
            className
          )}
          {...props}
        />
        {error && <p className="text-[11px] text-[#f87171]">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="section-label">{label}</label>
        )}
        <select
          ref={ref}
          id={inputId}
          className={cn(
            'w-full bg-[var(--app-surface-elevated)] text-[var(--app-text)] rounded-xl',
            'px-3.5 py-2.5 text-[13px] transition-all duration-200 outline-none',
            'border',
            error
              ? 'border-[#f87171]/50'
              : 'border-[var(--app-border)] focus:border-[rgba(76,215,246,0.45)] focus:shadow-[0_0_0_3px_rgba(76,215,246,0.08)]',
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[var(--app-select-option)]">
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="text-[11px] text-[#f87171]">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';
