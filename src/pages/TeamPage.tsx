import { useMemo, useState, useEffect } from 'react';
import { Search, Star, TrendingDown, Users, Trophy, AlertTriangle, BarChart2, Zap, Download } from 'lucide-react';
import { Card, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';
import { useAuthStore } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import { cn } from '../lib/utils';
import { generateUserReport, generateManagerReport } from '../lib/pdfReportService';

import type { User } from '../types/user';

type TeamRow = {
  id: string;
  name: string;
  role: 'admin' | 'manager' | 'user';
  accountStatus: User['accountStatus'];
  level: number;
  xp: number;
  completionRate: number;
  streak: number;
  totalTasks: number;
  doneTasks: number;
  overdueTasks: number;
  isTopPerformer: boolean;
  isLowActivity: boolean;
  avatarUrl?: string;
  avatarColor?: string;
};

const PERFORMANCE_FILTER_OPTIONS = [
  { value: 'all',              label: 'All members'      },
  { value: 'top',              label: 'Top performers'   },
  { value: 'low',              label: 'Low activity'     },
  { value: 'high-performance', label: 'High performance' },
  { value: 'needs-attention',  label: 'Needs attention'  },
] as const;
type PerformanceFilter = (typeof PERFORMANCE_FILTER_OPTIONS)[number]['value'];

const ROLE_LABELS: Record<TeamRow['role'], string> = {
  admin: 'Admin', manager: 'Manager', user: 'Member',
};

/* ── Role pill — CSS-var based so it works in both themes ── */
const ROLE_BADGE: Record<TeamRow['role'], { bg: string; text: string; border: string }> = {
  admin:    { bg: 'rgba(210,187,255,0.12)', text: '#c4b5fd', border: 'rgba(210,187,255,0.28)' },
  manager:  { bg: 'rgba(251,191,36,0.10)',  text: '#fbbf24', border: 'rgba(251,191,36,0.25)'  },
  user: { bg: 'rgba(76,215,246,0.08)',  text: '#4cd7f6', border: 'rgba(76,215,246,0.2)'   },
};

function RolePill({ role }: { role: TeamRow['role'] }) {
  const s = ROLE_BADGE[role];
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ background: s.bg, color: s.text, border: `1px solid ${s.border}` }}>
      {ROLE_LABELS[role]}
    </span>
  );
}

/* ── Completion bar ── */
function CompletionBar({ rate }: { rate: number }) {
  const color = rate >= 70 ? '#34d399' : rate >= 50 ? '#4cd7f6' : '#f87171';
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-[var(--app-surface-raised)]">
        <div className="h-full rounded-full transition-all" style={{ width: `${rate}%`, background: color }} />
      </div>
      <span className="text-[12px] font-bold" style={{ color }}>{rate}%</span>
    </div>
  );
}

/* ── Stat mini card ── */
function StatMini({ label, value, color, icon: Icon }: {
  label: string; value: string | number; color: string; icon: React.ElementType;
}) {
  return (
    <div className="rounded-[14px] border p-4 shadow-[var(--card-shadow)]"
      style={{ background: `${color}0a`, borderColor: `${color}28` }}>
      <div className="flex items-center gap-1.5 mb-1.5">
        <Icon size={12} style={{ color }} />
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color }}>{label}</p>
      </div>
      <p className="text-xl font-extrabold text-[var(--app-text)]">{value}</p>
    </div>
  );
}

