'use client';

import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { 
  Beaker, 
  Plus, 
  BarChart3, 
  History,
  Settings,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { 
  AdhesionDashboard,
  AdhesionTemplates,
  AdhesionTestForm,
  AdhesionHistory,
  AdhesionStatistics 
} from '@/components/adhesion';

type TabType = 'dashboard' | 'szablony' | 'nowy-test' | 'historia' | 'statystyki';

interface Stats {
  liczbaTestow: number;
  liczbaNOK: number;
  liczbaOstrzezen: number;
}

export default function PrzyczepnoscPage() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isMounted, setIsMounted] = useState(false);
  const [stats, setStats] = useState<Stats>({ liczbaTestow: 0, liczbaNOK: 0, liczbaOstrzezen: 0 });
  
  useEffect(() => setIsMounted(true), []);
  
  useEffect(() => {
    // Pobierz podstawowe statystyki dla nagłówka
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/przyczepnosc/statystyki');
        if (res.ok) {
          const data = await res.json();
          setStats({
            liczbaTestow: data.statystykiOgolne?.liczbaTestow || 0,
            liczbaNOK: data.statystykiOgolne?.liczbaNOK || 0,
            liczbaOstrzezen: data.statystykiOgolne?.liczbaOstrzezen || 0
          });
        }
      } catch (err) {
        console.error('Błąd pobierania statystyk:', err);
      }
    };
    
    if (isMounted) {
      fetchStats();
    }
  }, [isMounted, activeTab]);
  
  if (!isMounted) return null;

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'szablony', label: 'Części / Szablony', icon: <Settings className="w-4 h-4" /> },
    { id: 'nowy-test', label: 'Nowy Test', icon: <Plus className="w-4 h-4" /> },
    { id: 'historia', label: 'Historia', icon: <History className="w-4 h-4" /> },
    { id: 'statystyki', label: 'Statystyki', icon: <TrendingUp className="w-4 h-4" /> },
  ];

  // Custom header content with stats
  const headerContent = (
    <div className="hidden lg:flex items-center gap-4 text-sm">
      <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full">
        <Beaker className="w-4 h-4" />
        <span>{stats.liczbaTestow} testów</span>
      </div>
      {stats.liczbaOstrzezen > 0 && (
        <div className="flex items-center gap-2 px-3 py-1 bg-yellow-50 text-yellow-700 rounded-full">
          <AlertTriangle className="w-4 h-4" />
          <span>{stats.liczbaOstrzezen} ostrzeżeń</span>
        </div>
      )}
      {stats.liczbaNOK > 0 && (
        <div className="flex items-center gap-2 px-3 py-1 bg-red-50 text-red-700 rounded-full">
          <XCircle className="w-4 h-4" />
          <span>{stats.liczbaNOK} NOK</span>
        </div>
      )}
    </div>
  );

  return (
    <AppLayout title="Moduł Przyczepności">
      <div className="h-full flex flex-col">
        {/* Stats bar */}
        <div className="bg-white border-b border-gray-200 px-6 py-2 flex justify-end">
          {headerContent}
        </div>

        {/* Tabs */}
        <div className="bg-white border-b border-gray-200 px-6">
          <nav className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-purple-600 text-purple-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'dashboard' && <AdhesionDashboard />}
          {activeTab === 'szablony' && <AdhesionTemplates />}
          {activeTab === 'nowy-test' && <AdhesionTestForm onComplete={() => setActiveTab('historia')} />}
          {activeTab === 'historia' && <AdhesionHistory />}
          {activeTab === 'statystyki' && <AdhesionStatistics />}
        </div>
      </div>
    </AppLayout>
  );
}
