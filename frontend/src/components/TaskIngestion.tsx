import React, { useState } from 'react';
import { ArrowLeft, X, Save, Send } from 'lucide-react';

export interface TaskFormData {
    palletId: string;
    priority: string;
    description: string;
    source: string;
    destination: string;
    weight: number;
}

interface TaskIngestionProps {
    onClose?: () => void;
    onSubmit?: (data: TaskFormData) => void;
    onSaveDraft?: (data: TaskFormData) => void;
    maxCapacity?: number;
}

export function TaskIngestion({
    onClose,
    onSubmit,
    onSaveDraft,
    maxCapacity = 1200
}: TaskIngestionProps) {
    const [formData, setFormData] = useState<TaskFormData>({
        palletId: '',
        priority: 'High (Express Dock)',
        description: '',
        source: '',
        destination: '',
        weight: 0
    });

    const percentage = (formData.weight / maxCapacity) * 100;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'weight' ? Number(value) : value
        }));
    };

    const handleBroadcast = () => {
        if (onSubmit) onSubmit(formData);
    };

    const handleDraft = () => {
        if (onSaveDraft) onSaveDraft(formData);
    };

    return (
        <div className="bg-zinc-950 min-h-screen flex items-center justify-center p-4 font-sans text-zinc-100">
            {/* Modal Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-3xl shadow-2xl shadow-black/50 overflow-hidden">

                {/* Header */}
                <div className="flex justify-between items-start p-6 sm:p-8 border-b border-zinc-800">
                    <div className="flex gap-4">
                        <button
                            onClick={onClose}
                            className="text-zinc-400 hover:text-zinc-100 transition-colors mt-1"
                        >
                            <ArrowLeft size={24} />
                        </button>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold tracking-wide">CREATE AUTONOMOUS MISSION</h1>
                            <p className="text-zinc-500 text-sm mt-1">
                                Inject transport routing into decentralized AMR CBBA-ETC auction mesh.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Form Body */}
                <div className="p-6 sm:p-8 space-y-6">

                    {/* Row 1 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-[11px] font-bold text-zinc-500 tracking-wider mb-2">
                                COURIER / PALLET ID
                            </label>
                            <input
                                type="text"
                                name="palletId"
                                value={formData.palletId}
                                onChange={handleChange}
                                placeholder="e.g. C-112"
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors font-medium placeholder:text-zinc-700"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-zinc-500 tracking-wider mb-2">
                                PRIORITY TIER
                            </label>
                            <select
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors font-medium appearance-none"
                            >
                                <option>High (Express Dock)</option>
                                <option>Normal (Standard Processing)</option>
                                <option>Low (Background Sort)</option>
                            </select>
                        </div>
                    </div>

                    {/* Row 2 */}
                    <div>
                        <label className="block text-[11px] font-bold text-zinc-500 tracking-wider mb-2">
                            MISSION DESCRIPTION
                        </label>
                        <input
                            type="text"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="e.g. High-Density Pallet Payload"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors font-medium placeholder:text-zinc-700"
                        />
                    </div>

                    {/* Row 3 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-[11px] font-bold text-zinc-500 tracking-wider mb-2">
                                SOURCE LOCATION
                            </label>
                            <input
                                type="text"
                                name="source"
                                value={formData.source}
                                onChange={handleChange}
                                placeholder="e.g. Zone A, Dock 02"
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors font-medium placeholder:text-zinc-700"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-zinc-500 tracking-wider mb-2">
                                DESTINATION TARGET
                            </label>
                            <input
                                type="text"
                                name="destination"
                                value={formData.destination}
                                onChange={handleChange}
                                placeholder="e.g. Zone B, Aisle A-02"
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors font-medium placeholder:text-zinc-700"
                            />
                        </div>
                    </div>

                    {/* Slider Row */}
                    <div className="pt-2">
                        <div className="flex justify-between items-end mb-3">
                            <label className="block text-[11px] font-bold text-zinc-500 tracking-wider">
                                PAYLOAD WEIGHT (KG)
                            </label>
                            <div className="text-right">
                                <span className="text-lg font-bold text-amber-500">{formData.weight} kg</span>
                                <span className="text-zinc-500 text-xs ml-2">Capacity Rating: {maxCapacity.toLocaleString()} kg Max</span>
                            </div>
                        </div>

                        <div className="relative h-2 bg-zinc-950 border border-zinc-800 rounded-full overflow-hidden">
                            <div
                                className="absolute top-0 left-0 h-full bg-amber-500 rounded-full transition-all duration-200"
                                style={{ width: `${percentage}%` }}
                            ></div>
                        </div>
                        <input
                            type="range"
                            name="weight"
                            min="0"
                            max={maxCapacity}
                            value={formData.weight}
                            onChange={handleChange}
                            className="w-full absolute opacity-0 cursor-pointer -mt-3 h-6"
                        />
                    </div>

                </div>

                {/* Footer */}
                <div className="bg-zinc-950/50 p-6 sm:p-8 border-t border-zinc-800 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <button
                        onClick={handleDraft}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-300 text-sm font-bold transition-colors"
                    >
                        <Save size={18} />
                        Save to Drafts
                    </button>
                    <button
                        onClick={handleBroadcast}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white border border-blue-500 text-sm font-bold transition-colors shadow-lg shadow-blue-900/20"
                    >
                        Broadcast to AMR Auction Mesh
                        <Send size={18} />
                    </button>
                </div>

            </div>
        </div>
    );
}
