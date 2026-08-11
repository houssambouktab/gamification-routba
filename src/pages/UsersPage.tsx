import { useEffect, useMemo, useState, Fragment } from 'react';
import { Navigate } from 'react-router-dom';
import { Edit3, Search, Trash2, Users as UsersIcon, ShieldCheck, Clock, UserX, Crown, Briefcase, User as UserAvatarIcon, ChevronRight, Download } from 'lucide-react';

import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAuthStore } from '../store/useAuthStore';
import { cn } from '../lib/utils';
import type { User } from '../types/user';
import { generateUserReport, generateManagerReport } from '../lib/pdfReportService';

type UserStatusFilter = 'all' | User['accountStatus'];
type UserRoleFilter   = 'all' | User['role'];

const ROLE_OPTIONS: Array<{ value: UserRoleFilter; label: string }> = [
  { value: 'all',      label: 'All roles'  },
  { value: 'admin',    label: 'Admin'      },
  { value: 'manager',  label: 'Manager'    },
  { value: 'user',     label: 'User'       },
];

const STATUS_OPTIONS: Array<{ value: UserStatusFilter; label: string }> = [
  { value: 'all',       label: 'All statuses' },
  { value: 'active',    label: 'Active'        },
  { value: 'pending',   label: 'Pending'       },
  { value: 'suspended', label: 'Suspended'     },
];

/* ── Role pill config ── */
const ROLE_CFG: Record<User['role'], { label: string; icon: React.ElementType; bg: string; text: string; border: string }> = {
  admin:    { label: 'Admin',    icon: Crown,    bg: 'rgba(210,187,255,0.12)', text: '#c4b5fd', border: 'rgba(210,187,255,0.28)' },
  manager:  { label: 'Manager', icon: Briefcase, bg: 'rgba(251,191,36,0.10)',  text: '#fbbf24', border: 'rgba(251,191,36,0.25)'  },
  user:     { label: 'User',    icon: UserAvatarIcon, bg: 'rgba(76,215,246,0.09)', text: '#4cd7f6', border: 'rgba(76,215,246,0.22)'  },
};

/* ── Status pill config ── */
const STATUS_CFG: Record<User['accountStatus'], { label: string; icon: React.ElementType; bg: string; text: string; border: string; dot: string }> = {
  active:     { label: 'Active',     icon: ShieldCheck, bg: 'rgba(52,211,153,0.10)',  text: '#34d399', border: 'rgba(52,211,153,0.25)',  dot: '#34d399' },
  pending:    { label: 'Pending',    icon: Clock,       bg: 'rgba(251,191,36,0.10)',  text: '#fbbf24', border: 'rgba(251,191,36,0.25)',  dot: '#fbbf24' },
  suspended:  { label: 'Suspended',  icon: UserX,       bg: 'rgba(248,113,113,0.10)', text: '#f87171', border: 'rgba(248,113,113,0.25)', dot: '#f87171' },
  terminated: { label: 'Terminated', icon: UserX,       bg: 'rgba(100,116,139,0.10)', text: '#94a3b8', border: 'rgba(100,116,139,0.25)', dot: '#94a3b8' },
  rejected:   { label: 'Rejected',   icon: UserX,       bg: 'rgba(239,68,68,0.10)',   text: '#f87171', border: 'rgba(239,68,68,0.25)',   dot: '#f87171' },
};

function initials(name: string) {
  return name.split(' ').filter(Boolean).map(p => p[0]).join('').slice(0, 2).toUpperCase();
}

/* ── Inline pill components ── */
function RolePill({ role }: { role: User['role'] }) {
  const cfg  = ROLE_CFG[role];
  const Icon = cfg.icon;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}` }}>
      <Icon size={10} strokeWidth={2.2} />
      {cfg.label}
    </span>
  );
}

function StatusPill({ status }: { status: User['accountStatus'] }) {
  const cfg  = STATUS_CFG[status];
  const Icon = cfg.icon;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}` }}>
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: cfg.dot }} />
      <Icon size={10} strokeWidth={2.2} />
      {cfg.label}
    </span>
  );
}

/* ── Role editor modal ── */
function RoleEditorModal({ isOpen, onClose, onSave, user }: {
  isOpen: boolean; onClose: () => void; onSave: (role: User['role']) => void; user: User | null;
}) {
  const [role, setRole] = useState<User['role']>(user?.role ?? 'user');
  useEffect(() => { if (isOpen) setRole(user?.role ?? 'user'); }, [isOpen, user]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Role" size="md">
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--app-surface-elevated)] border border-[var(--app-border)]">
          <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold"
            style={{ background: `${user?.avatarColor ?? '#4cd7f6'}22`, color: user?.avatarColor ?? '#4cd7f6' }}>
            {user?.name ? initials(user.name) : 'U'}
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--app-text)]">{user?.name}</p>
            <p className="text-xs text-[var(--app-text-muted)]">{user?.email}</p>
          </div>
        </div>
        <Select label="Role" value={role}
          onChange={(e) => setRole(e.target.value as User['role'])}
          options={[
            { value: 'admin',    label: 'Admin'    },
            { value: 'manager',  label: 'Manager'  },
            { value: 'user',     label: 'User'     },
          ]}
        />
        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={() => onSave(role)}>Save Role</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ── Stat mini card ── */
