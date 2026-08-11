import { cn } from '../../lib/utils';

type CardVariant = 'default' | 'elevated' | 'recessed' | 'glass';

interface CardProps {
  variant?: CardVariant;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const variantClasses: Record<CardVariant, string> = {
  default:  'bg-[var(--app-surface)] border border-[var(--app-border)]',
  elevated: 'bg-[var(--app-surface-elevated)] border border-[var(--app-border)]',
  recessed: 'bg-[var(--app-surface-overlay)] border border-[var(--app-border)]',
  glass:    'glass border border-[var(--app-border-strong)]',
};

const paddingClasses = {
  none: '',
  sm:   'p-3',
  md:   'p-5',
  lg:   'p-6',
};

export function Card({ variant = 'default', children, className, onClick, padding = 'md' }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-[14px] shadow-[var(--card-shadow)] transition-all duration-200',
        variantClasses[variant],
        paddingClasses[padding],
        onClick && 'cursor-pointer hover:shadow-[var(--card-shadow-lg)] hover:border-[var(--app-border-strong)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('mb-4', className)}>{children}</div>;
}

export function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h3 className={cn('text-[12px] font-semibold text-[var(--app-text)] tracking-[0.06em] uppercase', className)}>
      {children}
    </h3>
  );
}

export function CardSubtitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('text-[11px] text-[var(--app-text-muted)] mt-0.5', className)}>
      {children}
    </p>
  );
}
