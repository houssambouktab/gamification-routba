export interface Task {
  id: string;
  title: string;
  description: string;
  type: 'bug_fix' | 'feature' | 'documentation' | 'testing' | 'design' | 'research' | 'training' | 'meeting' | 'maintenance' | 'analytics';
  status: 'todo' | 'in-progress' | 'pending_review' | 'done' | 'rejected';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo: string;
  createdBy: string;
  dueDate?: string;
  createdAt: string;
  xpReward: number;
  comment?: string;
  validatedBy?: string;
  validatedAt?: string;
  feedback?: string;
  isArchived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
}
