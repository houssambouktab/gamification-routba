import { useMemo, useState, useEffect } from 'react';
import { Plus, ChevronLeft, ChevronRight, Archive, Inbox } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import { TaskModal } from '../components/tasks/TaskModal';
import { TasksFilters } from '../components/tasks/TasksFilters';
import { TasksTable } from '../components/tasks/TasksTable';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import type { Task } from '../types/task';

const PAGE_SIZE = 10;

type TaskFilter = {
  search: string;
  status: 'all' | Task['status'];
  priority: 'all' | Task['priority'];
  type: 'all' | Task['type'];
};

const ROLE_LABELS = {
  user: 'USER',
  manager: 'MANAGER',
  admin: 'ADMIN',
} as const;

const isToday = (date: Date) => {
  const now = new Date();
  return (
    now.getFullYear() === date.getFullYear() &&
    now.getMonth() === date.getMonth() &&
    now.getDate() === date.getDate()
  );
};

export default function TasksPage() {
  const { user, allUsers, fetchAllUsers } = useAuthStore();
  const { tasks, fetchTasks, addTask, updateTask, deleteTask, submitForReview, approveTask, rejectTask, archiveTask, restoreTask, userArchiveTask, deleteTaskWithXpPenalty } = useTaskStore();

  useEffect(() => {
    fetchAllUsers();
    fetchTasks();
  }, [fetchAllUsers, fetchTasks]);

  const [filters, setFilters] = useState<TaskFilter>({
    search: '',
    status: 'all',
    priority: 'all',
    type: 'all',
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<Task | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [showArchived, setShowArchived] = useState(false);

  // Delete confirmation modal state
  const [deleteConfirm, setDeleteConfirm] = useState<{ taskId: string; isAdmin: boolean } | null>(null);
  // Archive confirmation modal state
  const [archiveConfirm, setArchiveConfirm] = useState<{ taskId: string; title: string } | null>(null);
  // Archive-block info modal state (shown when trying to delete a done/reviewed task)
  const [showArchiveBlock, setShowArchiveBlock] = useState(false);
  // User self-service modals
  const [userArchiveConfirm, setUserArchiveConfirm] = useState<{ taskId: string; title: string } | null>(null);
  const [userDeleteConfirm,  setUserDeleteConfirm]  = useState<{ taskId: string; title: string; xp: number } | null>(null);
  
  const [rejectingTaskId, setRejectingTaskId] = useState<string | null>(null);
  const [rejectionFeedback, setRejectionFeedback] = useState('');

  const role = user?.role ?? 'user';
  const isUser = role === 'user';
  const isManager = role === 'manager';
  const isAdmin = role === 'admin';

  const scopeTasks = useMemo(() => {
    if (isUser) {
      return tasks.filter((task) => task.assignedTo === user?.id);
    }
    if (isManager) {
      const teamUserIds = new Set(
        allUsers.filter(u => u.managerId === user?.id).map(u => u.id)
      );
      if (user?.id) teamUserIds.add(user.id);
      return tasks.filter((task) => teamUserIds.has(task.assignedTo));
    }
    return tasks;
  }, [isUser, isManager, tasks, user?.id, allUsers]);

  const filteredTasks = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return scopeTasks
      .filter((task) => {
        // Filter out archived tasks unless we are in the Archive view
        if (showArchived && !task.isArchived) return false;
        if (!showArchived && task.isArchived) return false;

        const taskType = task.type ?? 'feature';
        const matchesSearch =
          !search ||
          task.title.toLowerCase().includes(search) ||
          task.description.toLowerCase().includes(search);
        const matchesStatus = filters.status === 'all' || task.status === filters.status;
        const matchesPriority = filters.priority === 'all' || task.priority === filters.priority;
        const matchesType = filters.type === 'all' || taskType === filters.type;

        return matchesSearch && matchesStatus && matchesPriority && matchesType;
      })
      .sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
  }, [scopeTasks, filters, showArchived]);

  const assigneeNameById = useMemo(
    () =>
      allUsers.reduce<Record<string, string>>((acc, teammate) => {
        acc[teammate.id] = teammate.name;
        return acc;
      }, {}),
    [allUsers]
  );

  const overdueCount = useMemo(
    () =>
      filteredTasks.filter((task) => {
        if (!task.dueDate || task.status === 'done') return false;
        const date = new Date(task.dueDate);
        return date < new Date() && !isToday(date);
      }).length,
    [filteredTasks]
  );

  const dueTodayCount = useMemo(
    () =>
      filteredTasks.filter((task) => {
        if (!task.dueDate || task.status === 'done') return false;
        return isToday(new Date(task.dueDate));
      }).length,
    [filteredTasks]
  );

  const openCreate = () => {
    if (!isManager) return;
    setActiveTask(undefined);
    setIsModalOpen(true);
  };

  const openEdit = (task: Task) => {
    if (isAdmin) return;
    setActiveTask(task);
    setIsModalOpen(true);
  };

  const handleSave = (data: Partial<Task>) => {
    if (!user || isAdmin) return;

    if (activeTask) {
      const nextAssignedTo = isManager
        ? (data.assignedTo ?? activeTask.assignedTo)
        : activeTask.assignedTo;

      if (isUser) {
        updateTask(activeTask.id, {
          status: data.status ?? activeTask.status,
          comment: data.comment ?? activeTask.comment,
        });
      } else {
        updateTask(activeTask.id, {
          ...data,
          type: data.type ?? activeTask.type ?? 'feature',
          assignedTo: nextAssignedTo,
        });
      }
      return;
    }

    if (!isManager) return;

    addTask({
      id: `tsk-${Date.now()}`,
      title: data.title ?? '',
      description: data.description ?? '',
      type: data.type ?? 'feature',
      status: data.status ?? 'todo',
      priority: data.priority ?? 'medium',
      assignedTo: data.assignedTo ?? user.id,
      createdBy: user.id,
      dueDate: data.dueDate,
      createdAt: new Date().toISOString(),
      xpReward: data.xpReward ?? 100,
    });
  };

  const handleDelete = (taskId: string) => {
    if (!isManager && !isAdmin) return;

    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    // Block managers from deleting reviewed/done tasks — must archive instead
    if (!isAdmin && (task.status === 'done' || task.status === 'pending_review' || task.status === 'rejected')) {
      setShowArchiveBlock(true);
      return;
    }

    setDeleteConfirm({ taskId, isAdmin });
  };

  const confirmDelete = () => {
    if (!deleteConfirm) return;
    deleteTask(deleteConfirm.taskId);
    setDeleteConfirm(null);
  };

  const handleArchive = (taskId: string) => {
    if (!isManager && !isAdmin) return;
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    setArchiveConfirm({ taskId, title: task.title });
  };

  const confirmArchive = () => {
    if (!archiveConfirm || !user?.id) return;
    archiveTask(archiveConfirm.taskId, user.id);
    setArchiveConfirm(null);
  };

  const handleSubmitReview = (taskId: string) => {
    const ownTask = tasks.find((task) => task.id === taskId && task.assignedTo === user?.id);
    if (!ownTask) return;

    submitForReview(taskId);
  };

  const handleApprove = (taskId: string) => {
    if (!isManager) return;
    approveTask(taskId, user!.id);
  };

  const submitRejection = () => {
    if (!rejectingTaskId || !user?.id) return;
    if (!rejectionFeedback.trim()) return;
    rejectTask(rejectingTaskId, user.id, rejectionFeedback);
    setRejectingTaskId(null);
    setRejectionFeedback('');
  };

  /* ── Pagination ── */
  const totalPages  = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage    = Math.min(page, totalPages);
  const pagedTasks  = filteredTasks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const setFilter   = (partial: Partial<typeof filters>) => {
    setFilters(f => ({ ...f, ...partial }));
    setPage(1);
  };

  return (
    <div className="space-y-5 px-5 py-5">
      <header className="flex flex-wrap items-center gap-3">
        <div>
          <p className="section-label mb-1">Task Management</p>
          <h1 className="text-xl font-bold text-[var(--app-text)] tracking-tight">
            {showArchived ? 'Archived Tasks' : 'Tasks'}
          </h1>
          <p className="text-[12px] text-[var(--app-text-muted)] mt-0.5">
            Role: {ROLE_LABELS[role]} •{' '}
            {showArchived 
              ? 'Viewing historically preserved tasks. Restoration is available for managers.'
              : isUser
                ? 'You can submit, edit, archive, or delete your own done tasks.'
                : isManager
                  ? 'You can assign, edit, and delete team tasks.'
                  : 'You can review all tasks in read-only mode.'}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {(isManager || isAdmin) && (
            <Button size="sm" variant={showArchived ? "primary" : "ghost"} onClick={() => setShowArchived(!showArchived)}>
              {showArchived ? <Inbox size={14} /> : <Archive size={14} />}
              {showArchived ? 'Active Tasks' : 'Archived Tasks'}
            </Button>
          )}
          {isManager && (
            <Button size="sm" onClick={openCreate}>
              <Plus size={14} /> New Task
            </Button>
          )}
        </div>
      </header>

      {/* Stat mini cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[14px] border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-[var(--card-shadow)]">
          <p className="section-label mb-1.5">Visible Tasks</p>
          <p className="stat-number text-[var(--app-text)]">{filteredTasks.length}</p>
        </div>

        <div className="rounded-[14px] border border-[rgba(248,113,113,0.2)] bg-[rgba(248,113,113,0.05)] p-4 shadow-[var(--card-shadow)]">
          <p className="section-label mb-1.5 text-[#f87171]">Overdue</p>
          <p className="stat-number text-[#f87171]">{overdueCount}</p>
        </div>

        <div className="rounded-[14px] border border-[rgba(251,191,36,0.2)] bg-[rgba(251,191,36,0.05)] p-4 shadow-[var(--card-shadow)]">
          <p className="section-label mb-1.5 text-[#fbbf24]">Due Today</p>
          <p className="stat-number text-[#fbbf24]">{dueTodayCount}</p>
        </div>
      </div>

      <TasksFilters
        search={filters.search}
        status={filters.status}
        priority={filters.priority}
        type={filters.type}
        onSearchChange={value => setFilter({ search: value })}
        onStatusChange={value => setFilter({ status: value })}
        onPriorityChange={value => setFilter({ priority: value })}
        onTypeChange={value => setFilter({ type: value })}
      />

      <TasksTable
        tasks={pagedTasks}
        role={role}
        currentUserId={user?.id ?? ''}
        assigneeNameById={assigneeNameById}
        onComplete={handleSubmitReview}
        onApprove={handleApprove}
        onReject={id => { setRejectingTaskId(id); setRejectionFeedback(''); }}
        onEdit={openEdit}
        onDelete={handleDelete}
        onAssign={openEdit}
        onArchive={handleArchive}
        onRestore={restoreTask}
        isArchiveView={showArchived}
        onUserArchive={(taskId) => {
          const task = tasks.find(t => t.id === taskId);
          if (task) setUserArchiveConfirm({ taskId, title: task.title });
        }}
        onUserDelete={(taskId) => {
          const task = tasks.find(t => t.id === taskId);
          if (task) setUserDeleteConfirm({ taskId, title: task.title, xp: task.xpReward ?? 0 });
        }}
      />

      {/* ── Pagination bar ── */}
      {filteredTasks.length > PAGE_SIZE && (
        <div className="flex items-center justify-between py-1">
          <p className="text-[11px] text-[var(--app-text-muted)]">
            Showing <span className="font-semibold text-[var(--app-text)]">{(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredTasks.length)}</span> of <span className="font-semibold text-[var(--app-text)]">{filteredTasks.length}</span> tasks
          </p>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="topbar-icon-btn disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
              .reduce<(number | '…')[]>((acc, p, idx, arr) => {
                if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('…');
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === '…'
                  ? <span key={`e${i}`} className="px-1.5 text-[11px] text-[var(--app-text-muted)]">…</span>
                  : (
                    <button
                      key={p}
                      onClick={() => setPage(p as number)}
                      className={`w-7 h-7 rounded-lg text-[11px] font-semibold transition-all ${
                        safePage === p
                          ? 'bg-[var(--brand-subtle)] text-[var(--brand)] border border-[rgba(76,215,246,0.25)]'
                          : 'text-[var(--app-text-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]'
                      }`}
                    >
                      {p}
                    </button>
                  )
              )}

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="topbar-icon-btn disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setActiveTask(undefined);
        }}
        task={activeTask}
        defaultStatus="todo"
        canAssign={isManager}
        onSave={handleSave}
      />

      <Modal
        isOpen={!!rejectingTaskId}
        onClose={() => { setRejectingTaskId(null); setRejectionFeedback(''); }}
        title="Reject Task"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--app-text-muted)]">
            Please provide a reason for rejecting this task. The user will be notified.
          </p>
          <Input
            label="Feedback"
            placeholder="e.g. Please revise the documentation before resubmitting."
            value={rejectionFeedback}
            onChange={e => setRejectionFeedback(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => { setRejectingTaskId(null); setRejectionFeedback(''); }}>
              Cancel
            </Button>
            <Button
              onClick={submitRejection}
              disabled={!rejectionFeedback.trim()}
              className="bg-[#f87171] text-white hover:bg-[#ef4444]"
            >
              Reject Task
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Task"
        size="md"
      >
        <div className="space-y-4">
          {deleteConfirm?.isAdmin && (
            <div className="flex items-start gap-3 rounded-[10px] border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] p-3">
              <span className="text-lg">⚠️</span>
              <p className="text-[12px] text-[#f87171] leading-relaxed">
                <strong>Admin override:</strong> Permanently deleting this task may break XP history, analytics, and gamification progression for the assigned user.
              </p>
            </div>
          )}
          <p className="text-sm text-[var(--app-text-muted)]">
            Are you sure you want to <strong className="text-[var(--app-text)]">permanently delete</strong> this task? This action <strong className="text-[#f87171]">cannot be undone</strong>.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              className="bg-[#f87171] text-white hover:bg-[#ef4444]"
            >
              Yes, Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Archive Confirmation Modal ── */}
      <Modal
        isOpen={!!archiveConfirm}
        onClose={() => setArchiveConfirm(null)}
        title="Archive Task"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--app-text-muted)]">
            Are you sure you want to archive <strong className="text-[var(--app-text)]">"{archiveConfirm?.title}"</strong>?
          </p>
          <div className="flex items-start gap-3 rounded-[10px] border border-[rgba(76,215,246,0.25)] bg-[rgba(76,215,246,0.06)] p-3">
            <span className="text-sm">📦</span>
            <p className="text-[11px] text-[var(--app-text-muted)] leading-relaxed">
              Archived tasks are preserved for history and analytics but hidden from active lists.
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setArchiveConfirm(null)}>
              Cancel
            </Button>
            <Button
              onClick={confirmArchive}
              className="bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
            >
              Yes, Archive
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Archive Block Modal (cannot delete reviewed/done tasks) ── */}
      <Modal
        isOpen={showArchiveBlock}
        onClose={() => setShowArchiveBlock(false)}
        title="Cannot Delete This Task"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-[10px] border border-[rgba(76,215,246,0.25)] bg-[rgba(76,215,246,0.06)] p-3">
            <span className="text-lg">🔒</span>
            <p className="text-[12px] text-[var(--app-text-muted)] leading-relaxed">
              Completed or reviewed tasks are <strong className="text-[var(--app-text)]">protected</strong> to preserve XP history and analytics. Use <strong className="text-[#4cd7f6]">Archive</strong> instead.
            </p>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setShowArchiveBlock(false)}>Got it</Button>
          </div>
        </div>
      </Modal>

      {/* ── User: Archive own done task (XP kept) ── */}
      <Modal
        isOpen={!!userArchiveConfirm}
        onClose={() => setUserArchiveConfirm(null)}
        title="Archive Completed Task"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--app-text-muted)]">
            Archive <strong className="text-[var(--app-text)]">"{userArchiveConfirm?.title}"</strong>?
          </p>
          <div className="flex items-start gap-3 rounded-[10px] border border-[rgba(76,215,246,0.25)] bg-[rgba(76,215,246,0.06)] p-3">
            <span className="text-base">📦</span>
            <p className="text-[11px] text-[var(--app-text-muted)] leading-relaxed">
              The task will be hidden from your active list but your <strong className="text-[#34d399]">XP is fully kept</strong>. You can ask your manager to restore it if needed.
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setUserArchiveConfirm(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (userArchiveConfirm) {
                  userArchiveTask(userArchiveConfirm.taskId);
                  setUserArchiveConfirm(null);
                }
              }}
              className="bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
            >
              Archive Task
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── User: Delete own done task (XP deducted) ── */}
      <Modal
        isOpen={!!userDeleteConfirm}
        onClose={() => setUserDeleteConfirm(null)}
        title="Delete Completed Task"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--app-text-muted)]">
            Delete <strong className="text-[var(--app-text)]">"{userDeleteConfirm?.title}"</strong>?
          </p>
          <div className="flex items-start gap-3 rounded-[10px] border border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.07)] p-3">
            <span className="text-base">⚠️</span>
            <div className="text-[11px] leading-relaxed space-y-1">
              <p className="text-[#f87171] font-semibold">
                You will lose <span className="font-bold">–{userDeleteConfirm?.xp} XP</span> earned from this task.
              </p>
              <p className="text-[var(--app-text-muted)]">
                This action is <strong className="text-[var(--app-text)]">permanent</strong> and cannot be undone. Consider archiving instead to keep your XP.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setUserDeleteConfirm(null)}>Cancel</Button>
            <Button
              variant="ghost"
              onClick={() => {
                if (userDeleteConfirm) {
                  setUserArchiveConfirm({ taskId: userDeleteConfirm.taskId, title: userDeleteConfirm.title });
                  setUserDeleteConfirm(null);
                }
              }}
              className="border border-[rgba(76,215,246,0.3)] text-[#4cd7f6] hover:bg-[rgba(76,215,246,0.08)]"
            >
              Archive Instead
            </Button>
            <Button
              onClick={() => {
                if (userDeleteConfirm) {
                  deleteTaskWithXpPenalty(userDeleteConfirm.taskId);
                  setUserDeleteConfirm(null);
                }
              }}
              className="bg-[#ef4444] text-white hover:bg-[#dc2626]"
            >
              Delete & Lose {userDeleteConfirm?.xp} XP
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
