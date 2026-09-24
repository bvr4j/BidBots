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

export function ManagerDashboard() {
  const setView = useStore((state) => state.setView);
  const [activeTab, setActiveTab] = useState<Tab>('overall');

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
                className={`w-full flex items-center gap-3 text-left p-3 rounded transition-colors ${
                  activeTab === tab.id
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
            {/* Breadcrumbs */}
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
            {/* Metrics Row (4 Cards) */}
            <div className="grid grid-cols-4 gap-4 shrink-0">
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Active Fleet Mesh</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">8 AMRs</p>
                <div className="flex gap-3 mt-3 text-xs font-medium">
                  <span className="text-emerald-400">4 Online</span>
                  <span className="text-zinc-400">2 Idle</span>
                  <span className="text-blue-400">2 Moving</span>
                  <span className="text-red-400">1 Stalled</span>
                </div>
              </div>
              
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Shift Missions</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">7 Total</p>
                <div className="flex gap-3 mt-3 text-xs font-medium">
                  <span className="text-amber-400">3 Pending</span>
                  <span className="text-blue-400">2 In-Transit</span>
                  <span className="text-emerald-400">2 Done</span>
                </div>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Auction Efficiency</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">98.4%</p>
                <p className="text-xs text-zinc-400 mt-3 font-medium">CBBA-ETC Latency: 1.8ms</p>
              </div>

              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
                <p className="text-xs text-zinc-500 uppercase font-semibold">Inductive Superchargers</p>
                <p className="text-2xl font-bold text-zinc-100 mt-1">2 Docked</p>
                <p className="text-xs text-emerald-400 mt-3 font-medium">Power Draw: 45 kW</p>
              </div>
            </div>

            {/* Middle Section (Map & Diagnostics) */}
            <div className="flex gap-6 min-h-[400px]">
              {/* Left Column (flex-grow) */}
              <div className="flex-1 flex flex-col bg-zinc-900/30 border border-zinc-800 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
                  <h3 className="text-sm font-semibold text-zinc-300">AUTONOMOUS AMR ZONE FLOOR PLAN</h3>
                </div>
                <div className="flex-1 p-4 flex flex-col">
                  <WarehouseMap />
                </div>
              </div>

              {/* Right Column (fixed width) */}
              <div className="w-96 flex flex-col bg-zinc-900/30 border border-zinc-800 rounded-lg overflow-hidden shrink-0">
                <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
                  <h3 className="text-sm font-semibold text-zinc-300">FLEET DIAGNOSTICS</h3>
                </div>
                <div className="p-4 flex-1 overflow-y-auto space-y-6">
                  
                  {/* EXCEPTIONS & CRITICAL ALERTS */}
                  <div>
                    <h4 className="text-xs font-bold text-zinc-500 uppercase mb-3">Exceptions & Critical Alerts</h4>
                    <div className="bg-red-500/10 border border-red-500/30 rounded p-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-red-400 mb-1">R3 STALLED: Obstruction at Aisle 04.</p>
                          <p className="text-xs text-red-500/80 mb-3">3D LiDAR safety halt.</p>
                          <button className="px-3 py-1.5 bg-red-500 text-white rounded text-xs font-medium hover:bg-red-600 transition-colors">
                            Reset & Clear
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* AMR TELEMETRY STATUS */}
                  <div>
                    <h4 className="text-xs font-bold text-zinc-500 uppercase mb-3">AMR Telemetry Status</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between bg-zinc-950 p-2.5 rounded border border-zinc-800">
                        <span className="text-sm font-bold text-zinc-300 w-8">R1</span>
                        <span className="text-xs text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded font-medium">92%</span>
                        <span className="text-[10px] text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full">MOVING</span>
                      </div>
                      <div className="flex items-center justify-between bg-zinc-950 p-2.5 rounded border border-zinc-800">
                        <span className="text-sm font-bold text-zinc-300 w-8">R2</span>
                        <span className="text-xs text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded font-medium">85%</span>
                        <span className="text-[10px] text-zinc-400 border border-zinc-700 px-2 py-0.5 rounded-full">IDLE</span>
                      </div>
                      <div className="flex items-center justify-between bg-red-950/30 p-2.5 rounded border border-red-500/30">
                        <span className="text-sm font-bold text-zinc-300 w-8">R3</span>
                        <span className="text-xs text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded font-medium">78%</span>
                        <span className="text-[10px] text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full">ERROR</span>
                      </div>
                      <div className="flex items-center justify-between bg-zinc-950 p-2.5 rounded border border-zinc-800">
                        <span className="text-sm font-bold text-zinc-300 w-8">R4</span>
                        <span className="text-xs text-amber-400 px-2 py-0.5 bg-amber-500/10 rounded font-medium">12%</span>
                        <span className="text-[10px] text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">CHARGING</span>
                      </div>
                      <div className="flex items-center justify-between bg-zinc-950 p-2.5 rounded border border-zinc-800">
                        <span className="text-sm font-bold text-zinc-300 w-8">R5</span>
                        <span className="text-xs text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded font-medium">95%</span>
                        <span className="text-[10px] text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full">MOVING</span>
                      </div>
                      <div className="flex items-center justify-between bg-zinc-950 p-2.5 rounded border border-zinc-800">
                        <span className="text-sm font-bold text-zinc-300 w-8">R6</span>
                        <span className="text-xs text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded font-medium">88%</span>
                        <span className="text-[10px] text-zinc-400 border border-zinc-700 px-2 py-0.5 rounded-full">IDLE</span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* Bottom Section (Kanban Queue) */}
            <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg flex flex-col shrink-0 min-h-[350px]">
              <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center shrink-0">
                <h3 className="text-sm font-semibold text-zinc-300">SWARM TASK QUEUE</h3>
                <button className="flex items-center gap-1.5 px-3 py-1.5 border border-amber-500/50 text-amber-500 hover:bg-amber-500/10 rounded transition-colors text-xs font-semibold">
                  <Plus size={14} />
                  Create Task
                </button>
              </div>
              
              <div className="p-6 grid grid-cols-3 gap-6 flex-1">
                
                {/* PENDING / BIDDING */}
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg flex flex-col">
                  <div className="p-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-zinc-400">PENDING / BIDDING</span>
                    <span className="bg-zinc-800 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded-full">3</span>
                  </div>
                  <div className="p-3 space-y-3 overflow-y-auto">
                    {/* Task Card 1 */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded p-3 hover:border-zinc-700 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold text-blue-400">T-103</span>
                        <span className="text-[9px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Urgent</span>
                      </div>
                      <p className="text-sm font-medium text-zinc-200 mb-3">Priority Air Freight Crates</p>
                      <div className="flex flex-col gap-2 text-xs text-zinc-500 mb-3 font-medium">
                        <div className="flex items-center gap-2">
                          <span>Zone A</span> <ArrowRight size={12} className="text-zinc-600" /> <span>Zone C</span>
                        </div>
                        <span>Weight: 800 kg</span>
                      </div>
                      <button className="w-full py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-semibold transition-colors">
                        Bid Room
                      </button>
                    </div>

                    {/* Task Card 2 */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded p-3 hover:border-zinc-700 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold text-blue-400">T-106</span>
                        <span className="text-[9px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">High</span>
                      </div>
                      <p className="text-sm font-medium text-zinc-200 mb-3">Heavy Machinery Parts</p>
                      <div className="flex flex-col gap-2 text-xs text-zinc-500 mb-3 font-medium">
                        <div className="flex items-center gap-2">
                          <span>Dock 2</span> <ArrowRight size={12} className="text-zinc-600" /> <span>Assembly B</span>
                        </div>
                        <span>Weight: 1200 kg</span>
                      </div>
                      <button className="w-full py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-xs font-semibold transition-colors">
                        Bid Room
                      </button>
                    </div>
                  </div>
                </div>

                {/* IN TRANSIT */}
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg flex flex-col">
                  <div className="p-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-zinc-400">IN TRANSIT</span>
                    <span className="bg-zinc-800 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded-full">2</span>
                  </div>
                  <div className="p-3 space-y-3 overflow-y-auto">
                     {/* Task Card 3 */}
                     <div className="bg-zinc-900 border border-blue-500/30 rounded p-3">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold text-blue-400">T-102</span>
                        <span className="text-xs font-medium text-emerald-400">Via R1</span>
                      </div>
                      <p className="text-sm font-medium text-zinc-200 mb-3">Precision Electronics Tote</p>
                      <div className="flex flex-col gap-2 text-xs text-zinc-500 mb-3 font-medium">
                        <div className="flex items-center gap-2">
                          <span>QA Lab</span> <ArrowRight size={12} className="text-zinc-600" /> <span>Pack out</span>
                        </div>
                        <span>Weight: 150 kg</span>
                      </div>
                      <button className="w-full py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded text-xs font-semibold transition-colors">
                        Transit &rarr;
                      </button>
                    </div>
                  </div>
                </div>

                {/* COMPLETED */}
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg flex flex-col">
                  <div className="p-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-zinc-400">COMPLETED</span>
                    <span className="bg-zinc-800 text-zinc-300 text-[10px] font-bold px-2 py-0.5 rounded-full">2</span>
                  </div>
                  <div className="p-3 space-y-3 overflow-y-auto">
                    {/* Task Card 4 */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded p-3 opacity-60">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold text-zinc-500">T-099</span>
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Done</span>
                      </div>
                      <p className="text-sm font-medium text-zinc-400 mb-3 line-through">Bulk Corrugated Boxes</p>
                      <div className="flex flex-col gap-2 text-xs text-zinc-600 mb-3 font-medium">
                        <div className="flex items-center gap-2">
                          <span>Storage G</span> <ArrowRight size={12} className="text-zinc-700" /> <span>Pack out</span>
                        </div>
                      </div>
                      <button className="w-full py-1.5 bg-zinc-950 text-zinc-600 border border-zinc-800 rounded text-xs font-semibold" disabled>
                        Complete
                      </button>
                    </div>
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