'use client';
import { useState, useEffect } from 'react';
import { useStore } from '../store';
import {
  Search,
  Bell,
  MapPin,
  AlertTriangle,
  AlertOctagon,
  Check,
  Activity,
  ShieldCheck,
  TerminalSquare,
  Bot,
  Battery,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { supabase } from '../lib/supabaseClient';

interface AlertData {
  id: string;
  botId: string;
  message: string;
  type: 'proximity' | 'critical';
  location?: string;
  details?: string;
}

interface IncomingBotData {
  botId: string;
  battery: number;
  etaSeconds: number;
  distance: number;
  speed: number;
  payloadCapacity: number;
}

const WorkerDashboard = () => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [_notifications, _setNotifications] = useState([]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const setView = useStore((state) => state.setView);

  // States initialized to empty/null to remove dummy data
  const [proximityAlert, _setProximityAlert] = useState<AlertData | null>(null);
  const [criticalAlert, _setCriticalAlert] = useState<AlertData | null>(null);
  const [incomingBot, _setIncomingBot] = useState<IncomingBotData | null>(null);

  const [workerInfo, _setWorkerInfo] = useState({
    id: '',
    role: '',
    zone: '',
    station: '',
    hubId: ''
  });

  const [swarmConsensus, _setSwarmConsensus] = useState<number>(0);
  const [isMeshOnline, _setIsMeshOnline] = useState<boolean>(false);
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);

  const handleSummonBot = async () => {
    try {
      setIsActionLoading(true);
      const res = await fetch('https://bidbots.onrender.com/summon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone: workerInfo.zone })
      });
      if (!res.ok) throw new Error('Failed to summon bot');
      alert('Bot summoned successfully!');
    } catch (err) {
      console.error(err);
      alert('Network error summoning bot');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleClearDeadlock = async () => {
    if (!criticalAlert) return;
    try {
      setIsActionLoading(true);
      const res = await fetch('https://bidbots.onrender.com/alert/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botId: criticalAlert.botId })
      });
      if (!res.ok) throw new Error('Failed to clear deadlock');
      _setCriticalAlert(null);
    } catch (err) {
      console.error(err);
      alert('Network error clearing deadlock');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleLoadComplete = async () => {
    if (!incomingBot) return;
    try {
      setIsActionLoading(true);
      const res = await fetch('https://bidbots.onrender.com/task/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botId: incomingBot.botId })
      });
      if (!res.ok) throw new Error('Failed to complete load');
      _setIncomingBot(null);
    } catch (err) {
      console.error(err);
      alert('Network error completing load');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleUnloadComplete = async () => {
    if (!incomingBot) return;
    try {
      setIsActionLoading(true);
      const res = await fetch('https://bidbots.onrender.com/task/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botId: incomingBot.botId })
      });
      if (!res.ok) throw new Error('Failed to complete unload');
      _setIncomingBot(null);
    } catch (err) {
      console.error(err);
      alert('Network error completing unload');
    } finally {
      setIsActionLoading(false);
    }
  };

  useEffect(() => {
    if (!workerInfo.zone) return;

    const channel = supabase
      .channel('worker_telemetry')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'bot_telemetry', filter: `destination=eq.${workerInfo.zone}` },
        (payload) => {
          const data = payload.new as any;
          _setIncomingBot({
            botId: data.bot_id || 'UNKNOWN',
            battery: data.battery_level || 100,
            etaSeconds: data.eta_seconds || 60,
            distance: data.distance || 10,
            speed: data.speed || 1.5,
            payloadCapacity: data.payload_capacity || 50
          });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          _setIsMeshOnline(true);
        } else {
          _setIsMeshOnline(false);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [workerInfo.zone]);

  const handleForceSync = async () => {
    if (isSyncing) return; // Prevent spam clicks

    setIsSyncing(true);
    setSidebarOpen(false); // Still closes the drawer on mobile

    try {
      // Placeholder for your live backend telemetry fetch
      await new Promise(resolve => setTimeout(resolve, 800));
    } catch (error) {
      console.error("Mesh sync failed:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col overflow-hidden">
      {/* HEADER MATCHING MANAGER DASHBOARD THEME */}
      <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between px-6 shrink-0 z-10 relative">
        <div className="flex-1 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="mr-2 focus:outline-none hover:opacity-80 transition-opacity z-30 lg:hidden"
            aria-label="Toggle Sidebar"
          >
            <Logo size={32} showText={false} />
          </button>

          <div className="hidden lg:flex items-center gap-2 text-sm text-zinc-500 font-medium mr-2">
            <span className="hover:text-zinc-200 cursor-pointer transition-colors">{workerInfo.hubId || 'Hub Unassigned'}</span>
            <span>/</span>
            <span className="hover:text-zinc-200 cursor-pointer transition-colors">{workerInfo.zone || 'Zone'}</span>
            <span>/</span>
            <span className="text-zinc-100">Floor Operator Terminal</span>
          </div>

          <div className="relative w-64 xl:w-80 hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
            <input
              type="text"
              placeholder="Search tasks, items, bots..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-4 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-700 transition-colors"
            />
          </div>

          {isMeshOnline && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs font-medium text-emerald-400 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Mesh: Online
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 pl-4">
          {/* Moved button to header to match ManagerDashboard placement */}
          <button disabled={isActionLoading} onClick={handleSummonBot} className="flex items-center gap-2 px-3 py-1.5 border border-amber-500/50 text-amber-500 hover:bg-amber-500/10 rounded-lg transition-colors text-sm font-medium whitespace-nowrap disabled:opacity-50">
            🤖 {isActionLoading ? 'Processing...' : 'Summon BidBot'}
          </button>

          <div className="relative">
            <button
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative p-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-full transition-colors"
            >
              <Bell className="w-5 h-5" />
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-[#0a0a0a] border border-zinc-800 rounded-xl shadow-2xl z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
                  <h3 className="text-sm font-semibold text-zinc-200">Alerts</h3>
                  <button
                    onClick={() => _setNotifications([])}
                    className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="p-6 text-center text-zinc-500 text-sm">
                  No new alerts. Awaiting mesh telemetry...
                </div>
              </div>
            )}
          </div>

          {workerInfo.id && (
            <div className="flex items-center pl-4 border-l border-zinc-800 cursor-pointer hover:bg-zinc-800/50 py-1 px-2 rounded transition-colors">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-medium mr-3">
                {workerInfo.id.charAt(0)}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-sm font-medium text-zinc-200">{workerInfo.id}</div>
                <div className="text-xs text-zinc-500">{workerInfo.role}</div>
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        {/* SIDEBAR MATCHING MANAGER DASHBOARD THEME */}
        <aside
          className={`absolute lg:relative z-40 h-full bg-zinc-900 border-r border-zinc-800 transition-all duration-300 ease-in-out flex flex-col ${sidebarOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full lg:w-64 lg:translate-x-0'
            }`}
        >
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="mb-8 hidden lg:block">
              <Logo size={40} showText={true} subtext="WORKER TERMINAL" />
            </div>
            <div className="mb-8">
              <h3 className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold mb-3 px-2">Terminal Navigation</h3>
              <div className="space-y-1">
                <button
                  onClick={handleForceSync}
                  disabled={isSyncing}
                  className="w-full flex items-center px-3 py-2 text-sm font-medium rounded bg-blue-600 text-white shadow-md transition-all duration-200 disabled:bg-blue-800"
                >
                  <TerminalSquare className={`w-4 h-4 mr-3 ${isSyncing ? 'animate-pulse text-blue-300' : ''}`} />
                  {isSyncing ? 'Syncing Mesh...' : 'Floor Operator Station'}
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-zinc-800 bg-zinc-900/50">
            <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Zenoh Mesh Node</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center text-zinc-300">
                  <ShieldCheck className={`w-4 h-4 mr-2 ${isMeshOnline ? 'text-emerald-500' : 'text-zinc-600'}`} />
                  Encrypted
                </div>
                <span className={`${isMeshOnline ? 'text-emerald-500' : 'text-zinc-600'} font-medium`}>
                  {isMeshOnline ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center text-zinc-300">
                  <Activity className="w-4 h-4 text-blue-500 mr-2" />
                  Swarm Consensus
                </div>
                <span className="text-zinc-400">{swarmConsensus}%</span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 h-1.5 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)] transition-all duration-500"
                  style={{ width: `${swarmConsensus}%` }}
                ></div>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-zinc-800 space-y-4">
            <button
              onClick={() => setView && setView('login')}
              className="w-full text-center px-3 py-2 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 text-xs font-semibold transition-colors"
            >
              Logout
            </button>
          </div>
        </aside>

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div
            className="absolute inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          ></div>
        )}

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto bg-zinc-950 relative">

          {/* Top Alert Banner */}
          {proximityAlert && (
            <div className="w-full bg-amber-500/10 border-b border-amber-500/30 px-6 py-3 flex items-center justify-center animate-pulse shadow-[inset_0_0_20px_rgba(245,158,11,0.05)] shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-500 mr-3 shrink-0" />
              <span className="text-amber-400 text-sm font-medium text-center">
                {proximityAlert.message}
              </span>
            </div>
          )}

          <div className="p-6 max-w-5xl mx-auto space-y-6">

            {/* Station Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-zinc-900/30 border border-zinc-800 rounded-lg p-5">
              <div className="flex items-start sm:items-center mb-4 sm:mb-0">
                <div className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center mr-4 shrink-0">
                  <MapPin className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h1 className="text-sm font-semibold text-zinc-300 uppercase flex items-center flex-wrap gap-2">
                    ASSIGNED WORKER STATION: {workerInfo.zone || 'Unassigned'}
                  </h1>
                  <p className="text-xs text-zinc-500 mt-0.5">{workerInfo.station ? `(${workerInfo.station})` : 'Awaiting assignment'}</p>
                  <div className="flex items-center mt-2">
                    <div className="flex items-center text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-medium">
                      <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mr-1.5"></div>
                      Optic Scanner Linked
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Critical Alert Card */}
            {criticalAlert && (
              <div className="bg-red-950/30 border border-red-500/30 rounded-lg p-5 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-red-500/5 rounded-full blur-3xl group-hover:bg-red-500/10 transition-colors duration-500"></div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between relative z-10">
                  <div className="flex items-start">
                    <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center mr-4 shrink-0">
                      <AlertOctagon className="w-5 h-5 text-red-500" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-red-400 mb-1 flex items-center gap-2 uppercase">
                        {criticalAlert.message} <span className="text-red-100 bg-red-600/80 px-1.5 py-0.5 rounded text-xs">{criticalAlert.botId}</span>
                      </h2>
                      <p className="text-xs text-red-400/80 mt-0.5">Location: {criticalAlert.location} • <span className="font-semibold text-red-300">{criticalAlert.details}</span></p>
                    </div>
                  </div>
                  <button disabled={isActionLoading} onClick={handleClearDeadlock} className="mt-4 sm:mt-0 px-4 py-1.5 bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg hover:bg-red-500/20 transition-colors font-bold text-sm tracking-wide whitespace-nowrap disabled:opacity-50">
                    {isActionLoading ? 'Processing...' : 'Clear Deadlock & Release'}
                  </button>
                </div>
              </div>
            )}

            {/* Bot Telemetry Card */}
            {incomingBot ? (
              <div className="flex justify-center">
                <div className="w-full max-w-2xl bg-zinc-900/30 border border-zinc-800 rounded-lg p-8 relative overflow-hidden text-center">

                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl"></div>

                  <h3 className="text-amber-500 text-xs font-semibold tracking-widest uppercase mb-6 animate-pulse relative z-10">
                    Autonomous BidBot Approaching Staging Area
                  </h3>

                  <div className="flex flex-col items-center justify-center mb-8 relative z-10">
                    <div className="relative w-32 h-32 flex items-center justify-center mb-6">
                      <svg className="w-full h-full -rotate-90 absolute inset-0" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-800" />
                        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="289" strokeDashoffset={`${289 - (289 * (incomingBot.battery / 100))}`} className="text-amber-500 transition-all duration-1000" />
                      </svg>
                      <div className="absolute inset-2 border border-zinc-800 rounded-full flex flex-col items-center justify-center bg-zinc-900/50 backdrop-blur-sm">
                        <Bot className="w-8 h-8 text-zinc-300 mb-1" />
                        <span className="text-xs font-bold text-zinc-400">{incomingBot.botId}</span>
                        <div className="flex items-center text-[10px] text-emerald-400 mt-0.5 font-medium">
                          <Battery className="w-3 h-3 mr-0.5" /> {incomingBot.battery}%
                        </div>
                      </div>
                    </div>

                    <div className="text-5xl font-bold text-zinc-100 tracking-tight">
                      {incomingBot.etaSeconds} <span className="text-2xl text-zinc-500 font-medium tracking-normal">sec ETA</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-8 relative z-10">
                    <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                      <div className="text-[10px] text-zinc-500 uppercase font-semibold mb-1">Distance</div>
                      <div className="text-lg font-bold text-zinc-200">{incomingBot.distance}<span className="text-xs text-zinc-500 ml-1">m</span></div>
                    </div>
                    <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                      <div className="text-[10px] text-zinc-500 uppercase font-semibold mb-1">Speed</div>
                      <div className="text-lg font-bold text-zinc-200">{incomingBot.speed}<span className="text-xs text-zinc-500 ml-1">m/s</span></div>
                    </div>
                    <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                      <div className="text-[10px] text-zinc-500 uppercase font-semibold mb-1">Payload Cap</div>
                      <div className="text-lg font-bold text-zinc-200">{incomingBot.payloadCapacity}<span className="text-xs text-zinc-500 ml-1">kg</span></div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 relative z-10">
                    <button disabled={isActionLoading} onClick={handleLoadComplete} className="flex-1 group relative overflow-hidden rounded-lg bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors p-4 disabled:opacity-50">
                      <div className="flex items-center justify-center relative z-10">
                        <Check className="w-5 h-5 mr-2 text-emerald-400" />
                        <span className="font-semibold text-emerald-400 tracking-wide">{isActionLoading ? '[ Processing... ]' : '[ ✓ Load Complete ]'}</span>
                      </div>
                    </button>
                    <button disabled={isActionLoading} onClick={handleUnloadComplete} className="flex-1 group relative overflow-hidden rounded-lg bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 transition-colors p-4 disabled:opacity-50">
                      <div className="flex items-center justify-center relative z-10">
                        <Check className="w-5 h-5 mr-2 text-blue-400" />
                        <span className="font-semibold text-blue-400 tracking-wide">{isActionLoading ? '[ Processing... ]' : '[ ✓ Unload Complete ]'}</span>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <div className="w-full max-w-2xl bg-zinc-900/30 border border-zinc-800 rounded-lg p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
                  <Bot className="w-12 h-12 text-zinc-800 mb-4" />
                  <h3 className="text-zinc-400 text-sm font-semibold mb-1">No Active Incoming Bots</h3>
                  <p className="text-zinc-600 text-xs">Waiting for swarm assignment to your station...</p>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
};

export default WorkerDashboard;