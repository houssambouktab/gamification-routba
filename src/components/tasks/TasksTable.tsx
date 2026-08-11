import { format } from 'date-fns';
import {
  CheckCircle2, Pencil, Trash2, UserPlus2,
  AlertTriangle, ArrowUp, ArrowRight, ArrowDown,
  Clock, PlayCircle, Eye, CheckCheck,
  Zap,
  Archive, ArchiveRestore,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import type { Task } from '../../types/task';
import type { User } from '../../types/user';

interface TasksTableProps {
  tasks: Task[];
  role?: User['role'];
  currentUserId: string;
  assigneeNameById: Record<string, string>;
  onComplete: (taskId: string) => void;
  onApprove?: (taskId: string) => void;
  onReject?: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onAssign: (task: Task) => void;
  onArchive?: (taskId: string) => void;
  onRestore?: (taskId: string) => void;
  isArchiveView?: boolean;
  /** User self-service: archive own done task (XP kept) */
  onUserArchive?: (taskId: string) => void;
  /** User self-service: delete own done task (XP penalty) */
  onUserDelete?: (taskId: string) => void;
}

/* ── Priority config ── */
const PRIORITY_CFG: Record<Task['priority'], {
  label: string;
  icon: React.ElementType;
  bg: string;
  text: string;
  border: string;
}> = {
  urgent: {
    label: 'Urgent',
    icon: AlertTriangle,
    bg:     'rgba(239,68,68,0.12)',
    text:   '#f87171',
    border: 'rgba(239,68,68,0.25)',
  },
  high: {
    label: 'High',
    icon: ArrowUp,
    bg:     'rgba(249,115,22,0.12)',
    text:   '#fb923c',
    border: 'rgba(249,115,22,0.25)',
  },
  medium: {
    label: 'Medium',
    icon: ArrowRight,
    bg:     'rgba(245,158,11,0.12)',
    text:   '#fbbf24',
    border: 'rgba(245,158,11,0.25)',
  },
  low: {
    label: 'Low',
    icon: ArrowDown,
    bg:     'rgba(52,211,153,0.10)',
    text:   '#34d399',
    border: 'rgba(52,211,153,0.22)',
  },
};

/* ── Status config ── */
const STATUS_CFG: Record<Task['status'], {
  label: string;
  icon: React.ElementType;
  bg: string;
  text: string;
  border: string;
}> = {
  todo: {
    label: 'Todo',
    icon: Clock,
    bg:     'rgba(148,163,184,0.10)',
    text:   '#94a3b8',
    border: 'rgba(148,163,184,0.2)',
  },
  'in-progress': {
    label: 'In Progress',
    icon: PlayCircle,
    bg:     'rgba(76,215,246,0.10)',
    text:   '#4cd7f6',
    border: 'rgba(76,215,246,0.22)',
  },
  pending_review: {
    label: 'Pending Review',
    icon: Eye,
    bg:     'rgba(167,139,250,0.10)',
    text:   '#c4b5fd',
    border: 'rgba(167,139,250,0.22)',
  },
  rejected: {
    label: 'Rejected',
    icon: AlertTriangle,
    bg:     'rgba(239,68,68,0.12)',
    text:   '#f87171',
    border: 'rgba(239,68,68,0.25)',
  },
  done: {
    label: 'Done',
    icon: CheckCheck,
    bg:     'rgba(52,211,153,0.10)',
    text:   '#34d399',
    border: 'rgba(52,211,153,0.22)',
  },
};

const TYPE_LABELS: Record<string, string> = {

  bug_fix: 'Bug Fix',
  feature: 'Feature',
  documentation: 'Documentation',
  testing: 'Testing',
  design: 'Design',
  research: 'Research',
  training: 'Training',
  meeting: 'Meeting',
  maintenance: 'Maintenance',
  analytics: 'Analytics',
};

const isToday = (date: Date) => {
  const now = new Date();
  return now.getFullYear() === date.getFullYear() &&
         now.getMonth()    === date.getMonth()    &&
         now.getDate()     === date.getDate();
};

/* ── Icon action button ── */
function ActionBtn({
  icon: Icon,
  label,
  onClick,
  variant = 'default',
}: {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'danger' | 'success' | 'brand';
}) {
  const COLOR = {
    default: { bg: 'hover:bg-[var(--app-hover)]',        text: 'text-[var(--app-text-muted)] hover:text-[var(--app-text)]' },
    success: { bg: 'hover:bg-[rgba(52,211,153,0.1)]',    text: 'text-[var(--app-text-muted)] hover:text-[#34d399]' },
    brand:   { bg: 'hover:bg-[rgba(76,215,246,0.1)]',    text: 'text-[var(--app-text-muted)] hover:text-[#4cd7f6]' },
    danger:  { bg: 'hover:bg-[rgba(239,68,68,0.1)]',     text: 'text-[var(--app-text-muted)] hover:text-[#f87171]' },
  }[variant];

  return (
    <motion.button
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        'w-8 h-8 rounded-[9px] flex items-center justify-center transition-all duration-150 border border-transparent hover:border-[var(--app-border)]',
        COLOR.bg, COLOR.text,
      )}
    >
      <Icon size={15} strokeWidth={1.9} />
    </motion.button>
  );
}

