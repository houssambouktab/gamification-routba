export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  USER: 'user',
} as const;

export const TASK_PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
} as const;

export const TASK_STATUSES = {
  TODO: 'todo',
  IN_PROGRESS: 'in-progress',
  REVIEW: 'review',
  DONE: 'done',
} as const;

export const ACCOUNT_STATUSES = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
} as const;

export const XP_PER_LEVEL = 1000;
export const calcLevel = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const xpInCurrentLevel = (xp: number) => xp % XP_PER_LEVEL;
export const xpToNextLevel = (xp: number) => XP_PER_LEVEL - xpInCurrentLevel(xp);
