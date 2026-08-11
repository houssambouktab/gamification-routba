import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Zap, MoreHorizontal, User2, CheckCircle2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../../lib/utils';
import { useTaskStore } from '../../store/useTaskStore';
import { useAuthStore } from '../../store/useAuthStore';
import type { Task } from '../../types/task';

interface TaskCardProps {
  task: Task;
  onClick: () => void;
  dragging?: boolean;
}

const priorityConfig: Record<Task['priority'], { label: string; class: string; dot: string }> = {
  urgent: { label: 'Urgent', class: 'text-red-400 bg-red-500/10 border-red-500/20',          dot: 'bg-red-400' },
  high:   { label: 'High',   class: 'text-[#ffb95f] bg-[#e79400]/10 border-[#ffb95f]/25',   dot: 'bg-[#ffb95f]' },
  medium: { label: 'Medium', class: 'text-[#4cd7f6] bg-[#06b6d4]/10 border-[#4cd7f6]/25',  dot: 'bg-[#4cd7f6]' },
  low:    { label: 'Low',    class: 'text-[#bcc9cd] bg-[#33343b] border-[#3d494c]/40',       dot: 'bg-[#3d494c]' },
};

const statusProgress: Record<Task['status'], number> = {
  'todo': 0, 'in-progress': 45, 'pending_review': 75, 'done': 100, 'rejected': 30,
};

export function TaskCard({ task, onClick, dragging = false }: TaskCardProps) {
  const p = priorityConfig[task.priority];
  const { allUsers } = useAuthStore();
  const { deleteTask } = useTaskStore();
  const [menuOpen, setMenuOpen] = useState(false);

  const assignee = allUsers.find((u) => u.id === task.assignedTo);
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const isOverdue = dueDate && dueDate < new Date() && task.status !== 'done';
  const isDone = task.status === 'done';

  return (
    <motion.div
      layout
      onClick={onClick}
      className={cn(
        'relative bg-[#1e1f26] rounded-xl border cursor-pointer group select-none',
        'transition-all duration-150',
        dragging
          ? 'border-[#4cd7f6]/50 shadow-[0_8px_32px_rgba(76,215,246,0.15)] rotate-1 scale-[1.02]'
          : 'border-[#3d494c]/25 hover:border-[#3d494c]/50 hover:bg-[#222530]',
        isDone && 'opacity-60'
      )}
    >
      {/* Progress track */}
      <div className="h-0.5 bg-[#33343b] rounded-t-xl overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-700',
            isDone
              ? 'bg-emerald-400'
              : task.status === 'pending_review'
              ? 'bg-[#d2bbff]'
              : 'bg-gradient-to-r from-[#4cd7f6] to-[#06b6d4]'
          )}
          style={{ width: `${statusProgress[task.status]}%` }}
        />
      </div>

      <div className="p-3.5">
        {/* Priority + context menu */}
        <div className="flex items-center justify-between mb-2.5">
          <span className={cn('inline-flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded border uppercase font-bold tracking-wider', p.class)}>
            <span className={cn('w-1 h-1 rounded-full', p.dot)} />
            {p.label}
          </span>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#869397] hover:text-[#e2e2eb] hover:bg-[#282a30] transition-all"
            >
              <MoreHorizontal size={13} />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -4 }}
                  className="absolute right-0 top-6 z-50 bg-[#1e1f26] border border-[#3d494c]/40 rounded-lg shadow-xl w-36 py-1"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  {!isDone && (
                    <button
                      onClick={() => { setMenuOpen(false); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-emerald-400 hover:bg-[#282a30] transition-colors"
                    >
                      <CheckCircle2 size={12} /> Mark Done
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (window.confirm('Are you sure you want to permanently delete this task?')) {
                        deleteTask(task.id);
                      }
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-[#282a30] transition-colors"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Title */}
        <p className={cn('text-sm font-semibold leading-snug mb-3 line-clamp-2', isDone ? 'text-[#869397] line-through' : 'text-[#e2e2eb]')}>
          {task.title}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Assignee */}
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0"
              style={{
                background: assignee?.avatarColor
                  ? `${assignee.avatarColor}25`
                  : 'rgba(76,215,246,0.15)',
                color: assignee?.avatarColor ?? '#4cd7f6',
              }}
              title={assignee?.name}
            >
              {assignee?.name?.charAt(0) ?? <User2 size={10} />}
            </div>

            {/* Due date */}
            {dueDate ? (
              <div className={cn('flex items-center gap-1', isOverdue ? 'text-red-400' : 'text-[#869397]')}>
                <Calendar size={10} />
                <span className="text-[10px]">
                  {isOverdue ? 'Overdue · ' : ''}{format(dueDate, 'MMM d')}
                </span>
              </div>
            ) : null}
          </div>

          {/* XP */}
          <div className="flex items-center gap-0.5 text-[10px] text-[#4cd7f6] font-bold">
            <Zap size={10} className="fill-current" />
            {task.xpReward}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
