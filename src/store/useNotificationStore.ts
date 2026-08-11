import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Notification } from '../types/notification';
import { useAuthStore } from './useAuthStore';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isInitialized: boolean;

  init: () => Promise<void>;
  cleanup: () => void;
  
  // To send a notification to a specific user (or multiple)
  sendNotification: (n: Omit<Notification, 'id' | 'read' | 'createdAt'>) => Promise<void>;
  
  markRead: (id: string | number) => Promise<void>;
  markAllRead: () => Promise<void>;
  deleteNotification: (id: string | number) => Promise<void>;
  clearAll: () => Promise<void>;
}

const mapDbNotif = (dbNotif: any): Notification => ({
  id: dbNotif.id,
  userId: dbNotif.user_id,
  title: dbNotif.title,
  message: dbNotif.message,
  type: dbNotif.type,
  relatedEntityType: dbNotif.related_entity_type,
  relatedEntityId: dbNotif.related_entity_id,
  read: dbNotif.is_read,
  createdAt: dbNotif.created_at.includes("T") && !dbNotif.created_at.endsWith("Z") && !dbNotif.created_at.includes("+") ? `${dbNotif.created_at}Z` : (dbNotif.created_at.includes(" ") && !dbNotif.created_at.includes("+") ? `${dbNotif.created_at.replace(" ", "T")}Z` : dbNotif.created_at),
});

export const useNotificationStore = create<NotificationState>()((set, get) => {
  let subscription: any = null;

  return {
    notifications: [],
    unreadCount: 0,
    isInitialized: false,

    init: async () => {
      if (get().isInitialized) return;
      set({ isInitialized: true }); // Prevent race conditions
      const user = useAuthStore.getState().user;
      if (!user) return;

      // Fetch initial
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        const notifs = data.map(mapDbNotif);
        set({
          notifications: notifs,
          unreadCount: notifs.filter(n => !n.read).length,
          isInitialized: true,
        });
      }

      // Subscribe to realtime
      subscription = supabase
        .channel('public:notifications')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            const state = get();
            if (payload.eventType === 'INSERT') {
              const newNotif = mapDbNotif(payload.new);
              if (state.notifications.some(n => n.id === newNotif.id)) return;
              set({
                notifications: [newNotif, ...state.notifications],
                unreadCount: state.unreadCount + 1,
              });
            } else if (payload.eventType === 'UPDATE') {
              const updatedNotif = mapDbNotif(payload.new);
              const newNotifs = state.notifications.map(n => n.id === updatedNotif.id ? updatedNotif : n);
              set({
                notifications: newNotifs,
                unreadCount: newNotifs.filter(n => !n.read).length,
              });
            } else if (payload.eventType === 'DELETE') {
              const deletedId = payload.old.id;
              const newNotifs = state.notifications.filter(n => n.id !== deletedId);
              set({
                notifications: newNotifs,
                unreadCount: newNotifs.filter(n => !n.read).length,
              });
            }
          }
        )
        .subscribe();
    },

    cleanup: () => {
      if (subscription) {
        supabase.removeChannel(subscription);
        subscription = null;
      }
      set({ notifications: [], unreadCount: 0, isInitialized: false });
    },

    sendNotification: async (n) => {
      const dbNotif = {
        user_id: n.userId,
        title: n.title,
        message: n.message,
        type: n.type,
        related_entity_type: n.relatedEntityType,
        related_entity_id: n.relatedEntityId,
      };
      const { error } = await supabase.from('notifications').insert(dbNotif);
      if (error) console.error('Error sending notification:', error.message);
    },

    markRead: async (id) => {
      // Optimistic update
      const state = get();
      const notif = state.notifications.find((n) => n.id === id);
      if (!notif || notif.read) return;

      set({
        notifications: state.notifications.map((n) => n.id === id ? { ...n, read: true } : n),
        unreadCount: Math.max(0, state.unreadCount - 1),
      });

      // DB update
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    },

    markAllRead: async () => {
      const user = useAuthStore.getState().user;
      if (!user) return;

      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));

      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    },

    deleteNotification: async (id) => {
      set((state) => {
        const newNotifs = state.notifications.filter(n => n.id !== id);
        return {
          notifications: newNotifs,
          unreadCount: newNotifs.filter(n => !n.read).length,
        };
      });
      await supabase.from('notifications').delete().eq('id', id);
    },

    clearAll: async () => {
      const user = useAuthStore.getState().user;
      if (!user) return;

      set({ notifications: [], unreadCount: 0 });
      await supabase.from('notifications').delete().eq('user_id', user.id);
    },
  };
});
