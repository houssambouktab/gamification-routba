import { Search } from 'lucide-react';
import { Input, Select } from '../ui/Input';
import type { Task } from '../../types/task';

interface TasksFiltersProps {
  search: string;
  status: 'all' | Task['status'];
  priority: 'all' | Task['priority'];
  type: 'all' | Task['type'];
  onSearchChange: (value: string) => void;
  onStatusChange: (value: 'all' | Task['status']) => void;
  onPriorityChange: (value: 'all' | Task['priority']) => void;
  onTypeChange: (value: 'all' | Task['type']) => void;
}

const STATUS_OPTIONS: { value: 'all' | Task['status']; label: string }[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'todo', label: 'Todo' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'done', label: 'Done' },
  { value: 'rejected', label: 'Rejected' },
];

const PRIORITY_OPTIONS: { value: 'all' | Task['priority']; label: string }[] = [
  { value: 'all', label: 'All Priorities' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const TYPE_OPTIONS: { value: 'all' | Task['type']; label: string }[] = [
  { value: 'all',           label: 'All Types' },
  { value: 'bug_fix',       label: 'Bug Fix' },
  { value: 'feature',       label: 'Feature' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'testing',       label: 'Testing' },
  { value: 'design',        label: 'Design' },
  { value: 'research',      label: 'Research' },
  { value: 'training',      label: 'Training' },
  { value: 'meeting',       label: 'Meeting' },
  { value: 'maintenance',   label: 'Maintenance' },
  { value: 'analytics',     label: 'Analytics' },
];

export function TasksFilters({
  search,
  status,
  priority,
  type,
  onSearchChange,
  onStatusChange,
  onPriorityChange,
  onTypeChange,
}: TasksFiltersProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      <Input
        label="Search"
        placeholder="Search by title or description..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        leftIcon={<Search size={14} />}
      />

      <Select
        label="Status"
        options={STATUS_OPTIONS}
        value={status}
        onChange={(e) => onStatusChange(e.target.value as 'all' | Task['status'])}
      />

      <Select
        label="Priority"
        options={PRIORITY_OPTIONS}
        value={priority}
        onChange={(e) => onPriorityChange(e.target.value as 'all' | Task['priority'])}
      />

      <Select
        label="Type"
        options={TYPE_OPTIONS}
        value={type}
        onChange={(e) => onTypeChange(e.target.value as 'all' | Task['type'])}
      />
    </div>
  );
}
