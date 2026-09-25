import React, { useState } from 'react';
import { useStore } from '../store';
import { Search, ChevronRight, Bell, LogOut } from 'lucide-react';
import { RegionalOverview } from '../components/RegionalOverview';
import { WarehouseDetail } from '../components/WarehouseDetail';
import { Logo } from '../components/Logo';

type ViewState = 'overview' | 'warehouse';

export function RegionalDashboard() {
  const setView = useStore((state: any) => state.setView);
  const [activeView, setActiveView] = useState<ViewState>('overview');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(null);
  const [selectedWarehouseName, setSelectedWarehouseName] = useState<string | null>(null);

  const handleSelectWarehouse = (id: string, name: string) => {
    setSelectedWarehouseId(id);
    setSelectedWarehouseName(name);
    setActiveView('warehouse');
  };

  const handleBackToOverview = () => {
    setActiveView('overview');
    setSelectedWarehouseId(null);
    setSelectedWarehouseName(null);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex overflow-hidden">
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Top Header */}
        <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between px-6 shrink-0 z-10 relative">
          <div className="flex-1 flex items-center gap-4">
            {/* Logo in header if no sidebar */}
            <div className="flex items-center mr-4">
              <Logo size={24} showText={true} subtext="" />
            </div>

            {/* Breadcrumbs */}
            <div className="flex items-center gap-2 text-sm text-zinc-500 font-medium mr-2">
              <span
                className={`cursor-pointer transition-colors ${activeView === 'overview' ? 'text-zinc-100' : 'hover:text-zinc-300'}`}
                onClick={handleBackToOverview}
              >
                Regional Overview
              </span>
              {activeView === 'warehouse' && selectedWarehouseName && (
                <>
                  <ChevronRight size={14} className="text-zinc-600" />
                  <span className="text-zinc-100">{selectedWarehouseName}</span>
                </>
              )}
            </div>

            <div className="relative w-64 xl:w-80 hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
              <input
                type="text"
                placeholder="Search Regions, Warehouses..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-4 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-700 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-4 pl-4 border-l border-zinc-800 ml-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs font-medium text-emerald-400 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Regional Link: Online
            </div>

            <button className="text-zinc-400 hover:text-zinc-100 transition-colors">
              <Bell size={20} />
            </button>

            <button
              onClick={() => setView('login')}
              className="flex items-center gap-2 text-zinc-400 hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Dynamic View Router */}
        <div className="flex-1 overflow-auto bg-zinc-950 relative flex flex-col">
          {activeView === 'overview' && (
            <RegionalOverview onSelectWarehouse={handleSelectWarehouse} />
          )}
          {activeView === 'warehouse' && selectedWarehouseId && selectedWarehouseName && (
            <WarehouseDetail warehouseId={selectedWarehouseId} warehouseName={selectedWarehouseName} />
          )}
        </div>
      </main>
    </div>
  );
}