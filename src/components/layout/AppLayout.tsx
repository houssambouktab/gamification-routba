import { useState, useEffect } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuthStore } from '../../store/useAuthStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useNotificationStore } from '../../store/useNotificationStore';

export default function AppLayout() {
  const { isAuthenticated, isInitialized } = useAuthStore();
  const { isDark } = useSettingsStore();
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      useNotificationStore.getState().init();
    }
    return () => {
      useNotificationStore.getState().cleanup();
    };
  }, [isAuthenticated]);

  if (!isInitialized) {
    return (
      <div className={`flex h-screen w-screen items-center justify-center bg-[var(--app-background)] ${isDark ? '' : 'html-light'}`}>
        <div className="w-8 h-8 rounded-full border-4 border-t-[#4cd7f6] border-[#4cd7f6]/20 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className={`flex h-screen overflow-hidden bg-[var(--app-background)] text-[var(--app-text)] ${isDark ? '' : 'html-light'}`}>
      {/* Desktop sidebar */}
      <Sidebar />

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-[4px] z-40 md:hidden"
            />
            {/* Sidebar panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 left-0 z-50 md:hidden"
            >
              <div className="relative h-full">
                <Sidebar mobile onClose={() => setMobileSidebarOpen(false)} />
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="absolute top-4 right-3 topbar-icon-btn"
                  aria-label="Close sidebar"
                >
                  <X size={15} />
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onMobileMenuOpen={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 overflow-auto bg-[var(--app-background)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
