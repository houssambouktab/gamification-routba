import { cn } from '../../lib/utils';

type BadgeVariant = 'primary' | 'secondary' | 'tertiary' | 'success' | 'warning' | 'error' | 'muted' | 'outline';
type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  primary:   'badge-brand',
  secondary: 'badge-violet',
  tertiary:  'badge-amber',
  success:   'badge-success',
  warning:   'badge-amber',
  error:     'badge-error',
  muted:     'badge-muted',
  outline:   'bg-transparent text-[var(--app-text)] border border-[var(--app-border-strong)]',
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'text-[9px] px-1.5 py-0.5 font-semibold tracking-[0.06em]',
  md: 'text-[10px] px-2 py-0.5 font-semibold tracking-[0.04em]',
};

export function Badge({ variant = 'muted', size = 'md', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full uppercase',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {children}
    </span>
  );
}
