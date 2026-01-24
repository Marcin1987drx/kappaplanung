'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store-db';
import { Audyt } from '@/types';
import { 
  Search, 
  Filter, 
  Calendar,
  User,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  BarChart3,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';

export function AuditHistory() {
  const { audyty, checklisty, projekty, uzytkownicy } = useStore();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProjekt, setFilterProjekt] = useState<string>('');
  const [filterAudytor, setFilterAudytor] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');
  const [expandedAudyt, setExpandedAudyt] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'data' | 'wynik'>('data');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Filtrowanie i sortowanie audytów
  const filteredAudyty = useMemo(() => {
    return audyty
      .filter(a => {
        // Filtr projektu
        if (filterProjekt && a.projektId !== filterProjekt) return false;
        
        // Filtr audytora
        if (filterAudytor && a.audytorId !== filterAudytor) return false;
        
        // Filtr statusu
        if (filterStatus && a.status !== filterStatus) return false;
        
        // Filtr daty
        if (filterDateFrom && a.dataAudytu < filterDateFrom) return false;
        if (filterDateTo && a.dataAudytu > filterDateTo) return false;
        
        // Szukaj
        if (searchQuery) {
          const projekt = projekty.find(p => p.id === a.projektId);
          const audytor = uzytkownicy.find(u => u.id === a.audytorId);
          const searchLower = searchQuery.toLowerCase();
          
          return (
            projekt?.nazwa.toLowerCase().includes(searchLower) ||
            projekt?.klient.toLowerCase().includes(searchLower) ||
            audytor?.imie.toLowerCase().includes(searchLower) ||
            audytor?.nazwisko?.toLowerCase().includes(searchLower) ||
            a.numerPartii?.toLowerCase().includes(searchLower)
          );
        }
        
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'data') {
          const comp = new Date(a.dataAudytu).getTime() - new Date(b.dataAudytu).getTime();
          return sortOrder === 'asc' ? comp : -comp;
        } else {
          const compA = a.wynikProcentowy ?? 0;
          const compB = b.wynikProcentowy ?? 0;
          return sortOrder === 'asc' ? compA - compB : compB - compA;
        }
      });
  }, [audyty, searchQuery, filterProjekt, filterAudytor, filterStatus, filterDateFrom, filterDateTo, sortBy, sortOrder, projekty, uzytkownicy]);
  
  // Statystyki
  const stats = useMemo(() => {
    const zakonczoneFiltered = filteredAudyty.filter(a => a.status === 'zakonczony');
    const wyniki = zakonczoneFiltered.filter(a => a.wynikProcentowy !== undefined).map(a => a.wynikProcentowy!);
    
    return {
      total: filteredAudyty.length,
      zakonczone: zakonczoneFiltered.length,
      sredniaWynik: wyniki.length > 0 ? Math.round(wyniki.reduce((a, b) => a + b, 0) / wyniki.length) : 0,
      nokTotal: zakonczoneFiltered.reduce((acc, a) => acc + (a.odpowiedzi || []).filter((o: { status?: string }) => o.status === 'NOK').length, 0),
    };
  }, [filteredAudyty]);

  return (
    <div className="space-y-6">
      {/* Nagłówek */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Historia audytów</h1>
          <p className="text-slate-500 mt-1">
            Przeglądaj i analizuj przeprowadzone audyty
          </p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors">
          <Download className="w-5 h-5" />
          Eksportuj
        </button>
      </div>
      
      {/* Statystyki */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-2xl font-bold text-slate-800">{stats.total}</div>
          <div className="text-sm text-slate-500">Wszystkich audytów</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-2xl font-bold text-green-600">{stats.zakonczone}</div>
          <div className="text-sm text-slate-500">Zakończonych</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className={`text-2xl font-bold ${
            stats.sredniaWynik >= 90 ? 'text-green-600' : 
            stats.sredniaWynik >= 70 ? 'text-amber-600' : 'text-red-600'
          }`}>
            {stats.sredniaWynik}%
          </div>
          <div className="text-sm text-slate-500">Średni wynik VDA</div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-2xl font-bold text-red-600">{stats.nokTotal}</div>
          <div className="text-sm text-slate-500">Łącznie NOK</div>
        </div>
      </div>
      
      {/* Filtry */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          <select
            value={filterProjekt}
            onChange={(e) => setFilterProjekt(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Wszystkie projekty</option>
            {projekty.map(p => (
              <option key={p.id} value={p.id}>{p.nazwa}</option>
            ))}
          </select>
          
          <select
            value={filterAudytor}
            onChange={(e) => setFilterAudytor(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Wszyscy audytorzy</option>
            {uzytkownicy.map(u => (
              <option key={u.id} value={u.id}>{u.imie} {u.nazwisko}</option>
            ))}
          </select>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Wszystkie statusy</option>
            <option value="zakonczony">Zakończony</option>
            <option value="w_trakcie">W trakcie</option>
            <option value="anulowany">Anulowany</option>
          </select>
          
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        
        {/* Sortowanie */}
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100">
          <span className="text-sm text-slate-500">Sortuj:</span>
          <button
            onClick={() => {
              if (sortBy === 'data') {
                setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
              } else {
                setSortBy('data');
                setSortOrder('desc');
              }
            }}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-sm ${
              sortBy === 'data' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Data
            {sortBy === 'data' && (sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
          </button>
          <button
            onClick={() => {
              if (sortBy === 'wynik') {
                setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
              } else {
                setSortBy('wynik');
                setSortOrder('desc');
              }
            }}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg text-sm ${
              sortBy === 'wynik' ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Wynik
            {sortBy === 'wynik' && (sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />)}
          </button>
        </div>
      </div>
      
      {/* Lista audytów */}
      <div className="space-y-4">
        {filteredAudyty.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <BarChart3 className="w-16 h-16 mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-medium text-slate-600">Brak audytów</h3>
            <p className="text-slate-400 mt-1">
              Nie znaleziono audytów spełniających kryteria
            </p>
          </div>
        ) : (
          filteredAudyty.map(audyt => {
            const projekt = projekty.find(p => p.id === audyt.projektId);
            const czesc = projekt?.czesci.find(c => c.id === audyt.czescId);
            const audytor = uzytkownicy.find(u => u.id === audyt.audytorId);
            const checklista = checklisty.find(ch => ch.id === audyt.checklistaId);
            
            const okCount = (audyt.odpowiedzi || []).filter((o: { status?: string }) => o.status === 'OK').length;
            const nokCount = (audyt.odpowiedzi || []).filter((o: { status?: string }) => o.status === 'NOK').length;
            const naCount = (audyt.odpowiedzi || []).filter((o: { status?: string }) => o.status === 'NA').length;
            const totalOdpowiedzi = (audyt.odpowiedzi || []).length;
            
            const isExpanded = expandedAudyt === audyt.id;
            
            return (
              <div 
                key={audyt.id}
                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
              >
                {/* Nagłówek audytu */}
                <div 
                  className="p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => setExpandedAudyt(isExpanded ? null : audyt.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {/* Status */}
                      <div className={`w-3 h-3 rounded-full ${
                        audyt.status === 'zakonczony' ? 'bg-green-500' :
                        audyt.status === 'w_trakcie' ? 'bg-amber-500' : 'bg-slate-400'
                      }`} />
                      
                      <div>
                        <div className="font-semibold text-slate-800">
                          {projekt?.nazwa} - {czesc?.nazwa || 'Brak części'}
                        </div>
                        <div className="text-sm text-slate-500 flex items-center gap-3 mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(audyt.dataAudytu)}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            {audytor?.imie} {audytor?.nazwisko}
                          </span>
                          <span className="flex items-center gap-1">
                            <FileText className="w-4 h-4" />
                            {audyt.iloscSprawdzonych} szt.
                          </span>
                          {audyt.numerPartii && (
                            <span>LOT: {audyt.numerPartii}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      {/* Wyniki */}
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded text-sm">
                          <CheckCircle2 className="w-4 h-4" />
                          {okCount}
                        </span>
                        <span className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded text-sm">
                          <XCircle className="w-4 h-4" />
                          {nokCount}
                        </span>
                        <span className="flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-600 rounded text-sm">
                          N/A: {naCount}
                        </span>
                      </div>
                      
                      {/* Wynik procentowy */}
                      {audyt.wynikProcentowy !== undefined && (
                        <div className={`px-3 py-1 rounded-lg font-bold text-lg ${
                          audyt.wynikProcentowy >= 90 ? 'bg-green-100 text-green-700' :
                          audyt.wynikProcentowy >= 70 ? 'bg-amber-100 text-amber-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {audyt.wynikProcentowy}%
                        </div>
                      )}
                      
                      <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`} />
                    </div>
                  </div>
                </div>
                
                {/* Rozwinięte szczegóły */}
                {isExpanded && (
                  <div className="border-t border-gray-100 p-4 bg-slate-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Informacje */}
                      <div className="space-y-4">
                        <h4 className="font-semibold text-slate-700">Informacje</h4>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-slate-500">Checklista:</span>
                            <span className="ml-2 text-slate-800">{checklista?.nazwa || 'Nieznana'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Wersja:</span>
                            <span className="ml-2 text-slate-800">{checklista?.wersja || '-'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Start:</span>
                            <span className="ml-2 text-slate-800">{audyt.godzinaRozpoczecia || '-'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Koniec:</span>
                            <span className="ml-2 text-slate-800">{audyt.godzinaZakonczenia || '-'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Projekt:</span>
                            <span className="ml-2 text-slate-800">{projekt?.klient}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Status:</span>
                            <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
                              audyt.status === 'zakonczony' ? 'bg-green-100 text-green-700' :
                              audyt.status === 'w_trakcie' ? 'bg-amber-100 text-amber-700' :
                              'bg-slate-100 text-slate-600'
                            }`}>
                              {audyt.status === 'zakonczony' ? 'Zakończony' :
                               audyt.status === 'w_trakcie' ? 'W trakcie' : 'Anulowany'}
                            </span>
                          </div>
                        </div>
                        
                        {audyt.uwagi && (
                          <div>
                            <span className="text-slate-500 text-sm">Uwagi:</span>
                            <p className="mt-1 text-slate-800 bg-white p-2 rounded border border-gray-200">
                              {audyt.uwagi}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      {/* Lista odpowiedzi NOK */}
                      <div className="space-y-4">
                        <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-500" />
                          Znalezione niezgodności ({nokCount})
                        </h4>
                        {nokCount === 0 ? (
                          <div className="text-sm text-slate-500 bg-green-50 p-3 rounded-lg">
                            ✅ Brak niezgodności - audyt bez NOK
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {(audyt.odpowiedzi || [])
                              .filter((o: { status?: string }) => o.status === 'NOK')
                              .map((odp: { pytanieId?: string; status?: string; wartoscPomiarowa?: number; komentarz?: string; zdjecia?: string[] }) => {
                                const pytanie = checklista?.pytania.find((p: { id?: string }) => p.id === odp.pytanieId) as { numer?: number; tresc?: { pl?: string }; jednostka?: string; tolerancjaMin?: number; tolerancjaMax?: number } | undefined;
                                return (
                                  <div 
                                    key={odp.pytanieId}
                                    className="p-3 bg-red-50 border border-red-100 rounded-lg"
                                  >
                                    <div className="flex items-start gap-2">
                                      <span className="w-6 h-6 rounded-full bg-red-200 text-red-800 text-xs flex items-center justify-center flex-shrink-0">
                                        {pytanie?.numer}
                                      </span>
                                      <div className="flex-1">
                                        <div className="text-sm font-medium text-red-800">
                                          {pytanie?.tresc?.pl || 'Nieznane pytanie'}
                                        </div>
                                        {odp.wartoscPomiarowa !== undefined && (
                                          <div className="text-xs text-red-600 mt-1">
                                            Zmierzono: {odp.wartoscPomiarowa} {pytanie?.jednostka}
                                            {pytanie?.tolerancjaMin !== undefined && (
                                              <span className="text-slate-500">
                                                {' '}(tolerancja: {pytanie.tolerancjaMin} - {pytanie.tolerancjaMax})
                                              </span>
                                            )}
                                          </div>
                                        )}
                                        {odp.komentarz && (
                                          <div className="text-xs text-slate-600 mt-1 italic">
                                            "{odp.komentarz}"
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Akcje */}
                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                      <button className="flex items-center gap-2 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Eye className="w-4 h-4" />
                        Pełny podgląd
                      </button>
                      <button className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                        <Download className="w-4 h-4" />
                        Eksportuj PDF
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// Pomocnicze funkcje
function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('pl-PL', { 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric' 
  });
}
