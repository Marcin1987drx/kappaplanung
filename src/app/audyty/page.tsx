'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store-db';
import { AppLayout } from '@/components/AppLayout';
import { 
  ClipboardCheck, 
  FileText, 
  AlertTriangle,
  CheckCircle2,
  Clock,
  BarChart3,
  History,
} from 'lucide-react';
import { ChecklistManager } from '@/components/audits/ChecklistManager';
import { AuditDashboard } from '@/components/audits/AuditDashboard';
import { AuditExecution } from '@/components/audits/AuditExecution';
import { AuditHistory } from '@/components/audits/AuditHistory';

type TabType = 'dashboard' | 'checklisty' | 'wykonaj' | 'historia';

export default function AudytyPage() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isMounted, setIsMounted] = useState(false);
  
  const { audyty, isInitialized, initialize } = useStore();
  
  useEffect(() => setIsMounted(true), []);
  
  useEffect(() => {
    if (!isInitialized) {
      initialize();
    }
  }, [isInitialized, initialize]);
  
  if (!isMounted) return null;

  // Statystyki dla dashboard
  const dzisiaj = new Date().toISOString().split('T')[0];
  const audytyDzisiaj = audyty.filter(a => a.dataAudytu === dzisiaj);
  const audytyWTrakcie = audyty.filter(a => a.status === 'w_trakcie');
  const ostatnieNOK = audyty
    .filter(a => a.status === 'zakonczony')
    .flatMap(a => (a.odpowiedzi || []).filter((o: { status: string }) => o.status === 'NOK'))
    .length;

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'checklisty', label: 'Checklisty', icon: <FileText className="w-4 h-4" /> },
    { id: 'wykonaj', label: 'Wykonaj audyt', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'historia', label: 'Historia', icon: <History className="w-4 h-4" /> },
  ];

  // Custom header content with stats
  const headerContent = (
    <div className="hidden lg:flex items-center gap-4 text-sm">
      <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full">
        <Clock className="w-4 h-4" />
        <span>{audytyWTrakcie.length} w trakcie</span>
      </div>
      <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-full">
        <CheckCircle2 className="w-4 h-4" />
        <span>{audytyDzisiaj.length} dziś</span>
      </div>
      {ostatnieNOK > 0 && (
        <div className="flex items-center gap-2 px-3 py-1 bg-red-50 text-red-700 rounded-full">
          <AlertTriangle className="w-4 h-4" />
          <span>{ostatnieNOK} NOK</span>
        </div>
      )}
    </div>
  );

  return (
    <AppLayout title="Moduł Audytów VDA 6.5">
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
                    ? 'border-blue-600 text-blue-600'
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
          {activeTab === 'dashboard' && <AuditDashboard />}
          {activeTab === 'checklisty' && <ChecklistManager />}
          {activeTab === 'wykonaj' && <AuditExecution />}
          {activeTab === 'historia' && <AuditHistory />}
        </div>
      </div>
    </AppLayout>
  );
}
