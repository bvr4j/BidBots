import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export function WarehouseMap() {
    // This stores the live coordinates from the database
    const [lastMovedBot, setLastMovedBot] = useState<any>(null);

    useEffect(() => {
        // Supabase subscription code
        const mySubscription = supabase
            .channel('live-swarm-map')
            .on(
                'postgres_changes',
                { event: 'UPDATE', schema: 'public', table: 'fleet_status' },
                (payload) => {
                    console.log('Robot moved! New coordinates:', payload.new);
                    setLastMovedBot(payload.new);
                }
            )
            .subscribe();

        // Cleanup: Stops listening when the Manager logs out
        return () => {
            supabase.removeChannel(mySubscription);
        };
    }, []);

    return (
        <div className="h-full w-full flex flex-col items-center justify-center p-4">
            <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse"></div>
                <p className="font-medium text-emerald-400">Live Swarm Uplink Active</p>
            </div>
            {lastMovedBot ? (
                <div className="text-xs text-zinc-400 text-center">
                    <p>Last Activity: Bot <span className="text-emerald-400 font-mono">{lastMovedBot.id || 'Unknown'}</span></p>
                    <p className="font-mono mt-1">X: {lastMovedBot.x} | Y: {lastMovedBot.y}</p>
                </div>
            ) : (
                <p className="text-xs text-zinc-500">Awaiting telemetry from Raspberry Pi...</p>
            )}
        </div>
    );
}