export default function TeamPage() {
  const { user, allUsers, fetchAllUsers } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();

  useEffect(() => {
    fetchAllUsers();
    fetchTasks();
  }, [fetchAllUsers, fetchTasks]);

  const [search, setSearch]             = useState('');
  const [performanceFilter, setPerf]    = useState<PerformanceFilter>('all');

  const isManagerView = user?.role === 'manager' || user?.role === 'admin';

  const rows = useMemo<TeamRow[]>(() => {
    let team = allUsers.filter(u => u.accountStatus !== 'pending' && u.accountStatus !== 'rejected');
    
    // If manager, only show users assigned to them
    if (user?.role === 'manager') {
      team = team.filter(u => u.managerId === user.id);
    }

    const todayStr = new Date().toISOString().slice(0,10);

    const base   = team.map(member => {
      const mt    = tasks.filter(t => t.assignedTo === member.id);
      const done  = mt.filter(t => t.status === 'done').length;
      const overdue = mt.filter(t => t.dueDate && t.dueDate.slice(0, 10) < todayStr && t.status !== 'done').length;
      const total = mt.length;
      const rate  = total === 0 ? 0 : Math.round((done / total) * 100);
      return {
        id: member.id, name: member.name, role: member.role, accountStatus: member.accountStatus,
        level: member.level, xp: member.xp,
        completionRate: rate, streak: member.streak,
        totalTasks: total, doneTasks: done, overdueTasks: overdue,
        avatarUrl: member.avatarUrl,
        avatarColor: member.avatarColor,
        isTopPerformer: false, isLowActivity: false,
      };
    });
      
    return base
      .map(r => {
        const isActive = r.accountStatus === 'active';
        return {
          ...r,
          isTopPerformer: isActive && r.totalTasks > 0 && r.completionRate >= 80 && r.overdueTasks === 0,
          isLowActivity:  isActive && r.totalTasks > 0 && (r.completionRate < 50 || r.overdueTasks > 0),
        };
      })
      .sort((a, b) => b.xp - a.xp);
  }, [allUsers, tasks]);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows
      .filter(r => !term || r.name.toLowerCase().includes(term) || ROLE_LABELS[r.role].toLowerCase().includes(term))
      .filter(r => {
        if (performanceFilter === 'all')              return true;
        if (performanceFilter === 'top')              return r.isTopPerformer;
        if (performanceFilter === 'low')              return r.isLowActivity;
        if (performanceFilter === 'high-performance') return r.completionRate >= 70;
        if (performanceFilter === 'needs-attention')  return r.completionRate < 50 || r.streak <= 1;
        return true;
      });
  }, [rows, search, performanceFilter]);

  const [isGenerating, setIsGenerating] = useState<string | null>(null);

  const handleDownloadUserReport = async (userId: string) => {
    try {
      setIsGenerating(userId);
      await generateUserReport(userId);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(null);
    }
  };

  const handleDownloadManagerReport = async () => {
    if (!user) return;
    try {
      setIsGenerating('manager');
      await generateManagerReport(user.id);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(null);
    }
  };

  const stats = useMemo(() => ({
    teamSize:      rows.length,
    topPerformers: rows.filter(r => r.isTopPerformer).length,
    lowActivity:   rows.filter(r => r.isLowActivity).length,
    avgCompletion: rows.length === 0
      ? 0
      : Math.round(rows.reduce((s, r) => s + r.completionRate, 0) / rows.length),
  }), [rows]);

  if (!isManagerView) {
    return (
      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle>Team Dashboard</CardTitle>
            <CardSubtitle>This page is available for managers and admins.</CardSubtitle>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 px-6 py-5 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-label mb-1">Manager Dashboard</p>
          <h1 className="text-xl font-extrabold text-[var(--app-text)] tracking-tight">Team Performance</h1>
        </div>
        <div className="flex items-center gap-3">
          {isManagerView && (
            <button
              onClick={handleDownloadManagerReport}
              disabled={isGenerating === 'manager'}
              className="flex items-center gap-2 rounded-xl bg-[var(--brand)] text-[var(--app-surface)] px-4 py-2 text-sm font-bold shadow-[0_4px_12px_rgba(76,215,246,0.25)] hover:shadow-[0_6px_16px_rgba(76,215,246,0.35)] transition-all disabled:opacity-70"
            >
              <Download size={16} />
              {isGenerating === 'manager' ? 'Generating...' : 'Team Report'}
            </button>
          )}
        </div>
      </header>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatMini label="Team Members"    value={stats.teamSize}         color="#4cd7f6" icon={Users}          />
        <StatMini label="Top Performers"  value={stats.topPerformers}    color="#fbbf24" icon={Trophy}         />
        <StatMini label="Low Activity"    value={stats.lowActivity}      color="#f87171" icon={AlertTriangle}  />
        <StatMini label="Avg Completion"  value={`${stats.avgCompletion}%`} color="#34d399" icon={BarChart2}  />
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            label="Search member"
            placeholder="Search by name or role..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            leftIcon={<Search size={14} />}
          />
          <Select
            label="Filter by performance"
            options={PERFORMANCE_FILTER_OPTIONS.map(o => ({ value: o.value, label: o.label }))}
            value={performanceFilter}
            onChange={e => setPerf(e.target.value as PerformanceFilter)}
          />
        </div>
      </Card>

      {/* Table */}
      <div className="overflow-hidden rounded-[14px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--card-shadow)]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b border-[var(--app-border)]">
              <tr className="bg-[var(--app-surface-elevated)]">
                {['Member', 'Role', 'Level', 'XP', 'Completion', 'Streak', 'Actions'].map((h, i) => (
                  <th key={h} className={cn('px-4 py-3.5 font-semibold', i === 0 ? 'text-left' : 'text-left', i === 6 && 'text-right')}>
                    <span className="section-label">{h}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--app-border)]">
              {filteredRows.map(row => (
                <tr
                  key={row.id}
                  className={cn(
                    'transition-colors hover:bg-[var(--app-hover)]',
                    row.isTopPerformer && 'bg-[rgba(251,191,36,0.025)]',
                    row.isLowActivity  && 'bg-[rgba(248,113,113,0.025)]',
                  )}
                >
                  {/* Name + avatar */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold overflow-hidden"
                        style={{
                          background:  `${row.avatarColor ?? '#4cd7f6'}22`,
                          color:        row.avatarColor ?? '#4cd7f6',
                          boxShadow:   `0 0 0 2px ${row.avatarColor ?? '#4cd7f6'}33`,
                        }}
                      >
                        {row.avatarUrl ? (
                          <img src={row.avatarUrl} alt={row.name} className="w-full h-full object-cover" />
                        ) : (
                          row.name.charAt(0).toUpperCase()
                        )}
                      </span>
                      <div className="flex flex-col">
                        <span className="font-bold text-[var(--app-text)] flex items-center gap-2">
                          {row.name}
                          {row.accountStatus === 'suspended' && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[rgba(248,113,113,0.1)] text-[#f87171] uppercase tracking-wider font-extrabold leading-none mt-0.5 border border-[rgba(248,113,113,0.25)]">Suspended</span>}
                          {row.accountStatus === 'terminated' && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[rgba(100,116,139,0.1)] text-[#94a3b8] uppercase tracking-wider font-extrabold leading-none mt-0.5 border border-[rgba(100,116,139,0.25)]">Terminated</span>}
                        </span>
                        <p className="text-[11px] text-[var(--app-text-muted)]">{row.doneTasks}/{row.totalTasks} tasks done</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5"><RolePill role={row.role} /></td>

                  <td className="px-4 py-3.5">
                    <span className="text-[13px] font-bold text-[var(--app-text)]">{row.level}</span>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <Zap size={11} className="text-[#4cd7f6]" />
                      <span className="text-[13px] font-bold text-[#4cd7f6]">{row.xp.toLocaleString()}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5"><CompletionBar rate={row.completionRate} /></td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-[var(--app-text)]">{row.streak}d</span>
                      {row.isTopPerformer && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(251,191,36,0.12)] border border-[rgba(251,191,36,0.25)] px-2 py-0.5 text-[9px] font-bold uppercase text-[#fbbf24]">
                          <Star size={9} /> Top
                        </span>
                      )}
                      {row.isLowActivity && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(248,113,113,0.1)] border border-[rgba(248,113,113,0.22)] px-2 py-0.5 text-[9px] font-bold uppercase text-[#f87171]">
                          <TrendingDown size={9} /> Low
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <button
                      onClick={() => handleDownloadUserReport(row.id)}
                      disabled={isGenerating === row.id}
                      className="inline-flex items-center justify-center p-1.5 rounded-lg text-[var(--app-text-muted)] hover:text-[var(--brand)] hover:bg-[var(--brand-subtle)] transition-colors disabled:opacity-50"
                      title="Download Performance Report"
                    >
                      <Download size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredRows.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 border-t border-[var(--app-border)] py-12 text-[var(--app-text-muted)]">
            <Users size={22} className="opacity-40" />
            <p className="text-[13px] font-semibold">No team members match your filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
