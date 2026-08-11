import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import {
  Zap,
  TrendingUp,
  Flame,
  CheckCircle2,
  Users,
  AlertCircle,
  Bell,
  Activity,
  UserCheck,
  Clock,
  Star,
  Eye,
  XCircle,
  Trophy,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import { useNotificationStore } from '../store/useNotificationStore';
import { Card, CardHeader, CardTitle, CardSubtitle } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { supabase } from '../lib/supabase';

type Role = 'user' | 'manager' | 'admin';

/* ── Chart tooltip style ── */
const tooltipStyle = {
  backgroundColor: 'var(--tooltip-bg)',
  border: '1px solid var(--tooltip-border)',
  borderRadius: '10px',
  fontSize: '11px',
  color: 'var(--app-text)',
  boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
};

const axisTickStyle = { fontSize: 10, fill: 'var(--app-text-muted)' };
const gridStyle = { stroke: 'var(--app-border)', strokeDasharray: '3 3' };

/* ── Helpers for user dashboard ── */

// Returns Mon-Sun labels for the ISO week containing `date`
function getWeekDays(date: Date) {
  const day = date.getDay(); // 0=Sun
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((day + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const NOTIF_ICON_MAP: Record<string, React.ElementType> = {
  task: CheckCircle2,
  badge: Trophy,
  system: Bell,
  approval: CheckCircle2,
  alert: AlertCircle,
  analytics: Activity,
};

const BADGE_ICON_MAP: Record<string, React.ElementType> = {
  'Task Sprinter': Star,
  'Team Ally': Users,
  'Weekly Streak': Flame,
};

// Helper: week boundaries (monday-based)
function weekBounds(weeksAgo: number): [Date, Date] {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7) - weeksAgo * 7);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return [monday, sunday];
}

function taskInWeek(task: { validatedAt?: string; createdAt?: string }, weeksAgo: number) {
  const ref = new Date(task.validatedAt ?? task.createdAt ?? 0);
  const [start, end] = weekBounds(weeksAgo);
  return ref >= start && ref <= end;
}

/* ── Shared components ── */
function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-start justify-between flex-wrap gap-4">
      <div>
        <p className="section-label mb-1">{eyebrow}</p>
        <h1 className="text-2xl font-bold text-[var(--app-text)] tracking-tight">{title}</h1>
      </div>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </div>
  );
}

interface ListItem {
  text: string;
  icon: React.ElementType;
  color?: string;
}

