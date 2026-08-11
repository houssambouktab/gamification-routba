export interface Notification {
  id: string | number;
  userId: string;
  title: string;
  message: string;
  type: 'task' | 'badge' | 'system' | 'approval' | 'alert' | 'analytics';
  relatedEntityType?: string;
  relatedEntityId?: number;
  read: boolean;
  createdAt: string;
}
