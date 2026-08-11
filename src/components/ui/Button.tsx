import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'btn-primary-gradient font-semibold transition-all duration-200 active:scale-[0.97]',
  secondary:
    'bg-[var(--app-surface-elevated)] text-[var(--app-text)] border border-[var(--app-border-strong)] ' +
    'hover:bg-[var(--app-surface-raised)] hover:border-[var(--brand)]/30 transition-all duration-200',
  ghost:
    'bg-transparent text-[var(--app-text-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] transition-all duration-200',
  destructive:
    'bg-red-500/10 text-[#f87171] border border-red-500/20 hover:bg-red-500/20 transition-all duration-200',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm:   'px-3 py-1.5 text-[12px] rounded-lg',
  md:   'px-4 py-2 text-[13px] rounded-xl',
  lg:   'px-5 py-2.5 text-[13px] rounded-xl',
  icon: 'p-2 rounded-xl aspect-square',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading, children, className, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-semibold cursor-pointer select-none',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <span className="inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            {children}
          </>
        ) : children}
      </button>
    );
  }
);

Button.displayName = 'Button';
