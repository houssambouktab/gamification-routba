import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, Search, ChevronDown, CheckCheck,
  Menu, Moon, Sun, UserCircle, Settings, LogOut, X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { formatDistanceToNow } from 'date-fns';

/* ── Page title map ── */
const ROUTE_TITLES: Record<string, string> = {
  '/dashboard':        'Dashboard',
  '/tasks':            'Tasks',
  '/team':             'Team',
  '/pending-accounts': 'Pending Approvals',
  '/achievements':     'Achievements',
  '/profile':          'Profile',
  '/settings':         'Settings',
  '/analytics':        'Analytics',
  '/users':            'Users',
  '/badge-management': 'Badge Management',
  '/notifications':    'Notifications',
};

/* ── Notification type → dot color ── */
const TYPE_DOT: Record<string, string> = {
  task:      '#4cd7f6',
  badge:     '#c4b5fd',
  system:    '#94a3b8',
  approval:  '#34d399',
  alert:     '#f87171',
  analytics: '#fbbf24',
};

function getNotificationLink(n: any, userRole?: string): string | undefined {
  if (n.type === 'approval') {
    if (n.relatedEntityType === 'task') return '/tasks';
    return '/pending-accounts';
  }
  if (n.relatedEntityType === 'badge' && userRole === 'admin') return undefined;
  if (n.relatedEntityType === 'badge') return '/achievements';
  if (n.relatedEntityType === 'task') return '/tasks';
  if (n.relatedEntityType === 'user') return '/team';
  if (n.type === 'analytics') return '/analytics';
  return undefined;
}

/* ────────────────────────────────────────────────────────────────────── */
/* Premium Sun/Moon Slider Theme Toggle — untouched per request           */
/* ────────────────────────────────────────────────────────────────────── */
function ThemeToggle() {
  const { isDark, toggleTheme } = useSettingsStore();

  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'relative w-[52px] h-[28px] rounded-full transition-all duration-300 cursor-pointer shrink-0',
        isDark
          ? 'bg-[#1c2030] border border-[rgba(76,215,246,0.25)] shadow-[0_0_12px_rgba(76,215,246,0.12)]'
          : 'bg-[#e0f2fe] border border-[rgba(8,145,178,0.3)] shadow-[0_0_8px_rgba(8,145,178,0.1)]'
      )}
    >
      <Sun  size={10} className={cn('absolute left-[7px] top-1/2 -translate-y-1/2 transition-opacity', isDark ? 'opacity-25 text-[#fbbf24]' : 'opacity-90 text-[#f59e0b]')} />
      <Moon size={10} className={cn('absolute right-[7px] top-1/2 -translate-y-1/2 transition-opacity', isDark ? 'opacity-90 text-[#4cd7f6]' : 'opacity-25 text-[#64748b]')} />
      <motion.div
        animate={{ x: isDark ? 26 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className={cn('absolute top-[3px] w-[22px] h-[22px] rounded-full flex items-center justify-center shadow-sm', isDark ? 'bg-gradient-to-br from-[#4cd7f6] to-[#0891b2]' : 'bg-gradient-to-br from-[#fbbf24] to-[#f59e0b]')}
      >
        {isDark ? <Moon size={10} className="text-[#001f26]" /> : <Sun size={10} className="text-white" />}
      </motion.div>
    </button>
  );
}

