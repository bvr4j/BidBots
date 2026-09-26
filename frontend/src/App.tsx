import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import { useStore } from './store';
import { LoginView } from './Pages/Login';
import WorkerDashboard from './Pages/WorkerDashboard';
import { RegionalDashboard } from './Pages/RegionalDashboard';
import { ManagerDashboard } from './Pages/ManagerDashboard';

export function App() {
  const { view, setView, setRole } = useStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .single();

          if (profileData) {
            const dbRole = profileData.role;
            if (dbRole === 'floor_worker') {
              setRole('worker');
              setView('Worker');
            } else if (dbRole === 'regional_manager') {
              setRole('regional');
              setView('Regional');
            } else if (dbRole === 'warehouse_manager') {
              setRole('manager');
              setView('Manager');
            }
          }
        }
      } catch (error) {
        console.error('Error restoring session:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setView('login');
        setRole(null as any);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setRole, setView]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-500 font-mono text-sm animate-pulse">Loading secure session...</div>
      </div>
    );
  }

  // Show Login screen if current view is set to 'login'
  if (view === 'login') {
    return <LoginView />;
  }

  // Intercept the Worker
  if (view === 'Worker') {
    return <WorkerDashboard />;
  }

  // Intercept the Regional Manager
  if (view === 'Regional') {
    return <RegionalDashboard />;
  }

  // Warehouse Manager Dashboard
  return <ManagerDashboard />;
}

export default App;