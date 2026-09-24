import { useStore } from '../store';

export function RegionalDashboard() {
  const setView = useStore((state) => state.setView);

  return (
    <div className="min-h-screen bg-zinc-950 text-amber-400 p-8 flex flex-col items-center justify-center">
      <h1 className="text-xl mb-4">Regional Overview (Coming Soon)</h1>
      <button onClick={() => setView('login')} className="p-2 bg-red-500/20 text-red-400 rounded">Logout</button>
    </div>
  );
}
