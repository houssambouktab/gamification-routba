import { cn } from '../../lib/utils';
import type { LucideIcon } from 'lucide-react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
  trend?: { value: number; label?: string };
  variant?: 'default' | 'cyan' | 'violet' | 'amber';
  className?: string;
}

export function StatCard({ label, value, subtext, icon: Icon, trend, variant = 'default', className }: StatCardProps) {
  const accentColor = {
    default: '#4cd7f6',
    cyan:    '#4cd7f6',
    violet:  '#c4b5fd',
    amber:   '#fbbf24',
  }[variant];

  const iconBg = {
    default: 'bg-[rgba(76,215,246,0.1)]',
    cyan:    'bg-[rgba(76,215,246,0.1)]',
    violet:  'bg-[rgba(196,181,253,0.1)]',
    amber:   'bg-[rgba(251,191,36,0.1)]',
  }[variant];

  const isPositive = (trend?.value ?? 0) >= 0;

  return (
    <div
      className={cn(
        'bg-[var(--app-surface)] rounded-[14px] p-5',
        'border border-[var(--app-border)]',
        'shadow-[var(--card-shadow)]',
        'hover:shadow-[var(--card-shadow-lg)] hover:border-[var(--app-border-strong)]',
        'transition-all duration-200 group',
        className
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="section-label">{label}</span>
        {Icon && (
          <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110', iconBg)}>
            <Icon size={15} style={{ color: accentColor }} />
          </div>
        )}
      </div>

      <div className="stat-number" style={{ color: accentColor }}>
        {value}
      </div>

      {subtext && (
        <p className="text-[11px] text-[var(--app-text-muted)] mt-1.5">{subtext}</p>
      )}

      {trend && (
        <div
          className={cn(
            'flex items-center gap-1 mt-2.5 text-[11px] font-semibold',
            isPositive ? 'text-[#34d399]' : 'text-[#f87171]'
          )}
        >
          {isPositive
            ? <TrendingUp size={12} />
            : <TrendingDown size={12} />}
          <span>{Math.abs(trend.value)}%</span>
          {trend.label && (
            <span className="text-[var(--app-text-muted)] font-normal">{trend.label}</span>
          )}
        </div>
      )}
    </div>
  );
}
