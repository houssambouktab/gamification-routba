import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { useTheme } from './hooks/useTheme';
import { useAuthStore } from './store/useAuthStore';

function App() {
  useTheme(); // Initialize theme

  const initializeAuth = useAuthStore(state => state.initializeAuth);
  useEffect(() => {
    initializeAuth();
  }, []);


  return <RouterProvider router={router} />;
}

export default App;
