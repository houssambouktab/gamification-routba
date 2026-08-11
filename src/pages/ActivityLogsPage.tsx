import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Activity, LogIn, UserPlus, CheckCircle2, XCircle, Eye,
  Archive, RotateCcw, Award, TrendingUp, UserCheck, AlertCircle,
  RefreshCw, Search, Filter, ChevronDown, Clock,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import type { EventType, EventCategory } from '../lib/analyticsService';

/* ─────────────────────── types ────────────────────────────────────────── */
interface LogEntry {
  id: number;
  userId: string;
  userName: string;
  eventType: EventType;
  eventCategory: EventCategory;
  relatedEntityId: number | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

/* ─────────────────────── constants ────────────────────────────────────── */
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const EVENT_META: Record<EventType, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  user_login:       { label: 'User Login',        icon: LogIn,        color: '#4cd7f6', bg: 'rgba(76,215,246,0.1)'   },
  user_registered:  { label: 'Registration',      icon: UserPlus,     color: '#34d399', bg: 'rgba(52,211,153,0.1)'   },
  task_created:     { label: 'Task Created',       icon: CheckCircle2, color: '#4cd7f6', bg: 'rgba(76,215,246,0.1)'   },
  task_updated:     { label: 'Task Updated',       icon: RefreshCw,    color: '#a0aab8', bg: 'rgba(160,170,184,0.1)'  },
  task_submitted:   { label: 'Task Submitted',     icon: Eye,          color: '#c4b5fd', bg: 'rgba(196,181,253,0.1)'  },
  task_approved:    { label: 'Task Approved',      icon: CheckCircle2, color: '#34d399', bg: 'rgba(52,211,153,0.1)'   },
  task_rejected:    { label: 'Task Rejected',      icon: XCircle,      color: '#f87171', bg: 'rgba(248,113,113,0.1)'  },
  task_archived:    { label: 'Task Archived',      icon: Archive,      color: '#fbbf24', bg: 'rgba(251,191,36,0.1)'   },
  task_restored:    { label: 'Task Restored',      icon: RotateCcw,    color: '#4cd7f6', bg: 'rgba(76,215,246,0.1)'   },
  badge_earned:     { label: 'Badge Earned',       icon: Award,        color: '#c4b5fd', bg: 'rgba(196,181,253,0.1)'  },
  level_up:         { label: 'Level Up',           icon: TrendingUp,   color: '#fbbf24', bg: 'rgba(251,191,36,0.1)'   },
  account_approved: { label: 'Account Approved',   icon: UserCheck,    color: '#34d399', bg: 'rgba(52,211,153,0.1)'   },
  account_rejected: { label: 'Account Rejected',   icon: AlertCircle,  color: '#f87171', bg: 'rgba(248,113,113,0.1)'  },
  manager_assigned: { label: 'Manager Assigned',   icon: UserCheck,    color: '#4cd7f6', bg: 'rgba(76,215,246,0.1)'   },
};

const CATEGORIES: { value: EventCategory | 'all'; label: string }[] = [
  { value: 'all',          label: 'All Events'    },
  { value: 'task',         label: 'Tasks'         },
  { value: 'auth',         label: 'Auth'          },
  { value: 'account',      label: 'Accounts'      },
  { value: 'gamification', label: 'Gamification'  },
];

/* ─────────────────────── helpers ──────────────────────────────────────── */
function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)  return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
function formatFull(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function resolveMetaValue(v: unknown, userMap: Map<string, string>): string {
  if (v === null || v === undefined) return '—';
  const s = String(v);
  if (UUID_RE.test(s) && userMap.has(s)) return userMap.get(s)!;
  return s;
}

/* ─────────────────────── StatPill ─────────────────────────────────────── */
function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-[14px] p-4 flex flex-col gap-1"
      style={{ background: `${color}10`, border: `1px solid ${color}25` }}>
      <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: `${color}bb` }}>{label}</p>
      <p className="text-2xl font-bold tracking-tight" style={{ color }}>{value.toLocaleString()}</p>
    </div>
  );
}

