import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Input, Textarea, Select } from '../ui/Input';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../store/useAuthStore';
import type { Task } from '../../types/task';
import { format } from 'date-fns';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task?: Task;
  defaultStatus?: Task['status'];
  canAssign?: boolean;
  onSave: (task: Partial<Task>) => void;
}

const TYPE_OPTIONS = [

  { value: 'bug_fix', label: 'Bug Fix' },
  { value: 'feature', label: 'Feature' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'testing', label: 'Testing' },
  { value: 'design', label: 'Design' },
  { value: 'research', label: 'Research' },
  { value: 'training', label: 'Training' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'analytics', label: 'Analytics' },
];

const PRIORITY_OPTIONS = [
  { value: 'low',    label: '⬇ Low' },
  { value: 'medium', label: '➡ Medium' },
  { value: 'high',   label: '⬆ High' },
  { value: 'urgent', label: '🔴 Urgent' },
];

const STATUS_OPTIONS = [
  { value: 'todo',           label: 'Todo' },
  { value: 'in-progress',    label: 'In Progress' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'done',           label: 'Done' },
  { value: 'rejected',       label: 'Rejected' },
];

export function TaskModal({ isOpen, onClose, task, defaultStatus = 'todo', canAssign = true, onSave }: TaskModalProps) {
  const isEdit = !!task;
  const { allUsers, user } = useAuthStore();
  const isUser = user?.role === 'user';

  const assigneeOptions = allUsers
    .filter((u) => {
      if (u.accountStatus !== 'active') return false;
      if (user?.role === 'manager') {
        return u.managerId === user.id && u.role === 'user';
      }
      return true;
    })
    .map((u) => ({ value: u.id, label: `${u.name} (${u.role})` }));

  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'feature' as Task['type'],
    priority: 'medium' as Task['priority'],
    status: defaultStatus,
    assignedTo: assigneeOptions[0]?.value ?? '',
    dueDate: '',
    xpReward: 100,
    comment: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when task changes
  useEffect(() => {
    if (task) {
      setForm({
        title: task.title,
        description: task.description ?? '',
        type: task.type ?? 'feature',
        priority: task.priority,
        status: task.status,
        assignedTo: task.assignedTo,
        dueDate: task.dueDate ? format(new Date(task.dueDate), 'yyyy-MM-dd') : '',
        xpReward: task.xpReward,
        comment: task.comment ?? '',
      });
    } else {
      setForm({
        title: '',
        description: '',
        type: 'feature',
        priority: 'medium',
        status: defaultStatus,
        assignedTo: assigneeOptions[0]?.value ?? '',
        dueDate: '',
        xpReward: 100,
        comment: '',
      });
    }
    setErrors({});
  }, [task, isOpen, defaultStatus]);

  const set = <K extends keyof typeof form>(key: K, val: typeof form[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleSave = () => {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (form.xpReward < 0) errs.xpReward = 'Must be positive';
    if (Object.keys(errs).length) { setErrors(errs); return; }

    onSave({
      ...form,
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Task' : 'Create Task'} size="md">
      <div className="space-y-4">
        <Input
          label="Task Title"
          placeholder="e.g. Refactor Auth Middleware"
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          error={errors.title}
          readOnly={isUser}
        />

        <Textarea
          label="Description"
          placeholder="What needs to be done..."
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          rows={3}
          readOnly={isUser}
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Type"
            options={TYPE_OPTIONS}
            value={form.type}
            onChange={(e) => set('type', e.target.value as Task['type'])}
            disabled={isUser}
          />
          <Select
            label="Priority"
            options={PRIORITY_OPTIONS}
            value={form.priority}
            onChange={(e) => set('priority', e.target.value as Task['priority'])}
            disabled={isUser}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Status"
            options={STATUS_OPTIONS}
            value={form.status}
            onChange={(e) => set('status', e.target.value as Task['status'])}
          />
          {canAssign ? (
            <Select
              label="Assign To"
              options={assigneeOptions}
              value={form.assignedTo}
              onChange={(e) => set('assignedTo', e.target.value)}
            />
          ) : (
            <Input
              label="Assigned To"
              value={allUsers.find((u) => u.id === form.assignedTo)?.name ?? 'Current user'}
              readOnly
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Due Date"
            type="date"
            value={form.dueDate}
            onChange={(e) => set('dueDate', e.target.value)}
            readOnly={isUser}
          />
          <Input
            label="XP Reward"
            type="number"
            min={0}
            value={String(form.xpReward)}
            onChange={(e) => set('xpReward', Number(e.target.value))}
            error={errors.xpReward}
            hint="XP awarded on completion"
            readOnly={isUser}
          />
        </div>

        {isEdit && (
          <Textarea
            label="Comments / Updates"
            placeholder="Add a comment or status update here..."
            value={form.comment}
            onChange={(e) => set('comment', e.target.value)}
            rows={2}
          />
        )}

        <div className="flex gap-3 pt-2 border-t border-[#1e1f26]">
          <Button variant="ghost" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={handleSave} className="flex-1">
            {isEdit ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