/* ── Priority pill ── */
function PriorityPill({ priority }: { priority: Task['priority'] }) {
  const cfg = PRIORITY_CFG[priority];
  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
      style={{ background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}` }}
    >
      <Icon size={10} strokeWidth={2.2} />
      {cfg.label}
    </span>
  );
}

/* ── Status pill ── */
function StatusPill({ status }: { status: Task['status'] }) {
  const cfg = STATUS_CFG[status];
  const Icon = cfg.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
      style={{ background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}` }}
    >
      <Icon size={10} strokeWidth={2} />
      {cfg.label}
    </span>
  );
}

/* ────────────────────────────── Component ──────────────────────────────── */
export function TasksTable({
  tasks,
  role = 'user',
  currentUserId,
  assigneeNameById,
  onComplete,
  onApprove,
  onReject,
  onEdit,
  onDelete,
  onAssign,
  onArchive,
  onRestore,
  isArchiveView = false,
  onUserArchive,
  onUserDelete,
}: TasksTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-[14px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--card-shadow)] py-16 flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-[var(--app-surface-elevated)] border border-[var(--app-border)] flex items-center justify-center">
          <CheckCircle2 size={26} className="text-[var(--app-text-muted)] opacity-50" />
        </div>
        <p className="text-[14px] font-bold text-[var(--app-text-muted)]">No tasks found</p>
        <p className="text-[12px] text-[var(--app-text-muted)]/60">Try adjusting your filters</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[14px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--card-shadow)]">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="border-b border-[var(--app-border)]">
            <tr className="bg-[var(--app-surface-elevated)]">
              {['Task', 'Priority', 'Status', 'Due Date', 'XP Reward', 'Actions'].map((h, i) => (
                <th
                  key={h}
                  className={cn('px-5 py-3.5', i === 5 ? 'text-right' : 'text-left')}
                >
                  <span className="section-label">{h}</span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--app-border)]">
            {tasks.map((task) => {
              const taskType = task.type ?? 'personal';
              const dueDate  = task.dueDate ? new Date(task.dueDate) : null;
              const overdue  = !!dueDate && dueDate < new Date() && !isToday(dueDate) && task.status !== 'done';
              const dueToday = !!dueDate && isToday(dueDate) && task.status !== 'done';
              
              const isOwnTask = task.assignedTo === currentUserId;
              const canSubmitTask  = !isArchiveView && isOwnTask;
              const canReviewTask  = !isArchiveView && role === 'manager' && !isOwnTask;
              const canEditTask    = !isArchiveView && (isOwnTask || role === 'manager');
              const canDeleteTask  = !isArchiveView && (role === 'manager' || role === 'admin');
              const canAssignTask  = !isArchiveView && role === 'manager';
              const canArchiveTask = !isArchiveView && (role === 'manager' || role === 'admin');
              const canRestoreTask = isArchiveView  && (role === 'manager' || role === 'admin');
              // User can archive/delete ONLY their own DONE tasks
              const canUserArchiveTask = !isArchiveView && role === 'user' && isOwnTask && task.status === 'done';
              const canUserDeleteTask  = !isArchiveView && role === 'user' && isOwnTask && task.status === 'done';

              return (
                <motion.tr
                  key={task.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    'group transition-all duration-150 hover:bg-[var(--app-hover)]',
                    overdue  && 'bg-[rgba(239,68,68,0.025)]',
                    dueToday && 'bg-[rgba(251,191,36,0.025)]',
                  )}
                >
                  {/* Task + meta */}
                  <td className="px-5 py-4 align-middle">
                    <p className={cn(
                      'text-[13px] font-semibold text-[var(--app-text)] leading-tight',
                      task.status === 'done' && 'line-through text-[var(--app-text-muted)]',
                    )}>
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--app-text-muted)] font-medium">
                      {TYPE_LABELS[taskType]} · {assigneeNameById[task.assignedTo] ?? 'Unknown'}
                    </p>
                  </td>

                  {/* Priority */}
                  <td className="px-5 py-4 align-middle">
                    <PriorityPill priority={task.priority} />
                  </td>

                  {/* Status */}
                  <td className="px-5 py-4 align-middle">
                    <StatusPill status={task.status} />
                  </td>

                  {/* Due date */}
                  <td className="px-5 py-4 align-middle">
                    {dueDate ? (
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          'text-[12px] font-medium',
                          overdue  ? 'text-[#f87171]' :
                          dueToday ? 'text-[#fbbf24]' :
                          'text-[var(--app-text-subtle)]',
                        )}>
                          {format(dueDate, 'MMM d, yyyy')}
                        </span>
                        {overdue && (
                          <span className="rounded-full bg-[rgba(239,68,68,0.12)] px-2 py-0.5 text-[9px] font-bold uppercase text-[#f87171] border border-[rgba(239,68,68,0.25)]">
                            Overdue
                          </span>
                        )}
                        {dueToday && (
                          <span className="rounded-full bg-[rgba(251,191,36,0.12)] px-2 py-0.5 text-[9px] font-bold uppercase text-[#fbbf24] border border-[rgba(251,191,36,0.25)]">
                            Today
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[12px] text-[var(--app-text-muted)]">—</span>
                    )}
                  </td>

                  {/* XP */}
                  <td className="px-5 py-4 align-middle">
                    <div className="flex items-center gap-1.5">
                      <Zap size={11} className="text-[#4cd7f6]" />
                      <span className="text-[13px] font-bold text-[#4cd7f6]">+{task.xpReward}</span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-4 align-middle">
                    <div className="flex items-center justify-end gap-1">
                      {canSubmitTask && task.status !== 'done' && task.status !== 'pending_review' && (
                        <ActionBtn icon={CheckCircle2} label="Submit for Review" onClick={() => onComplete(task.id)} variant="success" />
                      )}
                      {canReviewTask && task.status === 'pending_review' && (
                        <>
                          {onApprove && <ActionBtn icon={CheckCircle2} label="Approve Task" onClick={() => onApprove(task.id)} variant="success" />}
                          {onReject && <ActionBtn icon={AlertTriangle} label="Reject Task" onClick={() => onReject(task.id)} variant="danger" />}
                        </>
                      )}
                      {canAssignTask && (
                        <ActionBtn icon={UserPlus2} label="Assign" onClick={() => onAssign(task)} variant="brand" />
                      )}
                      {canEditTask && (
                        <ActionBtn icon={Pencil} label="Edit" onClick={() => onEdit(task)} variant="default" />
                      )}
                      {canArchiveTask && onArchive && (
                        <ActionBtn icon={Archive} label="Archive task" onClick={() => onArchive(task.id)} variant="brand" />
                      )}
                      {canDeleteTask && (
                        <ActionBtn icon={Trash2} label="Delete" onClick={() => onDelete(task.id)} variant="danger" />
                      )}
                      {canRestoreTask && onRestore && (
                        <ActionBtn icon={ArchiveRestore} label="Restore task" onClick={() => onRestore(task.id)} variant="success" />
                      )}
                      {/* User self-service on their own DONE tasks */}
                      {canUserArchiveTask && onUserArchive && (
                        <ActionBtn icon={Archive} label="Archive (keep XP)" onClick={() => onUserArchive(task.id)} variant="brand" />
                      )}
                      {canUserDeleteTask && onUserDelete && (
                        <ActionBtn icon={Trash2} label="Delete (lose XP)" onClick={() => onUserDelete(task.id)} variant="danger" />
                      )}
                      {!canSubmitTask && !canAssignTask && !canEditTask && !canDeleteTask && !canReviewTask && !canArchiveTask && !canRestoreTask && !canUserArchiveTask && !canUserDeleteTask && (
                        <span className="rounded-lg bg-[var(--app-surface-elevated)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--app-text-muted)] border border-[var(--app-border)]">
                          Read only
                        </span>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
