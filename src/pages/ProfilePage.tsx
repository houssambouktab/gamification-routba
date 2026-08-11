import { useEffect, useState, useRef } from 'react';
import {
  CalendarDays, Flame, Trophy, Zap, Camera, Check, X, Loader2,
  Star, Award, CheckCircle2, Clock, ShieldCheck,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useAuthStore } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import { XP_PER_LEVEL, xpInCurrentLevel } from '../lib/constants';
import { supabase } from '../lib/supabase';

/* ─────────────────────── helpers ─────────────────────── */
function formatDate(value?: string) {
  if (!value) return 'N/A';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: '2-digit', year: 'numeric',
  }).format(new Date(value));
}
function formatRole(value?: string) {
  if (!value) return 'N/A';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/* ─────────────────────── Gamification XP pill ─────────────── */
function XpPill({
  icon: Icon, value, label, color, bg, border,
}: {
  icon: React.ElementType; value: string | number;
  label: string; color: string; bg: string; border: string;
}) {
  return (
    <div className="rounded-xl p-4 text-center" style={{ background: bg, border: `1px solid ${border}` }}>
      <Icon size={15} className="mx-auto mb-1.5" style={{ color }} />
      <p className="text-2xl font-extrabold" style={{ color }}>{value}</p>
      <p className="section-label mt-1">{label}</p>
    </div>
  );
}

/* ─────────────────────── Stat info tile ─────────────────── */
function InfoTile({
  label, value, sub, color = 'var(--app-text)',
}: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="rounded-xl border border-[var(--app-border)] p-3.5 bg-[var(--app-surface-elevated)]">
      <p className="section-label mb-1">{label}</p>
      <p className="text-xl font-bold" style={{ color }}>{value}</p>
      {sub && <p className="text-[10px] text-[var(--app-text-muted)] mt-0.5">{sub}</p>}
    </div>
  );
}

/* ─────────────────────── Badge grid ─────────────────────── */
interface EarnedBadge { id: number; name: string; description: string; icon: string; }

function useBadges(userId: string) {
  const [badges, setBadges] = useState<EarnedBadge[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase
      .from('user_badges')
      .select('badge_id, unlocked_at, badges ( id, name, description, icon )')
      .eq('user_id', userId)
      .order('unlocked_at', { ascending: false })
      .limit(6)
      .then(({ data }) => {
        if (data) {
          setBadges(data.map((row: any) => ({
            id: row.badges?.id ?? row.badge_id,
            name: row.badges?.name ?? 'Badge',
            description: row.badges?.description ?? '',
            icon: row.badges?.icon ?? '🏅',
          })));
        }
        setLoading(false);
      });
  }, [userId]);
  return { badges, loading };
}

