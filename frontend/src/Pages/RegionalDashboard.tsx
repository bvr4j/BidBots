import { useState, useEffect, useRef } from 'react';
import { useStore } from '../store';
import { Logo } from '../components/Logo';
import {
  Search,
  Globe,
  Box,
  Cpu,
  Zap,
  ClipboardList,
  FileDown,
  TrendingUp,
  BarChart3,
  Activity,
  Bell,
  Check,
  Download,
  Plus,
  Send,
  XCircle,
  PieChart
} from 'lucide-react';

interface WarehouseData {
  id: string;
  zone: string;
  status: string;
  amrCount: number;
  load: string;
}

interface NotificationData {
  id: number;
  text: string;
  time: string;
  unread: boolean;
}

export function RegionalDashboard() {
  const setView = useStore((state: any) => state.setView);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('Regional Overview');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [warehouses] = useState<WarehouseData[]>([
    { id: 'WH-N-01', zone: 'North Region', status: 'Awaiting', amrCount: 0, load: '0%' },
    { id: 'WH-NE-02', zone: 'North-East Region', status: 'Awaiting', amrCount: 0, load: '0%' },
    { id: 'WH-NW-03', zone: 'North-West Region', status: 'Awaiting', amrCount: 0, load: '0%' },
    { id: 'WH-W-04', zone: 'West Region', status: 'Awaiting', amrCount: 0, load: '0%' },
    { id: 'WH-SW-05', zone: 'South-West Region', status: 'Awaiting', amrCount: 0, load: '0%' },
    { id: 'WH-E-06', zone: 'East Region', status: 'Awaiting', amrCount: 0, load: '0%' }
  ]);

  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const unreadCount = notifications.filter(n => n.unread).length;

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, unread: false })));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const renderMainContent = () => {
    switch (activeTab) {
      case 'Regional Overview':
        return (
          <>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-zinc-100">{activeTab}</h1>
                <p className="text-sm text-zinc-500 mt-1">Live grid telemetry for all managed warehouses</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4">
                <span className="text-xs font-mono text-zinc-500 uppercase">Total Warehouses</span>
                <h3 className="text-2xl font-bold text-zinc-100 mt-1">0 Connected</h3>
              </div>
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4">
                <span className="text-xs font-mono text-zinc-500 uppercase">Regional Fleet</span>
                <h3 className="text-2xl font-bold text-zinc-100 mt-1">0 AMRs</h3>
              </div>
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4">
                <span className="text-xs font-mono text-zinc-500 uppercase">Average Efficiency</span>
                <h3 className="text-2xl font-bold text-zinc-100 mt-1">0%</h3>
              </div>
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4">
                <span className="text-xs font-mono text-zinc-500 uppercase">Critical Anomalies</span>
                <h3 className="text-2xl font-bold text-zinc-100 mt-1">0</h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {warehouses.map((wh) => (
                <div key={wh.id} className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-5 hover:border-zinc-700 transition-colors flex flex-col group relative overflow-hidden">
                  <div className="flex justify-between items-start mb-6 relative z-10">
                    <h3 className="font-semibold text-zinc-200">{wh.zone}</h3>
                    <StatusBadge status={wh.status} />
                  </div>
                  <div className="space-y-4 mt-auto relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 flex items-center gap-1.5"><Cpu size={14} /> Active AMRs</span>
                      <span className="font-medium text-zinc-500">{wh.amrCount}</span>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="text-zinc-500 flex items-center gap-1.5"><Activity size={14} /> Capacity Load</span>
                        <span className="font-medium text-zinc-500">{wh.load}</span>
                      </div>
                      <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-1000 bg-zinc-700" style={{ width: wh.load }} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        );

      case 'Warehouse Overall View':
        return (
          <div className="max-w-7xl mx-auto animate-in fade-in duration-300">
            <div className="flex items-center gap-2 mb-6">
              <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">{activeTab}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-5">
                <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Active Fleet Mesh</div>
                <div className="text-2xl font-bold text-zinc-100 mb-2">0 AMRs</div>
                <div className="flex gap-3 text-[11px] font-medium">
                  <span className="text-emerald-500">0 Online</span>
                  <span className="text-zinc-400">0 Idle</span>
                  <span className="text-blue-500">0 Moving</span>
                  <span className="text-red-500">0 Stalled</span>
                </div>
              </div>
              <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-5">
                <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Shift Missions</div>
                <div className="text-2xl font-bold text-zinc-100 mb-2">0 Total</div>
                <div className="flex gap-3 text-[11px] font-medium">
                  <span className="text-amber-500">0 Pending</span>
                  <span className="text-blue-500">0 In-Transit</span>
                  <span className="text-emerald-500">0 Done</span>
                </div>
              </div>
              <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-5">
                <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Auction Efficiency</div>
                <div className="text-2xl font-bold text-zinc-100 mb-2">0%</div>
                <div className="text-[11px] text-zinc-500">CBBA-ETC Latency: 0ms</div>
              </div>
              <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-5">
                <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Inductive Superchargers</div>
                <div className="text-2xl font-bold text-zinc-100 mb-2">0 Docked</div>
                <div className="text-[11px] font-medium text-emerald-500">Power Draw: 0 kW</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-6 min-h-[400px] flex flex-col">
                <div className="text-xs font-bold text-zinc-200 uppercase tracking-wider mb-auto">Autonomous AMR Zone Floor Plan</div>
                <div className="flex flex-col items-center justify-center h-full">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-emerald-500 font-medium">Live Swarm Uplink Active</span>
                  </div>
                  <span className="text-xs text-zinc-600">Awaiting telemetry from Raspberry Pi...</span>
                </div>
              </div>
              <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-6 min-h-[400px] flex flex-col">
                <div className="text-xs font-bold text-zinc-200 uppercase tracking-wider mb-1">Live Bot Telemetry</div>
                <div className="text-xs text-zinc-500 mb-auto">Battery, status, and task allocation</div>
                <div className="flex items-center justify-center h-full">
                  <span className="text-xs text-zinc-600">Awaiting telemetry from fleet...</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Robot Fleet Status':
        return (
          <div className="max-w-7xl mx-auto animate-in fade-in duration-300">
            <div className="flex items-center gap-2 mb-6">
              <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Fleet Telemetry</h2>
            </div>
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="w-full lg:w-64 flex flex-col gap-2 shrink-0 border-r border-zinc-800/50 pr-4">
                <div className="text-xs text-zinc-500 text-center py-8">Awaiting AMR connections...</div>
              </div>
              <div className="flex-1">
                <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-6 mb-6">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                      <div className="bg-zinc-900 p-3 rounded-lg"><Cpu size={24} className="text-zinc-600" /></div>
                      <div>
                        <h3 className="text-lg font-bold text-zinc-400">---</h3>
                        <p className="text-xs text-zinc-500">Connecting to Zenoh Mesh Network...</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button className="px-4 py-2 rounded-lg border border-zinc-700 text-zinc-400 text-sm opacity-50 cursor-not-allowed">Direct to Charge Pad</button>
                      <button className="px-4 py-2 rounded-lg bg-blue-600/50 text-white/50 text-sm opacity-50 cursor-not-allowed">Maintenance Lockout</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-4">
                      <div className="text-xs text-zinc-500 mb-2">Battery Level</div>
                      <div className="text-2xl font-bold text-zinc-200">0%</div>
                    </div>
                    <div className="bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-4">
                      <div className="text-xs text-zinc-500 mb-2">Compute Load</div>
                      <div className="text-2xl font-bold text-zinc-200">0%</div>
                    </div>
                    <div className="bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-4">
                      <div className="text-xs text-zinc-500 mb-2">Mesh Latency</div>
                      <div className="text-2xl font-bold text-zinc-200">0ms</div>
                    </div>
                    <div className="bg-zinc-900/30 border border-zinc-800/80 rounded-xl p-4">
                      <div className="text-xs text-zinc-500 mb-2">Total Charge Cycles</div>
                      <div className="text-2xl font-bold text-zinc-200">0</div>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Recent Task Allocations</div>
                    <div className="bg-zinc-900/20 border border-zinc-800/50 rounded-lg p-8 text-center text-sm text-zinc-600">
                      No recent tasks allocated to this unit.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Live Swarm Bidding':
        return (
          <div className="max-w-7xl mx-auto animate-in fade-in duration-300">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Live Auction Engine • CBBA-ETC Protocol</h2>
                <p className="text-xs text-zinc-500 mt-1">Consensus-Based Bundle Algorithm with Event-Triggered Communication.</p>
              </div>
              <button className="px-4 py-2 rounded border border-red-500/20 text-red-500 hover:bg-red-500/10 text-xs font-medium flex items-center gap-2 opacity-50 cursor-not-allowed">
                <XCircle size={14} /> Abort Auction
              </button>
            </div>

            <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-6 mb-6 flex justify-between items-center">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-amber-500 font-bold">---</span>
                  <span className="text-zinc-400 font-medium">Awaiting active task manifest...</span>
                </div>
                <div className="text-xs text-zinc-500">Route: --- • Payload: ---</div>
              </div>
              <div className="bg-zinc-900/50 border border-zinc-800 p-3 rounded-lg flex flex-col items-end">
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Consensus Window</span>
                <span className="text-sm font-medium text-zinc-400">Awaiting Bids...</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-[#0a0a0a] border border-zinc-800/50 rounded-xl p-5 opacity-50">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                      <div className="bg-zinc-900 p-2 rounded"><Cpu size={16} className="text-zinc-600" /></div>
                      <div>
                        <div className="font-bold text-zinc-500">---</div>
                        <div className="text-xs text-zinc-600">Zone: ---</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-zinc-600 uppercase tracking-wider">Bid Score</div>
                      <div className="text-xl font-bold text-zinc-500">0.0</div>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs text-zinc-600 mb-6">
                    <div className="flex justify-between"><span>Battery:</span><span>0%</span></div>
                    <div className="flex justify-between"><span>Distance Cost:</span><span>0.0m</span></div>
                    <div className="flex justify-between"><span>Compute Load:</span><span>0%</span></div>
                  </div>
                  <button className="w-full py-2.5 rounded border border-zinc-800 text-zinc-600 text-xs font-medium cursor-not-allowed">
                    Override & Force Assign
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'Task Audit Trail':
        return (
          <div className="max-w-7xl mx-auto animate-in fade-in duration-300">
            <div className="flex justify-between items-end mb-6">
              <div>
                <h2 className="text-lg font-bold text-zinc-100">Mission History & Consensus Logs</h2>
                <p className="text-sm text-zinc-500 mt-1">Decentralized CBBA auction audit trail and completed AMR transports.</p>
              </div>
              <button className="px-4 py-2 border border-zinc-700 hover:bg-zinc-800 rounded-lg text-sm text-zinc-300 flex items-center gap-2">
                <Download size={16} /> Export Telemetry (CSV)
              </button>
            </div>

            <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-zinc-800 flex flex-col md:flex-row gap-4 justify-between items-center bg-zinc-900/20">
                <div className="relative w-full md:w-96">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                  <input type="text" placeholder="Filter Task ID, Courier, Description..." className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-100 focus:outline-none focus:border-zinc-700" />
                </div>
                <div className="flex gap-2 text-sm">
                  <button className="px-4 py-1.5 bg-zinc-800 text-zinc-200 rounded-lg">All</button>
                  <button className="px-4 py-1.5 text-zinc-500 hover:text-zinc-300">Completed</button>
                  <button className="px-4 py-1.5 text-zinc-500 hover:text-zinc-300">Moving</button>
                  <button className="px-4 py-1.5 text-zinc-500 hover:text-zinc-300">Bidding</button>
                  <button className="px-4 py-1.5 text-zinc-500 hover:text-zinc-300">Draft</button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-zinc-400">
                  <thead className="text-[10px] uppercase tracking-wider text-zinc-500 bg-zinc-900/40 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4 font-medium">Task ID</th>
                      <th className="px-6 py-4 font-medium">Description</th>
                      <th className="px-6 py-4 font-medium">Origin → Destination</th>
                      <th className="px-6 py-4 font-medium">Carrier AMR</th>
                      <th className="px-6 py-4 font-medium">Payload</th>
                      <th className="px-6 py-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-zinc-600">No mission logs generated yet.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'Task Manifest Injection':
        return (
          <div className="max-w-3xl mx-auto animate-in fade-in duration-300">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Create Autonomous Mission</h2>
            </div>

            <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-8">
              <p className="text-sm text-zinc-500 mb-8">Inject transport routing into decentralized AMR CBBA-ETC auction mesh.</p>

              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Courier / Pallet ID</label>
                  <input type="text" placeholder="e.g. C-112" className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-zinc-700" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Priority Tier</label>
                  <select className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-zinc-700 appearance-none">
                    <option>Standard Priority</option>
                    <option>High (Express Dock)</option>
                    <option>Urgent (Bypass)</option>
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Mission Description</label>
                <input type="text" placeholder="Brief payload description..." className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-zinc-700" />
              </div>

              <div className="grid grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Source Location</label>
                  <input type="text" placeholder="e.g. Zone A, Dock 02" className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-zinc-700" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Destination Target</label>
                  <input type="text" placeholder="e.g. Zone B, Aisle A-02" className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-zinc-700" />
                </div>
              </div>

              <div className="mb-10">
                <div className="flex justify-between items-end mb-2">
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Payload Weight (KG)</label>
                  <span className="text-sm font-bold text-zinc-300">0 kg</span>
                </div>
                <input type="range" min="0" max="1200" defaultValue="0" className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500" />
                <div className="flex justify-between text-[10px] text-zinc-600 mt-2">
                  <span>0 kg</span>
                  <span>Capacity Rating: 1,200 kg Max</span>
                  <span>1200 kg</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-6 border-t border-zinc-800">
                <button className="px-6 py-2.5 border border-zinc-700 text-zinc-300 rounded-lg text-sm font-medium hover:bg-zinc-800 transition-colors">Save to Drafts</button>
                <button className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2">
                  <Send size={16} /> Broadcast to AMR Auction Mesh
                </button>
              </div>
            </div>
          </div>
        );

      case 'Fleet Utilization ROI Engine':
        return (
          <div className="max-w-4xl mx-auto animate-in fade-in duration-300">
            <div className="flex items-center gap-2 mb-6">
              <PieChart size={20} className="text-orange-500" />
              <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Fleet Utilization & ROI Engine</h2>
            </div>

            <div className="bg-[#0a0a0a] border border-zinc-800/80 rounded-xl p-8">
              <p className="text-sm text-zinc-500 mb-8">Active vs Idle time ratios to guide capital expansion decisions.</p>

              <div className="flex items-center gap-10 bg-zinc-900/30 border border-zinc-800/50 rounded-xl p-8 mb-8">
                <div className="w-32 h-32 rounded-full border-[12px] border-zinc-800 relative flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-[12px] border-emerald-500" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 50%, 0 50%)', opacity: 0.1 }}></div>
                  <div className="text-center">
                    <span className="block text-2xl font-bold text-zinc-200">0%</span>
                    <span className="block text-[10px] text-emerald-500 font-bold tracking-wider">ACTIVE</span>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                      <span className="font-bold text-zinc-200">0% Active Work</span>
                    </div>
                    <span className="text-sm text-zinc-500 pl-5">Moving pallets & in-transit</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-3 h-3 rounded-full bg-zinc-600"></div>
                      <span className="font-bold text-zinc-400">0% Idle / Buffer</span>
                    </div>
                    <span className="text-sm text-zinc-500 pl-5">Docking & charging buffer</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">Facility AMR Expansion Recommendations:</h3>
                <div className="space-y-3 mb-6">
                  {['WH-A', 'WH-B', 'WH-C', 'WH-D'].map(wh => (
                    <div key={wh} className="bg-zinc-900/30 border border-zinc-800/50 rounded-lg p-4 flex justify-between items-center opacity-50">
                      <div className="font-medium text-zinc-300">
                        <span className="text-amber-500 font-bold mr-2">{wh}</span>
                        0% Active
                      </div>
                      <div className="px-4 py-1.5 rounded bg-zinc-800 text-zinc-500 text-xs font-mono">Capacity Balanced</div>
                    </div>
                  ))}
                </div>
                <div className="text-sm text-zinc-500 pt-4 border-t border-zinc-800">
                  Projected Fleet Payback Horizon: <span className="text-emerald-500 font-medium">Pending telemetry...</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'Swarm Task Completion Analytics':
        return (
          <div className="max-w-7xl mx-auto animate-in fade-in duration-300">
            <div className="flex items-center gap-2 mb-6">
              <BarChart3 size={20} className="text-blue-500" />
              <h2 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Swarm Task Completion Analytics</h2>
            </div>
            <div className="h-96 border border-zinc-800 bg-[#0a0a0a] rounded-xl flex items-center justify-center">
              <div className="text-center">
                <BarChart3 size={48} className="mx-auto text-zinc-800 mb-4" />
                <h3 className="text-lg font-medium text-zinc-400">Awaiting Historical Data</h3>
                <p className="text-sm text-zinc-600 mt-1">Analytics will generate after first 24 hours of mesh operation.</p>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans overflow-hidden">
      <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between px-6 shrink-0 z-20 relative">
        <div className="flex-1 flex items-center gap-4">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="mr-2 focus:outline-none hover:opacity-80 transition-opacity z-30">
            <Logo size={32} showText={true} subtext="AMR MESH OS" />
          </button>
          <div className="hidden lg:flex items-center gap-2 text-sm text-zinc-500 font-medium mr-2">
            <span className="hover:text-zinc-200 cursor-pointer transition-colors" onClick={() => setActiveTab('Regional Overview')}>Dashboards</span>
            <span>/</span>
            <span className="text-zinc-100">{activeTab}</span>
          </div>
          <div className="relative w-64 xl:w-80 hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
            <input type="text" placeholder="Search regions, bots, tasks..." className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-4 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-700 transition-colors" />
          </div>
        </div>
        <div className="flex items-center gap-3 pl-4">
          <div className="relative" ref={dropdownRef}>
            <button onClick={() => setNotificationsOpen(!notificationsOpen)} className={`relative p-2 rounded-full transition-colors focus:outline-none ${notificationsOpen ? 'bg-zinc-800 text-zinc-200' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'}`}>
              <Bell size={20} />
              {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-amber-500 border-2 border-zinc-900 rounded-full"></span>}
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-zinc-900 border border-zinc-800 rounded-lg shadow-2xl z-50 overflow-hidden origin-top-right animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-950/50 flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">Alerts</h3>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 relative overflow-hidden">
        <aside className={`absolute inset-y-0 left-0 z-30 w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col justify-between p-4 transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div>
            <div className="mb-8 flex items-center justify-between">
              <Logo size={40} showText={true} subtext="AMR MESH OS" />
            </div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold mb-3 px-2">Operations Console</div>
            <nav className="space-y-1">
              {[
                { name: 'Regional Overview', icon: Globe },
                { name: 'Warehouse Overall View', icon: Box },
                { name: 'Robot Fleet Status', icon: Cpu },
                { name: 'Live Swarm Bidding', icon: Zap },
                { name: 'Task Audit Trail', icon: ClipboardList },
                { name: 'Task Manifest Injection', icon: FileDown },
                { name: 'Fleet Utilization ROI Engine', icon: TrendingUp },
                { name: 'Swarm Task Completion Analytics', icon: BarChart3 },
              ].map((item) => (
                <button key={item.name} onClick={() => { setActiveTab(item.name); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 p-3 rounded text-left transition-colors ${activeTab === item.name ? 'bg-blue-600 text-white font-medium shadow-md' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}`}>
                  <item.icon size={18} />
                  <span className="text-sm">{item.name}</span>
                </button>
              ))}
            </nav>
          </div>
          <div className="space-y-4">
            <button onClick={() => setView('login')} className="w-full text-center px-3 py-2 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 text-xs font-semibold transition-colors">Logout</button>
          </div>
        </aside>

        {sidebarOpen && <div className="absolute inset-0 bg-black/50 z-20 backdrop-blur-sm" onClick={() => setSidebarOpen(false)}></div>}

        <main className="flex-1 overflow-y-auto p-6 transition-all duration-300 relative bg-zinc-950">
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  let color = "text-zinc-400 bg-zinc-500/10 border-zinc-500/20";
  let dot = "bg-zinc-400";
  if (status === 'Optimal') { color = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"; dot = "bg-emerald-400"; }
  else if (status === 'Awaiting') { color = "text-zinc-500 bg-zinc-900 border-zinc-800"; dot = "bg-zinc-600 animate-pulse"; }
  return (
    <div className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider border flex items-center gap-1.5 ${color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot} ${status === 'Awaiting' ? 'animate-pulse' : ''}`}></span>{status}
    </div>
  );
}