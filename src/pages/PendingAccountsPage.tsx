import { useMemo, useState, useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Download, Filter, XCircle, Verified, Clock } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import type { User } from '../types/user';

const cardMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -8  },
};

/* ── Role pill — uses CSS vars so it works in both themes ── */
const ROLE_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  user: { bg: 'rgba(76,215,246,0.10)',  text: '#4cd7f6', border: 'rgba(76,215,246,0.25)' },
  manager:  { bg: 'rgba(210,187,255,0.12)', text: '#c4b5fd', border: 'rgba(210,187,255,0.28)' },
  admin:    { bg: 'rgba(251,191,36,0.10)',  text: '#fbbf24', border: 'rgba(251,191,36,0.25)' },
};

function RolePill({ role }: { role: string }) {
  const s = ROLE_STYLES[role] ?? ROLE_STYLES.user;
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
      style={{ background: s.bg, color: s.text, border: `1px solid ${s.border}` }}
    >
      {role}
    </span>
  );
}


/* ── Action buttons ── */
function ActionButton({ children, tone, onClick, disabled }: {
  children: ReactNode; tone: 'approve' | 'reject'; onClick: () => void; disabled?: boolean;
}) {
  const isApprove = tone === 'approve';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-all duration-150 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      style={{
        background: isApprove ? 'rgba(52,211,153,0.10)' : 'rgba(248,113,113,0.10)',
        color:  isApprove ? '#34d399' : '#f87171',
        border: isApprove ? '1px solid rgba(52,211,153,0.3)' : '1px solid rgba(248,113,113,0.3)',
      }}
      onMouseEnter={e => {
        if (!disabled) {
          (e.currentTarget as HTMLButtonElement).style.background = isApprove
            ? 'rgba(52,211,153,0.18)' : 'rgba(248,113,113,0.18)';
        }
      }}
      onMouseLeave={e => {
        if (!disabled) {
          (e.currentTarget as HTMLButtonElement).style.background = isApprove
            ? 'rgba(52,211,153,0.10)' : 'rgba(248,113,113,0.10)';
        }
      }}
    >
      {children}
    </button>
  );
}

/* ── Request card — full CSS-var based theming ── */
function RequestCard({ user, onApprove, onReject, managers }: {
  user: User; onApprove: (finalRole: User['role'], managerId: string | null) => void; onReject: () => void; managers: User[];
}) {
  const initials        = user.name.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('');

  // The role they asked for on signup, defaulting to user if none.
  const initialOverride = user.requestedRole ?? 'user';
  const [selectedRole, setSelectedRole] = useState<User['role']>(initialOverride as User['role']);
  const [selectedManagerId, setSelectedManagerId] = useState<string | null>(null);

  const canApprove = selectedRole !== 'user' || selectedManagerId !== null;

  return (
    <motion.article
      variants={cardMotion}
      initial="initial"
      animate="animate"
      exit="exit"
      className="group relative overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 transition-all duration-200 hover:shadow-[var(--card-shadow-lg)] hover:border-[var(--app-border-strong)]"
    >
      {/* Decorative glow */}
      <div className="pointer-events-none absolute right-0 top-0 -mr-10 -mt-10 h-28 w-28 rounded-full bg-[var(--brand-subtle)] blur-3xl opacity-40" />

      <div className="relative z-10 flex items-start justify-between gap-6">
        <div className="flex min-w-0 gap-4">
          {/* Avatar */}
          <div
            className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl text-[17px] font-extrabold shadow-inner"
            style={{
              width: '52px', height: '52px',
              background: 'var(--app-surface-elevated)',
              color: 'var(--brand)',
              border: '1px solid var(--app-border-strong)',
            }}
          >
            {initials}
          </div>

          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-[var(--app-text)] mb-0.5 group-hover:text-[var(--brand)] transition-colors">
              {user.name}
            </h3>
            <p className="text-[12px] text-[var(--app-text-muted)] mb-3">{user.email}</p>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[var(--app-text-muted)] font-semibold uppercase tracking-wider">Requested:</span>
                <RolePill role={user.requestedRole ?? 'user'} />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[var(--app-text-muted)] font-semibold uppercase tracking-wider">Override:</span>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as User['role'])}
                  className="bg-[var(--app-surface-elevated)] border border-[var(--app-border)] text-[var(--app-text)] text-[12px] rounded-md px-2 py-1 outline-none focus:border-[var(--brand)] transition-colors"
                >
                  <option value="user">User</option>
                  <option value="manager">Manager</option>
                </select>
              </div>
              
              <AnimatePresence>
                {selectedRole === 'user' && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] text-[var(--app-text-muted)] font-semibold uppercase tracking-wider">Assign Manager:</span>
                      <select
                        value={selectedManagerId || ''}
                        onChange={(e) => setSelectedManagerId(e.target.value || null)}
                        className="bg-[var(--app-surface-elevated)] border border-[var(--app-border)] text-[var(--app-text)] text-[12px] rounded-md px-2 py-1 outline-none focus:border-[var(--brand)] transition-colors w-full max-w-[150px]"
                      >
                        <option value="">Select Manager...</option>
                        {managers.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p className="mb-1 text-[10px] uppercase tracking-[0.15em] text-[var(--app-text-muted)] font-semibold">Requested</p>
          <p className="text-[12px] font-semibold text-[var(--app-text)] font-mono">
            {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}
          </p>
        </div>
      </div>

      <div className="mt-5 flex gap-3">
        <ActionButton tone="approve" disabled={!canApprove} onClick={() => onApprove(selectedRole, selectedManagerId)}>
          <CheckCircle2 size={14} /> Approve as {selectedRole.toUpperCase()}
        </ActionButton>
        <ActionButton tone="reject" onClick={onReject}>
          <XCircle size={14} /> Reject
        </ActionButton>
      </div>
    </motion.article>
  );
}

/* ── Stat pill ── */
function StatPill({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="rounded-[14px] border p-4 flex flex-col gap-1"
      style={{ background: `${color}0a`, borderColor: `${color}28` }}>
      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color }}>{label}</p>
      <p className="text-xl font-extrabold" style={{ color }}>{value}</p>
    </div>
  );
}