function BadgeGrid({ userId }: { userId: string }) {
  const { badges, loading } = useBadges(userId);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-[var(--app-text-muted)]">
        <Loader2 size={12} className="animate-spin" /> Loading badges…
      </div>
    );
  }

  if (badges.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--app-border)] p-4 bg-[var(--app-surface-elevated)] text-center">
        <Award size={20} className="mx-auto mb-2 text-[var(--app-text-muted)] opacity-40" />
        <p className="text-[12px] text-[var(--app-text-muted)]">No badges earned yet</p>
        <p className="text-[11px] text-[var(--app-text-muted)] mt-0.5 opacity-60">
          Complete tasks to unlock your first badge
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {badges.map(b => (
        <div key={b.id}
          className="rounded-xl border border-[rgba(76,215,246,0.2)] bg-[var(--app-surface-elevated)] p-3 flex items-center gap-2.5 hover:border-[rgba(76,215,246,0.4)] transition-colors">
          <span className="text-xl shrink-0">{b.icon}</span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[var(--app-text)] truncate">{b.name}</p>
            <p className="text-[10px] text-[var(--app-text-muted)] truncate">{b.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────── Shared avatar + identity block ─── */
interface EditProps {
  isEditing: boolean; editName: string; isSaving: boolean;
  uploadingImage: boolean; fileInputRef: React.RefObject<HTMLInputElement>;
  onEditToggle: () => void; onSave: () => void;
  onNameChange: (v: string) => void;
  onPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function IdentityBlock({
  user, editProps,
}: { user: NonNullable<ReturnType<typeof useAuthStore>['user']>; editProps: EditProps }) {
  const {
    isEditing, editName, isSaving, uploadingImage, fileInputRef,
    onEditToggle, onSave, onNameChange, onPhotoChange,
  } = editProps;

  return (
    <div className="flex items-start gap-4">
      {/* Avatar */}
      <div className="relative group cursor-pointer shrink-0" onClick={() => fileInputRef.current?.click()}>
        <input type="file" accept="image/*" className="hidden"
          ref={fileInputRef} onChange={onPhotoChange} disabled={uploadingImage} />
        <div className="h-16 w-16 rounded-xl border border-[var(--app-border)]/40 bg-[var(--app-surface-raised)] flex items-center justify-center text-lg font-bold text-[var(--app-text)] overflow-hidden">
          {uploadingImage
            ? <Loader2 className="animate-spin text-[var(--app-text-muted)]" size={20} />
            : user.avatarUrl
              ? <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              : user.name.split(' ').map((p: string) => p[0]).join('').slice(0, 2).toUpperCase()}
        </div>
        <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Camera size={20} className="text-white" />
        </div>
      </div>

      {/* Name + email */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {isEditing
            ? <Input value={editName} onChange={e => onNameChange(e.target.value)} placeholder="Your Name" />
            : <h2 className="text-lg font-semibold text-[var(--app-text)]">{user.name}</h2>}
          {!isEditing && <Badge variant="muted" size="sm">{formatRole(user.role)}</Badge>}
        </div>
        <p className="text-sm text-[var(--app-text-subtle)] mt-1">{user.email}</p>
        <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[var(--app-text-muted)]">
          <CalendarDays size={11} />
          Joined {formatDate(user.createdAt)}
        </div>
      </div>

      {/* Edit controls */}
      <div className="flex gap-2 shrink-0">
        {isEditing ? (
          <>
            <button onClick={onEditToggle}
              className="p-2 text-[var(--app-text-muted)] hover:bg-[var(--app-hover)] rounded-md transition-colors">
              <X size={16} />
            </button>
            <button onClick={onSave} disabled={isSaving}
              className="p-2 bg-[var(--brand)] text-white hover:opacity-90 rounded-md transition-colors">
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            </button>
          </>
        ) : (
          <button onClick={onEditToggle}
            className="text-[12px] font-medium text-[var(--app-text-muted)] hover:text-[var(--brand)] border border-[var(--app-border)] hover:border-[var(--brand)]/30 px-3 py-1.5 rounded-lg transition-colors">
            Edit Profile
          </button>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────── Section label row ─────────────── */
function SectionHeader({
  icon: Icon, title, subtitle, iconColor, iconBg, iconBorder,
}: {
  icon: React.ElementType; title: string; subtitle?: string;
  iconColor: string; iconBg: string; iconBorder: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center"
        style={{ background: iconBg, border: `1px solid ${iconBorder}` }}>
        <Icon size={13} style={{ color: iconColor }} />
      </div>
      <div>
        <p className="text-[13px] font-bold text-[var(--app-text)]">{title}</p>
        {subtitle && <p className="text-[11px] text-[var(--app-text-muted)]">{subtitle}</p>}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MANAGER PROFILE
══════════════════════════════════════════════════════════ */
function ManagerProfile({ user, tasks, allUsers, editProps }: {
  user: NonNullable<ReturnType<typeof useAuthStore>['user']>;
  tasks: ReturnType<typeof useTaskStore>['tasks'];
  allUsers: ReturnType<typeof useAuthStore>['allUsers'];
  editProps: EditProps;
}) {
  const xpInLevel     = xpInCurrentLevel(user.xp);
  const createdTasks  = tasks.filter(t => t.createdBy === user.id);
  const approvedTasks = createdTasks.filter(t => t.status === 'done').length;
  const teamSize      = allUsers.filter(u => u.managerId === user.id).length;

  return (
    <Card>
      <IdentityBlock user={user} editProps={editProps} />
      <hr className="my-5 border-[var(--app-border)]" />

      <SectionHeader
        icon={Star} title="Gamification Overview"
        subtitle="+25 XP per task created · +50 XP per task approved"
        iconColor="#fbbf24" iconBg="rgba(251,191,36,0.1)" iconBorder="rgba(251,191,36,0.2)"
      />

      {/* XP · Level · Streak */}
      <div className="grid grid-cols-3 gap-3 mt-4 mb-4">
        <XpPill icon={Zap}   value={user.xp.toLocaleString()} label="Total XP"   color="#4cd7f6" bg="rgba(76,215,246,0.06)"   border="rgba(76,215,246,0.2)"   />
        <XpPill icon={Trophy} value={user.level}              label="Level"      color="#c4b5fd" bg="rgba(196,181,253,0.06)" border="rgba(196,181,253,0.2)" />
        <XpPill icon={Flame}  value={user.streak}             label="Day Streak" color="#fbbf24" bg="rgba(251,191,36,0.06)"  border="rgba(251,191,36,0.2)"  />
      </div>

      {/* XP progress bar */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[11px] uppercase tracking-wide text-[var(--app-text-muted)]">
            Progress to Level {user.level + 1}
          </p>
          <p className="text-[11px] font-semibold text-[#4cd7f6]">
            {xpInLevel.toLocaleString()} / {XP_PER_LEVEL.toLocaleString()} XP
          </p>
        </div>
        <ProgressBar value={xpInLevel} max={XP_PER_LEVEL} size="sm" variant="cyan" />
      </div>

      {/* Activity tiles */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <InfoTile label="Tasks Created"  value={createdTasks.length} sub="+25 XP each" />
        <InfoTile label="Tasks Approved" value={approvedTasks}        sub="+50 XP each" color="#34d399" />
        <InfoTile label="Team Members"   value={teamSize}             sub="under management" />
      </div>

      {/* Badges */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Award size={13} className="text-[#fbbf24]" />
          <p className="text-[12px] font-bold text-[var(--app-text)] uppercase tracking-[0.06em]">Earned Badges</p>
        </div>
        <BadgeGrid userId={user.id} />
      </div>
    </Card>
  );
}

/* ══════════════════════════════════════════════════════════
   USER PROFILE
══════════════════════════════════════════════════════════ */
function UserProfile({ user, tasks, editProps }: {
  user: NonNullable<ReturnType<typeof useAuthStore>['user']>;
  tasks: ReturnType<typeof useTaskStore>['tasks'];
  editProps: EditProps;
}) {
  const myTasks        = tasks.filter(t => t.assignedTo === user.id && !t.isArchived);
  const completedTasks = myTasks.filter(t => t.status === 'done').length;
  const pendingTasks   = myTasks.filter(t => t.status !== 'done' && t.status !== 'rejected').length;
  const xpInLevel      = xpInCurrentLevel(user.xp);

  return (
    <Card>
      <IdentityBlock user={user} editProps={editProps} />
      <hr className="my-5 border-[var(--app-border)]" />

      <SectionHeader
        icon={Zap} title="Gamification Overview"
        subtitle="Complete tasks to earn XP and unlock badges"
        iconColor="#4cd7f6" iconBg="rgba(76,215,246,0.08)" iconBorder="rgba(76,215,246,0.2)"
      />

      {/* XP · Level · Streak */}
      <div className="grid grid-cols-3 gap-3 mt-4 mb-4">
        <XpPill icon={Zap}   value={user.xp.toLocaleString()} label="Total XP"   color="#4cd7f6" bg="rgba(76,215,246,0.06)"   border="rgba(76,215,246,0.2)"   />
        <XpPill icon={Trophy} value={user.level}              label="Level"      color="#c4b5fd" bg="rgba(196,181,253,0.06)" border="rgba(196,181,253,0.2)" />
        <XpPill icon={Flame}  value={user.streak}             label="Day Streak" color="#fbbf24" bg="rgba(251,191,36,0.06)"  border="rgba(251,191,36,0.2)"  />
      </div>

      {/* XP progress bar */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[11px] uppercase tracking-wide text-[var(--app-text-muted)]">
            Progress to Level {user.level + 1}
          </p>
          <p className="text-[11px] font-semibold text-[#4cd7f6]">
            {xpInLevel.toLocaleString()} / {XP_PER_LEVEL.toLocaleString()} XP
          </p>
        </div>
        <ProgressBar value={xpInLevel} max={XP_PER_LEVEL} size="sm" variant="cyan" />
      </div>

      {/* Task tiles */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <InfoTile label="Tasks Completed" value={completedTasks} color="#34d399" />
        <InfoTile label="Tasks Pending"   value={pendingTasks} />
      </div>

      {/* Badges */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Award size={13} className="text-[#fbbf24]" />
          <p className="text-[12px] font-bold text-[var(--app-text)] uppercase tracking-[0.06em]">Earned Badges</p>
        </div>
        <BadgeGrid userId={user.id} />
      </div>
    </Card>
  );
}

/* ══════════════════════════════════════════════════════════
   ADMIN PROFILE
══════════════════════════════════════════════════════════ */
function AdminProfile({ user, tasks, editProps }: {
  user: NonNullable<ReturnType<typeof useAuthStore>['user']>;
  tasks: ReturnType<typeof useTaskStore>['tasks'];
  editProps: EditProps;
}) {
  const nonArchived    = tasks.filter(t => !t.isArchived);
  const activeTasks    = nonArchived.length;
  const completedTasks = nonArchived.filter(t => t.status === 'done').length;
  const completionRate = activeTasks > 0 ? Math.round((completedTasks / activeTasks) * 100) : 0;

  return (
    <Card>
      <IdentityBlock user={user} editProps={editProps} />
      <hr className="my-5 border-[var(--app-border)]" />

      <SectionHeader
        icon={ShieldCheck} title="Platform Overview"
        subtitle="Administrator — full platform access"
        iconColor="#c4b5fd" iconBg="rgba(196,181,253,0.08)" iconBorder="rgba(196,181,253,0.2)"
      />

      {/* Platform tiles */}
      <div className="grid grid-cols-3 gap-3 mt-4">
        <InfoTile label="Total Tasks"     value={activeTasks}          color="var(--app-text)" />
        <InfoTile label="Tasks Completed" value={completedTasks}       color="#34d399"         />
        <InfoTile label="Completion Rate" value={`${completionRate}%`} color="#4cd7f6"         />
      </div>

      {/* Account info tiles */}
      <div className="grid grid-cols-2 gap-3 mt-3">
        <div className="rounded-xl border border-[var(--app-border)] p-3.5 bg-[var(--app-surface-elevated)] flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[rgba(52,211,153,0.1)] border border-[rgba(52,211,153,0.2)] flex items-center justify-center shrink-0">
            <CheckCircle2 size={14} className="text-[#34d399]" />
          </div>
          <div>
            <p className="section-label mb-0.5">Account Status</p>
            <p className="text-[13px] font-bold text-[#34d399]">Active</p>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--app-border)] p-3.5 bg-[var(--app-surface-elevated)] flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[rgba(76,215,246,0.08)] border border-[rgba(76,215,246,0.2)] flex items-center justify-center shrink-0">
            <Clock size={14} className="text-[#4cd7f6]" />
          </div>
          <div>
            <p className="section-label mb-0.5">Member Since</p>
            <p className="text-[13px] font-bold text-[var(--app-text)]">{formatDate(user.createdAt)}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ══════════════════════════════════════════════════════════
   ROOT PAGE
══════════════════════════════════════════════════════════ */
export default function ProfilePage() {
  const { user, updateUser, allUsers, fetchAllUsers } = useAuthStore();
  const { tasks, fetchTasks } = useTaskStore();

  const [isEditing,      setIsEditing]      = useState(false);
  const [editName,       setEditName]       = useState('');
  const [isSaving,       setIsSaving]       = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchTasks();
    fetchAllUsers();
  }, [fetchTasks, fetchAllUsers]);

  if (!user) {
    return (
      <div className="px-5 py-4">
        <Card><p className="text-sm text-[var(--app-text-subtle)]">No user profile available.</p></Card>
      </div>
    );
  }

  const handleEditToggle = () => {
    if (!isEditing) setEditName(user.name);
    setIsEditing(v => !v);
  };

  const handleSave = async () => {
    if (!editName.trim()) return;
    setIsSaving(true);
    await updateUser(user.id, { name: editName });
    setIsSaving(false);
    setIsEditing(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const ext      = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${ext}`;
      const { error, data } = await supabase.storage.from('avatars').upload(fileName, file);
      if (!error && data) {
        const { data: url } = supabase.storage.from('avatars').getPublicUrl(fileName);
        await updateUser(user.id, { avatarUrl: url.publicUrl });
      } else if (error) {
        alert(`Upload failed: ${error.message}`);
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const editProps: EditProps = {
    isEditing, editName, isSaving, uploadingImage, fileInputRef,
    onEditToggle:  handleEditToggle,
    onSave:        handleSave,
    onNameChange:  setEditName,
    onPhotoChange: handlePhotoUpload,
  };

  const eyebrow =
    user.role === 'admin'   ? 'Admin Overview' :
    user.role === 'manager' ? 'Manager Overview' :
    'User Overview';

  return (
    <div className="px-5 py-5 space-y-5">
      <header>
        <p className="section-label mb-1">{eyebrow}</p>
        <h1 className="text-xl font-bold text-[var(--app-text)] tracking-tight">Profile</h1>
      </header>

      {user.role === 'manager' && (
        <ManagerProfile user={user} tasks={tasks} allUsers={allUsers} editProps={editProps} />
      )}
      {user.role === 'user' && (
        <UserProfile user={user} tasks={tasks} editProps={editProps} />
      )}
      {user.role === 'admin' && (
        <AdminProfile user={user} tasks={tasks} editProps={editProps} />
      )}
    </div>
  );
}
