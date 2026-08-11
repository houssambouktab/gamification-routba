import { useEffect } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';

export function useTheme() {
  const { isDark } = useSettingsStore();

  useEffect(() => {
    const root = window.document.documentElement;

    // Add transition class briefly for smooth theme switch
    root.classList.add('theme-transition');

    root.classList.remove('light', 'dark');
    root.classList.add(isDark ? 'dark' : 'light');
    document.body.dataset.theme = isDark ? 'dark' : 'light';

    // Remove transition class after the animation
    const timer = setTimeout(() => {
      root.classList.remove('theme-transition');
    }, 350);

    return () => clearTimeout(timer);
  }, [isDark]);
}
