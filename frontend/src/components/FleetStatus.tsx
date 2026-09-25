import { useState } from 'react';
import { ArrowLeft, Bot, Activity } from 'lucide-react';

interface FleetHardware {
    id: string;
    status: string;
    specs: string;
    battery: { level: number; type: string };
    compute: { load: number; hardware: string };
    latency: { value: number; status: string };
    chargeCycles: { count: number; health: number };
}

interface RecentTask {
    id: string;
    title: string;
    routeFrom: string;
    routeTo: string;
    status: string;
}

export function FleetStatus() {
    // --- EMPTIED DYNAMIC STATE BUCKETS ---
    const [hardware, _setHardware] = useState<FleetHardware | null>(null);

    const [recentTasks, _setRecentTasks] = useState<RecentTask[]>([]);

    return (
        <div className="bg-zinc-950 text-zinc-100 p-6 min-h-screen font-sans">
            {/* Header */}
            <button className="flex items-center gap-2 text-zinc-400 hover:text-zinc-100 transition-colors">
                <ArrowLeft size={20} />
                <span className="text-sm font-bold tracking-wider">FLEET TELEMETRY</span>
            </button>

            {/* Top Highlight Card */}
            {!hardware ? (
                <div className="mt-6 bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500 text-sm">
                    Awaiting telemetry from fleet...
                </div>
            ) : (
                <>
                    <div className="mt-6 bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-zinc-950 rounded-lg text-zinc-500">
                                <Bot size={32} />
                            </div>
                            <div>
                                <div className="flex items-center gap-3">
                                    <h2 className="text-2xl font-bold">{hardware.id}</h2>
                                    <span className="px-2 py-1 text-xs font-bold text-amber-500 border border-amber-500/30 rounded bg-amber-500/10">
                                        {hardware.status}
                                    </span>
                                </div>
                                <p className="text-zinc-400 text-sm mt-2 flex items-center gap-2">
                                    <Activity size={14} className="animate-pulse text-amber-500" />
                                    {hardware.specs}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto opacity-50 pointer-events-none">
                            <button className="w-full sm:w-auto px-5 py-2.5 border border-amber-500 text-amber-500 rounded-lg text-sm font-semibold transition-colors">
                                Direct to Charge Pad
                            </button>
                            <button className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold transition-colors border border-blue-600">
                                Maintenance Lockout
                            </button>
                        </div>
                    </div>

                    {/* Metrics Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 opacity-50">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <h3 className="text-zinc-400 text-sm font-medium">Battery Level</h3>
                            <div className="text-2xl font-bold text-zinc-100 mt-2">{hardware.battery.level}%</div>
                            <div className="text-zinc-500 text-xs mt-1">{hardware.battery.type}</div>
                        </div>

                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <h3 className="text-zinc-400 text-sm font-medium">Compute Load</h3>
                            <div className="text-2xl font-bold text-zinc-100 mt-2">{hardware.compute.load}%</div>
                            <div className="text-zinc-500 text-xs mt-1">{hardware.compute.hardware}</div>
                        </div>

                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <h3 className="text-zinc-400 text-sm font-medium">Mesh Latency</h3>
                            <div className="text-2xl font-bold text-zinc-100 mt-2">{hardware.latency.value}ms</div>
                            <div className="text-zinc-500 text-xs mt-1">{hardware.latency.status}</div>
                        </div>

                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <h3 className="text-zinc-400 text-sm font-medium">Total Charge Cycles</h3>
                            <div className="text-2xl font-bold text-zinc-100 mt-2">{hardware.chargeCycles.count}</div>
                            <div className="text-zinc-500 text-xs mt-1">Health: {hardware.chargeCycles.health}%</div>
                        </div>
                    </div>
                </>
            )}

            {/* Bottom Section */}
            <div className="mt-8">
                <h3 className="text-xs font-bold text-zinc-500 tracking-widest uppercase mb-4">
                    RECENT TASK ALLOCATIONS
                </h3>

                {recentTasks.length === 0 ? (
                    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-8 text-center text-zinc-500 text-sm">
                        No recent tasks allocated to this unit.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {recentTasks.map((task) => (
                            <div key={task.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                <div>
                                    <div className="text-zinc-100 font-medium">{task.id} • {task.title}</div>
                                    <div className="text-zinc-400 text-sm mt-1">{task.routeFrom} -&gt; {task.routeTo}</div>
                                </div>
                                <div className={`px-3 py-1.5 text-xs font-bold border rounded ${task.status === 'COMPLETED'
                                    ? 'text-amber-500 border-amber-500/30 bg-amber-500/10'
                                    : 'text-blue-400 border-blue-500/30 bg-blue-500/10'
                                    }`}>
                                    {task.status}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}