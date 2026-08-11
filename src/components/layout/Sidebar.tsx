import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, CheckSquare, Users, ShieldAlert,
  Award, UserCircle, Settings, LogOut, Zap, Flame,
  TrendingUp, Bell, Shield, ChevronRight, Activity,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../store/useAuthStore';
import { ProgressBar } from '../ui/ProgressBar';
import { xpInCurrentLevel, xpToNextLevel, XP_PER_LEVEL } from '../../lib/constants';

/* ───────────────────────────────── nav config ─────────────────────────────── */
interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
  roles?: Array<'admin' | 'manager' | 'user'>;
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Dashboard',        path: '/dashboard' },
  { icon: Users,           label: 'Users',            path: '/users',            roles: ['admin'] },
  { icon: ShieldAlert,     label: 'Pending Accounts', path: '/pending-accounts', roles: ['admin'] },
  { icon: Shield,          label: 'Badge Management', path: '/badge-management', roles: ['admin'] },
  { icon: Activity,        label: 'Activity Logs',    path: '/activity-logs',    roles: ['admin'] },
  { icon: CheckSquare,     label: 'Tasks',            path: '/tasks',            roles: ['user', 'manager'] },
  { icon: Users,           label: 'Team',             path: '/team',             roles: ['manager'] },
  { icon: TrendingUp,      label: 'Analytics',        path: '/analytics' },
  { icon: Award,           label: 'Achievements',     path: '/achievements',     roles: ['user', 'manager'] },
  { icon: Bell,            label: 'Notifications',    path: '/notifications' },
];

const bottomItems: NavItem[] = [
  { icon: UserCircle, label: 'Profile',  path: '/profile' },
  { icon: Settings,   label: 'Settings', path: '/settings' },
];

/* ───────────────────────────────── tooltip ────────────────────────────────── */
function NavTooltip({ label, visible }: { label: string; visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -4 }}
          transition={{ duration: 0.12 }}
          className="absolute left-full ml-2.5 z-[999] pointer-events-none"
        >
          <div className="whitespace-nowrap rounded-lg bg-[var(--app-surface-elevated)] border border-[var(--app-border-strong)] px-3 py-1.5 text-[12px] font-semibold text-[var(--app-text)] shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            {label}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ───────────────────────────────── constants ──────────────────────────────── */
const EXPANDED_W  = 224;
const COLLAPSED_W = 68;
const AUTO_COLLAPSE_DELAY = 1000; // 1 second as required

interface SidebarProps {
  mobile?: boolean;
  onClose?: () => void;
  onCollapsedChange?: (collapsed: boolean) => void;
}

