import { cn } from '../../lib/utils';

interface ProgressBarProps {
  value: number;      // 0–max
  max?: number;
  label?: string;
  showLabel?: boolean;
  variant?: 'cyan' | 'violet' | 'amber';
  size?: 'xs' | 'sm' | 'md';
  shimmer?: boolean;
  className?: string;
}

const variantClasses = {
  cyan:   'bg-gradient-to-r from-[#4cd7f6] to-[#0891b2]',
  violet: 'bg-gradient-to-r from-[#c4b5fd] to-[#7c3aed]',
  amber:  'bg-gradient-to-r from-[#fbbf24] to-[#d97706]',
};

const sizeClasses = {
  xs: 'h-[3px]',
  sm: 'h-[4px]',
  md: 'h-[6px]',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  showLabel = false,
  variant = 'cyan',
  size = 'sm',
  shimmer = true,
  className,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={cn('w-full', className)}>
      {(label || showLabel) && (
        <div className="flex justify-between mb-1.5">
          {label && <span className="section-label">{label}</span>}
          {showLabel && (
            <span className="text-[10px] font-semibold" style={{ color: variant === 'cyan' ? '#4cd7f6' : variant === 'violet' ? '#c4b5fd' : '#fbbf24' }}>
              {Math.round(pct)}%
            </span>
          )}
        </div>
      )}
      <div className={cn('w-full xp-track relative', sizeClasses[size])}>
        <div
          className={cn('h-full rounded-full transition-all duration-700 ease-out relative overflow-hidden', variantClasses[variant])}
          style={{ width: `${pct}%` }}
        >
          {shimmer && (
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_2.5s_ease-in-out_infinite]" />
          )}
        </div>
      </div>
    </div>
  );
}