function ListCard({ title, items, iconColor }: { title: string; items: ListItem[]; iconColor?: string }) {
  return (
    <Card padding="none">
      <div className="px-5 py-4 border-b border-[var(--app-border)]">
        <CardTitle>{title}</CardTitle>
      </div>
      <div className="divide-y divide-[var(--app-border)]">
        {items.map((item, i) => {
          const Icon = item.icon;
          const color = item.color ?? iconColor ?? 'text-[var(--app-text-muted)]';
          return (
            <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--app-hover)] transition-colors">
              <div className={`shrink-0 ${color}`}>
                <Icon size={13} />
              </div>
              <p className="text-[12px] text-[var(--app-text-subtle)] leading-snug">{item.text}</p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {subtitle && <CardSubtitle>{subtitle}</CardSubtitle>}
      </CardHeader>
      <div className="h-56">{children}</div>
    </Card>
  );
}

/* ── User Dashboard ── */
export function UserDashboard() {
  const { user } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();
  const { notifications } = useNotificationStore();
  const [unlockedBadges, setUnlockedBadges] = useState<any[]>([]);

  useEffect(() => { 
    fetchTasks(); 
    
    const fetchUserBadges = async () => {
      if (!user) return;
      const { data: userBadges } = await supabase
        .from('user_badges')
        .select(`
          badge_id,
          badges (
            name
          )
        `)
        .eq('user_id', user.id)
        .order('unlocked_at', { ascending: false })
        .limit(3);
        
      if (userBadges) {
        setUnlockedBadges(userBadges);
      }
    };
    
    fetchUserBadges();
  }, [fetchTasks, user]);

  const uid = user?.id ?? '';
  const now = new Date();
  const currentYear = now.getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const todayStr = now.toISOString().slice(0, 10);

  // ── Active (non-archived) tasks assigned to this user ──
  const userTasks = tasks.filter(t => t.assignedTo === uid && !t.isArchived);
  const doneTasks = userTasks.filter(t => t.status === 'done');
  const pendingReviews = userTasks.filter(t => t.status === 'pending_review').length;
  const rejectedTasks  = userTasks.filter(t => t.status === 'rejected').length;

  // ── 1. Tasks Completed This Week (Bar chart — daily, Mon→Sun) ──
  // Source: tasks table → status='done', assignedTo=user.id
  // Date used: validatedAt if present, otherwise createdAt (both from tasks row)
  const weekDays = getWeekDays(now);
  const tasksWeekData = weekDays.map((d, i) => {
    const ds = d.toISOString().slice(0, 10);
    const count = doneTasks.filter(t => {
      const ref = (t.validatedAt ?? t.createdAt ?? '').slice(0, 10);
      return ref === ds;
    }).length;
    return { day: DAY_LABELS[i], completed: count };
  });

  // ── 2. XP Over Time (Line chart — full year, cumulative) ──
  // Source: tasks table → xpReward of done tasks, grouped by validatedAt month
  const minUserYear = user ? new Date(user.createdAt).getFullYear() : currentYear;
  const minTaskYear = doneTasks.length ? Math.min(...doneTasks.map(t=>new Date(t.validatedAt ?? t.createdAt ?? now).getFullYear())) : currentYear;
  const startYear = Math.min(minUserYear, minTaskYear, currentYear);
  const years = Array.from({length: currentYear - startYear + 1}, (_, i) => currentYear - i);

  const yearMonths = Array.from({ length: 12 }, (_, i) => {
    return { year: selectedYear, month: i };
  });

  const totalEarnedInOrAfter = doneTasks.reduce((s, t) => {
    const refYear = new Date(t.validatedAt ?? t.createdAt ?? now).getFullYear();
    return refYear >= selectedYear ? s + (t.xpReward ?? 0) : s;
  }, 0);
  
  let runningXp = (user?.xp ?? 0) - totalEarnedInOrAfter;
  
  const xpTrendData = yearMonths.map(({ year, month }) => {
    const earned = doneTasks
      .filter(t => {
        const r = new Date(t.validatedAt ?? t.createdAt ?? now);
        return r.getFullYear() === year && r.getMonth() === month;
      })
      .reduce((s, t) => s + (t.xpReward ?? 0), 0);
    runningXp += earned;
    return { month: MONTH_LABELS[month], xp: runningXp };
  });

  // ── 3. Due Today ──
  // Source: tasks table → dueDate === today, status != done, not archived
  const dueTodayItems = userTasks
    .filter(t => (t.dueDate ?? '').slice(0, 10) === todayStr && t.status !== 'done')
    .slice(0, 5)
    .map(t => ({ text: t.title, icon: Clock }));

  // ── 4. Overdue Tasks ──
  // Source: tasks table → dueDate < today, status != done, not archived
  const overdueItems = userTasks
    .filter(t => t.dueDate && t.dueDate.slice(0, 10) < todayStr && t.status !== 'done')
    .slice(0, 5)
    .map(t => ({ text: t.title, icon: AlertCircle }));

  // ── 5. Recent Notifications ──
  // Source: useNotificationStore (persisted in localStorage, fed by task events)
  const recentNotifItems = notifications.slice(0, 5).map(n => ({
    text: n.message,
    icon: NOTIF_ICON_MAP[n.type] ?? Bell,
  }));

  // ── 6. Last Unlocked Badges ──
  // Source: user_badges table joined with badges
  const badgeItems = unlockedBadges.map(ub => {
    const badgeName = ub.badges?.name || 'Unknown Badge';
    return {
      text: badgeName,
      icon: BADGE_ICON_MAP[badgeName] ?? Trophy,
    };
  });

  const completedCount = doneTasks.length;
  const thisWeekCompleted = tasksWeekData.reduce((s, d) => s + d.completed, 0);

  return (
    <div className="p-6 space-y-6">
      <PageHeader eyebrow="User Dashboard" title="Performance Overview">
        <select 
          value={selectedYear} 
          onChange={(e)=>setSelectedYear(Number(e.target.value))}
          className="bg-[var(--app-surface-elevated)] border border-[var(--app-border-strong)] rounded-xl px-3 py-2 text-[13px] font-semibold text-[var(--app-text)] focus:outline-none focus:border-[var(--brand)] cursor-pointer shadow-[var(--card-shadow)]"
        >
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <StatCard label="Total XP" value={(user?.xp ?? 0).toLocaleString()} icon={Zap} variant="cyan" trend={{ value: thisWeekCompleted, label: 'tasks this week' }} />
        <StatCard label="Level" value={user?.level ?? 1} icon={TrendingUp} variant="violet" />
        <StatCard label="Streak" value={`${user?.streak ?? 0}d`} icon={Flame} variant="amber" />
        <StatCard label="Pending" value={pendingReviews} icon={Eye} variant="violet" />
        <StatCard label="Rejected" value={rejectedTasks} icon={XCircle} variant="default" />
        <StatCard label="Done" value={completedCount} icon={CheckCircle2} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Chart 1: tasks completed per day this week — from tasks table (status=done, validatedAt/createdAt) */}
        <ChartCard title="Tasks Completed This Week" subtitle="Daily completions · current ISO week">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={tasksWeekData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="day" tick={axisTickStyle} axisLine={false} tickLine={false} />
              <YAxis width={60} tick={axisTickStyle} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(76,215,246,0.04)' }} />
              <Bar dataKey="completed" fill="#4cd7f6" radius={[5, 5, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 2: cumulative XP per month over the full year — from tasks.xpReward + user.xp */}
        <ChartCard title="XP Over Time" subtitle="Cumulative XP · full year">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={xpTrendData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c4b5fd" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#c4b5fd" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="month" tick={axisTickStyle} axisLine={false} tickLine={false} />
              <YAxis width={60} tick={axisTickStyle} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="xp" stroke="#c4b5fd" strokeWidth={2.5} dot={{ fill: '#c4b5fd', r: 4, strokeWidth: 0 }} activeDot={{ r: 6, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Due Today — tasks.due_date = today, status != done */}
        <ListCard
          title={`Due Today (${dueTodayItems.length})`}
          items={dueTodayItems.length ? dueTodayItems : [{ text: 'No tasks due today 🎉', icon: CheckCircle2 }]}
          iconColor="text-[#4cd7f6]"
        />
        {/* Overdue — tasks.due_date < today, status != done */}
        <ListCard
          title={`Overdue (${overdueItems.length})`}
          items={overdueItems.length ? overdueItems : [{ text: 'No overdue tasks ✓', icon: CheckCircle2 }]}
          iconColor="text-[#f87171]"
        />
        {/* Notifications — useNotificationStore, last 5 */}
        <ListCard
          title="Recent Notifications"
          items={recentNotifItems.length ? recentNotifItems : [{ text: 'No notifications yet', icon: Bell }]}
          iconColor="text-[#fbbf24]"
        />
        {/* Badges — BADGES array (unlocked=true), last 3 */}
        <ListCard
          title="Last Unlocked Badges"
          items={badgeItems.length ? badgeItems : [{ text: 'No badges yet', icon: Star }]}
          iconColor="text-[#c4b5fd]"
        />
      </div>
    </div>
  );
}

/* ── Manager Dashboard ── */
export function ManagerDashboard() {
  const { user, allUsers, fetchAllUsers } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();

  useEffect(() => {
    fetchTasks();
    fetchAllUsers();
  }, [fetchTasks, fetchAllUsers]);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  // Team members under this manager
  const teamMembers = allUsers.filter(u => u.managerId === user?.id);
  const teamIds = new Set(teamMembers.map(u => u.id));
  if (user?.id) teamIds.add(user.id);
  const teamTasks = tasks.filter(t => teamIds.has(t.assignedTo) && !t.isArchived);

  const totalTasks     = teamTasks.length;
  const completedTasks = teamTasks.filter(t => t.status === 'done').length;
  const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const pendingReviews = teamTasks.filter(t => t.status === 'pending_review').length;
  const overdueTasks   = teamTasks.filter(t => t.dueDate && t.dueDate.slice(0,10) < todayStr && t.status !== 'done').length;
  const activeUsers    = teamMembers.filter(u => u.accountStatus === 'active').length;

  // ── Chart 1: Team Productivity – done tasks per week (last 4 weeks) ──
  // Source: tasks table → status='done', assignedTo in teamIds, grouped by validatedAt week
  // Target logic: W1 uses team-size baseline (3 tasks/member); each subsequent week's target
  // is the previous week's actual completions +10% growth ambition (min 5, rounded).
  const weeklyCompletions = [3, 2, 1, 0].map(ago =>
    teamTasks.filter(t => t.status === 'done' && taskInWeek(t, ago)).length
  );
  const baseTarget = Math.max(teamMembers.length * 3, 5);
  const teamProductivity = [3, 2, 1, 0].map((ago, idx) => {
    let target: number;
    if (idx === 0) {
      target = baseTarget;
    } else {
      // Previous week's actual + 10% growth ambition
      const prevCompleted = weeklyCompletions[idx - 1];
      target = prevCompleted > 0
        ? Math.max(Math.round(prevCompleted * 1.1), baseTarget)
        : baseTarget;
    }
    return {
      week: `W${4 - ago}`,
      completed: weeklyCompletions[idx],
      target,
    };
  });

  const activeTeamMembers = teamMembers.filter(u => u.accountStatus !== 'terminated');

  // ── Chart 2: Tasks Per Member – total active tasks per active team member ──
  // Source: tasks table → assignedTo = member.id, not archived
  const tasksPerMember = activeTeamMembers
    .map(u => ({
      member: u.name.split(' ')[0],
      tasks: teamTasks.filter(t => t.assignedTo === u.id).length,
    }))
    .sort((a, b) => b.tasks - a.tasks)
    .slice(0, 6);

  // ── Users At Risk – members with overdue tasks ──
  // Source: tasks table → dueDate < today, status != done
  const usersAtRisk = activeTeamMembers
    .map(u => {
      const overdue = teamTasks.filter(t => t.assignedTo === u.id && t.dueDate && t.dueDate.slice(0,10) < todayStr && t.status !== 'done').length;
      return { u, overdue };
    })
    .filter(({ overdue }) => overdue > 0)
    .sort((a, b) => b.overdue - a.overdue)
    .slice(0, 5)
    .map(({ u, overdue }) => ({
      text: `${u.name}: ${overdue} overdue task${overdue > 1 ? 's' : ''}`,
      icon: AlertCircle,
    }));

  // ── Top Performers – members with most done tasks this week ──
  // Source: tasks table → status='done', validatedAt in current week
  const topPerformers = [...activeTeamMembers, ...(user ? [user] : [])]
    .map(u => {
      const done = teamTasks.filter(t => t.assignedTo === u.id && t.status === 'done' && taskInWeek(t, 0)).length;
      return { u, done };
    })
    .filter(({ done }) => done > 0)
    .sort((a, b) => b.done - a.done)
    .slice(0, 5)
    .map(({ u, done }) => ({
      text: `${u.name}: ${done} task${done > 1 ? 's' : ''} this week`,
      icon: Star,
    }));

  // ── Team Alerts – summary of critical stats ──
  // Source: computed from tasks + users
  const urgentUnassigned = tasks.filter(t => t.priority === 'urgent' && !teamIds.has(t.assignedTo)).length;
  const teamAlerts = [
    overdueTasks > 0 && { text: `${overdueTasks} overdue task${overdueTasks > 1 ? 's' : ''} require escalation`, icon: AlertCircle },
    pendingReviews > 0 && { text: `${pendingReviews} task${pendingReviews > 1 ? 's' : ''} awaiting your review`, icon: Eye },
    urgentUnassigned > 0 && { text: `${urgentUnassigned} urgent task${urgentUnassigned > 1 ? 's' : ''} pending assignment`, icon: Bell },
    usersAtRisk.length > 0 && { text: `${usersAtRisk.length} member${usersAtRisk.length > 1 ? 's' : ''} with overdue tasks`, icon: Users },
  ].filter(Boolean) as { text: string; icon: React.ElementType }[];

  return (
    <div className="p-6 space-y-6">
      <PageHeader eyebrow="Manager Dashboard" title="Team Performance" />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Completion Rate" value={`${completionRate}%`} icon={TrendingUp} variant="amber" />
        <StatCard label="Total Tasks" value={totalTasks} icon={CheckCircle2} variant="cyan" />
        <StatCard label="Pending Reviews" value={pendingReviews} icon={Eye} variant="violet" />
        <StatCard label="Overdue Tasks" value={overdueTasks} icon={AlertCircle} />
        <StatCard label="Active Users" value={activeUsers} icon={Users} variant="violet" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* tasks.status=done grouped by validatedAt week — last 4 weeks */}
        <ChartCard title="Team Productivity (Weekly)" subtitle="Done tasks vs target · last 4 weeks">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={teamProductivity} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="week" tick={axisTickStyle} axisLine={false} tickLine={false} />
              <YAxis width={60} tick={axisTickStyle} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--app-text-muted)' }} />
              <Line type="monotone" dataKey="completed" stroke="#4cd7f6" strokeWidth={2.5} dot={{ fill: '#4cd7f6', r: 4, strokeWidth: 0 }} name="Completed" />
              <Line type="monotone" dataKey="target" stroke="#c4b5fd" strokeWidth={2} strokeDasharray="5 4" dot={false} name="Target" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* tasks assigned to each team member, total count */}
        <ChartCard title="Tasks Per Member" subtitle="Total assigned tasks per member">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={tasksPerMember} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="member" tick={axisTickStyle} axisLine={false} tickLine={false} />
              <YAxis width={60} tick={axisTickStyle} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(76,215,246,0.04)' }} />
              <Bar dataKey="tasks" fill="#4cd7f6" radius={[5, 5, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* members where dueDate < today & status != done */}
        <ListCard
          title={`Users At Risk (${usersAtRisk.length})`}
          items={usersAtRisk.length ? usersAtRisk : [{ text: 'All members on track ✓', icon: CheckCircle2 }]}
          iconColor="text-[#f87171]"
        />
        {/* members with most done tasks this ISO week */}
        <ListCard
          title="Top Performers This Week"
          items={topPerformers.length ? topPerformers : [{ text: 'No completed tasks yet this week', icon: Clock }]}
          iconColor="text-[#fbbf24]"
        />
        {/* computed from overdue count, pending reviews, urgent tasks */}
        <ListCard
          title="Team Alerts"
          items={teamAlerts.length ? teamAlerts : [{ text: 'No alerts — team is on track ✓', icon: CheckCircle2 }]}
          iconColor="text-[#f87171]"
        />
      </div>
    </div>
  );
}

/* ── Admin Dashboard ── */
export function AdminDashboard() {
  const { allUsers, fetchAllUsers, pendingUsers, fetchPendingUsers } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();
  const { notifications } = useNotificationStore();

  useEffect(() => {
    fetchAllUsers();
    fetchPendingUsers();
    fetchTasks();
  }, [fetchAllUsers, fetchPendingUsers, fetchTasks]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const todayStr = now.toISOString().slice(0, 10);

  const normalUsers = allUsers.filter(u => u.role !== "admin");
  const pendingAccounts      = pendingUsers.length;
  const activeTasks          = tasks.filter(t => !t.isArchived);
  const totalTasks           = activeTasks.length;
  const completedTasks       = activeTasks.filter(t => t.status === 'done').length;
  const globalCompletionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const minUserYear = normalUsers.length ? Math.min(...normalUsers.map(u => new Date(u.createdAt).getFullYear())) : currentYear;
  const minTaskYear = activeTasks.length ? Math.min(...activeTasks.map(t => new Date(t.createdAt).getFullYear())) : currentYear;
  const startYear = Math.min(minUserYear, minTaskYear, currentYear);
  const years = Array.from({length: currentYear - startYear + 1}, (_, i) => currentYear - i);

  // Generate 12 months for the selected year
  const yearMonths = Array.from({ length: 12 }, (_, i) => {
    return { year: selectedYear, month: i, label: MONTH_LABELS[i] };
  });

  // Chart 1: Users Growth – cumulative count by users.created_at month
  const usersGrowthData = (() => {
    let total = normalUsers.filter(u => new Date(u.createdAt).getFullYear() < selectedYear).length;
    return yearMonths.map(({ year, month, label }) => {
      total += normalUsers.filter(u => {
        const d = new Date(u.createdAt);
        return d.getFullYear() === year && d.getMonth() === month;
      }).length;
      return { month: label, users: total };
    });
  })();

  // Chart 2: Tasks Activity – tasks.created_at (created) / tasks.validated_at (completed) per month
  const tasksActivityData = yearMonths.map(({ year, month, label }) => ({
    month: label,
    created:   activeTasks.filter(t => { const d = new Date(t.createdAt); return d.getFullYear() === year && d.getMonth() === month; }).length,
    completed: activeTasks.filter(t => { if (t.status !== 'done') return false; const d = new Date(t.validatedAt ?? t.createdAt); return d.getFullYear() === year && d.getMonth() === month; }).length,
  }));

  // Chart 3: Role Distribution – live count from users.role
  const roleDistribution = [
    { name: 'Users',    value: allUsers.filter(u => u.role === 'user').length,    color: '#4cd7f6' },
    { name: 'Managers', value: allUsers.filter(u => u.role === 'manager').length, color: '#fbbf24' },
  ].filter(r => r.value > 0);

  // Recent Activity – notifications store (real events from task/user actions)
  const recentActivity = notifications.slice(0, 6).map(n => ({
    text: n.message,
    icon: NOTIF_ICON_MAP[n.type] ?? Bell,
    color: n.type === 'task' || n.type === 'approval' ? 'text-[#34d399]' : n.type === 'alert' ? 'text-[#f87171]' : n.type === 'analytics' ? 'text-[#fbbf24]' : n.type === 'badge' ? 'text-[#c4b5fd]' : 'text-[#4cd7f6]',
  }));

  // System Alerts – computed from live task + user stats
  const globalOverdue = activeTasks.filter(t => t.dueDate && t.dueDate.slice(0, 10) < todayStr && t.status !== 'done').length;
  const urgentTodo    = activeTasks.filter(t => t.priority === 'urgent' && t.status === 'todo').length;
  const systemAlerts = [
    globalOverdue   > 0 && { text: `${globalOverdue} overdue tasks across all teams`,          icon: AlertCircle, color: 'text-[#f87171]' },
    pendingAccounts > 0 && { text: `${pendingAccounts} account${pendingAccounts > 1 ? 's' : ''} awaiting approval`, icon: UserCheck, color: 'text-[#fbbf24]' },
    urgentTodo      > 0 && { text: `${urgentTodo} urgent task${urgentTodo > 1 ? 's' : ''} not yet started`,        icon: AlertCircle, color: 'text-[#f87171]' },
  ].filter(Boolean) as { text: string; icon: React.ElementType; color: string }[];

  return (
    <div className="p-6 space-y-6">
      <PageHeader eyebrow="Admin Dashboard" title="Platform Control Center">
        <select 
          value={selectedYear} 
          onChange={(e)=>setSelectedYear(Number(e.target.value))}
          className="bg-[var(--app-surface-elevated)] border border-[var(--app-border-strong)] rounded-xl px-3 py-2 text-[13px] font-semibold text-[var(--app-text)] focus:outline-none focus:border-[var(--brand)] cursor-pointer shadow-[var(--card-shadow)]"
        >
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users"      value={normalUsers.length}                    icon={Users}       variant="cyan"   />
        <StatCard label="Pending Accounts" value={pendingAccounts}               icon={UserCheck}   variant="amber"  />
        <StatCard label="Total Tasks"      value={totalTasks.toLocaleString()}   icon={CheckCircle2}                 />
        <StatCard label="Completion Rate"  value={`${globalCompletionRate}%`}    icon={TrendingUp}  variant="violet" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* users.created_at cumulative by month */}
        <ChartCard title="Users Growth" subtitle="Cumulative users · full year">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={usersGrowthData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4cd7f6" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#4cd7f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="month" tick={axisTickStyle} axisLine={false} tickLine={false} />
              <YAxis width={60} tick={axisTickStyle} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="users" stroke="#4cd7f6" strokeWidth={2.5} dot={{ fill: '#4cd7f6', r: 4, strokeWidth: 0 }} activeDot={{ r: 6, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* tasks.created_at vs tasks.validated_at grouped by month */}
        <ChartCard title="Tasks Activity" subtitle="Created vs completed · full year">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={tasksActivityData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4cd7f6" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#4cd7f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey="month" tick={axisTickStyle} axisLine={false} tickLine={false} />
              <YAxis width={60} tick={axisTickStyle} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax * 1.1))]} tickFormatter={(val) => val >= 1000 ? (val / 1000).toFixed(1) + "k" : val} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--app-text-muted)' }} />
              <Area type="monotone" dataKey="created"   stroke="#fbbf24" fill="url(#createdGrad)"   strokeWidth={2} name="Created"   />
              <Area type="monotone" dataKey="completed" stroke="#4cd7f6" fill="url(#completedGrad)" strokeWidth={2} name="Completed" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* users.role counted live */}
        <ChartCard title="Role Distribution" subtitle="Live role breakdown · all active users">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={roleDistribution} cx="50%" cy="50%" outerRadius={72} innerRadius={40} dataKey="value" paddingAngle={3}>
                {roleDistribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--app-text-muted)' }} iconSize={8} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* notifications store — real events */}
        <Card padding="none">
          <div className="px-5 py-4 border-b border-[var(--app-border)] flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-[rgba(76,215,246,0.1)] flex items-center justify-center">
              <Activity size={13} className="text-[#4cd7f6]" />
            </div>
            <CardTitle>Recent Activity</CardTitle>
          </div>
          <div className="divide-y divide-[var(--app-border)]">
            {recentActivity.length ? recentActivity.map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5 hover:bg-[var(--app-hover)] transition-colors">
                  <Icon size={13} className={item.color} />
                  <p className="text-[12px] text-[var(--app-text-subtle)]">{item.text}</p>
                </div>
              );
            }) : <div className="px-5 py-6 text-center text-[12px] text-[var(--app-text-muted)]">No activity yet — approve tasks to see events here</div>}
          </div>
        </Card>

        {/* computed from tasks + users stats */}
        <Card padding="none">
          <div className="px-5 py-4 border-b border-[var(--app-border)] flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-[rgba(251,191,36,0.1)] flex items-center justify-center">
              <Bell size={13} className="text-[#fbbf24]" />
            </div>
            <CardTitle>System Alerts</CardTitle>
          </div>
          <div className="divide-y divide-[var(--app-border)]">
            {systemAlerts.length ? systemAlerts.map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5 hover:bg-[var(--app-hover)] transition-colors">
                  <Icon size={13} className={item.color} />
                  <p className="text-[12px] text-[var(--app-text-subtle)]">{item.text}</p>
                </div>
              );
            }) : <div className="px-5 py-6 text-center text-[12px] text-[var(--app-text-muted)]">All systems normal ✓</div>}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const role = (user?.role ?? 'user') as Role;

  if (role === 'admin')   return <AdminDashboard />;
  if (role === 'manager') return <ManagerDashboard />;
  return <UserDashboard />;
}