/* ── Main page ── */
export default function PendingAccountsPage() {
  const { user, pendingUsers, allUsers, approvePending, rejectPending, fetchPendingUsers, fetchAllUsers } = useAuthStore();
  const { sendNotification } = useNotificationStore();
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    fetchPendingUsers();
    fetchAllUsers();
  }, [fetchPendingUsers, fetchAllUsers]);

  const managers = useMemo(() => allUsers.filter(u => u.role === 'manager' && u.accountStatus === 'active'), [allUsers]);

  const sorted = useMemo(
    () => [...pendingUsers].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    [pendingUsers],
  );

  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const handleApprove = (id: string, finalRole: User['role'], managerId: string | null) => {
    approvePending(id, finalRole, managerId);
    sendNotification({ userId: id, title: 'Account Approved', message: `Your account has been approved as ${finalRole.toUpperCase()}. Welcome!`, type: 'approval' });
  };

  const handleReject = (id: string) => {
    rejectPending(id);
    sendNotification({ userId: id, title: 'Account Rejected', message: `Your access request has been rejected.`, type: 'alert' });
  };

  const handleExportCsv = () => {
    const rows = [
      ['Name', 'Email', 'Role', 'Department', 'Created At'],
      ...sorted.map(u => [u.name, u.email, u.role, u.department ?? '', u.createdAt]),
    ];
    const csv  = rows.map(r => r.map(c => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'pending-approvals.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const progressWidth = Math.min(100, Math.max(10, sorted.length * 12));

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 pb-12 pt-8">

      {/* ── Header ── */}
      <div className="flex items-end justify-between gap-6 mb-8 flex-wrap">
        <div>
          <p className="section-label mb-2">Technical Observatory // Admin</p>
          <h1 className="text-[2rem] font-extrabold text-[var(--app-text)] tracking-tight leading-tight mb-3 lg:text-[2.8rem]">
            Pending Approvals
          </h1>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-subtle)] text-[var(--brand)] border border-[rgba(76,215,246,0.25)] px-3 py-1 text-[11px] font-bold">
              <Clock size={10} /> {sorted.length} Requests Active
            </span>
            <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[var(--app-surface-raised)]">
              <div
                className="h-full rounded-full bg-[var(--brand)] shadow-[0_0_8px_rgba(76,215,246,0.4)]"
                style={{ width: `${progressWidth}%`, transition: 'width 0.6s ease' }}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilterOpen(c => !c)}
            className="flex items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-2 text-[13px] font-semibold text-[var(--app-text)] transition-colors hover:bg-[var(--app-surface-elevated)] hover:border-[var(--app-border-strong)]"
          >
            <Filter size={14} /> Filter
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-2 rounded-xl border border-[rgba(76,215,246,0.25)] bg-[var(--brand-subtle)] px-4 py-2 text-[13px] font-semibold text-[var(--brand)] transition-all hover:bg-[rgba(76,215,246,0.15)]"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filter hint */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-5"
          >
            <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-elevated)] px-4 py-3 text-[12px] text-[var(--app-text-muted)]">
              Showing all pending requests ordered by newest first. New registrations appear here automatically.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cards grid */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AnimatePresence>
          {sorted.length > 0 ? (
            sorted.map(u => (
              <RequestCard
                key={u.id}
                user={u}
                managers={managers}
                onApprove={(finalRole, managerId) => handleApprove(u.id, finalRole, managerId)}
                onReject={() => handleReject(u.id)}
              />
            ))
          ) : (
            <motion.div
              variants={cardMotion}
              initial="initial"
              animate="animate"
              className="col-span-full flex flex-col items-center justify-center py-24 text-center"
            >
              <div className="mb-6 flex h-28 w-28 items-center justify-center rounded-full border-2 border-[rgba(52,211,153,0.2)] bg-[rgba(52,211,153,0.05)] shadow-[0_0_32px_rgba(52,211,153,0.08)]">
                <Verified size={52} className="text-[#34d399]" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-[var(--app-text)]">All caught up!</h3>
              <p className="max-w-sm text-[13px] text-[var(--app-text-muted)]">
                No pending requests. New registrations will appear here automatically.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Footer stats */}
      <div className="mt-12 grid grid-cols-3 gap-4 border-t border-[var(--app-border)] pt-8">
        <StatPill label="Avg. Response Time" value="4.2 hrs" color="#4cd7f6" />
        <StatPill label="Approval Rate"      value="88%"     color="#34d399" />
        <StatPill label="Security Score"     value="A+"      color="#c4b5fd" />
      </div>
    </main>
  );
}
