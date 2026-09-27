import React, { useState } from 'react';
import { ArrowLeft, X, Save, Send, Loader2 } from 'lucide-react';

const TEST_WAREHOUSE_ID = "123e4567-e89b-12d3-a456-426614174000";

const PICKUP_ZONES: Record<string, { x: number, y: number }> = {
    "RACK A1": { x: 150.0, y: 150.0 },
    "RACK A2": { x: 150.0, y: 280.0 },
    "RACK A3": { x: 150.0, y: 410.0 },
    "RACK A4": { x: 150.0, y: 540.0 },
    "RACK B1": { x: 650.0, y: 150.0 },
    "RACK B2": { x: 650.0, y: 280.0 },
    "RACK B3": { x: 650.0, y: 410.0 },
    "RACK B4": { x: 650.0, y: 540.0 },
};

const DROPOFF_ZONES: Record<string, { x: number, y: number }> = {
    "DOCK N1": { x: 300.0, y: 100.0 },
    "DOCK N2": { x: 500.0, y: 100.0 },
    "DOCK S1": { x: 300.0, y: 650.0 },
    "DOCK S2": { x: 500.0, y: 650.0 },
};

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
        priority: '1',
        description: '',
        source: 'RACK A1',
        destination: 'DOCK N1',
        weight: 0
    });

    // New state to handle the loading animation during the API call
    const [isLoading, setIsLoading] = useState(false);
    const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

    const percentage = (formData.weight / maxCapacity) * 100;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'weight' ? Number(value) : value
        }));
    };

    // --- THE REAL API CONNECTION ---
    const handleBroadcast = async () => {
        setIsLoading(true);
        setSubmitStatus('idle');

        try {
            // Replace this URL with Dev's actual FastAPI endpoint URL (e.g., http://localhost:8000/api/tasks)
            const API_URL = 'https://bidbots.onrender.com/upload-tasks';

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify([{
                    warehouse_id: TEST_WAREHOUSE_ID,
                    package_id: formData.palletId || "C-112",
                    tracking_number: "TRK-" + Math.floor(Math.random() * 10000),
                    weight_kg: parseFloat(String(formData.weight)) > 0 ? parseFloat(String(formData.weight)) : 450.0,
                    priority_level: parseInt(formData.priority) || 1,
                    pickup_x: parseFloat(String(PICKUP_ZONES[formData.source]?.x || 150.0)),
                    pickup_y: parseFloat(String(PICKUP_ZONES[formData.source]?.y || 150.0)),
                    dropoff_x: parseFloat(String(DROPOFF_ZONES[formData.destination]?.x || 300.0)),
                    dropoff_y: parseFloat(String(DROPOFF_ZONES[formData.destination]?.y || 100.0))
                }]),
            });

            if (!response.ok) {
                // This will read Dev's exact error message from FastAPI
                const errorData = await response.json();
                console.error("FastAPI Validation Error:", JSON.stringify(errorData, null, 2));
                throw new Error('Failed to broadcast task to mesh');
            }

            setSubmitStatus('success');
            if (onSubmit) onSubmit(formData);

            // Optional: Clear form or close modal after a short delay
            setTimeout(() => {
                if (onClose) onClose();
            }, 1500);

        } catch (error) {
            console.error("API Error:", error);
            setSubmitStatus('error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDraft = () => {
        if (onSaveDraft) onSaveDraft(formData);
    };

    return (
        <div className="bg-zinc-950 min-h-screen flex items-center justify-center p-4 font-sans text-zinc-100">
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
                                <option value="1">High (Express Dock)</option>
                                <option value="2">Normal (Standard Processing)</option>
                                <option value="3">Low (Background Sort)</option>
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
                            <select
                                name="source"
                                value={formData.source}
                                onChange={handleChange}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors font-medium appearance-none"
                            >
                                {Object.keys(PICKUP_ZONES).map(loc => (
                                    <option key={loc} value={loc}>{loc}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-zinc-500 tracking-wider mb-2">
                                DESTINATION TARGET
                            </label>
                            <select
                                name="destination"
                                value={formData.destination}
                                onChange={handleChange}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors font-medium appearance-none"
                            >
                                {Object.keys(DROPOFF_ZONES).map(loc => (
                                    <option key={loc} value={loc}>{loc}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Slider Row */}
                    <div className="pt-2">
                        <div className="flex justify-between items-end mb-3">
                            <label className="block text-[11px] font-bold text-zinc-500 tracking-wider">
                                PAYLOAD WEIGHT (KG)
                            </label>
                            <div className="flex items-center gap-3">
                                <input
                                    type="number"
                                    name="weight_number"
                                    min="0"
                                    max={maxCapacity}
                                    value={formData.weight}
                                    onChange={(e) => setFormData(prev => ({ ...prev, weight: parseFloat(e.target.value) || 0 }))}
                                    className="w-24 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1 text-right text-lg font-bold text-amber-500 focus:outline-none focus:border-zinc-600 transition-colors"
                                />
                                <div className="text-right">
                                    <span className="text-zinc-500 text-xs">Capacity Rating: {maxCapacity.toLocaleString()} kg Max</span>
                                </div>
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
                            onChange={(e) => setFormData(prev => ({ ...prev, weight: parseFloat(e.target.value) || 0 }))}
                            className="w-full absolute opacity-0 cursor-pointer -mt-3 h-6"
                        />
                    </div>

                </div>

                {/* Footer */}
                <div className="bg-zinc-950/50 p-6 sm:p-8 border-t border-zinc-800 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                        <button
                            onClick={handleDraft}
                            disabled={isLoading}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-300 text-sm font-bold transition-colors disabled:opacity-50"
                        >
                            <Save size={18} />
                            Save to Drafts
                        </button>
                        {submitStatus === 'error' && <span className="text-red-500 text-xs font-bold">Network Error!</span>}
                        {submitStatus === 'success' && <span className="text-emerald-500 text-xs font-bold">Task Broadcasted!</span>}
                    </div>

                    <button
                        onClick={handleBroadcast}
                        disabled={isLoading}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white border border-blue-500 text-sm font-bold transition-colors shadow-lg shadow-blue-900/20 disabled:opacity-70 disabled:cursor-wait"
                    >
                        {isLoading ? (
                            <>
                                Broadcasting...
                                <Loader2 size={18} className="animate-spin" />
                            </>
                        ) : (
                            <>
                                Broadcast to AMR Auction Mesh
                                <Send size={18} />
                            </>
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
}