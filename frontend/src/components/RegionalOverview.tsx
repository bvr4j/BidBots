import React, { useState, useEffect } from 'react';
import { Cpu, ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export interface RegionalMetrics {
  totalWarehouses: number;
  regionalFleet: number;
  averageEfficiency: number;
  criticalAnomalies: number;
}

export interface WarehouseData {
  id: string;
  name: string;
  region: string;
  target: number;
  completed: number;
  activeFleet: number;
}

export function RegionalOverview({ onSelectWarehouse }: { onSelectWarehouse: (id: string, name: string) => void }) {
  const [warehouses, setWarehouses] = useState<WarehouseData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [metrics, setMetrics] = useState<RegionalMetrics>({
    totalWarehouses: 0,
    regionalFleet: 0,
    averageEfficiency: 0,
    criticalAnomalies: 0,
  });

  useEffect(() => {
    const fetchRegionalData = async () => {
      try {
        setIsLoading(true);
        // Fetch warehouses
        const { data: whData, error: whError } = await supabase
          .from('warehouses')
          .select('*');

        if (!whError && whData) {
          const mappedWarehouses = whData.map((w: any) => ({
            id: w.id || w.warehouse_id,
            name: w.name || 'Unknown Facility',
            region: w.region || 'Unknown Region',
            target: w.target_quota || 0,
            completed: w.daily_output || 0,
            activeFleet: w.active_fleet || 0,
          }));
          setWarehouses(mappedWarehouses);

          // Calculate mock metrics based on data if no metrics table exists
          const avgEff = mappedWarehouses.length > 0
            ? Math.round(mappedWarehouses.reduce((acc: number, curr: any) => acc + (curr.completed || 0), 0) / mappedWarehouses.length)
            : 0;

          setMetrics({
            totalWarehouses: mappedWarehouses.length,
            regionalFleet: mappedWarehouses.reduce((acc: number, curr: any) => acc + curr.activeFleet, 0),
            averageEfficiency: avgEff,
            criticalAnomalies: 0,
          });
        }
      } catch (err) {
        console.error('Error fetching regional data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRegionalData();
  }, []);

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
      {/* 4 KPI Blocks */}
      <div className="grid grid-cols-4 gap-4 shrink-0">
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
          <p className="text-xs text-zinc-500 uppercase font-semibold">Total Warehouses</p>
          <p className="text-2xl font-bold text-zinc-100 mt-1">{warehouses.length} Connected</p>
        </div>
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
          <p className="text-xs text-zinc-500 uppercase font-semibold">Regional Fleet</p>
          <p className="text-2xl font-bold text-zinc-100 mt-1">{metrics.regionalFleet} AMRs</p>
        </div>
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
          <p className="text-xs text-zinc-500 uppercase font-semibold">Average Efficiency</p>
          <p className="text-2xl font-bold text-zinc-100 mt-1">{metrics.averageEfficiency}%</p>
        </div>
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
          <p className="text-xs text-zinc-500 uppercase font-semibold">Critical Anomalies</p>
          <p className="text-2xl font-bold text-red-400 mt-1">{metrics.criticalAnomalies}</p>
        </div>
      </div>

      {/* Grid of Warehouse Facility Cards */}
      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 text-sm h-64 border border-dashed border-zinc-800 rounded-lg">
          <Loader2 className="animate-spin mb-3 text-emerald-500" size={24} />
          Fetching mesh telemetry...
        </div>
      ) : warehouses.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-zinc-500 text-sm h-64 border border-dashed border-zinc-800 rounded-lg">
          No regional facilities connected. Awaiting telemetry...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {warehouses.map(wh => (
            <div key={wh.id} className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-5 flex flex-col">
              <h3 className="text-lg font-bold text-zinc-100">{wh.name}</h3>
              <p className="text-sm text-zinc-500 mb-4">{wh.region} • ID: {wh.id.toUpperCase()}</p>

              <div className="space-y-4 mb-6 flex-1">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-zinc-400">Target Shift Quota</span>
                  <span className="text-emerald-400 font-medium">{wh.target}% Target</span>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span>Daily Output</span>
                    <span>{wh.completed}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${wh.completed}%` }} />
                  </div>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-zinc-400">Active Fleet</span>
                  <span className="text-zinc-100 font-bold flex items-center gap-1"><Cpu size={14} className="text-zinc-500" /> {wh.activeFleet} AMRs</span>
                </div>
              </div>

              <button
                onClick={() => onSelectWarehouse(wh.id, wh.name)}
                className="w-full flex items-center justify-center gap-2 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 rounded-lg transition-colors font-medium text-sm"
              >
                Inspect Facility <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
