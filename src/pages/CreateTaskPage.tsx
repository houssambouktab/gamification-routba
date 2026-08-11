import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardSubtitle, CardTitle } from '../components/ui/Card';
import { Input, Select, Textarea } from '../components/ui/Input';
import { useAuthStore } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import type { Task } from '../types/task';

type FormValues = {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  xpValue: string;
  dueDate: string;
  taskType: Task['type'];
  assignedTo: string;
};

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const TASK_TYPE_OPTIONS = [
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

export default function CreateTaskPage() {
  const navigate = useNavigate();
  const { user, allUsers } = useAuthStore();
  const { addTask } = useTaskStore();

  const role = user?.role ?? 'user';
  const isUser = role === 'user';
  const canAssign = role === 'manager' || role === 'admin';

  const activeUsers = useMemo(
    () => allUsers.filter((u) => u.accountStatus === 'active'),
    [allUsers]
  );

  const [form, setForm] = useState<FormValues>({
    title: '',
    description: '',
    priority: 'medium',
    xpValue: '100',
    dueDate: '',
    taskType: 'feature',
    assignedTo: user?.id ?? activeUsers[0]?.id ?? '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (!form.title.trim()) nextErrors.title = 'Title is required.';
    if (!form.description.trim()) nextErrors.description = 'Description is required.';
    if (!form.dueDate) nextErrors.dueDate = 'Due date is required.';

    const xp = Number(form.xpValue);
    if (!form.xpValue.trim()) {
      nextErrors.xpValue = 'XP value is required.';
    } else if (!Number.isFinite(xp) || xp <= 0) {
      nextErrors.xpValue = 'XP value must be a positive number.';
    }

    if (canAssign && !form.assignedTo) {
      nextErrors.assignedTo = 'Assign to is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!user) {
      navigate('/login');
      return;
    }

    if (!validate()) return;

    addTask({
      id: `tsk-${Date.now()}`,
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.taskType,
      status: 'todo',
      priority: form.priority,
      assignedTo: canAssign ? form.assignedTo : user.id,
      createdBy: user.id,
      dueDate: new Date(form.dueDate).toISOString(),
      createdAt: new Date().toISOString(),
      xpReward: Number(form.xpValue),
    });

    navigate('/tasks');
  };

  return (
    <div className="px-5 py-4">
      <Card className="mx-auto w-full max-w-3xl" padding="lg">
        <CardHeader>
          <CardTitle>Create Task</CardTitle>
          <CardSubtitle>
            {isUser
              ? 'Create a personal task for yourself.'
              : canAssign
                ? 'Create a personal task or assign a task to a team member.'
                : 'Create a task.'}
          </CardSubtitle>
        </CardHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            label="Title"
            placeholder="e.g. Prepare release notes"
            value={form.title}
            onChange={(e) => setField('title', e.target.value)}
            error={errors.title}
          />

          <Textarea
            label="Description"
            placeholder="Describe the task details..."
            value={form.description}
            onChange={(e) => setField('description', e.target.value)}
            rows={4}
            error={errors.description}
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Select
              label="Priority"
              options={PRIORITY_OPTIONS}
              value={form.priority}
              onChange={(e) => setField('priority', e.target.value as FormValues['priority'])}
            />

            <Input
              label="XP Value"
              type="number"
              min={1}
              value={form.xpValue}
              onChange={(e) => setField('xpValue', e.target.value)}
              error={errors.xpValue}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Input
              label="Due Date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setField('dueDate', e.target.value)}
              error={errors.dueDate}
            />

            <Select
              label="Task Type"
              options={TASK_TYPE_OPTIONS}
              value={form.taskType}
              onChange={(e) => setField('taskType', e.target.value as Task['type'])}
            />
          </div>

          {canAssign ? (
            <Select
              label="Assign To"
              options={activeUsers.map((u) => ({ value: u.id, label: `${u.name} (${u.role})` }))}
              value={form.assignedTo}
              onChange={(e) => setField('assignedTo', e.target.value)}
              error={errors.assignedTo}
            />
          ) : null}

          <div className="flex flex-wrap justify-end gap-3 border-t border-[#1e1f26] pt-3">
            <Button type="button" variant="ghost" onClick={() => navigate('/tasks')}>
              Cancel
            </Button>
            <Button type="submit">Submit</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
