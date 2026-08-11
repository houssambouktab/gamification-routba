import { useMemo, useState } from 'react';
import { Bell, Check, Filter, Trash2, CheckCheck, Link2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Notification } from '../types/notification';
import { useNotificationStore } from '../store/useNotificationStore';
import { useAuthStore } from '../store/useAuthStore';
import { Card, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

type NotificationTypeFilter = 'all' | Notification['type'];
type NotificationStatusFilter = 'all' | 'unread' | 'read';

const TYPE_BADGE_VARIANT: Record<Notification['type'], 'primary' | 'success' | 'warning' | 'error' | 'muted'> = {
  task: 'primary',
  badge: 'primary',
  system: 'muted',
  approval: 'success',
  alert: 'error',
  analytics: 'warning',
};

const TYPE_OPTIONS: Array<{ label: string; value: NotificationTypeFilter }> = [
  { label: 'All', value: 'all' },
  { label: 'Task', value: 'task' },
  { label: 'Badge', value: 'badge' },
  { label: 'System', value: 'system' },
  { label: 'Approval', value: 'approval' },
  { label: 'Alert', value: 'alert' },
  { label: 'Analytics', value: 'analytics' },
];

function getNotificationLink(n: Notification, userRole?: string): string | undefined {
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

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead, deleteNotification, clearAll } = useNotificationStore();
  const { user } = useAuthStore();
  
  const [typeFilter, setTypeFilter] = useState<NotificationTypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<NotificationStatusFilter>('all');

  const visibleTypeOptions = useMemo(() => {
    if (user?.role === 'admin') {
      return TYPE_OPTIONS.filter(opt => ['all', 'approval', 'badge'].includes(opt.value));
    }
    return TYPE_OPTIONS;
  }, [user?.role]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      const matchType = typeFilter === 'all' || notification.type === typeFilter;
      const matchStatus = statusFilter === 'all' 
        ? true 
        : statusFilter === 'unread' 
          ? !notification.read 
          : notification.read;
      return matchType && matchStatus;
    });
  }, [typeFilter, statusFilter, notifications]);

  return (
    <div className="px-5 py-5 space-y-5 max-w-5xl mx-auto">
      <header className="flex flex-wrap items-center gap-3 justify-between">
        <div>
          <p className="section-label mb-1">System</p>
          <h1 className="text-xl font-bold text-[var(--app-text)] tracking-tight">Notifications</h1>
          <p className="text-[12px] text-[var(--app-text-muted)] mt-0.5">All system updates in one place.</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={unreadCount > 0 ? 'primary' : 'muted'} size="md">
            {unreadCount} unread
          </Badge>
          {unreadCount > 0 && (
            <Button size="sm" variant="secondary" onClick={markAllRead}>
              <CheckCheck size={14} /> Mark all read
            </Button>
          )}
        </div>
      </header>

      <Card className="space-y-3" padding="sm">
        <div className="flex items-center gap-2 text-[var(--app-text-subtle)] text-xs uppercase tracking-wider">
          <Filter size={13} />
          Filters
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="flex gap-2">
            {visibleTypeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTypeFilter(option.value)}
                className={[
                  'rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all duration-150',
                  typeFilter === option.value
                    ? 'border-[var(--brand)]/40 bg-[var(--brand-subtle)] text-[var(--brand)]'
                    : 'border-[var(--app-border)] text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]',
                ].join(' ')}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="w-px bg-[var(--app-border)]" />

          <div className="flex gap-2">
            {(['all', 'unread', 'read'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={[
                  'rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all duration-150 capitalize',
                  statusFilter === status
                    ? 'border-[var(--brand)]/40 bg-[var(--brand-subtle)] text-[var(--brand)]'
                    : 'border-[var(--app-border)] text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]',
                ].join(' ')}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <CardTitle>All Notifications</CardTitle>
          {notifications.length > 0 && (
            <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-500/10" onClick={clearAll}>
              <Trash2 size={14} /> Clear all
            </Button>
          )}
        </div>

        <div className="space-y-2">
          {filteredNotifications.map((notification) => {
            const link = getNotificationLink(notification, user?.role);
            return (
            <Card
              key={notification.id}
              padding="sm"
              className={[
                'transition-colors relative group',
                notification.read
                  ? 'border-[var(--app-border)]/25'
                  : 'border-[#4cd7f6]/30 bg-[#4cd7f6]/[0.06]',
              ].join(' ')}
            >
              <div className="flex items-start gap-3">
                <div className="pt-1">
                  <span
                    className={[
                      'h-2.5 w-2.5 rounded-full block',
                      notification.read ? 'bg-[var(--app-border)]' : 'bg-[#4cd7f6]',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-[var(--app-text)]">{notification.title}</h3>
                    <Badge variant={TYPE_BADGE_VARIANT[notification.type]} size="sm">
                      {notification.type}
                    </Badge>
                    {!notification.read && (
                      <Badge variant="secondary" size="sm">
                        unread
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-[var(--app-text-subtle)] leading-relaxed">{notification.message}</p>
                  
                  <div className="flex items-center gap-3 mt-1.5">
                    <p className="text-xs text-[var(--app-text-muted)]">{formatDate(notification.createdAt)}</p>
                    
                    {link && (
                      <button 
                        onClick={() => navigate(link)}
                        className="flex items-center gap-1 text-[11px] font-semibold text-[var(--brand)] hover:underline"
                      >
                        <Link2 size={12} /> View Details
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!notification.read ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => markRead(notification.id)}
                      className="shrink-0"
                    >
                      <Check size={14} />
                      Mark as read
                    </Button>
                  ) : (
                    <div className="shrink-0 text-xs text-[var(--app-text-muted)] pt-1 pr-2">Read</div>
                  )}
                  
                  <button 
                    onClick={() => deleteNotification(notification.id)}
                    className="text-[var(--app-text-muted)] hover:text-red-500 transition-colors p-1"
                    title="Delete notification"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </Card>
            );
          })}

          {filteredNotifications.length === 0 && (
            <Card className="text-center py-12" variant="recessed">
              <Bell size={24} className="mx-auto text-[var(--app-text-muted)] mb-3 opacity-50" />
              <p className="text-sm font-bold text-[var(--app-text)]">No notifications found.</p>
              <p className="text-xs text-[var(--app-text-subtle)] mt-1">You're all caught up for this filter.</p>
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}