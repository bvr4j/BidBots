import React, { useState } from 'react';
import { useStore } from '../store';
import { Logo } from '../components/Logo';
import { WarehouseMap } from '../components/WarehouseMap';
import {
  Search,
  Upload,
  AlertTriangle,
  Plus,
  ArrowRight,
  LayoutDashboard,
  Bot,
  Activity,
  FileText,
  Database
} from 'lucide-react';

type Tab = 'overall' | 'fleet' | 'bidding' | 'audit' | 'ingestion';

// Define our TypeScript types for the dynamic data
interface TelemetryBot {
  id: string;
  task: string;
  battery: number;
  status: 'IDLE' | 'MOVING' | 'ERROR' | 'CHARGING';
}

interface KanbanTask {
  id: string;
  priority: 'Urgent' | 'High' | 'Normal' | 'Done';
  title: string;
  from: string;
  to: string;
  weight?: string;
  status: 'PENDING' | 'IN_TRANSIT' | 'COMPLETED';
  via?: string;
}

export function ManagerDashboard() {
  const setView = useStore((state) => state.setView);
  const [activeTab, setActiveTab] = useState<Tab>('overall');

  // --- DYNAMIC STATE BUCKETS ---
  // These will be updated by our API/Supabase calls in Phase 3

  const [metrics, setMetrics] = useState({
    amrs: { total: 8, online: 4, idle: 2, moving: 2, stalled: 1 },
    missions: { total: 7, pending: 3, transit: 2, done: 2 },
    efficiency: 98.4,
    latency: 1.8,
    superchargers: { docked: 2, powerDraw: 45 }
  });

  const [bots, setBots] = useState<TelemetryBot[]>([
    { id: 'R1', task: 'T-102 (Zone C)', battery: 92, status: 'MOVING' },
    { id: 'R2', task: 'Awaiting Task', battery: 85, status: 'IDLE' },
    { id: 'R3', task: 'Obstruction (Aisle 04)', battery: 78, status: 'ERROR' },
    { id: 'R4', task: 'Docking (Pad 1)', battery: 12, status: 'CHARGING' },
    { id: 'R5', task: 'T-103 (Zone C)', battery: 95, status: 'MOVING' },
    { id: 'R6', task: 'Awaiting Task', battery: 88, status: 'IDLE' },
  ]);

  const [tasks, setTasks] = useState<KanbanTask[]>([
    { id: 'T-103', priority: 'Urgent', title: 'Priority Air Freight Crates', from: 'Zone A', to: 'Zone C', weight: '800 kg', status: 'PENDING' },
    { id: 'T-106', priority: 'High', title: 'Heavy Machinery Parts', from: 'Dock 2', to: 'Assembly B', weight: '1200 kg', status: 'PENDING' },
    { id: 'T-102', priority: 'Normal', title: 'Precision Electronics Tote', from: 'QA Lab', to: 'Pack out', weight: '150 kg', status: 'IN_TRANSIT', via: 'R1' },
    { id: 'T-099', priority: 'Done', title: 'Bulk Corrugated Boxes', from: 'Storage G', to: 'Pack out', status: 'COMPLETED' },
  ]);

  // Sidebar Tabs configuration
  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overall', label: 'Warehouse Overall View', icon: <LayoutDashboard size={18} /> },
    { id: 'fleet', label: 'Robot Fleet Status', icon: <Bot size={18} /> },
    { id: 'bidding', label: 'Live Swarm Bidding', icon: <Activity size={18} /> },
    { id: 'audit', label: 'Task Audit Trail', icon: <FileText size={18} /> },
    { id: 'ingestion', label: 'Task Manifest Ingestion', icon: <Database size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-zinc-900 border-r border-zinc-800 p-4 flex flex-col justify-between shrink-0">
        <div>
          <div className="mb-8">
            <Logo size={40} showText={true} subtext="AMR MESH OS" />
          </div>

          <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold mb-3 px-2">
            Operations Console
          </div>

          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 text-left p-3 rounded transition-colors ${activeTab === tab.id
                    ? 'bg-blue-600 text-white font-medium shadow-md'
                    : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                  }`}
              >
                {tab.icon}
                <span className="text-sm">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => setView('login')}
            className="w-full text-center px-3 py-2 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 text-xs font-semibold transition-colors"
          >
            Logout
          </button>
          <div className="text-xs text-zinc-500 border-t border-zinc-800 pt-4 flex flex-col gap-1">
            <span>Swarm Mode: <span className="text-emerald-400 font-medium">Decentralized</span></span>
            <span>Version: 2.1.4 (Build 890)</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Dynamic Top Header for ALL pages */}
        <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between px-6 shrink-0">
          <div className="flex-1 flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-2 text-sm text-zinc-500 font-medium mr-2">
              <span>Warehouse Hub-03</span>
              <span>/</span>
              <span>Operations</span>
              <span>/</span>
              <span className="text-zinc-100">{tabs.find(t => t.id === activeTab)?.label}</span>
            </div>

            <div className="relative w-64 xl:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
              <input
                type="text"
                placeholder="Search AMRs, Tasks, Zones..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded pl-10 pr-4 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-700"
              />
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs font-medium text-emerald-400 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Mesh: Online
            </div>
          </div>

          <div className="flex items-center gap-3 pl-4">
            <button className="flex items-center gap-2 px-3 py-1.5 border border-amber-500/50 text-amber-500 hover:bg-amber-500/10 rounded transition-colors text-sm font-medium whitespace-nowrap">
              <Upload size={16} />
              Task Upload
            </button>
            <button className="px-4 py-1.5 bg-red-500/10 text-red-500 border border-red-500/20 rounded hover:bg-red-500/20 transition-colors font-bold text-sm tracking-wide whitespace-nowrap">
              E-STOP ALL
            </button>
          </div>
        </header>

        {activeTab === 'overall' ? (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">

            {/* --- 1. DYNAMIC METRICS ROW --- */}
            <div className="grid grid-cols-4 gap-4 shrink-0">
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Active Fleet Mesh</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">{metrics.amrs.total} AMRs</p>
                <div className="flex gap-3 mt-3 text-xs font-medium">
                  <span className="text-emerald-400">{metrics.amrs.online} Online</span>
                  <span className="text-zinc-400">{metrics.amrs.idle} Idle</span>
                  <span className="text-blue-400">{metrics.amrs.moving} Moving</span>
                  <span className="text-red-400">{metrics.amrs.stalled} Stalled</span>
                </div>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Shift Missions</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">{metrics.missions.total} Total</p>
                <div className="flex gap-3 mt-3 text-xs font-medium">
                  <span className="text-amber-400">{metrics.missions.pending} Pending</span>
                  <span className="text-blue-400">{metrics.missions.transit} In-Transit</span>
                  <span className="text-emerald-400">{metrics.missions.done} Done</span>
                </div>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Auction Efficiency</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">{metrics.efficiency}%</p>
                <p className="text-xs text-zinc-400 mt-3 font-medium">CBBA-ETC Latency: {metrics.latency}ms</p>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Inductive Superchargers</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">{metrics.superchargers.docked} Docked</p>
                <p className="text-xs text-emerald-400 mt-3 font-medium">Power Draw: {metrics.superchargers.powerDraw} kW</p>
              </div>
            </div>

            {/* Middle Section (Map & Diagnostics) */}
            <div className="flex gap-6 min-h-[400px]">
              <div className="flex-1 flex flex-col bg-zinc-900/30 border border-zinc-800 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
                  <h3 className="text-sm font-semibold text-zinc-300">AUTONOMOUS AMR ZONE FLOOR PLAN</h3>
                </div>
                <div className="flex-1 p-4 flex flex-col">
                  <WarehouseMap />
                </div>
              </div>

              <div className="w-[420px] flex flex-col bg-zinc-900/30 border border-zinc-800 rounded-lg overflow-hidden shrink-0">
                <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
                  <h3 className="text-sm font-semibold text-zinc-300 uppercase">Live Bot Telemetry</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">Battery, status, and task allocation</p>
                </div>
                <div className="p-4 flex-1 overflow-y-auto">

                  {/* --- 2. DYNAMIC BOT TELEMETRY LOOP --- */}
                  <div className="space-y-2">
                    {bots.map((bot) => (
                      <div
                        key={bot.id}
                        className={`flex items-center justify-between p-2.5 rounded border ${bot.status === 'ERROR' ? 'bg-red-950/30 border-red-500/30' : 'bg-zinc-950 border-zinc-800'
                          }`}
                      >
                        <span className="text-sm font-bold text-zinc-300 w-8">{bot.id}</span>
                        <span className={`text-xs truncate flex-1 px-3 ${bot.status === 'ERROR' ? 'text-red-500' : 'text-zinc-500'}`}>
                          {bot.task}
                        </span>
                        <span className="text-xs text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded font-medium">
                          {bot.battery}%
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ml-2 border ${bot.status === 'MOVING' ? 'text-blue-400 border-blue-500/30' :
                            bot.status === 'IDLE' ? 'text-zinc-400 border-zinc-700' :
                              bot.status === 'ERROR' ? 'text-red-400 border-red-500/30' :
                                'text-amber-400 border-amber-500/30' // CHARGING
                          }`}>
                          {bot.status}
                        </span>
                      </div>
                    ))}
                  </div>

                </div>
              </div>
            </div>

            {/* --- 3. DYNAMIC KANBAN QUEUE --- */}
            <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg flex flex-col shrink-0 min-h-[350px]">
              <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center shrink-0">
                <h3 className="text-sm font-semibold text-zinc-300">SWARM TASK QUEUE</h3>
                <button className="flex items-center gap-1.5 px-3 py-1.5 border border-amber-500/50 text-amber-500 hover:bg-amber-500/10 rounded transition-colors text-xs font-semibold">
                  <Plus size={14} />
                  Create Task
                </button>
              </div>

              <div className="p-6 grid grid-cols-3 gap-6 flex-1">

                {/* PENDING COLUMN */}
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg flex flex-col">
                  <div className="p-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-zinc-400">PENDING / BIDDING</span>
                    <span className="bg-zinc-800 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {tasks.filter(t => t.status === 'PENDING').length}
                    </span>
                  </div>
                  <div className="p-3 space-y-3 overflow-y-auto">
                    {tasks.filter(t => t.status === 'PENDING').map(task => (
                      <div key={task.id} className="bg-zinc-900 border border-zinc-800 rounded p-3 hover:border-zinc-700 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-bold text-blue-400">{task.id}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${task.priority === 'Urgent' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                            }`}>
                            {task.priority}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-zinc-200 mb-3">{task.title}</p>
                        <div className="flex flex-col gap-2 text-xs text-zinc-500 mb-3 font-medium">
                          <div className="flex items-center gap-2">
                            <span>{task.from}</span> <ArrowRight size={12} className="text-zinc-600" /> <span>{task.to}</span>
                          </div>
                          <span>Weight: {task.weight}</span>
                        </div>
                        <button className="w-full py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-semibold transition-colors">
                          Bid Room
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* IN TRANSIT COLUMN */}
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg flex flex-col">
                  <div className="p-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-zinc-400">IN TRANSIT</span>
                    <span className="bg-zinc-800 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {tasks.filter(t => t.status === 'IN_TRANSIT').length}
                    </span>
                  </div>
                  <div className="p-3 space-y-3 overflow-y-auto">
                    {tasks.filter(t => t.status === 'IN_TRANSIT').map(task => (
                      <div key={task.id} className="bg-zinc-900 border border-blue-500/30 rounded p-3">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-bold text-blue-400">{task.id}</span>
                          <span className="text-xs font-medium text-emerald-400">Via {task.via}</span>
                        </div>
                        <p className="text-sm font-medium text-zinc-200 mb-3">{task.title}</p>
                        <div className="flex flex-col gap-2 text-xs text-zinc-500 mb-3 font-medium">
                          <div className="flex items-center gap-2">
                            <span>{task.from}</span> <ArrowRight size={12} className="text-zinc-600" /> <span>{task.to}</span>
                          </div>
                          <span>Weight: {task.weight}</span>
                        </div>
                        <button className="w-full py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded text-xs font-semibold transition-colors">
                          Transit &rarr;
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* COMPLETED COLUMN */}
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg flex flex-col">
                  <div className="p-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-zinc-400">COMPLETED</span>
                    <span className="bg-zinc-800 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {tasks.filter(t => t.status === 'COMPLETED').length}
                    </span>
                  </div>
                  <div className="p-3 space-y-3 overflow-y-auto">
                    {tasks.filter(t => t.status === 'COMPLETED').map(task => (
                      <div key={task.id} className="bg-zinc-900 border border-zinc-800 rounded p-3 opacity-60">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-bold text-zinc-500">{task.id}</span>
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Done</span>
                        </div>
                        <p className="text-sm font-medium text-zinc-400 mb-3 line-through">{task.title}</p>
                        <div className="flex flex-col gap-2 text-xs text-zinc-600 mb-3 font-medium">
                          <div className="flex items-center gap-2">
                            <span>{task.from}</span> <ArrowRight size={12} className="text-zinc-700" /> <span>{task.to}</span>
                          </div>
                        </div>
                        <button className="w-full py-1.5 bg-zinc-950 text-zinc-600 border border-zinc-800 rounded text-xs font-semibold" disabled>
                          Complete
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>
        ) : (
          /* Placeholder Pages */
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-900 border border-zinc-800 mb-2">
                {tabs.find(t => t.id === activeTab)?.icon}
              </div>
              <h2 className="text-2xl font-semibold text-zinc-100">
                {tabs.find(t => t.id === activeTab)?.label} Module
              </h2>
              <p className="text-zinc-500 max-w-md mx-auto">
                This specialized dashboard module is currently under active development. Operational views will be populated once the data pipeline connects.
              </p>
              <div className="mt-8 px-4 py-2 border border-zinc-800 rounded text-sm text-zinc-400 font-medium bg-zinc-900/30">
                Status: Coming Soon
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}