/* ─────────────────────── LogRow ────────────────────────────────────────── */
function LogRow({ log, userMap }: { log: LogEntry; userMap: Map<string, string> }) {
  const [expanded, setExpanded] = useState(false);
  const meta = EVENT_META[log.eventType] ?? {
    label: log.eventType, icon: Activity, color: '#a0aab8', bg: 'rgba(160,170,184,0.1)',
  };
  const Icon = meta.icon;
  const hasMetadata = log.metadata && Object.keys(log.metadata).length > 0;

  return (
    <div className="border-b border-[var(--app-border)] last:border-0 hover:bg-[var(--app-hover)] transition-colors">
      <div className="flex items-center gap-4 px-5 py-3.5">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: meta.bg }}>
          <Icon size={14} style={{ color: meta.color }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[12px] font-semibold text-[var(--app-text)]">{meta.label}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5"
              style={{ background: meta.bg, color: meta.color }}>
              {log.eventCategory}
            </span>
          </div>
          <p className="text-[11px] text-[var(--app-text-muted)] mt-0.5 truncate">
            <span className="text-[var(--app-text-subtle)] font-medium">{log.userName}</span>
            {log.relatedEntityId ? ` · entity #${log.relatedEntityId}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-[11px] text-[var(--app-text-subtle)] font-mono">{formatRelative(log.createdAt)}</p>
            <p className="text-[9px] text-[var(--app-text-muted)] mt-0.5">{formatFull(log.createdAt)}</p>
          </div>
          {hasMetadata && (
            <button onClick={() => setExpanded(e => !e)}
              className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--app-text-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-raised)] transition-colors">
              <ChevronDown size={12} className="transition-transform duration-200"
                style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
          )}
        </div>
      </div>

      {hasMetadata && expanded && (
        <div className="px-5 pb-4">
          <div className="rounded-xl bg-[var(--app-surface-overlay)] border border-[var(--app-border)] p-4">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[var(--app-text-muted)] mb-2">Metadata</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1.5">
              {Object.entries(log.metadata!).map(([k, v]) => (
                <div key={k}>
                  <p className="text-[9px] uppercase tracking-wider text-[var(--app-text-muted)]">{k.replace(/_/g, ' ')}</p>
                  <p className="text-[11px] font-semibold text-[var(--app-text-subtle)] truncate">
                    {resolveMetaValue(v, userMap)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────── Pagination bar ───────────────────────────────── */
interface PaginationProps {
  page: number;
  totalPages: number;
  pageSize: number;
  totalCount: number;
  onPage: (p: number) => void;
  onPageSize: (s: number) => void;
}

function Pagination({ page, totalPages, pageSize, totalCount, onPage, onPageSize }: PaginationProps) {
  /* generate visible page numbers — max 5, always include first, last, and current ± 1 */
  const pages = useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const set = new Set([1, totalPages, page, page - 1, page + 1].filter(p => p >= 1 && p <= totalPages));
    const arr = Array.from(set).sort((a, b) => a - b);
    // insert ellipsis markers (0 = gap)
    const result: number[] = [];
    for (let i = 0; i < arr.length; i++) {
      if (i > 0 && arr[i] - arr[i - 1] > 1) result.push(0);
      result.push(arr[i]);
    }
    return result;
  }, [page, totalPages]);

  const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, totalCount);

  const btnBase = 'min-w-[32px] h-8 rounded-lg flex items-center justify-center text-[12px] font-semibold transition-all';
  const btnIdle = `${btnBase} text-[var(--app-text-muted)] hover:bg-[var(--app-surface-raised)] hover:text-[var(--app-text)]`;
  const btnActive = `${btnBase} bg-[#4cd7f6] text-[#001f26] shadow-sm`;
  const btnDisabled = `${btnBase} opacity-30 cursor-not-allowed`;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-[var(--app-border)] bg-[var(--app-surface-overlay)]">
      {/* Left: count info + per-page selector */}
      <div className="flex items-center gap-3">
        <p className="text-[11px] text-[var(--app-text-muted)] whitespace-nowrap">
          {totalCount === 0 ? 'No results' : `${from}–${to} of ${totalCount.toLocaleString()} events`}
        </p>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[var(--app-text-muted)]">Per page:</span>
          <select
            value={pageSize}
            onChange={e => onPageSize(Number(e.target.value))}
            className="text-[11px] font-semibold bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg px-2 py-1 text-[var(--app-text)] outline-none focus:border-[#4cd7f6]/50 transition-colors cursor-pointer"
          >
            {PAGE_SIZE_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: page buttons */}
      <div className="flex items-center gap-1">
        {/* First */}
        <button
          onClick={() => onPage(1)}
          disabled={page === 1}
          className={page === 1 ? btnDisabled : btnIdle}
          title="First page"
        >
          <ChevronsLeft size={13} />
        </button>

        {/* Prev */}
        <button
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
          className={page === 1 ? btnDisabled : btnIdle}
          title="Previous page"
        >
          <ChevronLeft size={13} />
        </button>

        {/* Numbered pages */}
        {pages.map((p, idx) =>
          p === 0 ? (
            <span key={`gap-${idx}`} className="px-1 text-[12px] text-[var(--app-text-muted)]">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={p === page ? btnActive : btnIdle}
            >
              {p}
            </button>
          )
        )}

        {/* Next */}
        <button
          onClick={() => onPage(page + 1)}
          disabled={page >= totalPages}
          className={page >= totalPages ? btnDisabled : btnIdle}
          title="Next page"
        >
          <ChevronRight size={13} />
        </button>

        {/* Last */}
        <button
          onClick={() => onPage(totalPages)}
          disabled={page >= totalPages}
          className={page >= totalPages ? btnDisabled : btnIdle}
          title="Last page"
        >
          <ChevronsRight size={13} />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────── Page ──────────────────────────────────────────── */
export default function ActivityLogsPage() {
  const { allUsers, fetchAllUsers } = useAuthStore();

  const [logs, setLogs]         = useState<LogEntry[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [category, setCategory] = useState<EventCategory | 'all'>('all');
  const [search, setSearch]     = useState('');

  /* ── Pagination state ── */
  const [page, setPage]         = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotal]  = useState(0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  /* ── Stats (fetched once, across all pages) ── */
  const [stats, setStats] = useState({ total: 0, tasks: 0, gamification: 0, auth: 0, approvals: 0 });

  useEffect(() => { fetchAllUsers(); }, [fetchAllUsers]);

  const userMap = useMemo(
    () => new Map(allUsers.map(u => [u.id, u.name])),
    [allUsers]
  );

  /* ── Load a single page from Supabase ── */
  const loadPage = useCallback(async (targetPage: number) => {
    setLoading(true);

    const from = (targetPage - 1) * pageSize;
    const to   = from + pageSize - 1;

    let query = supabase
      .from('analytics_events')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (category !== 'all') query = query.eq('event_category', category);
    if (search.trim())       query = query.or(
      `event_type.ilike.%${search.trim()}%,event_category.ilike.%${search.trim()}%`
    );

    const { data, error, count } = await query;

    if (!error && data) {
      setLogs(data.map((row: any) => ({
        id:              row.id,
        userId:          row.user_id,
        userName:        userMap.get(row.user_id) ?? row.user_id?.slice(0, 8) ?? 'Unknown',
        eventType:       row.event_type  as EventType,
        eventCategory:   row.event_category as EventCategory,
        relatedEntityId: row.related_entity_id ?? null,
        metadata:        row.metadata ?? null,
        createdAt:       row.created_at,
      })));
      setTotal(count ?? 0);
    } else if (error) {
      console.error('ActivityLogsPage: fetch error', error.message);
    }

    setLoading(false);
  }, [category, pageSize, search, userMap]);

  /* ── Load stats totals (lightweight count queries) ── */
  const loadStats = useCallback(async () => {
    const [total, tasks, gamification, auth, approvals] = await Promise.all([
      supabase.from('analytics_events').select('*', { count: 'exact', head: true }),
      supabase.from('analytics_events').select('*', { count: 'exact', head: true }).eq('event_category', 'task'),
      supabase.from('analytics_events').select('*', { count: 'exact', head: true }).eq('event_category', 'gamification'),
      supabase.from('analytics_events').select('*', { count: 'exact', head: true }).eq('event_category', 'auth'),
      supabase.from('analytics_events').select('*', { count: 'exact', head: true }).eq('event_type', 'account_approved'),
    ]);
    setStats({
      total:        total.count  ?? 0,
      tasks:        tasks.count  ?? 0,
      gamification: gamification.count ?? 0,
      auth:         auth.count   ?? 0,
      approvals:    approvals.count ?? 0,
    });
  }, []);

  /* ── Reset to page 1 when filters change ── */
  useEffect(() => {
    setPage(1);
  }, [category, search, pageSize]);

  useEffect(() => {
    loadPage(page);
  }, [loadPage, page]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  /* ── Real-time: new rows → refresh stats + page 1 ── */
  useEffect(() => {
    const channel = supabase
      .channel('activity-logs-realtime')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'analytics_events' },
        () => {
          loadStats();
          if (page === 1) loadPage(1);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [page, loadPage, loadStats]);

  /* ── Page change handler ── */
  const handlePage = (p: number) => {
    if (p < 1 || p > totalPages) return;
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageSize = (s: number) => {
    setPageSize(s);
    setPage(1);
  };

  /* ── Client-side search on current page (for user name, which isn't in DB search) ── */
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return logs;
    return logs.filter(l =>
      l.userName.toLowerCase().includes(q) ||
      l.eventType.includes(q) ||
      l.eventCategory.includes(q) ||
      String(l.relatedEntityId ?? '').includes(q)
    );
  }, [logs, search]);

  return (
    <div className="px-6 py-6 space-y-6 max-w-6xl mx-auto">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="section-label mb-1">System</p>
          <h1 className="text-2xl font-bold text-[var(--app-text)] tracking-tight flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[rgba(76,215,246,0.1)] flex items-center justify-center">
              <Activity size={16} className="text-[#4cd7f6]" />
            </div>
            Activity Logs
          </h1>
          <p className="text-sm text-[var(--app-text-muted)] mt-1">
            Real-time system event log — all actions recorded automatically.
          </p>
        </div>

        <button
          onClick={() => { loadStats(); loadPage(page); }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-semibold text-[var(--app-text-muted)] bg-[var(--app-surface)] border border-[var(--app-border)] hover:bg-[var(--app-surface-elevated)] hover:text-[var(--app-text)] transition-all"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatPill label="Total Events"  value={stats.total}        color="#4cd7f6" />
        <StatPill label="Task Events"   value={stats.tasks}        color="#34d399" />
        <StatPill label="Gamification"  value={stats.gamification} color="#c4b5fd" />
        <StatPill label="Auth Events"   value={stats.auth}         color="#fbbf24" />
        <StatPill label="Account Approvals" value={stats.approvals} color="#f87171" />
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-0 max-w-sm">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-text-muted)]" />
          <input
            type="text"
            placeholder="Search by user, event type…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-xl text-[12px] bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] placeholder-[var(--app-text-muted)] outline-none focus:border-[#4cd7f6]/50 focus:shadow-[0_0_0_3px_rgba(76,215,246,0.08)] transition-all"
          />
        </div>

        {/* Category tabs */}
        <div className="flex items-center gap-1 bg-[var(--app-surface-overlay)] rounded-xl p-1 border border-[var(--app-border)]">
          <Filter size={11} className="text-[var(--app-text-muted)] ml-1.5 mr-0.5 shrink-0" />
          {CATEGORIES.map(c => (
            <button
              key={c.value}
              onClick={() => setCategory(c.value)}
              className={[
                'px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all',
                category === c.value
                  ? 'bg-[#4cd7f6] text-[#001f26] shadow-sm'
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]',
              ].join(' ')}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Log table ── */}
      <div className="rounded-[16px] border border-[var(--app-border)] bg-[var(--app-surface)] overflow-hidden">

        {/* Table header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--app-border)] bg-[var(--app-surface-overlay)]">
          <div className="flex items-center gap-2">
            <Clock size={13} className="text-[var(--app-text-muted)]" />
            <span className="text-[11px] font-semibold text-[var(--app-text-muted)] uppercase tracking-wider">
              {isLoading ? 'Loading…' : `${totalCount.toLocaleString()} event${totalCount !== 1 ? 's' : ''}`}
            </span>
            {/* Live indicator */}
            <div className="flex items-center gap-1.5 ml-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34d399] opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34d399]" />
              </span>
              <span className="text-[9px] font-semibold text-[#34d399] uppercase tracking-wider">Live</span>
            </div>
          </div>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3">
              <RefreshCw size={22} className="text-[#4cd7f6] animate-spin" />
              <p className="text-[12px] text-[var(--app-text-muted)]">Loading events…</p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--app-surface-raised)] flex items-center justify-center">
              <Activity size={20} className="text-[var(--app-text-muted)]" />
            </div>
            <p className="text-[13px] font-semibold text-[var(--app-text)]">No events found</p>
            <p className="text-[11px] text-[var(--app-text-muted)]">
              {search ? 'Try a different search term' : 'Events will appear here as users interact with the platform'}
            </p>
          </div>
        ) : (
          <div>
            {filtered.map(log => <LogRow key={log.id} log={log} userMap={userMap} />)}
          </div>
        )}

        {/* ── Pagination bar (always visible when there's data) ── */}
        {!isLoading && totalCount > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            pageSize={pageSize}
            totalCount={totalCount}
            onPage={handlePage}
            onPageSize={handlePageSize}
          />
        )}
      </div>
    </div>
  );
}
