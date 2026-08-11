import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface NotificationPrefs {
  taskAssigned: boolean;
  taskCompleted: boolean;
  xpAwarded: boolean;
  badgeEarned: boolean;
  teamUpdates: boolean;
  systemAlerts: boolean;
}

interface SettingsState {
  isDark: boolean;
  language: string;
  notifications: NotificationPrefs;
  toggleTheme: () => void;
  setLanguage: (lang: string) => void;
  setNotification: (key: string, value: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      isDark: true, // Default dark (matches Stitch design)
      language: 'en',
      notifications: {
        taskAssigned:  true,
        taskCompleted: true,
        xpAwarded:     true,
        badgeEarned:   true,
        teamUpdates:   false,
        systemAlerts:  true,
      },
      toggleTheme: () => set((s) => ({ isDark: !s.isDark })),
      setLanguage: (lang) => set({ language: lang }),
      setNotification: (key, value) =>
        set((s) => ({
          notifications: { ...s.notifications, [key]: value },
        })),
    }),
    { name: 'routba-settings' }
  )
);
