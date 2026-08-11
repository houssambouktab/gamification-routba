import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Task } from '../types/task';
import { useAuthStore } from './useAuthStore';
import { useNotificationStore } from './useNotificationStore';
import { logEvent } from '../lib/analyticsService';

interface TaskState {
  tasks: Task[];
  isLoading: boolean;

  fetchTasks: () => Promise<void>;
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Partial<Task>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  submitForReview: (id: string) => Promise<void>;
  approveTask: (id: string, managerId: string) => Promise<void>;
  rejectTask: (id: string, managerId: string, feedback: string) => Promise<void>;
  moveTask: (id: string, newStatus: Task['status']) => Promise<void>;

  getTasksByUser: (userId: string) => Task[];
  getTasksByStatus: (status: Task['status']) => Task[];

  archiveTask: (id: string, managerId: string) => Promise<void>;
  restoreTask: (id: string) => Promise<void>;

  /** User archives their own done task — XP is kept, task is hidden from active list. */
  userArchiveTask: (id: string) => Promise<void>;
  /** User deletes their own done task — XP earned from it is DEDUCTED. */
  deleteTaskWithXpPenalty: (id: string) => Promise<void>;
}

const mapDbTask = (dbTask: any): Task => ({
  id: String(dbTask.id),
  title: dbTask.title,
  description: dbTask.description || '',
  type: dbTask.task_type || 'personal',
  status: dbTask.status || 'todo',
  priority: dbTask.priority || 'medium',
  assignedTo: dbTask.assigned_to,
  createdBy: dbTask.assigned_by,
  dueDate: dbTask.due_date,
  createdAt: dbTask.created_at,
  xpReward: dbTask.xp_value || 0,
  comment: dbTask.commentaire || '',
  validatedBy: dbTask.validated_by,
  validatedAt: dbTask.validated_at,
  feedback: dbTask.feedback,
  isArchived: dbTask.is_archived || false,
  archivedAt: dbTask.archived_at,
  archivedBy: dbTask.archived_by,
});

const mapFrontendTask = (task: Partial<Task>): any => {
  const dbTask: any = {};
  if (task.title !== undefined)       dbTask.title        = task.title;
  if (task.description !== undefined) dbTask.description  = task.description;
  if (task.type !== undefined)        dbTask.task_type    = task.type;
  if (task.status !== undefined)      dbTask.status       = task.status;
  if (task.priority !== undefined)    dbTask.priority     = task.priority;
  if (task.assignedTo !== undefined)  dbTask.assigned_to  = task.assignedTo;
  if (task.createdBy !== undefined)   dbTask.assigned_by  = task.createdBy;
  if (task.dueDate !== undefined)     dbTask.due_date     = task.dueDate;
  if (task.xpReward !== undefined)    dbTask.xp_value     = task.xpReward;
  if (task.comment !== undefined)     dbTask.commentaire  = task.comment;
  if (task.isArchived !== undefined)  dbTask.is_archived  = task.isArchived;
  if (task.archivedAt !== undefined)  dbTask.archived_at  = task.archivedAt;
  if (task.archivedBy !== undefined)  dbTask.archived_by  = task.archivedBy;
  return dbTask;
};

