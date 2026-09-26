import React, { useState, useEffect } from 'react';
import { User, Phone, Mail, Box, Activity, FileText, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export interface ManagerData {
  name: string;
  role: string;
  phone: string;
  email: string;
}

export interface WarehouseMetrics {
  totalRobots: number;
  onlinePercentage: number;
  averageEfficiency: number;
  criticalAnomalies: number;
}

export interface LogEntry {
  id: string;
  time: string;
  type: string;
  log: string;
}

export function WarehouseDetail({ warehouseId, warehouseName }: { warehouseId: string, warehouseName: string }) {
  const [manager, setManager] = useState<ManagerData | null>(null);
  const [metrics, setMetrics] = useState<WarehouseMetrics>({
    totalRobots: 0,
    onlinePercentage: 0,
    averageEfficiency: 0,
    criticalAnomalies: 0,
  });
  const [historyLogs, setHistoryLogs] = useState<LogEntry[]>([]);
  const [isSystemOnline, setIsSystemOnline] = useState<boolean>(false);
  const [capacity, setCapacity] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [managerName, setManagerName] = useState<string | null>(null);
  const [managerEmail, setManagerEmail] = useState<string | null>(null);
  const [isManagerLoading, setIsManagerLoading] = useState(true);

  useEffect(() => {
    const fetchManagerName = async () => {
      try {
        setIsManagerLoading(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('warehouse_id', warehouseId)
          .eq('role', 'warehouse_manager')
          .single();

        if (error) {
          console.error(error);
        }

        if (data) {
          setManagerName(data.full_name);
          setManagerEmail(data.email);
        }
      } catch (err) {
        console.error('Error fetching manager name:', err);
      } finally {
        setIsManagerLoading(false);
      }
    };
    if (warehouseId) {
      fetchManagerName();
    }
  }, [warehouseId]);

  useEffect(() => {
    const fetchWarehouseData = async () => {
      try {
        setIsLoading(true);
        // Fetch specific warehouse details
        const { data: whData, error: whError } = await supabase
          .from('warehouses')
          .select('*')
          .eq('warehouse_id', warehouseId)
          .single();

        if (whData && !whError) {
          setIsSystemOnline(whData.status === 'ONLINE');
          setCapacity(whData.daily_output || 0);
          setMetrics({
            totalRobots: whData.active_fleet || 0,
            onlinePercentage: whData.online_percentage || 0,
            averageEfficiency: whData.average_efficiency || 0,
            criticalAnomalies: whData.critical_anomalies || 0,
          });
        }

        // Fetch logs
        const { data: logsData, error: logsError } = await supabase
          .from('warehouse_logs')
          .select('*')
          .eq('warehouse_id', warehouseId)
          .order('created_at', { ascending: false })
          .limit(20);

        if (logsData && !logsError) {
          setHistoryLogs(logsData.map((l: any) => ({
            id: l.id,
            time: new Date(l.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: l.event_type || 'System',
            log: l.message,
          })));
        }
      } catch (err) {
        console.error('Error fetching warehouse details:', err);
      } finally {
        setIsLoading(false);
      }
    };

    if (warehouseId) {
      fetchWarehouseData();
    }
  }, [warehouseId]);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 h-full">
        <Loader2 className="animate-spin mb-4 text-emerald-500" size={32} />
        <p>Fetching mesh telemetry for {warehouseName}...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
      {/* Header and Personnel Info */}
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 bg-zinc-900/30 border border-zinc-800 rounded-lg p-6 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-zinc-100">{warehouseName}</h2>
          <p className="text-sm text-zinc-500 mt-1">Region: {warehouseId.toUpperCase()} Zone</p>
          <div className="mt-4 flex gap-4">
            <div className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded ${isSystemOnline ? 'text-zinc-400 bg-zinc-800/50' : 'text-zinc-500 bg-zinc-900/50'}`}>
              <Activity size={16} className={isSystemOnline ? 'text-emerald-400' : 'text-zinc-600'} />
              {isSystemOnline ? 'System Online' : 'System Offline'}
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-400 bg-zinc-800/50 px-3 py-1.5 rounded">
              <Box size={16} className="text-blue-400" /> Capacity: {capacity}%
            </div>
          </div>
        </div>

        <div className="w-full lg:w-96 bg-zinc-900/30 border border-zinc-800 rounded-lg p-6">
          <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider mb-4 flex items-center gap-2">
            <User size={16} className="text-zinc-500" /> Facility Management
          </h3>
          {manager ? (
            <div className="space-y-3">
              <div>
                <p className="text-lg font-bold text-zinc-100">{manager.name}</p>
                <p className="text-xs text-zinc-500">{manager.role}</p>
              </div>
              <div className="pt-2 space-y-2">
                <div className="flex items-center gap-3 text-sm text-zinc-400">
                  <Phone size={14} className="text-zinc-500" /> {manager.phone}
                </div>
                <div className="flex items-center gap-3 text-sm text-zinc-400">
                  <Mail size={14} className="text-zinc-500" /> {manager.email}
                </div>
              </div>
            </div>
          ) : isManagerLoading ? (
            <div className="text-sm text-zinc-500">Loading...</div>
          ) : managerName ? (
            <div>
              <div className="font-bold text-lg text-white">{managerName}</div>
              {managerEmail && (
                <div className="text-sm text-gray-400 mt-0.5">{managerEmail}</div>
              )}
            </div>
          ) : (
            <div className="text-sm text-zinc-500">Manager Unassigned</div>
          )}
        </div>
      </div>

      {/* Top Row KPI Metric Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-5 flex flex-col justify-between">
          <p className="text-xs text-zinc-500 uppercase font-semibold">Total Robots</p>
          <p className="text-3xl font-bold text-zinc-100 mt-2">{metrics.totalRobots}</p>
          {metrics.totalRobots > 0 ? (
            <p className="text-xs text-emerald-400 mt-2 font-medium">{metrics.onlinePercentage}% Online</p>
          ) : (
            <p className="text-xs text-zinc-500 mt-2 font-medium">Awaiting telemetry...</p>
          )}
        </div>
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-5 flex flex-col justify-between">
          <p className="text-xs text-zinc-500 uppercase font-semibold">Average Efficiency</p>
          <p className="text-3xl font-bold text-zinc-100 mt-2">{metrics.averageEfficiency}%</p>
          {metrics.averageEfficiency > 0 ? (
            <p className="text-xs text-blue-400 mt-2 font-medium">Optimal Performance</p>
          ) : (
            <p className="text-xs text-zinc-500 mt-2 font-medium">Awaiting telemetry...</p>
          )}
        </div>
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-5 flex flex-col justify-between">
          <p className="text-xs text-zinc-500 uppercase font-semibold">Critical Anomalies</p>
          <p className="text-3xl font-bold text-red-400 mt-2">{metrics.criticalAnomalies}</p>
          {metrics.criticalAnomalies > 0 ? (
            <p className="text-xs text-red-400/80 mt-2 font-medium">Requires Attention</p>
          ) : metrics.totalRobots > 0 ? (
            <p className="text-xs text-emerald-400/80 mt-2 font-medium">No Anomalies</p>
          ) : (
            <p className="text-xs text-zinc-500 mt-2 font-medium">Awaiting telemetry...</p>
          )}
        </div>
      </div>

      {/* Historical Data Logs */}
      <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800 bg-zinc-900/50 flex justify-between items-center shrink-0">
          <h3 className="text-sm font-semibold text-zinc-300 flex items-center gap-2">
            <FileText size={16} className="text-zinc-500" /> HISTORICAL DATA LOGS
          </h3>
        </div>
        <div className="p-4 overflow-y-auto max-h-[500px]">
          {historyLogs.length === 0 ? (
            <div className="flex items-center justify-center p-8 text-sm text-zinc-500">
              No historical logs found.
            </div>
          ) : (
            <div className="space-y-2">
              {historyLogs.map((log) => (
                <div key={log.id} className="flex gap-4 p-3 rounded-lg bg-zinc-950 border border-zinc-800/50 items-start text-sm">
                  <span className="text-zinc-500 font-mono text-xs w-20 shrink-0 pt-0.5">{log.time}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${log.type === 'Task' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                    log.type === 'Robot' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      log.type === 'Manager' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        'bg-zinc-800 text-zinc-400 border border-zinc-700'
                    }`}>
                    {log.type}
                  </span>
                  <p className="text-zinc-300">{log.log}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
