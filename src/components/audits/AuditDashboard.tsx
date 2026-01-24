'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store-db';
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Calendar,
  FileText,
  Target,
  Zap,
  ChevronRight
} from 'lucide-react';

export function AuditDashboard() {
  const { audyty, checklisty, projekty, uzytkownicy, przypisania } = useStore();
  
  const dzisiaj = new Date().toISOString().split('T')[0];
  const rok = new Date().getFullYear();
  const tydzien = getWeekNumber(new Date());
  
  // Statystyki
  const stats = useMemo(() => {
    const zakonczoneAudyty = audyty.filter(a => a.status === 'zakonczony');
    const audytyTenTydzien = zakonczoneAudyty.filter(a => {
      const d = new Date(a.dataAudytu);
      return getWeekNumber(d) === tydzien && d.getFullYear() === rok;
    });
    
    // Średni wynik %
    const wyniki = zakonczoneAudyty
      .filter(a => a.wynikProcentowy !== undefined)
      .map(a => a.wynikProcentowy!);
    const sredniaWynik = wyniki.length > 0 
      ? Math.round(wyniki.reduce((a, b) => a + b, 0) / wyniki.length) 
      : 0;
    
    // NOK w tym tygodniu - szukamy odpowiedzi oznaczonych jako 'nie' lub 'NOK'
    const nokTenTydzien = audytyTenTydzien
      .flatMap(a => (a.odpowiedzi || []).filter((o: { odpowiedz?: string }) => o.odpowiedz === 'nie' || o.odpowiedz === 'NOK'))
      .length;
    
    // Problematyczne części (częste NOK)
    const nokPerCzesc: Record<string, number> = {};
    zakonczoneAudyty.forEach(a => {
      (a.odpowiedzi || []).filter((o: { odpowiedz?: string }) => o.odpowiedz === 'nie' || o.odpowiedz === 'NOK').forEach(() => {
        nokPerCzesc[a.czescId] = (nokPerCzesc[a.czescId] || 0) + 1;
      });
    });
    
    return {
      calkowitaLiczbaAudytow: audyty.length,
      audytyTenTydzien: audytyTenTydzien.length,
      audytyWTrakcie: audyty.filter(a => a.status === 'w_trakcie').length,
      sredniaWynik,
      nokTenTydzien,
      liczbaChecklist: checklisty.length,
      problematyczneCzesci: Object.entries(nokPerCzesc)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
    };
  }, [audyty, checklisty, tydzien, rok]);
  
  // Moje zadania na dziś (na podstawie grafiku)
  const mojeZadania = useMemo(() => {
    // Tu normalnie byłoby sprawdzenie zalogowanego użytkownika
    // Na razie pokażemy wszystkie przypisania na ten tydzień
    return przypisania
      .filter(p => p.rok === rok && p.tydzien === tydzien && p.typZadania === 'audyt')
      .map(p => {
        const projekt = projekty.find(pr => pr.id === p.projektId);
        const uzytkownik = uzytkownicy.find(u => u.id === p.uzytkownikId);
        const czesc = projekt?.czesci.find(c => c.id === p.czescId);
        const checklista = checklisty.find(ch => ch.czescId === p.czescId);
        
        return {
          ...p,
          projektNazwa: projekt?.nazwa || 'Nieznany projekt',
          klient: projekt?.klient || '',
          uzytkownikNazwa: uzytkownik ? `${uzytkownik.imie} ${uzytkownik.nazwisko || ''}` : 'Nieprzypisany',
          czescNazwa: czesc?.nazwa || 'Wszystkie części',
          maCheckliste: !!checklista
        };
      });
  }, [przypisania, projekty, uzytkownicy, checklisty, rok, tydzien]);
  
  // Ostatnie audyty
  const ostatnieAudyty = useMemo(() => {
    return audyty
      .sort((a, b) => new Date(b.dataAudytu).getTime() - new Date(a.dataAudytu).getTime())
      .slice(0, 5)
      .map(a => {
        const projekt = projekty.find(p => p.id === a.projektId);
        const czesc = projekt?.czesci.find(c => c.id === a.czescId);
        const audytor = uzytkownicy.find(u => u.id === a.audytorId);
        const nokCount = (a.odpowiedzi || []).filter((o: { odpowiedz?: string }) => o.odpowiedz === 'nie' || o.odpowiedz === 'NOK').length;
        
        return {
          ...a,
          projektNazwa: projekt?.nazwa || 'Nieznany',
          czescNazwa: czesc?.nazwa || 'Nieznana',
          audytorNazwa: audytor ? `${audytor.imie} ${audytor.nazwisko || ''}` : 'Nieznany',
          nokCount
        };
      });
  }, [audyty, projekty, uzytkownicy]);

  return (
    <div className="space-y-6">
      {/* Nagłówek */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Dashboard Audytów</h1>
        <p className="text-slate-500 mt-1">
          Tydzień {tydzien}, {rok} • Przegląd aktywności audytowej
        </p>
      </div>
      
      {/* Karty ze statystykami */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Audyty ten tydzień"
          value={stats.audytyTenTydzien}
          icon={<Calendar className="w-5 h-5" />}
          color="blue"
          subtitle={`${stats.audytyWTrakcie} w trakcie`}
        />
        <StatCard
          title="Średni wynik VDA"
          value={`${stats.sredniaWynik}%`}
          icon={<Target className="w-5 h-5" />}
          color={stats.sredniaWynik >= 90 ? 'green' : stats.sredniaWynik >= 70 ? 'yellow' : 'red'}
          subtitle="Ostatnie audyty"
        />
        <StatCard
          title="NOK ten tydzień"
          value={stats.nokTenTydzien}
          icon={<AlertTriangle className="w-5 h-5" />}
          color={stats.nokTenTydzien > 10 ? 'red' : 'yellow'}
          subtitle="Znalezione niezgodności"
        />
        <StatCard
          title="Aktywne checklisty"
          value={stats.liczbaChecklist}
          icon={<FileText className="w-5 h-5" />}
          color="purple"
          subtitle="Gotowe do użycia"
        />
      </div>
      
      {/* Dwie kolumny */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Moje zadania na dziś */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Audyty do wykonania (KW {tydzien})
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {mojeZadania.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Brak zaplanowanych audytów na ten tydzień</p>
                <p className="text-sm mt-1">Przypisz audyty w grafiku</p>
              </div>
            ) : (
              mojeZadania.map((zadanie) => (
                <div key={zadanie.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-800">
                        {zadanie.projektNazwa}
                      </div>
                      <div className="text-sm text-slate-500">
                        {zadanie.klient} • {zadanie.czescNazwa}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Audytor: {zadanie.uzytkownikNazwa}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {zadanie.maCheckliste ? (
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                          Ma checklistę
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs bg-amber-100 text-amber-700 rounded-full">
                          Brak checklisty
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        
        {/* Ostatnie audyty */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Ostatnie audyty
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {ostatnieAudyty.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Brak przeprowadzonych audytów</p>
                <p className="text-sm mt-1">Wykonaj pierwszy audyt</p>
              </div>
            ) : (
              ostatnieAudyty.map((audyt) => (
                <div key={audyt.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-800">
                        {audyt.projektNazwa} - {audyt.czescNazwa}
                      </div>
                      <div className="text-sm text-slate-500">
                        {audyt.audytorNazwa} • {formatDate(audyt.dataAudytu)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {audyt.nokCount > 0 ? (
                        <span className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded-full">
                          {audyt.nokCount} NOK
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                          OK
                        </span>
                      )}
                      {audyt.wynikProcentowy !== undefined && (
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          audyt.wynikProcentowy >= 90 
                            ? 'bg-green-100 text-green-700' 
                            : audyt.wynikProcentowy >= 70
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                        }`}>
                          {audyt.wynikProcentowy}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      
      {/* Problematyczne części */}
      {stats.problematyczneCzesci.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Części z częstymi problemami
            </h2>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.problematyczneCzesci.map(([czescId, count]) => {
                const projekt = projekty.find(p => p.czesci.some(c => c.id === czescId));
                const czesc = projekt?.czesci.find(c => c.id === czescId);
                
                return (
                  <div 
                    key={czescId}
                    className="p-3 bg-red-50 border border-red-100 rounded-lg"
                  >
                    <div className="font-medium text-red-800">
                      {czesc?.nazwa || 'Nieznana część'}
                    </div>
                    <div className="text-sm text-red-600">
                      {projekt?.nazwa} • {count} NOK
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Komponent karty statystyk
function StatCard({ 
  title, 
  value, 
  icon, 
  color, 
  subtitle 
}: { 
  title: string; 
  value: string | number; 
  icon: React.ReactNode; 
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple'; 
  subtitle?: string;
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    green: 'bg-green-50 text-green-600 border-green-100',
    yellow: 'bg-amber-50 text-amber-600 border-amber-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
  };
  
  const iconColors = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    yellow: 'bg-amber-100 text-amber-600',
    red: 'bg-red-100 text-red-600',
    purple: 'bg-purple-100 text-purple-600',
  };

  return (
    <div className={`p-4 rounded-xl border ${colors[color]} bg-white`}>
      <div className="flex items-center justify-between">
        <div className={`p-2 rounded-lg ${iconColors[color]}`}>
          {icon}
        </div>
      </div>
      <div className="mt-3">
        <div className="text-2xl font-bold text-slate-800">{value}</div>
        <div className="text-sm font-medium text-slate-600">{title}</div>
        {subtitle && (
          <div className="text-xs text-slate-400 mt-1">{subtitle}</div>
        )}
      </div>
    </div>
  );
}

// Pomocnicze funkcje
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