const calculateStreak = (tasks: Task[], userId: string): number => {
  const dates = new Set<string>();

  tasks.forEach((t) => {
    if (t.assignedTo === userId && t.status === 'done') {
      const d = new Date(t.validatedAt || t.createdAt);
      if (!isNaN(d.getTime())) dates.add(d.toISOString().split('T')[0]);
    }
    if (t.createdBy === userId) {
      const d = new Date(t.createdAt);
      if (!isNaN(d.getTime())) dates.add(d.toISOString().split('T')[0]);
    }
  });

  const sortedDates = Array.from(dates).sort((a, b) => b.localeCompare(a));
  if (sortedDates.length === 0) return 0;

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (!sortedDates.includes(todayStr) && !sortedDates.includes(yesterdayStr)) {
    return 0;
  }

  let currentStreak = 0;
  const checkDate = new Date(sortedDates.includes(todayStr) ? todayStr : yesterdayStr);

  while (true) {
    const checkStr = checkDate.toISOString().split('T')[0];
    if (sortedDates.includes(checkStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return currentStreak;
};

export const useTaskStore = create<TaskState>()((set, get) => ({
  tasks: [],
  isLoading: false,

  setTasks: (tasks) => set({ tasks }),

  fetchTasks: async () => {
    set({ isLoading: true });
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching tasks:', error.message);
    } else if (data) {
      const fetchedTasks = data.map(mapDbTask);
      set({ tasks: fetchedTasks });

      const currentUser = useAuthStore.getState().user;
      if (currentUser) {
        const correctStreak = calculateStreak(fetchedTasks, currentUser.id);
        if (correctStreak !== currentUser.streak) {
          useAuthStore.getState().updateUser(currentUser.id, { streak: correctStreak });
        }
      }
    }
    set({ isLoading: false });
  },

  addTask: async (task) => {
    const { data, error } = await supabase
      .from('tasks')
      .insert(mapFrontendTask(task))
      .select()
      .single();

    if (error) {
      console.error('Error adding task:', error.message);
      return;
    }

    if (data) {
      const newTask = mapDbTask(data);
      set((s) => ({ tasks: [newTask, ...s.tasks] }));

      const actor = useAuthStore.getState().user;

      // ── Award XP to manager for creating a task ──
      if (actor && actor.role === 'manager') {
        const MANAGER_CREATE_XP = 25;
        await useAuthStore.getState().addXp(
          actor.id,
          MANAGER_CREATE_XP,
          `Created task: ${newTask.title}`,
          newTask.id
        );
      }

      // ── Analytics: task_created ──
      if (actor) {
        logEvent({
          userId:          actor.id,
          eventType:       'task_created',
          eventCategory:   'task',
          relatedEntityId: Number(newTask.id),
          metadata: {
            title:       newTask.title,
            assigned_to: newTask.assignedTo,
            priority:    newTask.priority,
            xp_reward:   newTask.xpReward,
          },
        });
      }

      // Notify assigned user
      if (newTask.assignedTo && newTask.assignedTo !== newTask.createdBy) {
        useNotificationStore.getState().sendNotification({
          userId:            newTask.assignedTo,
          title:             'New Task Assigned',
          message:           `You have been assigned a new task: "${newTask.title}"`,
          type:              'task',
          relatedEntityType: 'task',
          relatedEntityId:   Number(newTask.id) || undefined,
        });
      }
    }
  },

  updateTask: async (id, updates) => {
    const { data, error } = await supabase
      .from('tasks')
      .update(mapFrontendTask(updates))
      .eq('id', Number(id))
      .select()
      .single();

    if (error) {
      console.error('Error updating task:', error.message);
    } else if (data) {
      set((s) => ({
        tasks: s.tasks.map((t) => (t.id === id ? mapDbTask(data) : t)),
      }));

      // ── Analytics: task_updated (only for meaningful field changes) ──
      const actor = useAuthStore.getState().user;
      const meaningfulFields = ['title', 'description', 'priority', 'dueDate', 'assignedTo'];
      const hasMeaningfulChange = meaningfulFields.some((f) => f in updates);
      if (actor && hasMeaningfulChange) {
        logEvent({
          userId:          actor.id,
          eventType:       'task_updated',
          eventCategory:   'task',
          relatedEntityId: Number(id),
          metadata:        { updated_fields: Object.keys(updates) },
        });
      }
    }
  },

  deleteTask: async (id) => {
    const { error } = await supabase.from('tasks').delete().eq('id', Number(id));
    if (error) {
      console.error('Error deleting task:', error.message);
    } else {
      set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
    }
  },

  moveTask: async (id, newStatus) => {
    if (newStatus === 'done' || newStatus === 'pending_review') {
      await get().submitForReview(id);
    } else {
      await get().updateTask(id, { status: newStatus });
    }
  },

  submitForReview: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task || task.status === 'pending_review' || task.status === 'done') return;

    await get().updateTask(id, { status: 'pending_review' });

    const user = useAuthStore.getState().allUsers.find((u) => u.id === task.assignedTo);

    // ── Analytics: task_submitted ──
    logEvent({
      userId:          task.assignedTo,
      eventType:       'task_submitted',
      eventCategory:   'task',
      relatedEntityId: Number(task.id),
      metadata:        { title: task.title },
    });

    if (user?.managerId) {
      useNotificationStore.getState().sendNotification({
        userId:            user.managerId,
        title:             'Task Pending Review',
        message:           `${user.name} submitted "${task.title}" for review.`,
        type:              'approval',
        relatedEntityType: 'task',
        relatedEntityId:   Number(task.id) || undefined,
      });
    }
  },

  approveTask: async (id, _managerId) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task || task.status === 'done') return;

    await get().updateTask(id, { status: 'done', comment: `Approved by manager` });

    const xp = task.xpReward ?? 100;

    // addXp handles: user XP update + xp_history + level-up bonus + badge check
    await useAuthStore.getState().addXp(
      task.assignedTo,
      xp,
      `Task approved: ${task.title}`,
      task.id
    );

    // ── Award XP to the manager who approved ──
    const actor = useAuthStore.getState().user;
    if (actor && actor.role === 'manager') {
      const MANAGER_APPROVAL_XP = 50;
      await useAuthStore.getState().addXp(
        actor.id,
        MANAGER_APPROVAL_XP,
        `Approved task: ${task.title}`,
        task.id
      );
    }

    // ── Analytics: task_approved ──
    if (actor) {
      logEvent({
        userId:          actor.id,       // the manager who approved
        eventType:       'task_approved',
        eventCategory:   'task',
        relatedEntityId: Number(task.id),
        metadata: {
          title:       task.title,
          assigned_to: task.assignedTo,
          xp_awarded:  xp,
        },
      });
    }

    useNotificationStore.getState().sendNotification({
      userId:            task.assignedTo,
      title:             'Task Approved',
      message:           `Your task "${task.title}" was approved. +${xp} XP awarded!`,
      type:              'task',
      relatedEntityType: 'task',
      relatedEntityId:   Number(task.id) || undefined,
    });
  },

  rejectTask: async (id, _managerId, feedback) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;

    await get().updateTask(id, { status: 'rejected', comment: `Rejected feedback: ${feedback}` });

    // ── Analytics: task_rejected ──
    const actor = useAuthStore.getState().user;
    if (actor) {
      logEvent({
        userId:          actor.id,
        eventType:       'task_rejected',
        eventCategory:   'task',
        relatedEntityId: Number(task.id),
        metadata: {
          title:       task.title,
          assigned_to: task.assignedTo,
          feedback,
        },
      });
    }

    useNotificationStore.getState().sendNotification({
      userId:            task.assignedTo,
      title:             'Task Rejected',
      message:           `Your task "${task.title}" was rejected: ${feedback}`,
      type:              'alert',
      relatedEntityType: 'task',
      relatedEntityId:   Number(task.id) || undefined,
    });
  },

  /* ── User self-service: archive own done task (XP kept) ── */
  userArchiveTask: async (id) => {
    const user = useAuthStore.getState().user;
    const task = get().tasks.find((t) => t.id === id);
    if (!task || !user) return;
    // Safety: only own done tasks
    if (task.assignedTo !== user.id || task.status !== 'done') return;

    await get().updateTask(id, {
      isArchived: true,
      archivedAt: new Date().toISOString(),
      archivedBy: user.id,
    });

    logEvent({
      userId:          user.id,
      eventType:       'task_archived',
      eventCategory:   'task',
      relatedEntityId: Number(task.id),
      metadata:        { title: task.title, archived_by: 'self' },
    });
  },

  /* ── User self-service: delete own done task (XP DEDUCTED) ── */
  deleteTaskWithXpPenalty: async (id) => {
    const user = useAuthStore.getState().user;
    const task = get().tasks.find((t) => t.id === id);
    if (!task || !user) return;
    // Safety: only own done tasks
    if (task.assignedTo !== user.id || task.status !== 'done') return;

    const xpPenalty = task.xpReward ?? 0;

    // 1. Hard-delete the task row
    const { error } = await supabase.from('tasks').delete().eq('id', Number(id));
    if (error) {
      console.error('deleteTaskWithXpPenalty: delete failed', error.message);
      return;
    }
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));

    // 2. Deduct XP via addXp with a negative amount
    if (xpPenalty > 0) {
      await useAuthStore.getState().addXp(
        user.id,
        -xpPenalty,
        `Task deleted by user: ${task.title}`,
        // No task id — task is gone
        undefined
      );
    }

    // 3. Analytics
    logEvent({
      userId:          user.id,
      eventType:       'task_archived', // closest available type; acts as deletion log
      eventCategory:   'task',
      relatedEntityId: null,
      metadata: {
        title:       task.title,
        xp_deducted: xpPenalty,
        action:      'user_deleted',
      },
    });
  },

  getTasksByUser:   (userId) => get().tasks.filter((t) => t.assignedTo === userId),
  getTasksByStatus: (status) => get().tasks.filter((t) => t.status === status),

  archiveTask: async (id, managerId) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;

    await get().updateTask(id, {
      isArchived: true,
      archivedAt: new Date().toISOString(),
      archivedBy: managerId,
    });

    // ── Analytics: task_archived ──
    logEvent({
      userId:          managerId,
      eventType:       'task_archived',
      eventCategory:   'task',
      relatedEntityId: Number(task.id),
      metadata:        { title: task.title },
    });

    useNotificationStore.getState().sendNotification({
      userId:            task.assignedTo,
      title:             'Task Archived',
      message:           `"${task.title}" has been safely archived.`,
      type:              'system',
      relatedEntityType: 'task',
      relatedEntityId:   Number(task.id) || undefined,
    });
  },

  restoreTask: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;

    await get().updateTask(id, {
      isArchived: false,
      archivedAt: null as any,
      archivedBy: null as any,
    });

    // ── Analytics: task_restored ──
    const actor = useAuthStore.getState().user;
    if (actor) {
      logEvent({
        userId:          actor.id,
        eventType:       'task_restored',
        eventCategory:   'task',
        relatedEntityId: Number(task.id),
        metadata:        { title: task.title },
      });
    }

    useNotificationStore.getState().sendNotification({
      userId:            task.assignedTo,
      title:             'Task Restored',
      message:           `"${task.title}" has been restored to active tasks.`,
      type:              'system',
      relatedEntityType: 'task',
      relatedEntityId:   Number(task.id) || undefined,
    });
  },
}));
