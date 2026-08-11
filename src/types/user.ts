export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'user';
  requestedRole?: 'admin' | 'manager' | 'user';
  accountStatus: 'pending' | 'active' | 'suspended' | 'terminated' | 'rejected';
  managerId?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  avatarUrl?: string;
  avatarColor?: string;
  xp: number;
  level: number;
  streak: number;
  title?: string;
  department?: string;
  createdAt: string;
}