/* ────────────────────────────────────────────────────────────────────── */
/* Gold Notification Bell                                                 */
/* ────────────────────────────────────────────────────────────────────── */
function NotifBell({ hasUnread, count, active, onClick }: {
  hasUnread: boolean;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label="Notifications"
      className={cn(
        'relative flex items-center justify-center w-9 h-9 rounded-[10px] transition-all duration-200 group',
        active
          ? 'bg-[rgba(251,191,36,0.15)] border border-[rgba(251,191,36,0.35)]'
          : 'border border-transparent hover:bg-[rgba(251,191,36,0.08)] hover:border-[rgba(251,191,36,0.2)]',
      )}
    >
      {/* Soft glow ring on hover/active */}
      {(active || hasUnread) && (
        <span className="absolute inset-0 rounded-[10px] shadow-[0_0_16px_rgba(251,191,36,0.2)] pointer-events-none" />
      )}

      {/* Bell icon — gold */}
      <motion.div
        animate={hasUnread ? { rotate: [0, -12, 12, -8, 8, -4, 4, 0] } : {}}
        transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 3 }}
      >
        <Bell
          size={18}
          strokeWidth={1.9}
          className={cn(
            'transition-all duration-200',
            active || hasUnread
              ? 'text-[#fbbf24]'
              : 'text-[var(--app-text-muted)] group-hover:text-[#fbbf24]',
          )}
        />
      </motion.div>

      {/* Badge */}
      {count > 0 && (
        <span className={cn(
          'absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full',
          'text-[9px] font-bold text-white flex items-center justify-center leading-none',
          'bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.6)]',
        )}>
          {count > 9 ? '9+' : count}
        </span>
      )}

      {/* Pulse ring for unread */}
      {hasUnread && (
        <motion.span
          className="absolute -top-1 -right-1 w-4 h-4 rounded-full border border-[#f59e0b]/60 pointer-events-none"
          animate={{ scale: [1, 1.8], opacity: [0.7, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
    </button>
  );
}

/* ────────────────────────────────────────────────────────────────────── */
interface TopbarProps {
  onMobileMenuOpen?: () => void;
}

export default function Topbar({ onMobileMenuOpen }: TopbarProps) {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { user, logout }   = useAuthStore();
  const { notifications, unreadCount, markAllRead, markRead } = useNotificationStore();

  const [notifOpen,   setNotifOpen]   = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);


  const notifRef   = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Routba';

  /* Close dropdowns on outside click */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current   && !notifRef.current.contains(e.target as Node))   setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const goProfile  = () => { setProfileOpen(false); navigate('/profile'); };
  const goSettings = () => { setProfileOpen(false); navigate('/settings'); };
  const handleLogout = () => { setProfileOpen(false); logout(); navigate('/login'); };

  /* ── Dropdown backdrop helper (renders behind dropdowns) ── */
  const DropdownBackdrop = ({ onClose }: { onClose: () => void }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.1 }}
      className="fixed inset-0 z-[190]"
      onClick={onClose}
    />
  );

  /* ── Solid notification panel — NO backdrop-filter or opacity on panel ── */
  const NotifPanel = () => (
    <>
      <DropdownBackdrop onClose={() => setNotifOpen(false)} />
      <motion.div
        initial={{ opacity: 0, y: -10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.96 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="absolute right-0 top-[calc(100%+8px)] w-[340px] z-[200]"
        style={{
          borderRadius: '16px',
          overflow: 'hidden',
          /* 100% opaque solid background — no transparency bleed */
          background: 'var(--app-surface-elevated)',
          border: '1px solid var(--app-border-strong)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.7), 0 4px 16px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)',
        }}
      >
        {/* Panel header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--app-border)]" style={{ background: 'var(--app-surface-elevated)' }}>
          <div className="flex items-center gap-2.5">
            <Bell size={13} className="text-[#fbbf24]" />
            <span className="text-[13px] font-bold text-[var(--app-text)]">Notifications</span>
            {unreadCount > 0 && (
              <span className="text-[10px] font-bold bg-[rgba(251,191,36,0.12)] text-[#fbbf24] border border-[rgba(251,191,36,0.25)] rounded-full px-2 py-0.5 leading-none">
                {unreadCount} new
              </span>
            )}
          </div>
          <button
            onClick={markAllRead}
            className="flex items-center gap-1 text-[11px] text-[var(--app-text-muted)] hover:text-[#fbbf24] transition-colors font-semibold"
          >
            <CheckCheck size={11} /> Mark all read
          </button>
        </div>

        {/* Notification items */}
        <div
          className="max-h-[340px] overflow-y-auto"
          style={{ background: 'var(--app-surface-elevated)' }}
        >
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--app-surface-raised)] border border-[var(--app-border)] flex items-center justify-center">
                <Bell size={20} className="text-[#fbbf24] opacity-50" />
              </div>
              <p className="text-[13px] font-semibold text-[var(--app-text-muted)]">All caught up!</p>
              <p className="text-[11px] text-[var(--app-text-muted)]/60">No new notifications</p>
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  markRead(n.id);
                  setNotifOpen(false);
                  const link = getNotificationLink(n, user?.role);
                  if (link) navigate(link);
                }}
                className={cn(
                  'w-full text-left px-4 py-3.5 transition-all duration-150',
                  'border-b border-[var(--app-border)] last:border-0',
                  n.read
                    ? 'hover:bg-[var(--app-hover)]'
                    : 'bg-[rgba(251,191,36,0.04)] hover:bg-[rgba(251,191,36,0.06)]',
                )}
                style={{ background: n.read ? undefined : 'rgba(251,191,36,0.03)' }}
              >
                <div className="flex items-start gap-3">
                  {/* Type dot */}
                  <span
                    className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                    style={{ background: n.read ? 'transparent' : (TYPE_DOT[n.type] ?? '#4cd7f6') }}
                  />
                  <div className="flex-1 min-w-0 text-left">
                    <p className={cn(
                      'text-[12px] font-semibold truncate',
                      n.read ? 'text-[var(--app-text-subtle)]' : 'text-[var(--app-text)]',
                    )}>
                      {n.title}
                    </p>
                    <p className="text-[11px] text-[var(--app-text-muted)] mt-0.5 line-clamp-2 leading-snug">{n.message}</p>
                    <p className="text-[10px] text-[var(--app-text-muted)]/50 mt-1">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        {/* View all link */}
        <div className="border-t border-[var(--app-border)] p-2 bg-[var(--app-surface-elevated)]">
          <button
            onClick={() => { setNotifOpen(false); navigate('/notifications'); }}
            className="w-full text-center text-[12px] font-bold text-[var(--brand)] hover:bg-[var(--brand-subtle)] py-2 rounded-[10px] transition-colors"
          >
            View all notifications
          </button>
        </div>
      </motion.div>
    </>
  );

  /* ── Profile dropdown ── */
  const ProfilePanel = () => (
    <>
      <DropdownBackdrop onClose={() => setProfileOpen(false)} />
      <motion.div
        initial={{ opacity: 0, y: -10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.96 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="absolute right-0 top-[calc(100%+8px)] w-[200px] z-[200] py-1"
        style={{
          borderRadius: '16px',
          overflow: 'hidden',
          background: 'var(--app-surface-elevated)',
          border: '1px solid var(--app-border-strong)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.7), 0 4px 16px rgba(0,0,0,0.5)',
        }}
        role="menu"
      >
        {/* User header */}
        <div
          className="px-4 py-3.5 border-b border-[var(--app-border)] flex items-center gap-3"
          style={{ background: 'var(--app-surface-elevated)' }}
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0"
            style={{ background: `${user?.avatarColor ?? '#4cd7f6'}22`, color: user?.avatarColor ?? '#4cd7f6', boxShadow: `0 0 0 2px ${user?.avatarColor ?? '#4cd7f6'}33` }}
          >
            {user?.name?.charAt(0).toUpperCase() ?? 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[var(--app-text)] truncate leading-tight">{user?.name}</p>
            <p className="text-[10px] text-[var(--app-text-muted)] capitalize">{user?.role}</p>
          </div>
        </div>

        <div className="py-1.5" style={{ background: 'var(--app-surface-elevated)' }}>
          {([
            { icon: UserCircle, label: 'Profile',  action: goProfile },
            { icon: Settings,   label: 'Settings', action: goSettings },
          ] as const).map(({ icon: Icon, label, action }) => (
            <button
              key={label}
              onClick={action}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-medium text-[var(--app-text)] hover:bg-[var(--app-hover)] transition-colors"
              role="menuitem"
            >
              <Icon size={14} className="text-[var(--app-text-muted)] shrink-0" />
              {label}
            </button>
          ))}

          <div className="mx-3 my-1 border-t border-[var(--app-border)]" />

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-medium text-[#f87171] hover:bg-red-500/8 transition-colors"
            role="menuitem"
          >
            <LogOut size={14} className="shrink-0" />
            Logout
          </button>
        </div>
      </motion.div>
    </>
  );

  /* ──────────────────────────── Render ──────────────────────────────── */
  return (
    <header className="h-[56px] flex items-center gap-3 px-4 shrink-0 bg-[var(--app-toolbar)] border-b border-[var(--app-border)] relative z-30">

      {/* Left: Hamburger (mobile) + page title */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          onClick={onMobileMenuOpen}
          aria-label="Open menu"
          className="topbar-icon-btn md:hidden"
        >
          <Menu size={17} />
        </button>

        <div className="min-w-0">
          <h1 className="text-[14px] font-bold text-[var(--app-text)] tracking-tight leading-tight">{pageTitle}</h1>
          <div className="flex items-center gap-1.5">
            <span className="status-dot online" />
            <span className="text-[9px] text-[var(--app-text-muted)] uppercase tracking-[0.12em] font-semibold">System Operational</span>
          </div>
        </div>
      </div>



      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Theme toggle */}
        <ThemeToggle />

        {/* Divider */}
        <div className="w-px h-5 bg-[var(--app-border)] mx-1" />

        {/* Gold notification bell */}
        <div ref={notifRef} className="relative">
          <NotifBell
            hasUnread={unreadCount > 0}
            count={unreadCount}
            active={notifOpen}
            onClick={() => { setNotifOpen(o => !o); setProfileOpen(false); }}
          />
          <AnimatePresence>{notifOpen && <NotifPanel />}</AnimatePresence>
        </div>

        {/* Divider */}
        <div className="w-px h-5 bg-[var(--app-border)] mx-0.5" />

        {/* Profile chip */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => { setProfileOpen(o => !o); setNotifOpen(false); }}
            className={cn(
              'flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-[11px] cursor-pointer transition-all duration-150 border',
              profileOpen
                ? 'bg-[var(--app-surface-raised)] border-[var(--app-border-strong)]'
                : 'border-transparent hover:bg-[var(--app-surface-elevated)] hover:border-[var(--app-border)]',
            )}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
          >
            {/* Avatar */}
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 overflow-hidden"
              style={{ background: `${user?.avatarColor ?? '#4cd7f6'}22`, color: user?.avatarColor ?? '#4cd7f6', boxShadow: `0 0 0 2px ${user?.avatarColor ?? '#4cd7f6'}33` }}
            >
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase() ?? 'U'
              )}
            </div>
            {/* Name + role */}
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-[12px] font-bold text-[var(--app-text)] leading-none">{user?.name ?? 'User'}</p>
              <p className="text-[10px] text-[var(--app-text-muted)] capitalize mt-0.5">{user?.title ?? user?.role}</p>
            </div>
            <ChevronDown
              size={12}
              className={cn('text-[var(--app-text-muted)] transition-transform duration-200 shrink-0', profileOpen && 'rotate-180')}
            />
          </button>
          <AnimatePresence>{profileOpen && <ProfilePanel />}</AnimatePresence>
        </div>
      </div>
    </header>
  );
}