function StatCard({ label, count, color, icon: Icon }: {
  label: string; count: number; color: string; icon: React.ElementType;
}) {
  return (
    <div className="rounded-[14px] border p-4 shadow-[var(--card-shadow)]"
      style={{ background: `${color}0a`, borderColor: `${color}30` }}>
      <div className="flex items-center gap-2 mb-2">
        <Icon size={13} style={{ color }} />
        <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color }}>{label}</p>
      </div>
      <p className="text-2xl font-extrabold" style={{ color }}>{count}</p>
    </div>
  );
}

type UserTreeNode = User & { children?: User[] };

/* ── Main page ── */
export default function UsersPage() {
  const { user, allUsers, updateUser, fetchAllUsers } = useAuthStore();
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>('all');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen]     = useState(false);
  const [isGenerating, setIsGenerating]   = useState<string | null>(null);
  const [expandedManagers, setExpandedManagers] = useState<Record<string, boolean>>({});

  const handleDownloadReport = async (userId: string, isManagerReport: boolean = false) => {
    try {
      setIsGenerating(userId + (isManagerReport ? '-mgr' : '-usr'));
      if (isManagerReport) {
        await generateManagerReport(userId);
        await generateUserReport(userId);
      } else {
        await generateUserReport(userId);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(null);
    }
  };

  useEffect(() => {
    fetchAllUsers();
  }, [fetchAllUsers]);

  const toggleManager = (id: string) => setExpandedManagers(p => ({ ...p, [id]: !p[id] }));

  // 1. Exclude admins from the base list entirely
  const baseUsers = useMemo(() => allUsers.filter(u => u.role !== 'admin'), [allUsers]);

  // 2. Build the hierarchical tree
  const tree = useMemo<UserTreeNode[]>(() => {
    const managers = baseUsers.filter(u => u.role === 'manager');
    const simpleUsers = baseUsers.filter(u => u.role === 'user');

    const result: UserTreeNode[] = [];
    managers.forEach(m => {
      result.push({
        ...m,
        children: simpleUsers.filter(u => u.managerId === m.id)
      });
    });

    const assignedUserIds = new Set(result.flatMap(m => m.children?.map(c => c.id) || []));
    const unassigned = simpleUsers.filter(u => !assignedUserIds.has(u.id));
    
    result.push(...unassigned);
    return result.sort((a, b) => (b.role === 'manager' ? 1 : 0) - (a.role === 'manager' ? 1 : 0));
  }, [baseUsers]);

  // 3. Filter the tree based on search and dropdowns
  const filteredTree = useMemo(() => {
    const q = search.trim().toLowerCase();
    const match = (e: User) => {
      const matchQ      = !q || e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q);
      const matchRole   = roleFilter   === 'all' || e.role          === roleFilter;
      const matchStatus = statusFilter === 'all' || e.accountStatus === statusFilter;
      return matchQ && matchRole && matchStatus;
    };

    return tree.map(m => {
      const managerMatches = match(m);
      if (m.children) {
        const filteredChildren = m.children.filter(match);
        const childrenToShow = (managerMatches && roleFilter === 'all' && statusFilter === 'all' && q === '') 
          ? m.children 
          : filteredChildren;

        if (managerMatches || childrenToShow.length > 0) {
          return { ...m, children: childrenToShow };
        }
        return null;
      }
      return managerMatches ? m : null;
    }).filter(Boolean) as UserTreeNode[];
  }, [tree, search, roleFilter, statusFilter]);

  // Initialize and auto-expand managers by default
  useEffect(() => {
    setExpandedManagers(prev => {
      const next = { ...prev };
      let changed = false;
      
      tree.forEach(m => {
        if (m.children && m.children.length > 0) {
          // Force expand if searching/filtering, OR if it's the first time seeing this manager
          const forceExpand = search.trim() !== '' || roleFilter !== 'all' || statusFilter !== 'all';
          if (forceExpand || next[m.id] === undefined) {
            if (next[m.id] !== true) {
              next[m.id] = true;
              changed = true;
            }
          }
        }
      });
      
      return changed ? next : prev;
    });
  }, [tree, search, roleFilter, statusFilter]);

  const selectedUser = useMemo(
    () => baseUsers.find(e => e.id === editingUserId) ?? null,
    [editingUserId, baseUsers],
  );

  // Stats are calculated from all non-admin users, disregarding filters
  const activeCount     = baseUsers.filter(e => e.accountStatus === 'active').length;
  const pendingCount    = baseUsers.filter(e => e.accountStatus === 'pending').length;
  const suspendedCount  = baseUsers.filter(e => e.accountStatus === 'suspended').length;
  const terminatedCount = baseUsers.filter(e => e.accountStatus === 'terminated').length;

  const openEditor  = (e: User) => { setEditingUserId(e.id); setIsModalOpen(true); };
  const handleTerminate = (id: string) => { 
    if (id === user?.id) return; 
    if (confirm('Are you sure you want to permanently terminate this user?')) {
      updateUser(id, { accountStatus: 'terminated' }); 
    }
  };
  const handleSuspend = (u: User) => {
    if (u.id === user?.id) return;
    updateUser(u.id, { accountStatus: u.accountStatus === 'suspended' ? 'active' : 'suspended' });
  };
  const handleSaveRole = (role: User['role']) => {
    if (!selectedUser) return;
    updateUser(selectedUser.id, { role });
    setIsModalOpen(false);
    setEditingUserId(null);
  };

  // Flatten just for the "visible count"
  const visibleCount = useMemo(() => {
    let count = 0;
    filteredTree.forEach(m => {
      count += 1;
      if (m.children) count += m.children.length;
    });
    return count;
  }, [filteredTree]);

  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const renderRow = (entry: User, isChild: boolean) => {
    const isSelf = entry.id === user?.id;
    const hasChildren = !isChild && 'children' in entry && (entry as UserTreeNode).children && (entry as UserTreeNode).children!.length > 0;
    
    return (
      <tr
        key={entry.id}
        className={cn(
          'group transition-colors hover:bg-[var(--app-hover)] relative',
          isChild && 'bg-[rgba(0,0,0,0.01)]'
        )}
      >
        <td className="px-4 py-3.5 relative">
          {/* Tree connector lines */}
          {isChild && (
            <>
              <div className="absolute left-[2.25rem] top-0 bottom-0 w-px bg-[var(--app-border-strong)] opacity-50" />
              <div className="absolute left-[2.25rem] top-1/2 w-4 h-px bg-[var(--app-border-strong)] opacity-50" />
            </>
          )}

          <div className="flex items-center gap-3" style={{ paddingLeft: isChild ? '3.5rem' : '0' }}>
            {!isChild && hasChildren ? (
              <button onClick={() => toggleManager(entry.id)} className="p-1 rounded-md hover:bg-[var(--app-border)] text-[var(--app-text-muted)] transition-colors">
                <ChevronRight size={16} className={cn("transition-transform", expandedManagers[entry.id] && "rotate-90")} />
              </button>
            ) : (
              !isChild && <div className="w-6" /> // spacer
            )}

            <div
              className="h-9 w-9 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0"
              style={{
                background:  `${entry.avatarColor ?? '#4cd7f6'}22`,
                color:        entry.avatarColor ?? '#4cd7f6',
                boxShadow:   `0 0 0 2px ${entry.avatarColor ?? '#4cd7f6'}33`,
              }}
            >
              {entry.avatarUrl
                ? <img src={entry.avatarUrl} alt={entry.name} className="h-full w-full rounded-full object-cover" />
                : initials(entry.name)
              }
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-[var(--app-text)] text-[13px]">{entry.name}</p>
                {isSelf && (
                  <span className="rounded-full bg-[var(--brand-subtle)] text-[var(--brand)] border border-[rgba(76,215,246,0.2)] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide">
                    You
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--app-text-muted)] mt-0.5">{entry.email}</p>
            </div>
          </div>
        </td>

        <td className="px-4 py-3.5"><RolePill role={entry.role} /></td>
        <td className="px-4 py-3.5"><StatusPill status={entry.accountStatus} /></td>

        <td className="px-4 py-3.5">
          <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity focus-within:opacity-100">
            <button
              onClick={() => openEditor(entry)}
              title="Edit role"
              className="flex items-center gap-1.5 rounded-[9px] border border-transparent px-2.5 py-1.5 text-[11px] font-semibold text-[var(--app-text-muted)] hover:bg-[var(--brand-subtle)] hover:text-[var(--brand)] hover:border-[rgba(76,215,246,0.2)] transition-all"
            >
              <Edit3 size={12} /> Edit role
            </button>
            {entry.role !== 'manager' ? (
              <button
                onClick={() => handleDownloadReport(entry.id, false)}
                disabled={isGenerating === entry.id + '-usr'}
                title="Download User Report"
                className="flex items-center gap-1.5 rounded-[9px] border border-transparent px-2.5 py-1.5 text-[11px] font-semibold text-[var(--app-text-muted)] hover:bg-[rgba(59,130,246,0.1)] hover:text-[#3b82f6] hover:border-[rgba(59,130,246,0.2)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Download size={12} /> {isGenerating === entry.id + '-usr' ? '...' : 'User'}
              </button>
            ) : (
              <button
                onClick={() => handleDownloadReport(entry.id, true)}
                disabled={isGenerating === entry.id + '-mgr'}
                title="Download Manager Report"
                className="flex items-center gap-1.5 rounded-[9px] border border-transparent px-2.5 py-1.5 text-[11px] font-semibold text-[var(--app-text-muted)] hover:bg-[rgba(168,85,247,0.1)] hover:text-[#a855f7] hover:border-[rgba(168,85,247,0.2)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Download size={12} /> {isGenerating === entry.id + '-mgr' ? '...' : 'Manager'}
              </button>
            )}
            <button
              onClick={() => handleSuspend(entry)}
              disabled={isSelf}
              title={entry.accountStatus === 'suspended' ? 'Reactivate user' : 'Suspend user'}
              className={`flex items-center gap-1.5 rounded-[9px] border border-transparent px-2.5 py-1.5 text-[11px] font-semibold transition-all disabled:opacity-30 disabled:cursor-not-allowed ${
                entry.accountStatus === 'suspended'
                  ? 'text-[#34d399] hover:bg-[rgba(52,211,153,0.1)] hover:border-[rgba(52,211,153,0.2)]'
                  : 'text-[#fbbf24] hover:bg-[rgba(251,191,36,0.1)] hover:border-[rgba(251,191,36,0.2)]'
              }`}
            >
              <UserX size={12} /> {entry.accountStatus === 'suspended' ? 'Activate' : 'Suspend'}
            </button>
            <button
              onClick={() => handleTerminate(entry.id)}
              disabled={isSelf}
              title="Terminate user"
              className="flex items-center gap-1.5 rounded-[9px] border border-transparent px-2.5 py-1.5 text-[11px] font-semibold text-[var(--app-text-muted)] hover:bg-[rgba(248,113,113,0.1)] hover:text-[#f87171] hover:border-[rgba(248,113,113,0.2)] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Trash2 size={12} /> Terminate
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="px-6 py-5 space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-label mb-1">Admin Panel</p>
          <h1 className="text-xl font-extrabold text-[var(--app-text)] tracking-tight">User Management</h1>
          <p className="text-[12px] text-[var(--app-text-muted)] mt-0.5">Manage roles, status and access across your organization.</p>
        </div>
        <div className="flex items-center gap-2 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-xl px-3 py-2 shadow-[var(--card-shadow)]">
          <UsersIcon size={13} className="text-[var(--app-text-muted)]" />
          <span className="text-[12px] font-semibold text-[var(--app-text)]">{visibleCount} visible</span>
        </div>
      </header>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Active"     count={activeCount}     color="#34d399" icon={ShieldCheck} />
        <StatCard label="Pending"    count={pendingCount}    color="#fbbf24" icon={Clock} />
        <StatCard label="Suspended"  count={suspendedCount}  color="#f87171" icon={UserX} />
        <StatCard label="Terminated" count={terminatedCount} color="#94a3b8" icon={Trash2} />
      </div>

      {/* Filters + Table */}
      <Card className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.4fr_0.8fr_0.8fr]">
          <Input label="Search" value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email"
            leftIcon={<Search size={14} />}
          />
          <Select label="Role"   value={roleFilter}   onChange={e => setRoleFilter(e.target.value as UserRoleFilter)}   options={ROLE_OPTIONS}   />
          <Select label="Status" value={statusFilter} onChange={e => setStatusFilter(e.target.value as UserStatusFilter)} options={STATUS_OPTIONS} />
        </div>

        <div className="overflow-hidden rounded-[12px] border border-[var(--app-border)]">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--app-surface-elevated)] border-b border-[var(--app-border)]">
              <tr>
                {['User', 'Role', 'Status', 'Actions'].map((h, i) => (
                  <th key={h} className={cn('px-4 py-3 font-semibold', i === 3 ? 'text-right' : 'text-left')}>
                    <span className="section-label">{h}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--app-border)]">
              {filteredTree.map(row => (
                <Fragment key={row.id}>
                  {renderRow(row, false)}
                  {row.children && expandedManagers[row.id] && row.children.map(child => renderRow(child, true))}
                </Fragment>
              ))}

              {filteredTree.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <UsersIcon size={24} className="text-[var(--app-text-muted)] opacity-40" />
                      <p className="text-[13px] font-semibold text-[var(--app-text-muted)]">No users match your filters</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[var(--app-text-muted)]">
          <UsersIcon size={12} />
          Updates are instantly synced to the database.
        </div>
      </Card>

      <RoleEditorModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingUserId(null); }}
        onSave={handleSaveRole}
        user={selectedUser}
      />
    </div>
  );
}