/* ───────────────────────────────── Sidebar ────────────────────────────────── */
export default function Sidebar({ mobile = false, onClose, onCollapsedChange }: SidebarProps) {
  const location = useLocation();
  const navigate  = useNavigate();
  const { user, logout } = useAuthStore();

  const [collapsed,   setCollapsed]   = useState(!mobile);
  const [tooltipItem, setTooltipItem] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const role  = user?.role ?? 'user';
  const xp    = user?.xp    ?? 0;
  const xpIn  = xpInCurrentLevel(xp);
  const xpNext = xpToNextLevel(xp);
  const filteredNav = navItems.filter(i => !i.roles || i.roles.includes(role));

  /* Notify parent */
  useEffect(() => { onCollapsedChange?.(collapsed); }, [collapsed, onCollapsedChange]);

  /* Start 1s collapse timer */
  const startTimer = useCallback(() => {
    if (mobile) return;
    clearTimeout(timerRef.current!);
    timerRef.current = setTimeout(() => setCollapsed(true), AUTO_COLLAPSE_DELAY);
  }, [mobile]);

  const cancelTimer = useCallback(() => { clearTimeout(timerRef.current!); }, []);

  /* Start on mount, cleanup on unmount */
  useEffect(() => {
    if (!mobile) startTimer();
    return () => cancelTimer();
  }, [mobile, startTimer, cancelTimer]);

  const handleMouseEnter = () => { if (mobile) return; cancelTimer(); setCollapsed(false); };
  const handleMouseLeave = () => { if (mobile) return; startTimer(); setTooltipItem(null); };
  const handleLogout = () => { logout(); navigate('/login'); };
  const handleNavClick = () => { if (mobile && onClose) onClose(); };

  const isCollapsed = collapsed && !mobile;
  const targetW = mobile ? EXPANDED_W : (collapsed ? COLLAPSED_W : EXPANDED_W);

  /* ── nav item renderer ── */
  const renderItem = (item: NavItem, _isBottom = false) => {
    const Icon = item.icon;
    const isActive = location.pathname.startsWith(item.path);
    const showTip = isCollapsed && tooltipItem === item.path;

    return (
      <div
        key={item.path}
        className="relative"
        onMouseEnter={() => isCollapsed && setTooltipItem(item.path)}
        onMouseLeave={() => setTooltipItem(null)}
      >
        <Link
          to={item.path}
          onClick={handleNavClick}
          className={cn(
            'group flex items-center rounded-[12px] transition-all duration-200 overflow-hidden',
            isCollapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3 py-2.5 w-full',
            isActive
              ? [
                  'relative',
                  'bg-gradient-to-r from-[var(--brand)] to-[var(--brand-dim)]',
                  'shadow-[0_4px_16px_var(--brand-glow)]',
                  'text-[var(--brand-on)]',
                ].join(' ')
              : 'text-[var(--app-text-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]',
          )}
          aria-current={isActive ? 'page' : undefined}
        >
          {/* Icon container */}
          <span className={cn(
            'shrink-0 flex items-center justify-center',
            isCollapsed ? 'w-full h-full' : 'w-[22px] h-[22px]',
          )}>
            <Icon
              size={20}
              strokeWidth={isActive ? 2.2 : 1.8}
              className={cn(
                'transition-all duration-200',
                isActive ? 'text-[var(--brand-on)]' : 'group-hover:scale-110',
              )}
            />
          </span>

          {/* Label — slides in/out */}
          <motion.span
            animate={{
              opacity: isCollapsed ? 0 : 1,
              width:   isCollapsed ? 0 : 'auto',
            }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            className="text-[13px] font-semibold truncate whitespace-nowrap overflow-hidden leading-none"
          >
            {item.label}
          </motion.span>

          {/* Active chevron */}
          {isActive && !isCollapsed && (
            <ChevronRight size={12} className="ml-auto shrink-0 opacity-60" />
          )}
        </Link>

        <NavTooltip label={item.label} visible={showTip} />
      </div>
    );
  };

  /* ─────────────────────────── Render ───────────────────────────────────── */
  return (
    <motion.aside
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      animate={{ width: targetW }}
      initial={{ width: mobile ? EXPANDED_W : COLLAPSED_W }}
      transition={{ type: 'spring', stiffness: 340, damping: 34, mass: 0.7 }}
      className={cn(
        'flex flex-col shrink-0 relative overflow-hidden select-none',
        'bg-[var(--app-sidebar-rail)] border-r border-[var(--app-border)]',
        mobile ? 'h-full' : 'hidden md:flex',
      )}
    >
      {/* ── Header: Logo ── */}
      <div className={cn(
        "h-[56px] flex items-center border-b border-[var(--app-border)] shrink-0",
        isCollapsed ? "justify-center" : "px-3 gap-3"
      )}>
        {/* Logo mark — always visible */}
        <div className="shrink-0 w-9 h-9 rounded-[11px] bg-gradient-to-br from-[#4cd7f6] to-[#0891b2] flex items-center justify-center shadow-[0_4px_12px_rgba(76,215,246,0.35)]">
          <Zap size={17} className="text-white fill-white" />
        </div>

        {/* Text — slides away */}
        <motion.div
          animate={{ opacity: isCollapsed ? 0 : 1, width: isCollapsed ? 0 : 'auto' }}
          transition={{ duration: 0.18 }}
          className="overflow-hidden whitespace-nowrap"
        >
          <p className="text-[14px] font-extrabold text-[var(--app-text)] leading-none tracking-tight">Routba</p>
          <p className="text-[9px] text-[var(--brand)] uppercase tracking-[0.2em] mt-0.5 font-semibold">Observatory</p>
        </motion.div>
      </div>

      {/* ── User Avatar chip ── */}
      <div className={cn(
        'flex items-center py-3 border-b border-[var(--app-border)] shrink-0',
        isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3',
      )}>
        <div
          className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold ring-2 overflow-hidden"
          style={{
            background: `${user?.avatarColor ?? '#4cd7f6'}22`,
            color: user?.avatarColor ?? '#4cd7f6',
            boxShadow: `0 0 0 2px ${user?.avatarColor ?? '#4cd7f6'}33`,
          }}
        >
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            user?.name?.charAt(0).toUpperCase() ?? 'U'
          )}
        </div>
        <motion.div
          animate={{ opacity: isCollapsed ? 0 : 1, width: isCollapsed ? 0 : 'auto' }}
          transition={{ duration: 0.18 }}
          className="overflow-hidden whitespace-nowrap min-w-0"
        >
          <p className="text-[12px] font-bold text-[var(--app-text)] truncate leading-none">{user?.name ?? 'User'}</p>
          <p className="text-[10px] text-[var(--app-text-muted)] mt-0.5 capitalize tracking-wide">{user?.role}</p>
        </motion.div>
      </div>

      {/* ── Section label ── */}
      <motion.div
        animate={{ opacity: isCollapsed ? 0 : 1, height: isCollapsed ? 0 : 'auto' }}
        transition={{ duration: 0.15 }}
        className="overflow-hidden"
      >
        <p className="section-label px-4 pt-4 pb-1">Navigation</p>
      </motion.div>

      {/* ── Main nav ── */}
      <nav className={cn(
        'flex-1 overflow-y-auto overflow-x-hidden py-2',
        isCollapsed ? 'px-[14px] space-y-1.5' : 'px-2.5 space-y-0.5',
      )}>
        {filteredNav.map(item => renderItem(item))}
      </nav>

      {/* ── XP bar ── */}
      {role !== 'admin' && (
      <motion.div
        animate={{ opacity: isCollapsed ? 0 : 1, height: isCollapsed ? 0 : 'auto' }}
        transition={{ duration: 0.18 }}
        className="overflow-hidden border-t border-[var(--app-border)]"
      >
        <div className="px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Flame size={11} className="text-[#fbbf24]" />
              <span className="text-[10px] font-bold text-[#fbbf24]">{user?.streak ?? 0}d streak</span>
            </div>
            <span className="text-[10px] text-[var(--app-text-muted)] font-mono font-bold">Lv {user?.level ?? 1}</span>
          </div>
          <ProgressBar value={xpIn} max={XP_PER_LEVEL} variant="cyan" size="xs" />
          <p className="text-[9px] text-[var(--app-text-muted)] mt-1.5">{xpNext} XP to next level</p>
        </div>
      </motion.div>
      )}

      {/* ── Bottom items ── */}
      <div className={cn(
        'pt-2 pb-3 border-t border-[var(--app-border)] shrink-0',
        isCollapsed ? 'px-[14px] space-y-1.5' : 'px-2.5 space-y-0.5',
      )}>
        {bottomItems.map(item => renderItem(item, true))}

        {/* Logout */}
        <div
          className="relative"
          onMouseEnter={() => isCollapsed && setTooltipItem('logout')}
          onMouseLeave={() => setTooltipItem(null)}
        >
          <button
            onClick={handleLogout}
            className={cn(
              'group flex items-center rounded-[12px] transition-all duration-200 overflow-hidden',
              'text-[var(--app-text-muted)] hover:bg-red-500/8 hover:text-[#f87171]',
              isCollapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3 py-2.5 w-full',
            )}
          >
            <span className={cn('shrink-0 flex items-center justify-center', isCollapsed ? 'w-full h-full' : 'w-[22px] h-[22px]')}>
              <LogOut size={20} strokeWidth={1.8} className="transition-all duration-200 group-hover:scale-110" />
            </span>
            <motion.span
              animate={{ opacity: isCollapsed ? 0 : 1, width: isCollapsed ? 0 : 'auto' }}
              transition={{ duration: 0.18 }}
              className="text-[13px] font-semibold truncate whitespace-nowrap overflow-hidden"
            >
              Logout
            </motion.span>
          </button>
          <NavTooltip label="Logout" visible={isCollapsed && tooltipItem === 'logout'} />
        </div>
      </div>
    </motion.aside>
  );
}
