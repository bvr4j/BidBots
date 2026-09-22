import { useStore } from './store';
import { LoginView } from './Pages/Login';
import { Logo } from './components/Logo';
import { WarehouseMap } from './components/WarehouseMap';

export function App() {
  const view = useStore((state) => state.view);
  const setView = useStore((state) => state.setView);

  // Show Login screen if current view is set to 'login'
  if (view === 'login') {
    return <LoginView />;
  }

  // Intercept the Worker
  if (view === 'Worker') {
    return (
      <div className="min-h-screen bg-zinc-950 text-blue-400 p-8 flex flex-col items-center justify-center">
        <h1 className="text-xl mb-4">Worker Tablet UI (Connecting to Ananya's layout next)</h1>
        <button onClick={() => setView('login')} className="p-2 bg-red-500/20 text-red-400 rounded">Logout</button>
      </div>
    );
  }

  // Intercept the Regional Manager
  if (view === 'Regional') {
    return (
      <div className="min-h-screen bg-zinc-950 text-amber-400 p-8 flex flex-col items-center justify-center">
        <h1 className="text-xl mb-4">Regional Overview (Coming Soon)</h1>
        <button onClick={() => setView('login')} className="p-2 bg-red-500/20 text-red-400 rounded">Logout</button>
      </div>
    );
  }

  // Dashboard Layout (renders when logged in)
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-zinc-900 border-r border-zinc-800 p-4 flex flex-col justify-between">
        <div>
          <div className="mb-8">
            <Logo size={40} showText={true} subtext="AMR MESH OS" />
          </div>
          <nav className="space-y-2">
            <button className="w-full text-left p-3 rounded bg-zinc-800 text-emerald-400 font-medium">
              Live Swarm Map
            </button>
            <button className="w-full text-left p-3 rounded hover:bg-zinc-800/50 text-zinc-400 hover:text-zinc-200 transition-colors">
              Kanban Task Queue
            </button>
            <button className="w-full text-left p-3 rounded hover:bg-zinc-800/50 text-zinc-400 hover:text-zinc-200 transition-colors">
              Worker Analytics
            </button>
          </nav>
        </div>
        <div className="space-y-4">
          <button
            onClick={() => setView('login')}
            className="w-full text-center px-3 py-2 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 text-xs font-semibold transition-colors"
          >
            Logout
          </button>
          <div className="text-xs text-zinc-500 border-t border-zinc-800 pt-4">
            Swarm Mode: <span className="text-emerald-400 font-medium">Decentralized</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {/* Top Status Header */}
        <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between px-6">
          <h2 className="text-lg font-semibold">AMR Swarm Control Center</h2>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-sm text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Swarm Operational
            </span>
            <button className="px-4 py-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded hover:bg-red-500/20 transition-colors font-bold text-sm tracking-wide">
              E-STOP ALL
            </button>
          </div>
        </header>

       {/* Dashboard Grid Container */}
        <div className="p-6 flex-1 grid grid-cols-3 gap-6">
          <div className="col-span-2 border border-zinc-800 bg-zinc-900/30 rounded-lg p-4 flex flex-col items-center justify-center text-zinc-500 border-dashed">
            <WarehouseMap />
          </div>
          <div className="border border-zinc-800 bg-zinc-900/30 rounded-lg p-4 flex flex-col items-center justify-center text-zinc-500 border-dashed">
            <p className="font-medium text-zinc-400">Live Bot Telemetry</p>
            <p className="text-sm">Battery, status, and task allocation</p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;