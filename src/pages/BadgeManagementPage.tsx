import { useEffect, useMemo, useState } from 'react';
import { Badge as BadgeIcon, Edit3, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardSubtitle, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useAuthStore } from '../store/useAuthStore';
import { supabase } from '../lib/supabase';

type BadgeConditionType =
  // User conditions
  | 'tasks_completed' | 'xp_reached' | 'streak_reached' | 'level_reached' | 'user_tasks_approved' | 'user_completion_rate'
  // Manager conditions
  | 'tasks_created' | 'manager_tasks_approved' | 'manage_users' | 'team_completion_rate' | 'team_member_level_up'
  // Everyone conditions
  | 'account_anniversary' | 'platform_veteran' | 'community_contributor' | 'early_adopter' | 'special_event';

interface BadgeItem {
  id?: number;
  name: string;
  description: string;
  icon: string;
  conditionType: BadgeConditionType;
  conditionValue: number;
  active: boolean;
  targetRole: 'user' | 'manager' | 'all';
}

interface BadgeFormState {
  name: string;
  description: string;
  icon: string;
  conditionType: BadgeConditionType;
  conditionValue: string;
  active: boolean;
  targetRole: 'user' | 'manager' | 'all';
}

const CONDITION_OPTIONS: Array<{ value: BadgeConditionType; label: string; role: 'user' | 'manager' | 'all' }> = [
  { value: 'tasks_completed', label: 'Tasks completed', role: 'user' },
  { value: 'xp_reached', label: 'XP reached', role: 'user' },
  { value: 'streak_reached', label: 'Streak reached', role: 'user' },
  { value: 'level_reached', label: 'Level reached', role: 'user' },
  { value: 'user_tasks_approved', label: 'Tasks approved', role: 'user' },
  { value: 'user_completion_rate', label: 'Completion rate (%)', role: 'user' },

  { value: 'tasks_created', label: 'Tasks created', role: 'manager' },
  { value: 'manager_tasks_approved', label: 'Tasks approved (by manager)', role: 'manager' },
  { value: 'manage_users', label: 'Manage users count', role: 'manager' },
  { value: 'team_completion_rate', label: 'Team completion rate (%)', role: 'manager' },
  { value: 'team_member_level_up', label: 'Team members leveled up', role: 'manager' },

  { value: 'account_anniversary', label: 'Account anniversary (days)', role: 'all' },
  { value: 'platform_veteran', label: 'Platform Veteran', role: 'all' },
  { value: 'community_contributor', label: 'Community Contributor', role: 'all' },
  { value: 'early_adopter', label: 'Early Adopter', role: 'all' },
  { value: 'special_event', label: 'Special Event', role: 'all' },
];

const CONDITION_LABELS = CONDITION_OPTIONS.reduce((acc, opt) => {
  acc[opt.value] = opt.label;
  return acc;
}, {} as Record<BadgeConditionType, string>);


const emptyForm = (): BadgeFormState => ({
  name: '',
  description: '',
  icon: '🏅',
  conditionType: 'tasks_completed',
  conditionValue: '1',
  active: true,
  targetRole: 'user',
});

const iconMap: Record<BadgeConditionType, LucideIcon> = Object.keys(CONDITION_LABELS).reduce((acc, key) => {
  acc[key as BadgeConditionType] = BadgeIcon;
  return acc;
}, {} as Record<BadgeConditionType, LucideIcon>);

function formatCondition(type: BadgeConditionType, value: number) {
  return `${CONDITION_LABELS[type]} ${value.toLocaleString()}`;
}

function validateForm(form: BadgeFormState) {
  if (!form.name.trim()) return 'Name is required.';
  if (!form.description.trim()) return 'Description is required.';
  if (!form.icon.trim()) return 'Icon is required.';
  const value = Number(form.conditionValue);
  if (!Number.isFinite(value) || value <= 0) return 'Condition value must be a positive number.';
  return null;
}

