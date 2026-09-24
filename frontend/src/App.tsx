import { useStore } from './store';
import { LoginView } from './Pages/Login';
import { WorkerDashboard } from './Pages/WorkerDashboard';
import { RegionalDashboard } from './Pages/RegionalDashboard';
import { ManagerDashboard } from './Pages/ManagerDashboard';

export function App() {
  const view = useStore((state) => state.view);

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