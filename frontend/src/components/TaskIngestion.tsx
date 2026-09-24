import React, { useState } from 'react';
import { ArrowLeft, X, Save, Send, Loader2 } from 'lucide-react';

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

    // New state to handle the loading animation during the API call
    const [isSubmitting, setIsSubmitting] = useState(false);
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
        setIsSubmitting(true);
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
                    task_id: formData.palletId || "C-112",
                    tracking_number: "TRK-" + Math.floor(Math.random() * 10000),
                    priority: formData.priority || "High",
                    description: formData.description || "Autonomous Transport",
                    origin: formData.source || "Zone A",
                    destination: formData.destination || "Zone B",
                    weight_kg: formData.weight > 0 ? formData.weight : 450, // Renamed to match backend
                    pickup_x: 12.5,
                    pickup_y: 34.0,
                    dropoff_x: 88.2,
                    dropoff_y: 15.7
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
            setIsSubmitting(false);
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
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                        <button
                            onClick={handleDraft}
                            disabled={isSubmitting}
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
                        disabled={isSubmitting}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white border border-blue-500 text-sm font-bold transition-colors shadow-lg shadow-blue-900/20 disabled:opacity-70 disabled:cursor-wait"
                    >
                        {isSubmitting ? (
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