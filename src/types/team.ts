import type { User } from './user';

export interface TeamMember extends User {
  tasksCompleted: number;
  tasksPending: number;
  lastActive?: string;
}
