import React, { useState } from 'react';
import {
    Bot,
    Clock,
    XCircle,
    CheckCircle2,
    Trophy,
    Battery,
    Navigation,
    Cpu,
    Activity
} from 'lucide-react';

export interface Bid {
    botId: string;
    zone: string;
    score: number;
    battery: number;
    distance: number;
    compute: number;
    isWinner: boolean;
}

export interface ActiveTask {
    id: string;
    title: string;
    priority: string;
    routeFrom: string;
    routeTo: string;
    payload: string;
    consensusStatus: string;
}

export function SwarmBidding() {
    // --- EMPTIED DYNAMIC STATE BUCKETS ---
    // Initialized to null/empty so the UI stays clean until the backend pushes an active auction
    const [activeTask, setActiveTask] = useState<ActiveTask | null>(null);
    const [bids, setBids] = useState<Bid[]>([]);

    return (
        <div className="bg-zinc-950 text-zinc-100 p-6 min-h-screen font-sans">

            {/* Top Header Row */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h1 className="text-xl font-bold tracking-wide flex items-center gap-2">
                        LIVE AUCTION ENGINE • CBBA-ETC PROTOCOL
                    </h1>
                    <p className="text-zinc-500 text-xs mt-1">
                        Consensus-Based Bundle Algorithm with Event-Triggered Communication (SIH26123 decentralized assignment).
                    </p>
                </div>
                <button
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!activeTask}
                >
                    <XCircle size={15} />
                    Abort Auction
                </button>
            </div>

            {!activeTask ? (
                // Empty State: Displayed when no auction is running
                <div className="flex flex-col items-center justify-center py-32 bg-zinc-900/30 border border-zinc-800 rounded-xl">
                    <Activity size={48} className="text-zinc-800 animate-pulse mb-4" />
                    <h3 className="text-zinc-400 font-medium text-lg">No Active Auctions</h3>
                    <p className="text-zinc-600 text-sm mt-2">Waiting for task manifest broadcasts to the mesh network...</p>
                </div>
            ) : (
                // Active State: Displayed when an auction is passed from the backend
                <>
                    {/* Task Information & Consensus Window Banner */}
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-amber-500 text-sm">{activeTask.id}</span>
                                <span className="text-zinc-400 text-sm font-medium">• {activeTask.title}</span>
                                <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                                    {activeTask.priority}
                                </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-1.5 font-medium">
                                Route: <span className="text-zinc-200">{activeTask.routeFrom}</span> → <span className="text-zinc-200">{activeTask.routeTo}</span> • Payload: <span className="text-zinc-200">{activeTask.payload}</span>
                            </p>
                        </div>

                        <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg px-4 py-2 flex items-center gap-3">
                            <Clock size={16} className="text-blue-400 animate-spin" />
                            <div>
                                <div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Consensus Window</div>
                                <div className="text-xs font-semibold text-zinc-200">{activeTask.consensusStatus}</div>
                            </div>
                        </div>
                    </div>

                    {/* Robot Bids Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {bids.map((bid) => {
                            const isWinner = bid.isWinner;
                            return (
                                <div
                                    key={bid.botId}
                                    className={`rounded-xl p-5 flex flex-col justify-between ${isWinner
                                            ? 'bg-zinc-900/40 border-2 border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                                            : 'bg-zinc-900/30 border border-zinc-800'
                                        }`}
                                >
                                    <div>
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-lg border ${isWinner
                                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                        : 'bg-zinc-800 border-transparent text-zinc-400'
                                                    }`}>
                                                    <Bot size={22} />
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-lg font-bold text-zinc-100">{bid.botId}</span>
                                                        {isWinner && (
                                                            <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                                                                <Trophy size={11} /> Winning Bid
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-zinc-500 mt-0.5">{bid.zone}</div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-[10px] uppercase font-bold text-zinc-500">Bid Score</div>
                                                <div className="text-xl font-bold text-zinc-100">{bid.score.toFixed(1)}</div>
                                            </div>
                                        </div>

                                        <div className="space-y-2.5 my-5 text-xs">
                                            <div className="flex justify-between text-zinc-400">
                                                <span className="flex items-center gap-2"><Battery size={14} className="text-zinc-500" /> Battery:</span>
                                                <span className="font-semibold text-zinc-200">{bid.battery}%</span>
                                            </div>
                                            <div className="flex justify-between text-zinc-400">
                                                <span className="flex items-center gap-2"><Navigation size={14} className="text-zinc-500" /> Distance Cost:</span>
                                                <span className="font-semibold text-zinc-200">{bid.distance.toFixed(1)}m</span>
                                            </div>
                                            <div className="flex justify-between text-zinc-400">
                                                <span className="flex items-center gap-2"><Cpu size={14} className="text-zinc-500" /> Compute Load:</span>
                                                <span className="font-semibold text-zinc-200">{bid.compute}%</span>
                                            </div>
                                        </div>
                                    </div>

                                    <button className={`w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${isWinner
                                            ? 'bg-blue-600 hover:bg-blue-500 text-white'
                                            : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700'
                                        }`}>
                                        <CheckCircle2 size={15} /> {isWinner ? 'Award Mission Now' : 'Override & Force Assign'}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}