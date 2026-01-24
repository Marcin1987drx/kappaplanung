'use client';

import { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Calendar,
  ChevronDown,
  ChevronRight,
  Eye,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock
} from 'lucide-react';

interface Wynik {
  id: string;
  wartosc: number;
  status: 'OK' | 'OSTRZEZENIE' | 'NOK';
  komentarz: string | null;
  dodatkowy: boolean;
  punkt: {
    id: string;
    nazwa: string;
    kolejnosc: number;
  };
}

interface Test {
  id: string;
  dataTestu: string;
  status: string;
  kwartal: number | null;
  rok: number | null;
  numerPartii: string | null;
  komentarz: string | null;
  wynikOgolny: 'OK' | 'OSTRZEZENIE' | 'NOK' | null;
  srednia: number | null;
  minimum: number | null;
  maksimum: number | null;
  szablon: {
    id: string;
    nazwa: string;
    sapNumer: string | null;
    material: string;
    strona: string | null;
    tolerancjaGraniczna: number;
    tolerancjaOstrzegawcza: number;
    jednostka: string;
  };
  wyniki: Wynik[];
}

export function AdhesionHistory() {
  const [testy, setTesty] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  // Filtry
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterKwartal, setFilterKwartal] = useState<string>('');
  const [filterRok, setFilterRok] = useState<string>(new Date().getFullYear().toString());
  const [dataOd, setDataOd] = useState('');
  const [dataDo, setDataDo] = useState('');

  useEffect(() => {
    fetchTesty();
  }, [filterStatus, filterKwartal, filterRok, dataOd, dataDo]);

  const fetchTesty = async () => {
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.append('wynikOgolny', filterStatus);
      if (filterKwartal) params.append('kwartal', filterKwartal);
      if (filterRok) params.append('rok', filterRok);
      if (dataOd) params.append('dataOd', dataOd);
      if (dataDo) params.append('dataDo', dataDo);

      const res = await fetch(`/api/przyczepnosc/testy?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTesty(data);
      }
    } catch (err) {
      console.error('Błąd:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Czy na pewno chcesz usunąć ten test?')) return;
    
    try {
      const res = await fetch(`/api/przyczepnosc/testy/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchTesty();
      }
    } catch (err) {
      console.error('Błąd:', err);
    }
  };

  const filteredTesty = testy.filter(test => {
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      return (
        test.szablon.nazwa.toLowerCase().includes(search) ||
        test.szablon.sapNumer?.toLowerCase().includes(search) ||
        test.numerPartii?.toLowerCase().includes(search)
      );
    }
    return true;
  });

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case 'OK':
        return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'OSTRZEZENIE':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'NOK':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'OK':
        return <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-700 rounded-full">OK</span>;
      case 'OSTRZEZENIE':
        return <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-700 rounded-full">Ostrzeżenie</span>;
      case 'NOK':
        return <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-700 rounded-full">NOK</span>;
      default:
        return <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">W trakcie</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filtry */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Wyszukiwanie */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Szukaj części, SAP, LOT..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Status */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="">Wszystkie statusy</option>
            <option value="OK">OK</option>
            <option value="OSTRZEZENIE">Ostrzeżenie</option>
            <option value="NOK">NOK</option>
          </select>

          {/* Kwartał */}
          <select
            value={filterKwartal}
            onChange={(e) => setFilterKwartal(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="">Wszystkie kwartały</option>
            <option value="1">Q1</option>
            <option value="2">Q2</option>
            <option value="3">Q3</option>
            <option value="4">Q4</option>
          </select>

          {/* Rok */}
          <select
            value={filterRok}
            onChange={(e) => setFilterRok(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="">Wszystkie lata</option>
            {[2024, 2025, 2026, 2027].map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          {/* Zakres dat */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <input
              type="date"
              value={dataOd}
              onChange={(e) => setDataOd(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <span className="text-gray-400">-</span>
            <input
              type="date"
              value={dataDo}
              onChange={(e) => setDataDo(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Lista testów */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {filteredTesty.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Brak testów do wyświetlenia</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredTesty.map(test => (
              <div key={test.id} className="hover:bg-gray-50">
                {/* Nagłówek testu */}
                <div 
                  className="flex items-center justify-between p-4 cursor-pointer"
                  onClick={() => setExpandedId(expandedId === test.id ? null : test.id)}
                >
                  <div className="flex items-center gap-4">
                    <button className="text-gray-400">
                      {expandedId === test.id ? (
                        <ChevronDown className="w-5 h-5" />
                      ) : (
                        <ChevronRight className="w-5 h-5" />
                      )}
                    </button>
                    
                    {getStatusIcon(test.wynikOgolny)}
                    
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-gray-900">{test.szablon.nazwa}</h4>
                        {test.szablon.sapNumer && (
                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                            {test.szablon.sapNumer}
                          </span>
                        )}
                        {getStatusBadge(test.wynikOgolny)}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                        <span>{formatDate(test.dataTestu)}</span>
                        {test.kwartal && test.rok && (
                          <span>• Q{test.kwartal}/{test.rok}</span>
                        )}
                        {test.numerPartii && (
                          <span>• {test.numerPartii}</span>
                        )}
                        <span>• {test.wyniki.length} pomiarów</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    {/* Statystyki */}
                    {test.srednia !== null && (
                      <div className="text-right">
                        <div className="text-sm text-gray-500">Średnia</div>
                        <div className="font-mono font-medium">{test.srednia.toFixed(1)} {test.szablon.jednostka}</div>
                      </div>
                    )}
                    {test.minimum !== null && test.maksimum !== null && (
                      <div className="text-right">
                        <div className="text-sm text-gray-500">Min / Max</div>
                        <div className="font-mono text-sm">{test.minimum.toFixed(1)} / {test.maksimum.toFixed(1)}</div>
                      </div>
                    )}

                    {/* Akcje */}
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleDelete(test.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Usuń"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Rozwinięte szczegóły */}
                {expandedId === test.id && (
                  <div className="px-4 pb-4 pl-14">
                    <div className="bg-gray-50 rounded-lg p-4">
                      {/* Informacje o tolerancjach */}
                      <div className="flex items-center gap-6 text-sm mb-4 pb-4 border-b border-gray-200">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                          <span>OK: ≥ {test.szablon.tolerancjaOstrzegawcza} {test.szablon.jednostka}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                          <span>Ostrzeżenie: {test.szablon.tolerancjaGraniczna} - {test.szablon.tolerancjaOstrzegawcza} {test.szablon.jednostka}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-red-500"></div>
                          <span>NOK: &lt; {test.szablon.tolerancjaGraniczna} {test.szablon.jednostka}</span>
                        </div>
                      </div>

                      {/* Wyniki */}
                      <h5 className="text-sm font-medium text-gray-700 mb-3">Wyniki pomiarów</h5>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                        {test.wyniki.map((wynik) => (
                          <div 
                            key={wynik.id}
                            className={`p-3 rounded-lg border-2 ${
                              wynik.status === 'OK' ? 'border-green-300 bg-green-50' :
                              wynik.status === 'OSTRZEZENIE' ? 'border-yellow-300 bg-yellow-50' :
                              'border-red-300 bg-red-50'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-medium text-sm">{wynik.punkt.nazwa}</span>
                              {wynik.status === 'OK' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                              {wynik.status === 'OSTRZEZENIE' && <AlertTriangle className="w-4 h-4 text-yellow-500" />}
                              {wynik.status === 'NOK' && <XCircle className="w-4 h-4 text-red-500" />}
                            </div>
                            <div className="text-lg font-mono font-bold">
                              {wynik.wartosc.toFixed(1)}
                              <span className="text-xs text-gray-500 ml-1">{test.szablon.jednostka}</span>
                            </div>
                            {wynik.komentarz && (
                              <div className="text-xs text-gray-500 mt-1 truncate" title={wynik.komentarz}>
                                {wynik.komentarz}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Komentarz ogólny */}
                      {test.komentarz && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="text-sm text-gray-500">Komentarz:</div>
                          <div className="text-sm text-gray-700 mt-1">{test.komentarz}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
