import React, { useState } from 'react';
import { Download, Search, Bot } from 'lucide-react';

export interface AuditRecord {
    id: string;
    description: string;
    origin: string;
    destination: string;
    carrier: string;
    payload: string;
    status: 'COMPLETED' | 'MOVING' | 'BIDDING' | 'DRAFT';
}

export function AuditTrail() {
    const [activeFilter, setActiveFilter] = useState('All');
    const filters = ['All', 'Completed', 'Moving', 'Bidding', 'Draft'];

    // --- STATE BUCKET FOR LIVE DATA ---
    // In Phase 3, this will be populated by fetching historical logs from Supabase/FastAPI
    const [records, setRecords] = useState<AuditRecord[]>([
        { id: 'T-101', description: 'Medical Supplies Pallet', origin: 'Zone A, Dock 02', destination: 'Zone B, Rack 14', carrier: 'R1', payload: '450 kg', status: 'COMPLETED' },
        { id: 'T-102', description: 'Precision Electronics Tote', origin: 'Zone B, Rack 08', destination: 'Zone C, Dispatch Chute 4', carrier: 'R2', payload: '120 kg', status: 'MOVING' },
        { id: 'T-103', description: 'Priority Air Freight Crates', origin: 'Zone A, Station 2', destination: 'Zone C, Dispatch Bay 1', carrier: 'Unassigned', payload: '800 kg', status: 'BIDDING' },
        { id: 'T-104', description: 'Automotive Spare Hubs', origin: 'Zone B, Aisle 02', destination: 'Zone C, Packaging Dock', carrier: 'R6', payload: '340 kg', status: 'MOVING' },
        { id: 'T-105', description: 'Cold Chain Pharma Batch', origin: 'Zone A, Dock 01', destination: 'Zone B, Bay 04', carrier: 'Unassigned', payload: '600 kg', status: 'BIDDING' },
        { id: 'T-106', description: 'Bulk Retail Packaging', origin: 'Zone A, Inbound 03', destination: 'Zone B, High-Bay 09', carrier: 'R7', payload: '210 kg', status: 'COMPLETED' },
        { id: 'T-107', description: 'Emergency Aircraft Components', origin: 'Zone B, Rack 11', destination: 'Zone C, Bay 02', carrier: 'Unassigned', payload: '520 kg', status: 'DRAFT' },
    ]);

    // Dynamic filter logic
    const filteredRecords = activeFilter === 'All'
        ? records
        : records.filter(record => record.status === activeFilter.toUpperCase());

    // Helper function for status colors
    const getStatusStyle = (status: string) => {
        switch (status.toUpperCase()) {
            case 'COMPLETED': return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
            case 'MOVING': return 'text-amber-500 border-amber-500/30 bg-amber-500/10';
            case 'BIDDING': return 'text-blue-400 border-blue-500/30 bg-blue-500/10';
            case 'DRAFT': return 'text-zinc-400 border-zinc-700 bg-zinc-800';
            default: return 'text-zinc-400 border-zinc-700 bg-zinc-800';
        }
    };

    return (
        <div className="bg-zinc-950 text-zinc-100 p-6 min-h-screen font-sans flex flex-col">

            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 shrink-0">
                <div>
                    <h1 className="text-xl font-bold tracking-wide">Mission History & Consensus Logs</h1>
                    <p className="text-zinc-500 text-sm mt-1">
                        Decentralized CBBA auction audit trail and completed AMR transports.
                    </p>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-700 hover:bg-zinc-900 text-zinc-300 text-sm font-medium transition-colors">
                    <Download size={16} />
                    Export Telemetry (CSV)
                </button>
            </div>

            {/* Filter Bar */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 shrink-0">
                <div className="relative w-full lg:w-1/2 xl:w-1/3">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                        type="text"
                        placeholder="Filter Task ID, Courier, Description..."
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-700"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {filters.map((filter) => (
                        <button
                            key={filter}
                            onClick={() => setActiveFilter(filter)}
                            className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${activeFilter === filter
                                    ? 'bg-zinc-100 text-zinc-900 border-zinc-100'
                                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:bg-zinc-900'
                                }`}
                        >
                            {filter}
                        </button>
                    ))}
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex-1 flex flex-col min-h-0">
                <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-zinc-950/50 border-b border-zinc-800 text-[10px] text-zinc-500 font-bold uppercase tracking-wider sticky top-0">
                            <tr>
                                <th className="px-6 py-4">TASK ID</th>
                                <th className="px-6 py-4">DESCRIPTION</th>
                                <th className="px-6 py-4">ORIGIN &rarr; DESTINATION</th>
                                <th className="px-6 py-4">CARRIER AMR</th>
                                <th className="px-6 py-4">PAYLOAD</th>
                                <th className="px-6 py-4">STATUS</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/50">
                            {filteredRecords.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                                        No records found matching "{activeFilter}".
                                    </td>
                                </tr>
                            ) : (
                                filteredRecords.map((row) => (
                                    <tr key={row.id} className="hover:bg-zinc-800/20 transition-colors group">
                                        <td className="px-6 py-4 font-bold text-amber-500">{row.id}</td>
                                        <td className="px-6 py-4 font-semibold text-zinc-200">{row.description}</td>
                                        <td className="px-6 py-4 text-zinc-400 text-xs">
                                            <span className="text-zinc-300">{row.origin}</span> &rarr; <span className="text-zinc-300">{row.destination}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {row.carrier === 'Unassigned' ? (
                                                <span className="text-zinc-600 font-medium">{row.carrier}</span>
                                            ) : (
                                                <span className="flex items-center gap-2 text-zinc-300 font-bold">
                                                    <Bot size={14} className="text-zinc-500" /> {row.carrier}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-zinc-400 font-mono text-xs">{row.payload}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-[9px] font-bold border uppercase tracking-wider ${getStatusStyle(row.status)}`}>
                                                {row.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
}