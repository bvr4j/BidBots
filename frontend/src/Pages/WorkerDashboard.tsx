import { useStore } from '../store';

export function WorkerDashboard() {
  const setView = useStore((state) => state.setView);

  return (
    <div className="min-h-screen bg-zinc-950 text-blue-400 p-8 flex flex-col items-center justify-center">
      <h1 className="text-xl mb-4">Worker Tablet UI (Connecting to Ananya's layout next)</h1>
      <button onClick={() => setView('login')} className="p-2 bg-red-500/20 text-red-400 rounded">Logout</button>
    </div>
  );
}