function BadgeFormModal({
  isOpen,
  onClose,
  onSave,
  initialValue,
  mode,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (form: BadgeFormState) => void;
  initialValue: BadgeFormState;
  mode: 'create' | 'edit';
}) {
  const [form, setForm] = useState<BadgeFormState>(initialValue);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(initialValue);
      setError('');
    }
  }, [initialValue, isOpen]);

  // Adjust conditionType if targetRole changes and current condition is invalid for new role
  useEffect(() => {
    const validOptions = CONDITION_OPTIONS.filter(o => o.role === form.targetRole);
    if (!validOptions.some(o => o.value === form.conditionType)) {
      setForm(prev => ({ ...prev, conditionType: validOptions[0]?.value ?? 'tasks_completed' }));
    }
  }, [form.targetRole]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = validateForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await onSave(form);
    } catch (err: any) {
      setError(err.message || 'Failed to save badge');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={mode === 'create' ? 'Create Badge' : 'Edit Badge'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Name"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            placeholder="Task Sprinter"
          />
          <Input
            label="Icon"
            value={form.icon}
            onChange={(event) => setForm((current) => ({ ...current, icon: event.target.value }))}
            placeholder="⚡"
          />
        </div>

        <Textarea
          label="Description"
          value={form.description}
          onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
          rows={4}
          placeholder="Describe when this badge is unlocked"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[var(--app-text-subtle)] uppercase tracking-wider">Condition type</label>
            <select
              value={form.conditionType}
              onChange={(event) => setForm((current) => ({ ...current, conditionType: event.target.value as BadgeConditionType }))}
              className="w-full bg-[var(--app-surface-overlay)] text-[var(--app-text)] rounded-lg px-3 py-2.5 text-sm outline-none border border-transparent focus:border-[#4cd7f6]/50 focus:shadow-[0_0_0_3px_rgba(76,215,246,0.08)]"
            >
              {CONDITION_OPTIONS.filter((option) => option.role === form.targetRole).map((option) => (
                <option key={option.value} value={option.value} className="bg-[var(--app-select-option)]">
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Condition value"
            type="number"
            min={1}
            value={form.conditionValue}
            onChange={(event) => setForm((current) => ({ ...current, conditionValue: event.target.value }))}
          />
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label className="text-xs font-medium text-[var(--app-text-subtle)] uppercase tracking-wider">Target Role</label>
            <select
              value={form.targetRole}
              onChange={(event) => setForm((current) => ({ ...current, targetRole: event.target.value as 'user' | 'manager' | 'all' }))}
              className="w-full bg-[var(--app-surface-overlay)] text-[var(--app-text)] rounded-lg px-3 py-2.5 text-sm outline-none border border-transparent focus:border-[#4cd7f6]/50 focus:shadow-[0_0_0_3px_rgba(76,215,246,0.08)]"
            >
              <option value="user" className="bg-[var(--app-select-option)]">Users</option>
              <option value="manager" className="bg-[var(--app-select-option)]">Managers</option>
              <option value="all" className="bg-[var(--app-select-option)]">Everyone</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[var(--app-border)]/25 bg-[var(--app-surface-overlay)] px-4 py-3">
          <div>
            <p className="text-sm font-medium text-[var(--app-text)]">Active status</p>
            <p className="text-xs text-[var(--app-text-muted)]">Enable or disable this badge.</p>
          </div>
          <button
            type="button"
            onClick={() => setForm((current) => ({ ...current, active: !current.active }))}
            className={[
              'relative h-6 w-11 rounded-full transition-colors',
              form.active ? 'bg-[#4cd7f6]' : 'bg-[var(--app-border)]/60',
            ].join(' ')}
            aria-checked={form.active}
            role="switch"
          >
            <span
              className={[
                'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
                form.active ? 'translate-x-5' : 'translate-x-0.5',
              ].join(' ')}
            />
          </button>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} size="sm" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : (mode === 'create' ? 'Create Badge' : 'Save Changes')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function BadgeManagementPage() {
  const { user } = useAuthStore();
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBadgeId, setEditingBadgeId] = useState<number | null>(null);

  const isAdmin = user?.role === 'admin';

  const fetchBadges = async () => {
    const { data, error } = await supabase.from('badges').select('*').order('created_at', { ascending: false });
    if (!error && data) {
      setBadges(data.map((d: any) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        icon: d.icon || '🏅',
        conditionType: d.condition_type,
        conditionValue: d.condition_value,
        active: d.is_active,
        targetRole: d.target_role,
      })));
    }
  };

  useEffect(() => {
    if (isAdmin) fetchBadges();
  }, [isAdmin]);

  const selectedBadge = useMemo(
    () => badges.find((badge) => badge.id === editingBadgeId) ?? null,
    [badges, editingBadgeId]
  );

  const openCreate = () => {
    setEditingBadgeId(null);
    setIsModalOpen(true);
  };

  const openEdit = (badge: BadgeItem) => {
    setEditingBadgeId(badge.id!);
    setIsModalOpen(true);
  };

  const handleDelete = async (badgeId: number) => {
    const { error } = await supabase.from('badges').delete().eq('id', badgeId);
    if (!error) {
      setBadges((current) => current.filter((badge) => badge.id !== badgeId));
    } else {
      console.error(error);
    }
  };

  const handleToggle = async (badgeId: number, currentActive: boolean) => {
    const { error } = await supabase.from('badges').update({ is_active: !currentActive }).eq('id', badgeId);
    if (!error) {
      setBadges((current) =>
        current.map((badge) =>
          badge.id === badgeId ? { ...badge, active: !currentActive } : badge
        )
      );
    }
  };

  const handleSave = async (form: BadgeFormState) => {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      icon: form.icon.trim(),
      condition_type: form.conditionType,
      condition_value: Number(form.conditionValue),
      is_active: form.active,
      target_role: form.targetRole,
    };

    if (editingBadgeId) {
      const { error } = await supabase.from('badges').update(payload).eq('id', editingBadgeId);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('badges').insert([payload]);
      if (error) throw error;
    }

    await fetchBadges();
    setIsModalOpen(false);
    setEditingBadgeId(null);
  };

  const modalInitialValue = selectedBadge
    ? {
        name: selectedBadge.name,
        description: selectedBadge.description,
        icon: selectedBadge.icon,
        conditionType: selectedBadge.conditionType,
        conditionValue: String(selectedBadge.conditionValue),
        active: selectedBadge.active,
        targetRole: selectedBadge.targetRole,
      }
    : emptyForm();

  if (!isAdmin) {
    return (
      <div className="px-5 py-4">
        <Card>
          <CardTitle>Badge Management</CardTitle>
          <CardSubtitle>Admin access only.</CardSubtitle>
        </Card>
      </div>
    );
  }

  return (
    <div className="px-5 py-4 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--app-text)]">Badge Management</h1>
          <p className="text-sm text-[var(--app-text-muted)]">Create and manage badge rules for the platform.</p>
        </div>

        <Button size="sm" onClick={openCreate}>
          <Plus size={14} /> New Badge
        </Button>
      </header>

      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-[var(--app-border)]/25 px-5 py-4 flex items-center justify-between">
          <div>
            <CardTitle>Badges</CardTitle>
            <CardSubtitle>{badges.length} total badges</CardSubtitle>
          </div>
          <Badge variant="muted" size="sm">Admin dashboard</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead className="bg-[var(--app-surface-overlay)] text-[10px] uppercase tracking-wider text-[var(--app-text-muted)]">
              <tr>
                <th className="px-5 py-3 font-medium">Badge</th>
                <th className="px-5 py-3 font-medium">Target</th>
                <th className="px-5 py-3 font-medium">Condition</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {badges.map((badge) => {
                const Icon = iconMap[badge.conditionType];

                return (
                  <tr key={badge.id} className="border-t border-[var(--app-border)]/20">
                    <td className="px-5 py-4 align-top">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-lg bg-[var(--app-surface-overlay)] border border-[var(--app-border)]/25 flex items-center justify-center text-base">
                          <span aria-hidden="true">{badge.icon}</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-[var(--app-text)]">{badge.name}</p>
                            <Badge variant={badge.active ? 'success' : 'muted'} size="sm">
                              {badge.active ? 'active' : 'inactive'}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-[var(--app-text-subtle)] max-w-xl">{badge.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <Badge variant="muted" size="sm" className="uppercase tracking-wider text-[10px]">
                        {badge.targetRole}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <p className="text-sm text-[var(--app-text)]">{CONDITION_LABELS[badge.conditionType]}</p>
                      <p className="mt-1 text-xs text-[var(--app-text-subtle)]">Value: {badge.conditionValue.toLocaleString()}</p>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="flex items-center gap-2 text-xs text-[var(--app-text-subtle)]">
                        <Icon size={14} />
                        {formatCondition(badge.conditionType, badge.conditionValue)}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggle(badge.id!, badge.active)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--app-border)]/25 px-2.5 py-1.5 text-xs text-[var(--app-text-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                        >
                          {badge.active ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                          {badge.active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(badge)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--app-border)]/25 px-2.5 py-1.5 text-xs text-[var(--app-text-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(badge.id!)}
                          className="inline-flex items-center gap-1 rounded-md border border-red-500/20 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <p className="text-[10px] uppercase tracking-wider text-[var(--app-text-muted)]">Active badges</p>
          <p className="mt-1 text-2xl font-bold text-[var(--app-text)]">{badges.filter((badge) => badge.active).length}</p>
        </Card>
        <Card>
          <p className="text-[10px] uppercase tracking-wider text-[var(--app-text-muted)]">Inactive badges</p>
          <p className="mt-1 text-2xl font-bold text-[var(--app-text)]">{badges.filter((badge) => !badge.active).length}</p>
        </Card>
        <Card>
          <p className="text-[10px] uppercase tracking-wider text-[var(--app-text-muted)]">Rules tracked</p>
          <p className="mt-1 text-2xl font-bold text-[var(--app-text)]">{CONDITION_OPTIONS.length}</p>
        </Card>
      </div>

      <BadgeFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBadgeId(null);
        }}
        onSave={handleSave}
        initialValue={modalInitialValue}
        mode={editingBadgeId ? 'edit' : 'create'}
      />
    </div>
  );
}